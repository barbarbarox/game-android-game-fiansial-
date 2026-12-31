/**
 * affinity.js — NPC Relationship & Affinity System for Life Journey v7.
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Features:
 *  - Every canonical NPC starts at Stage 3 ("Kenalan", 30/100 XP) as requested.
 *  - Affinity increases via: talking (1x daily bonus/NPC), positive choices,
 *    shared activities, AND giving items (gifts) from player inventory!
 *  - Each NPC has favorite items (+30 XP + special reaction) vs normal items (+15 XP).
 *  - Milestone hooks at Stage 5, 7, 10 ready for character story scenes in future updates.
 */

import { normalizeInventory, autoRefill, getBackpackCount } from './inventory.js';
import { emit, DOMAIN_EVENTS } from './events.js';
import { getAbsoluteDayKey } from './clock.js';

export const AFFINITY_STAGES = [
  { stage: 1,  label: 'Asing',              color: '#7A869A' },
  { stage: 2,  label: 'Kenal Wajah',        color: '#9BA6B8' },
  { stage: 3,  label: 'Kenalan',            color: '#5B9BD5' },
  { stage: 4,  label: 'Teman Ngobrol',      color: '#52C4B0' },
  { stage: 5,  label: 'Teman Dekat',        color: '#6BBF73' },
  { stage: 6,  label: 'Sahabat',            color: '#A7D157' },
  { stage: 7,  label: 'Sangat Akrab',       color: '#E5B24A' },
  { stage: 8,  label: 'Kepercayaan Penuh',  color: '#E88C46' },
  { stage: 9,  label: 'Ikatan Kuat',        color: '#E06C88' },
  { stage: 10, label: 'Sejati',             color: '#FFD700' }
];

export const DEFAULT_INITIAL_STAGE = 3;
export const DEFAULT_INITIAL_XP = 30;
export const XP_PER_STAGE = 100;
export const STORY_MILESTONE_STAGES = [5, 7, 10];

/**
 * Canonical NPC Roster (unified names across maps, dialogues, portraits & affinity).
 * Note: Father and Mother are strictly named "Ayah" and "Ibu" (non-custom).
 */
export const NPC_REGISTRY = {
  npc_ibu: {
    id: 'npc_ibu',
    name: 'Ibu',
    role: 'Ibu Rumah Tangga',
    location: 'Rumah',
    portrait: 'assets/portraits/portrait_ibu.webp',
    favorites: ['pisang', 'teh_kemasan', 'roti_isi', 'jus_kotak'],
    favReply: 'Wah, terima kasih banyak nak! Ibu suka sekali {item} ini. Kamu memang anak yang penuh perhatian.',
    normalReply: 'Terima kasih ya nak sudah repot-repot membawakan {item} untuk Ibu!'
  },
  npc_ayah: {
    id: 'npc_ayah',
    name: 'Ayah',
    role: 'Kepala Keluarga',
    location: 'Rumah',
    portrait: 'assets/portraits/portrait_ayah.webp',
    favorites: ['gorengan', 'es_teh', 'teh_kemasan', 'nasi_kuning'],
    favReply: 'Haha, pas sekali! Ayah lagi kepingin {item}. Terima kasih ya nak, jaga juga pengeluaranmu!',
    normalReply: 'Wah, makasih ya nak atas {item}-nya. Ayah hargai perhatianmu.'
  },
  npc_budi: {
    id: 'npc_budi',
    name: 'Budi',
    role: 'Sahabat Sekelas',
    location: 'SMA Negeri 1 & Kampung Halaman',
    portrait: 'assets/portraits/portrait_teman_l.webp',
    favorites: ['coklat_batang', 'gorengan', 'es_teh', 'bakso', 'keripik'],
    favReply: 'Serius nih buat gue?! {item} favorit gue banget! Makasih banyak bro, lu emang paling ngerti!',
    normalReply: 'Eh makasih ya! Lumayan banget dapat {item} gratis hari ini, haha!'
  },
  npc_rani: {
    id: 'npc_rani',
    name: 'Rani',
    role: 'Teman Sekelas',
    location: 'SMA Negeri 1 & Pixel Arena',
    portrait: 'assets/portraits/portrait_teman_p.webp',
    favorites: ['coklat_batang', 'jus_kotak', 'susu_kotak', 'roti_isi'],
    favReply: 'Ih, kok kamu tahu sih aku lagi pengen {item}?! Makasih banyak ya, baik banget deh!',
    normalReply: 'Wah terima kasih ya buat {item}-nya! Jadi makin semangat nih.'
  },
  npc_sri: {
    id: 'npc_sri',
    name: 'Ibu Sri',
    role: 'Pemilik Kantin Sekolah',
    location: 'Kantin SMA Negeri 1',
    portrait: 'assets/portraits/portrait_penjual_kantin.webp',
    favorites: ['air_mineral', 'pisang', 'teh_kemasan', 'jus_kotak'],
    favReply: 'Aduh, terima kasih banyak nak! Pas sekali Ibu lagi haus, {item} ini segar sekali.',
    normalReply: 'Wah rajin sekali kamu berbagi {item} ke Ibu. Terima kasih ya nak!'
  },
  npc_kasir_mini: {
    id: 'npc_kasir_mini',
    name: 'Rian',
    role: 'Kasir Minimarket',
    location: 'Mini Mart Kampung',
    portrait: 'assets/portraits/portrait_kasir_minimarket.webp',
    favorites: ['es_teh', 'gorengan', 'nasi_kuning', 'bakso'],
    favReply: 'Wah mantap banget dikasih {item}! Jaga kasir jadi makin semangat nih, makasih banyak ya!',
    normalReply: 'Eh makasih lho buat {item}-nya! Baik banget kamu.'
  },
  npc_mbak_maya: {
    id: 'npc_mbak_maya',
    name: 'Mbak Maya',
    role: 'Beauty Advisor',
    location: 'Toko Cantik Kosmetik',
    portrait: 'assets/portraits/portrait_penjaga_kosmetik.webp',
    favorites: ['jus_kotak', 'air_mineral', 'pisang', 'susu_kotak'],
    favReply: 'Wah manisnya! {item} ini sehat dan bagus banget buat kulit lho. Makasih banyak ya!',
    normalReply: 'Terima kasih banyak ya sudah kasih {item} ke Mbak!'
  },
  npc_bang_dodi: {
    id: 'npc_bang_dodi',
    name: 'Bang Dodi',
    role: 'Petugas SPBU',
    location: 'SPBU Kampung',
    portrait: 'assets/portraits/portrait_petugas_spbu.webp',
    favorites: ['isotonik', 'air_mineral', 'es_teh', 'nasi_goreng'],
    favReply: 'Wah pas banget nih lagi panas-panas dikasih {item}! Makasih banyak bos muda!',
    normalReply: 'Mantap, makasih ya dek {item}-nya! Semoga lancar terus harinya.'
  },
  npc_operator_game: {
    id: 'npc_operator_game',
    name: 'Kak Riko',
    role: 'Operator Game Center',
    location: 'Pixel Arena',
    portrait: 'assets/portraits/portrait_penjaga_game.webp',
    favorites: ['mie_cup', 'keripik', 'isotonik', 'coklat_batang'],
    favReply: 'Wih, {item}! Camilan legendaris buat jaga arena nih! Thanks berat ya!',
    normalReply: 'Wah makasih nih {item}-nya, nanti main mampir lagi ya!'
  },
  npc_pak_anto: {
    id: 'npc_pak_anto',
    name: 'Pak Anto',
    role: 'Penjaga Lingkungan',
    location: 'Kampung Halaman',
    portrait: 'assets/portraits/portrait_pak_anto.webp',
    favorites: ['teh_kemasan', 'gorengan', 'es_teh', 'pisang'],
    favReply: 'Alhamdulillah, pas sekali buat teman keliling ronda! Terima kasih banyak ya nak atas {item}-nya.',
    normalReply: 'Wah terima kasih banyak nak, sopan sekali mau berbagi {item} sama Bapak.'
  },
  npc_coach_tegar: {
    id: 'npc_coach_tegar',
    name: 'Coach Tegar',
    role: 'Pelatih Kebugaran',
    location: 'Gym Kampung',
    portrait: 'assets/portraits/portrait_coach_tegar.webp',
    favorites: ['isotonik', 'pisang', 'susu_kotak', 'air_mineral'],
    favReply: 'Mantap! {item} ini sumber energi & nutrisi top buat latihan! Semangat terus ya!',
    normalReply: 'Terima kasih banyak! Perhatian yang bagus, tetap jaga pola makan ya!'
  },
  npc_ustadz_farhan: {
    id: 'npc_ustadz_farhan',
    name: 'Ustadz Farhan',
    role: 'Pengurus Masjid',
    location: 'Masjid Kampung',
    portrait: 'assets/portraits/portrait_ustadz_farhan.webp',
    favorites: ['air_mineral', 'pisang', 'roti_isi', 'teh_kemasan'],
    favReply: 'MasyaAllah, terima kasih banyak nak atas {item}-nya. Semoga sedekah dan kebaikanmu dibalas berlipat ganda.',
    normalReply: 'Jazakallahu khairan nak atas {item}-nya. Semoga hatimu selalu dilapangkan.'
  },
  npc_bu_ratna: {
    id: 'npc_bu_ratna',
    name: 'Bu Ratna',
    role: 'Pengelola Kos & Apartemen',
    location: 'Pusat Kota · Hunian',
    portrait: 'assets/portraits/portrait_bu_ratna.webp',
    favorites: ['teh_kemasan', 'pisang', 'roti_isi', 'jus_kotak'],
    favReply: 'Aduh, makasih banyak lho nak! {item} ini favorit Ibu banget buat temen ngecek kamar kos. Penghuni teladan nih!',
    normalReply: 'Wah terima kasih ya nak atas {item}-nya! Sopan sekali kamu.'
  },
  npc_pak_hendra: {
    id: 'npc_pak_hendra',
    name: 'Pak Hendra',
    role: 'Manajer HR Perkantoran',
    location: 'Gedung Perkantoran · Pusat Kota',
    portrait: 'assets/portraits/portrait_pak_hendra.webp',
    favorites: ['es_teh', 'nasi_goreng', 'air_mineral', 'roti_isi'],
    favReply: 'Wah pas sekali! {item} ini bikin fokus meeting siang makin tajam. Inisiatif yang bagus, terima kasih banyak!',
    normalReply: 'Terima kasih ya atas {item}-nya. Sikap perhatian seperti ini nilai plus di dunia kerja.'
  },
  npc_kak_nadia: {
    id: 'npc_kak_nadia',
    name: 'Kak Nadia',
    role: 'Asisten Dosen & Senior',
    location: 'Universitas Barox',
    portrait: 'assets/portraits/portrait_kak_nadia.webp',
    favorites: ['coklat_batang', 'jus_kotak', 'susu_kotak', 'mie_cup'],
    favReply: 'Yeay! {item} penyelamat lembur riset kampus nih! Makasih banyak ya, kamu peka banget deh!',
    normalReply: 'Wah makasih ya buat {item}-nya! Semangat terus kuliah dan nabungnya!'
  },
  npc_prof_darmawan: {
    id: 'npc_prof_darmawan',
    name: 'Prof. Darmawan',
    role: 'Dosen Pembimbing & Ketua Jurusan',
    location: 'Fakultas Sains · Universitas Barox',
    portrait: 'assets/portraits/portrait_prof_darmawan.webp',
    favorites: ['teh_kemasan', 'pisang', 'roti_isi', 'air_mineral'],
    favReply: 'Wah, terima kasih banyak, {player}! {item} ini cocok sekali menemani saya memeriksa jurnal dan laporan skripsi sore ini.',
    normalReply: 'Terima kasih atas {item}-nya, {player}. Perhatian dan sopan santun seperti ini sangat saya hargai.'
  },
  npc_alya: {
    id: 'npc_alya',
    name: 'Alya',
    role: 'Ketua UKM & Mahasiswi Kampus',
    location: 'Student Center · Universitas Barox',
    portrait: 'assets/portraits/portrait_alya.webp',
    favorites: ['coklat_batang', 'es_teh', 'jus_kotak', 'keripik'],
    favReply: 'WAAAH! {item}!! Kamu tahu banget sih mood booster favorit aku buat rapat UKM! Makasih banyak, {player}!',
    normalReply: 'Ih makasih banget buat {item}-nya, {player}! Asyik banget nih buat ngemil bareng di Student Center!'
  },
  npc_pak_slamet: {
    id: 'npc_pak_slamet',
    name: 'Pak Slamet',
    role: 'Satpam Gerbang Universitas Barox',
    location: 'Pos Satpam · Universitas Barox',
    portrait: 'assets/portraits/portrait_pak_slamet.webp',
    favorites: ['gorengan', 'es_teh', 'teh_kemasan', 'bakso'],
    favReply: 'Wahaha mantap betul, {player}! {item} pas banget buat temen jaga gerbang panas-panas gini. Terima kasih banyak ya, Nak!',
    normalReply: 'Alhamdulillah terima kasih banyak ya, {player}, sudah repot bawain {item} ke pos Bapak!'
  }
};

/** Resolve legacy/alias NPC IDs to canonical ID in NPC_REGISTRY. */
export function resolveCanonicalNpcId(npcId) {
  const aliases = {
    npc_teman: 'npc_budi',
    npc_siti: 'npc_rani',
    npc_kantin: 'npc_sri',
    npc_penjual: 'npc_sri',
    npc_kasir_minimarket: 'npc_kasir_mini',
    npc_kasir: 'npc_kasir_mini',
    npc_cindy: 'npc_mbak_maya',
    npc_penjaga_kosmetik: 'npc_mbak_maya',
    npc_doni: 'npc_bang_dodi',
    npc_petugas_spbu: 'npc_bang_dodi',
    npc_riko: 'npc_operator_game',
    npc_penjaga_game: 'npc_operator_game',
    npc_ratna: 'npc_bu_ratna',
    npc_hendra: 'npc_pak_hendra',
    npc_nadia: 'npc_kak_nadia',
    npc_darmawan: 'npc_prof_darmawan',
    npc_slamet: 'npc_pak_slamet',
    npc_satpam_kampus: 'npc_pak_slamet'
  };
  return aliases[npcId] || npcId;
}

/** Create initial affinity state: every NPC starts at Stage 3 (Kenalan), 30/100 XP. */
export function createInitialAffinity() {
  const map = {};
  for (const id of Object.keys(NPC_REGISTRY)) {
    map[id] = {
      stage: DEFAULT_INITIAL_STAGE,
      xp: DEFAULT_INITIAL_XP,
      lastTalkDay: -1,
      lastGreetDay: -1,
      lastChatDay: -1,
      lastChoiceDay: -1,
      lastGiftDay: -1,
      giftsGiven: 0,
      talksCount: 0,
      milestonesReached: []
    };
  }
  return map;
}

/** Ensure every canonical NPC exists in saved affinity state (safe migration). */
export function normalizeAffinity(raw) {
  const defaults = createInitialAffinity();
  if (!raw || typeof raw !== 'object') return defaults;
  const result = { ...defaults };
  for (const [k, v] of Object.entries(raw)) {
    const cid = resolveCanonicalNpcId(k);
    if (!NPC_REGISTRY[cid] || !v || typeof v !== 'object') continue;
    result[cid] = {
      stage: Math.max(1, Math.min(10, Math.round(v.stage ?? DEFAULT_INITIAL_STAGE))),
      xp: Math.max(0, Math.min(XP_PER_STAGE - 1, Math.round(v.xp ?? DEFAULT_INITIAL_XP))),
      lastTalkDay: v.lastTalkDay ?? -1,
      lastGreetDay: v.lastGreetDay ?? -1,
      lastChatDay: v.lastChatDay ?? -1,
      lastChoiceDay: v.lastChoiceDay ?? -1,
      lastGiftDay: v.lastGiftDay ?? -1,
      giftsGiven: v.giftsGiven ?? 0,
      talksCount: v.talksCount ?? 0,
      milestonesReached: Array.isArray(v.milestonesReached) ? [...v.milestonesReached] : []
    };
  }
  return result;
}

export function getAffinityStageInfo(stage) {
  const clamped = Math.max(1, Math.min(10, Math.round(stage || DEFAULT_INITIAL_STAGE)));
  return AFFINITY_STAGES[clamped - 1] || AFFINITY_STAGES[2];
}

export function getNpcAffinity(affinityState, npcId) {
  const cid = resolveCanonicalNpcId(npcId);
  const norm = normalizeAffinity(affinityState);
  return norm[cid] || {
    stage: DEFAULT_INITIAL_STAGE,
    xp: DEFAULT_INITIAL_XP,
    lastTalkDay: -1,
    lastGiftDay: -1,
    giftsGiven: 0,
    talksCount: 0,
    milestonesReached: []
  };
}

/**
 * Add (or subtract) affinity XP to an NPC using absolute dayKey (prevents cross-month collisions!).
 * @param {object} affinityState
 * @param {string} npcId
 * @param {number} points - positive or negative (for narrative friction!)
 * @param {number|object} currentDayOrClock - integer dayKey or clock object
 * @param {'talk'|'greet'|'chat'|'choice'|'activity'|'gift'|'story'|'story_intro'|'event_penalty'} [source='talk']
 * @returns {{ affinity: object, gained: number, stageUp: boolean, newStage: number, milestoneUnlocked: number|null, capped: boolean }}
 */
export function addAffinityPoints(affinityState, npcId, points, currentDayOrClock = 1, source = 'talk') {
  const cid = resolveCanonicalNpcId(npcId);
  const norm = normalizeAffinity(affinityState);
  const cur = norm[cid];
  if (!cur) {
    return { affinity: norm, gained: 0, stageUp: false, newStage: DEFAULT_INITIAL_STAGE, milestoneUnlocked: null, capped: false };
  }

  const dayKey = getAbsoluteDayKey(currentDayOrClock);

  // Strict per-NPC per-day caps (prevents infinite dialog/chat spam while keeping Greet + Ngobrol separate!)
  if (source === 'talk' && cur.lastTalkDay === dayKey) {
    return { affinity: norm, gained: 0, stageUp: false, newStage: cur.stage, milestoneUnlocked: null, capped: true };
  }
  if (source === 'greet' && cur.lastGreetDay === dayKey) {
    return { affinity: norm, gained: 0, stageUp: false, newStage: cur.stage, milestoneUnlocked: null, capped: true };
  }
  if (source === 'chat' && cur.lastChatDay === dayKey) {
    return { affinity: norm, gained: 0, stageUp: false, newStage: cur.stage, milestoneUnlocked: null, capped: true };
  }
  if (source === 'choice' && points > 0 && cur.lastChoiceDay === dayKey) {
    return { affinity: norm, gained: 0, stageUp: false, newStage: cur.stage, milestoneUnlocked: null, capped: true };
  }

  const delta = Math.round(Number(points) || 0);
  let stage = cur.stage;
  let xp = cur.xp + delta;
  let stageUp = false;
  let milestoneUnlocked = null;
  const milestonesReached = [...cur.milestonesReached];

  while (xp >= XP_PER_STAGE && stage < 10) {
    xp -= XP_PER_STAGE;
    stage += 1;
    stageUp = true;
    if (STORY_MILESTONE_STAGES.includes(stage) && !milestonesReached.includes(stage)) {
      milestonesReached.push(stage);
      milestoneUnlocked = stage;
    }
  }
  while (xp < 0 && stage > 1) {
    stage -= 1;
    xp += XP_PER_STAGE;
  }
  if (stage <= 1) {
    stage = 1;
    xp = Math.max(0, xp);
  }
  if (stage >= 10) {
    stage = 10;
    xp = Math.min(xp, XP_PER_STAGE);
  }

  const updatedEntry = {
    ...cur,
    stage,
    xp,
    lastTalkDay: source === 'talk' ? dayKey : cur.lastTalkDay,
    lastGreetDay: source === 'greet' ? dayKey : cur.lastGreetDay,
    lastChatDay: source === 'chat' ? dayKey : cur.lastChatDay,
    lastChoiceDay: (source === 'choice' && delta > 0) ? dayKey : cur.lastChoiceDay,
    lastGiftDay: source === 'gift' ? dayKey : cur.lastGiftDay,
    talksCount: (source === 'talk' || source === 'chat' || source === 'greet') ? cur.talksCount + 1 : cur.talksCount,
    giftsGiven: source === 'gift' ? cur.giftsGiven + 1 : cur.giftsGiven,
    milestonesReached
  };

  const nextAffinity = { ...norm, [cid]: updatedEntry };
  return {
    affinity: nextAffinity,
    gained: delta,
    stageUp,
    newStage: stage,
    milestoneUnlocked,
    capped: false
  };
}

/**
 * Collect list of unique items currently owned by player across hotbar & backpack.
 * @param {object} inventory
 * @param {object} itemCatalog
 * @returns {Array<{ itemId: string, label: string, count: number, iconAsset: string }>}
 */
export function listGiftableItems(inventory, itemCatalog = {}) {
  const norm = normalizeInventory(inventory);
  const totals = new Map();

  for (const slot of [...norm.hotbar, ...norm.backpack]) {
    if (!slot || !slot.itemId || slot.count <= 0) continue;
    totals.set(slot.itemId, (totals.get(slot.itemId) || 0) + slot.count);
  }

  const list = [];
  for (const [itemId, count] of totals.entries()) {
    const def = itemCatalog[itemId] || { id: itemId, label: itemId, iconAsset: `item_${itemId}` };
    list.push({
      itemId,
      label: def.label || itemId,
      count,
      iconAsset: def.iconAsset || `item_${itemId}`
    });
  }
  return list;
}

/**
 * Remove 1 unit of itemId from inventory (checks backpack first so hotbar stays tidy, then hotbar).
 */
function consumeOneItem(inventory, itemId) {
  const norm = normalizeInventory(inventory);
  const hotbar = norm.hotbar.map(s => (s ? { ...s } : null));
  const backpack = norm.backpack.map(s => (s ? { ...s } : null));

  let removed = false;
  for (let i = 0; i < backpack.length; i++) {
    if (backpack[i] && backpack[i].itemId === itemId && backpack[i].count > 0) {
      backpack[i].count -= 1;
      if (backpack[i].count <= 0) backpack[i] = null;
      removed = true;
      break;
    }
  }
  if (!removed) {
    for (let i = 0; i < hotbar.length; i++) {
      if (hotbar[i] && hotbar[i].itemId === itemId && hotbar[i].count > 0) {
        hotbar[i].count -= 1;
        if (hotbar[i].count <= 0) hotbar[i] = null;
        removed = true;
        break;
      }
    }
  }
  if (!removed) return { ok: false, inventory: norm };

  const result = autoRefill({ hotbar, backpack }, itemId);
  emit(DOMAIN_EVENTS.INVENTORY_CHANGED, result);
  emit(DOMAIN_EVENTS.BACKPACK_CHANGED, {
    backpack: result.backpack,
    count: getBackpackCount(result)
  });
  return { ok: true, inventory: result };
}

/**
 * Give 1 item from player inventory to an NPC to increase affinity.
 * Favorite item: +30 XP; Regular item: +15 XP. Limit 1 gift per NPC per day.
 */
export function giveItemToNPC(affinityState, inventory, npcId, itemId, currentDayOrClock = 1, itemCatalog = {}) {
  const cid = resolveCanonicalNpcId(npcId);
  const meta = NPC_REGISTRY[cid];
  const normAff = normalizeAffinity(affinityState);
  if (!meta) {
    return { ok: false, reason: 'Karakter tidak ditemukan.', affinity: normAff, inventory };
  }

  const dayKey = getAbsoluteDayKey(currentDayOrClock);
  const cur = normAff[cid];
  if (cur && cur.lastGiftDay === dayKey) {
    return {
      ok: false,
      reason: `Kamu sudah memberi hadiah ke ${meta.name} hari ini. Coba lagi besok ya!`,
      affinity: normAff,
      inventory
    };
  }

  const consumeRes = consumeOneItem(inventory, itemId);
  if (!consumeRes.ok) {
    return { ok: false, reason: 'Item tidak ditemukan di tasmu.', affinity: normAff, inventory };
  }

  const itemDef = itemCatalog[itemId] || { label: itemId };
  const itemLabel = itemDef.label || itemId;
  const isFavorite = Array.isArray(meta.favorites) && meta.favorites.includes(itemId);
  const xpGained = isFavorite ? 30 : 15;

  const affRes = addAffinityPoints(normAff, cid, xpGained, dayKey, 'gift');
  const template = isFavorite ? meta.favReply : meta.normalReply;
  const reaction = template.replace(/{item}/g, itemLabel);

  emit(DOMAIN_EVENTS.GIFT_GIVEN, { npcId: cid, itemId, isFavorite, xpGained });
  emit(DOMAIN_EVENTS.AFFINITY_CHANGED, { npcId: cid, ...affRes });

  return {
    ok: true,
    affinity: affRes.affinity,
    inventory: consumeRes.inventory,
    xpGained,
    isFavorite,
    reaction,
    stageUp: affRes.stageUp,
    newStage: affRes.newStage,
    milestoneUnlocked: affRes.milestoneUnlocked,
    npcName: meta.name,
    itemLabel
  };
}

// ============================================================================
// v23.0 PERMANENT FRIENDSHIP PERKS & STAGE 5 / 7 / 10 MILESTONE REWARDS
// ============================================================================

export const FRIENDSHIP_PERKS = {
  npc_ibu: {
    stage5: { title: 'Masakan Penuh Cinta', desc: '+10 Energi ekstra setiap makan masakan Ibu di Rumah & bekal mingguan Pasca-SMA.' },
    stage7: { title: 'Restu Keluarga Hangat', statGains: { finansial: 2, komunikasi: 2 }, desc: 'Bonus permanen +2 Finansial & +2 Komunikasi.' },
    stage10: { title: 'Ikatan Keluarga Sejati', statGains: { finansial: 4, penampilan: 3, komunikasi: 3 }, desc: 'Bonus puncak +4 Finansial, +3 Penampilan & +3 Komunikasi.' }
  },
  npc_ayah: {
    stage5: { title: 'Nasihat Kepala Keluarga', desc: '+10 Energi ekstra saat makan bersama di Rumah & wawasan finansial Ayah.' },
    stage7: { title: 'Teladan Disiplin Ayah', statGains: { finansial: 3, kekuatan: 2 }, desc: 'Bonus permanen +3 Finansial & +2 Kekuatan.' },
    stage10: { title: 'Kebanggaan Ayah Sejati', statGains: { finansial: 4, kekuatan: 3, kerjaTim: 3 }, desc: 'Bonus puncak +4 Finansial, +3 Kekuatan & +3 Kerja Tim.' }
  },
  npc_budi: {
    stage5: { title: 'Partner Mabar Sejati', desc: '+1 Kerja Tim ekstra setiap aktivitas bermain/olahraga bersama.' },
    stage7: { title: 'Sahabat Anti-FOMO', statGains: { kerjaTim: 3, komunikasi: 2 }, desc: 'Bonus permanen +3 Kerja Tim & +2 Komunikasi.' },
    stage10: { title: 'Bro Seumur Hidup', statGains: { kerjaTim: 4, komunikasi: 4, kekuatan: 2 }, desc: 'Bonus puncak +4 Kerja Tim, +4 Komunikasi & +2 Kekuatan.' }
  },
  npc_rani: {
    stage5: { title: 'Partner Belajar Cerdas', desc: '+1 Kecerdasan ekstra setiap sesi belajar sekolah / riset perpustakaan.' },
    stage7: { title: 'Rekan Prestasi Sejati', statGains: { kecerdasan: 3, komunikasi: 2 }, desc: 'Bonus permanen +3 Kecerdasan & +2 Komunikasi.' },
    stage10: { title: 'Sahabat Inspiratif', statGains: { kecerdasan: 4, komunikasi: 4, penampilan: 2 }, desc: 'Bonus puncak +4 Kecerdasan, +4 Komunikasi & +2 Penampilan.' }
  },
  npc_sri: {
    stage5: { title: 'Langganan Kantin Bu Sri', shopId: 'kantin_sekolah', discount: 0.10, bonusEnergy: 5, desc: 'Diskon 10% di Kantin Sekolah + porsi ekstra (+5 Energi makan di tempat!).' },
    stage7: { title: 'Anak Kesayangan Kantin', statGains: { kekuatan: 2, komunikasi: 2 }, desc: 'Bonus permanen +2 Kekuatan & +2 Komunikasi (Diskon naik ke 15%!).', discount: 0.15 },
    stage10: { title: 'Keluarga Besar Bu Sri', statGains: { kekuatan: 3, finansial: 3, komunikasi: 3 }, desc: 'Bonus puncak +3 Kekuatan, +3 Finansial & +3 Komunikasi.' }
  },
  npc_kasir_mini: {
    stage5: { title: 'Member VIP Mini Mart', shopId: 'minimarket', discount: 0.10, desc: 'Diskon 10% untuk semua jajanan & kebutuhan di Mini Mart Kampung.' },
    stage7: { title: 'Teman Shift Rian', statGains: { finansial: 2, komunikasi: 2 }, desc: 'Bonus permanen +2 Finansial & +2 Komunikasi (Diskon Mini Mart 15%!).', discount: 0.15 },
    stage10: { title: 'Partner Niaga Kampung', statGains: { finansial: 4, komunikasi: 3, kerjaTim: 2 }, desc: 'Bonus puncak +4 Finansial, +3 Komunikasi & +2 Kerja Tim.' }
  },
  npc_mbak_maya: {
    stage5: { title: 'Member Cantik Prioritas', shopId: 'toko_kosmetik', discount: 0.10, desc: 'Diskon 10% di Toko Cantik Kosmetik + bonus +1 Penampilan saat perawatan.' },
    stage7: { title: 'Aura Karisma Alami', statGains: { penampilan: 3, komunikasi: 2 }, desc: 'Bonus permanen +3 Penampilan & +2 Komunikasi (Diskon Butik 15%!).', discount: 0.15 },
    stage10: { title: 'Ikon Percaya Diri', statGains: { penampilan: 5, komunikasi: 4 }, desc: 'Bonus puncak +5 Penampilan & +4 Komunikasi.' }
  },
  npc_bang_dodi: {
    stage5: { title: 'Voucher Hemat SPBU', shopId: 'spbu', discount: 0.10, desc: 'Diskon 10% setiap pengisian bensin motor di SPBU Kampung!' },
    stage7: { title: 'Sobat Aspal Kampung', statGains: { finansial: 2, kekuatan: 2 }, desc: 'Bonus permanen +2 Finansial & +2 Kekuatan (Diskon SPBU 15%!).', discount: 0.15 },
    stage10: { title: 'Boss Muda Andalan SPBU', statGains: { finansial: 4, kekuatan: 3, komunikasi: 2 }, desc: 'Bonus puncak +4 Finansial, +3 Kekuatan & +2 Komunikasi.' }
  },
  npc_operator_game: {
    stage5: { title: 'VIP Pass Pixel Arena', shopId: 'game_center_kafe', discount: 0.10, desc: 'Diskon 10% kafe & sesi main di Pixel Arena Game Center!' },
    stage7: { title: 'Kapten Tim Arcade', statGains: { kerjaTim: 3, kecerdasan: 2 }, desc: 'Bonus permanen +3 Kerja Tim & +2 Kecerdasan (Diskon Arena 15%!).', discount: 0.15 },
    stage10: { title: 'Legenda Pixel Arena', statGains: { kerjaTim: 5, komunikasi: 3, kecerdasan: 2 }, desc: 'Bonus puncak +5 Kerja Tim, +3 Komunikasi & +2 Kecerdasan.' }
  },
  npc_pak_anto: {
    stage5: { title: 'Warga Teladan RT 01', desc: 'Tunjangan solidaritas +Rp10.000 ekstra setiap bantu kerja bakti & +2 Komunikasi.' },
    stage7: { title: 'Kepercayaan Warga Kampung', statGains: { komunikasi: 3, kerjaTim: 2 }, desc: 'Bonus permanen +3 Komunikasi & +2 Kerja Tim.' },
    stage10: { title: 'Sahabat Kehormatan Kampung', statGains: { komunikasi: 4, kerjaTim: 4, finansial: 2 }, desc: 'Bonus puncak +4 Komunikasi, +4 Kerja Tim & +2 Finansial.' }
  },
  npc_coach_tegar: {
    stage5: { title: 'Murid Inti Coach Tegar', desc: 'Sesi privat GRATIS 1×/minggu + hemat 15% energi setiap latihan di Gym Kampung!' },
    stage7: { title: 'Stamina Atlet Muda', statGains: { kekuatan: 3, kerjaTim: 2 }, desc: 'Bonus permanen +3 Kekuatan & +2 Kerja Tim.' },
    stage10: { title: 'Fisik Baja Sejati', statGains: { kekuatan: 5, penampilan: 3, kerjaTim: 2 }, desc: 'Bonus puncak +5 Kekuatan, +3 Penampilan & +2 Kerja Tim.' }
  },
  npc_ustadz_farhan: {
    stage5: { title: 'Jamaah Istiqomah', desc: 'Doa Kelancaran Ilmu di Masjid Kampung mendapat +1 charge ekstra (4× Boost 2× Stat!).' },
    stage7: { title: 'Hati Qanaah & Lapang', statGains: { finansial: 3, kecerdasan: 2 }, desc: 'Bonus permanen +3 Finansial & +2 Kecerdasan.' },
    stage10: { title: 'Teladan Keseimbangan Hidup', statGains: { finansial: 4, kecerdasan: 3, komunikasi: 3 }, desc: 'Bonus puncak +4 Finansial, +3 Kecerdasan & +3 Komunikasi.' }
  },
  npc_bu_ratna: {
    stage5: { title: 'Penghuni Teladan Kos', desc: 'Diskon 5% biaya sewa bulanan Kos & Apartemen (naik jadi 10% di Tahap 7!).' },
    stage7: { title: 'Kepercayaan Penuh Ibu Kos', statGains: { finansial: 3, komunikasi: 2 }, desc: 'Diskon sewa hunian 10% permanen + bonus +3 Finansial & +2 Komunikasi!' },
    stage10: { title: 'Keluarga Besar Pusat Kota', statGains: { finansial: 5, komunikasi: 4 }, desc: 'Bonus puncak +5 Finansial & +4 Komunikasi.' }
  },
  npc_pak_hendra: {
    stage5: { title: 'Karyawan Rekomendasi HR', desc: 'Bonus insentif +10% setiap gaji shift kerja di PT Barox Jaya!' },
    stage7: { title: 'Mentoring Eksekutif Muda', statGains: { finansial: 3, komunikasi: 2 }, desc: 'Insentif kerja +15% + bonus permanen +3 Finansial & +2 Komunikasi!' },
    stage10: { title: 'Talenta Terbaik PT Barox Jaya', statGains: { finansial: 5, komunikasi: 3, kerjaTim: 3 }, desc: 'Bonus puncak +5 Finansial, +3 Komunikasi & +3 Kerja Tim.' }
  },
  npc_kak_nadia: {
    stage5: { title: 'Bimbingan Riset Senior', desc: '+1 Kecerdasan ekstra pada setiap sesi kuliah di Universitas Barox!' },
    stage7: { title: 'Asisten Riset Andalan', statGains: { kecerdasan: 3, komunikasi: 2 }, desc: 'Bonus permanen +3 Kecerdasan & +2 Komunikasi.' },
    stage10: { title: 'Rekan Akademik Sejati', statGains: { kecerdasan: 5, komunikasi: 3, finansial: 2 }, desc: 'Bonus puncak +5 Kecerdasan, +3 Komunikasi & +2 Finansial.' }
  },
  npc_prof_darmawan: {
    stage5: { title: 'Mahasiswa Bimbingan Emas', desc: '+1 Kecerdasan ekstra saat Praktikum Lab & Riset Perpustakaan Universitas Barox!' },
    stage7: { title: 'Kepercayaan Akademik Penuh', statGains: { kecerdasan: 3, finansial: 2 }, desc: 'Bonus permanen +3 Kecerdasan & +2 Finansial.' },
    stage10: { title: 'Cendekiawan Muda Barox', statGains: { kecerdasan: 5, komunikasi: 3, finansial: 2 }, desc: 'Bonus puncak +5 Kecerdasan, +3 Komunikasi & +2 Finansial.' }
  },
  npc_alya: {
    stage5: { title: 'Sahabat Inti UKM Barox', desc: 'Diskon 10% di Kantin & Koperasi Mahasiswa plus +1 Kerja Tim saat aktivitas UKM!' },
    stage7: { title: 'Duet Penggerak Kampus', statGains: { komunikasi: 3, kerjaTim: 2 }, desc: 'Diskon Kantin Kampus 15% + bonus permanen +3 Komunikasi & +2 Kerja Tim!' },
    stage10: { title: 'Bintang Universitas Barox', statGains: { komunikasi: 4, kerjaTim: 4, penampilan: 2 }, desc: 'Bonus puncak +4 Komunikasi, +4 Kerja Tim & +2 Penampilan.' }
  },
  npc_pak_slamet: {
    stage5: { title: 'Kartu Akses Prioritas Barox', desc: 'Hemat 10% ongkos jajan & bonus +2 Penampilan/Semangat pagi saat lewat gerbang kampus!' },
    stage7: { title: 'Anak Emas Pos Satpam', statGains: { kekuatan: 2, komunikasi: 3 }, desc: 'Bonus permanen +2 Kekuatan & +3 Komunikasi.' },
    stage10: { title: 'Sahabat Sejati Gerbang Barox', statGains: { kekuatan: 3, komunikasi: 4, kerjaTim: 3 }, desc: 'Bonus puncak +3 Kekuatan, +4 Komunikasi & +3 Kerja Tim.' }
  }
};

const SHOP_VENDOR_NPC_MAP = {
  kantin_sekolah: 'npc_sri',
  kantin: 'npc_sri',
  kantin_kampus: 'npc_alya',
  minimarket: 'npc_kasir_mini',
  toko_kosmetik: 'npc_mbak_maya',
  kosmetik: 'npc_mbak_maya',
  spbu: 'npc_bang_dodi',
  game_center_kafe: 'npc_operator_game',
  game_center: 'npc_operator_game',
  gamecenter: 'npc_operator_game'
};

export function getShopDiscountRate(affinityState, shopId) {
  const npcId = SHOP_VENDOR_NPC_MAP[shopId];
  if (!npcId) return { rate: 0, npcId: null, npcName: '', label: '' };
  const aff = getNpcAffinity(affinityState, npcId);
  const name = NPC_REGISTRY[npcId]?.name || 'Sahabat';
  if (aff.stage >= 7) {
    return { rate: 0.15, npcId, npcName: name, label: `Diskon Sahabat ${name} 15% (♥7)` };
  }
  if (aff.stage >= 5) {
    return { rate: 0.10, npcId, npcName: name, label: `Diskon Sahabat ${name} 10% (♥5)` };
  }
  return { rate: 0, npcId, npcName: name, label: '' };
}

export function getShopBonusEnergy(affinityState, shopId) {
  const npcId = SHOP_VENDOR_NPC_MAP[shopId];
  if (npcId !== 'npc_sri') return 0;
  const aff = getNpcAffinity(affinityState, 'npc_sri');
  return aff.stage >= 5 ? 5 : 0;
}

export function getHousingDiscountRate(affinityState) {
  const aff = getNpcAffinity(affinityState, 'npc_bu_ratna');
  if (aff.stage >= 7) return 0.10;
  if (aff.stage >= 5) return 0.05;
  return 0;
}

export function getWorkPayBonusRate(affinityState) {
  const aff = getNpcAffinity(affinityState, 'npc_pak_hendra');
  if (aff.stage >= 7) return 0.15;
  if (aff.stage >= 5) return 0.10;
  return 0;
}

export function getExtraBlessingCharges(affinityState) {
  const aff = getNpcAffinity(affinityState, 'npc_ustadz_farhan');
  return aff.stage >= 5 ? 1 : 0;
}

export function getHomeMealBonusEnergy(affinityState) {
  const ibu = getNpcAffinity(affinityState, 'npc_ibu');
  const ayah = getNpcAffinity(affinityState, 'npc_ayah');
  return (ibu.stage >= 5 || ayah.stage >= 5) ? 10 : 0;
}

export function getGymEnergyDiscount(affinityState) {
  const aff = getNpcAffinity(affinityState, 'npc_coach_tegar');
  return aff.stage >= 5 ? 0.15 : 0;
}

export function getCollegeBonusIntel(affinityState) {
  const aff = getNpcAffinity(affinityState, 'npc_kak_nadia');
  return aff.stage >= 5 ? 1 : 0;
}

export function getNpcPerkSummary(affinityState, npcId) {
  const cid = resolveCanonicalNpcId(npcId);
  const spec = FRIENDSHIP_PERKS[cid];
  if (!spec) return null;
  const stage = getNpcAffinity(affinityState, cid).stage;
  return {
    npcId: cid,
    stage,
    stage5: { ...spec.stage5, unlocked: stage >= 5 },
    stage7: { ...spec.stage7, unlocked: stage >= 7 },
    stage10: { ...spec.stage10, unlocked: stage >= 10 }
  };
}

export function getMilestoneRewardForStage(npcId, stage) {
  const cid = resolveCanonicalNpcId(npcId);
  const spec = FRIENDSHIP_PERKS[cid];
  if (!spec) return null;
  if (stage === 7 && spec.stage7) return { stage: 7, ...spec.stage7 };
  if (stage === 10 && spec.stage10) return { stage: 10, ...spec.stage10 };
  if (stage === 5 && spec.stage5) return { stage: 5, ...spec.stage5 };
  return null;
}

export function getActiveFriendshipPerks(affinityState) {
  const active = [];
  for (const npcId of Object.keys(FRIENDSHIP_PERKS)) {
    const info = getNpcPerkSummary(affinityState, npcId);
    if (!info || info.stage < 5) continue;
    const name = NPC_REGISTRY[npcId]?.name || npcId;
    if (info.stage5.unlocked) active.push({ npcId, npcName: name, stage: 5, title: info.stage5.title, desc: info.stage5.desc });
    if (info.stage7.unlocked) active.push({ npcId, npcName: name, stage: 7, title: info.stage7.title, desc: info.stage7.desc });
    if (info.stage10.unlocked) active.push({ npcId, npcName: name, stage: 10, title: info.stage10.title, desc: info.stage10.desc });
  }
  return active;
}

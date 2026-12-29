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
    location: 'Universitas · Pusat Kota',
    portrait: 'assets/portraits/portrait_kak_nadia.webp',
    favorites: ['coklat_batang', 'jus_kotak', 'susu_kotak', 'mie_cup'],
    favReply: 'Yeay! {item} penyelamat lembur riset kampus nih! Makasih banyak ya, kamu peka banget deh!',
    normalReply: 'Wah makasih ya buat {item}-nya! Semangat terus kuliah dan nabungnya!'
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
    npc_nadia: 'npc_kak_nadia'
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

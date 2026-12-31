/**
 * wardrobe.js — Player Wardrobe, Outfits & Contextual Auto-Outfit System (Life Journey v23.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Outfits (both Male & Female):
 *  1. casual          — Setelan Kasual Harian (always unlocked)
 *  2. seragam_sma     — Seragam Putih Abu-Abu SMA Negeri 1 (always unlocked · +2 Penampilan at School)
 *  3. almamater_barox — Jas Almamater Universitas Barox (unlocks Post-SMA · +3 Penampilan, +1 Kecerdasan at Campus)
 *  4. setelan_kantor  — Setelan Rapi Profesional (unlocks Post-SMA · +3 Penampilan, +1 Komunikasi at Office)
 *
 * Auto-Outfit Mode (enabled by default):
 *  Automatically switches to the matching outfit when entering School, Universitas Barox, or Office
 *  (and switches back to Casual at Home / Town / Gym / Game Center), awarding a balanced daily
 *  contextual appearance/impression stat bonus (max 1x per outfit context per calendar day)!
 */

import { getAbsoluteDayKey } from './clock.js';

export const OUTFIT_CATALOG = [
  {
    id: 'casual',
    name: 'Setelan Kasual Harian',
    shortName: 'Kasual',
    accent: '#4F779A',
    unlockStage: 'sma',
    contextMaps: [],
    bonusLabel: 'Nyaman untuk jalan santai, nongkrong & olahraga',
    dailyBonus: {},
    textureSuffix: 'casual',
    description: 'Jaket/kardigan santai favorit yang selalu nyaman dipakai keliling Kampung Halaman dan Pusat Kota.'
  },
  {
    id: 'seragam_sma',
    name: 'Seragam SMA Negeri 1',
    shortName: 'Seragam SMA',
    accent: '#3B6FD8',
    unlockStage: 'sma',
    contextMaps: ['school'],
    bonusLabel: '+2 Penampilan harian saat dipakai di SMA Negeri 1',
    dailyBonus: { penampilan: 2 },
    textureSuffix: 'sma',
    description: 'Seragam putih abu-abu rapi lengkap dengan dasi & badge SMA Negeri 1. Menunjukkan kesiapan belajar di kelas.'
  },
  {
    id: 'almamater_barox',
    name: 'Jas Almamater Universitas Barox',
    shortName: 'Almamater Barox',
    accent: '#1E4E8C',
    unlockStage: 'post_sma',
    contextMaps: ['distrik_kampus', 'kampus', 'kampus_perpus', 'kampus_kantin', 'kampus_fakultas', 'kampus_auditorium'],
    bonusLabel: '+3 Penampilan & +1 Kecerdasan harian di Universitas Barox',
    dailyBonus: { penampilan: 3, kecerdasan: 1 },
    textureSuffix: 'almamater',
    description: 'Jas almamater biru tua beremblem emas kebanggaan mahasiswa Universitas Barox. Menambah wibawa akademik!'
  },
  {
    id: 'setelan_kantor',
    name: 'Setelan Kerja Profesional',
    shortName: 'Setelan Kantor',
    accent: '#374151',
    unlockStage: 'post_sma',
    contextMaps: ['kantor'],
    bonusLabel: '+3 Penampilan & +1 Komunikasi harian di Gedung Perkantoran',
    dailyBonus: { penampilan: 3, komunikasi: 1 },
    textureSuffix: 'kantor',
    description: 'Kemeja rapi, blazer profesional, dan celana bahan yang memberi kesan pertama prima di hadapan Pak Hendra & klien.'
  }
];

export const OUTFIT_MAP = Object.fromEntries(OUTFIT_CATALOG.map(o => [o.id, o]));

export function createWardrobeState() {
  return {
    currentOutfit: 'casual',
    autoOutfit: true,
    unlockedOutfits: ['casual', 'seragam_sma'],
    lastBonusByContext: {} // { [outfitId]: absDayKey }
  };
}

export function normalizeWardrobe(raw, lifeStage = null) {
  const def = createWardrobeState();
  const isPostSma = (typeof lifeStage === 'string' ? lifeStage : lifeStage?.stage) === 'post_sma';
  const baseUnlocked = isPostSma
    ? ['casual', 'seragam_sma', 'almamater_barox', 'setelan_kantor']
    : ['casual', 'seragam_sma'];

  if (!raw || typeof raw !== 'object') {
    return { ...def, unlockedOutfits: baseUnlocked };
  }

  const mergedUnlocked = new Set([
    ...baseUnlocked,
    ...(Array.isArray(raw.unlockedOutfits) ? raw.unlockedOutfits.filter(id => Boolean(OUTFIT_MAP[id])) : [])
  ]);

  const validCurrent = (OUTFIT_MAP[raw.currentOutfit] && mergedUnlocked.has(raw.currentOutfit))
    ? raw.currentOutfit
    : 'casual';

  return {
    currentOutfit: validCurrent,
    autoOutfit: raw.autoOutfit !== false,
    unlockedOutfits: [...mergedUnlocked],
    lastBonusByContext: (raw.lastBonusByContext && typeof raw.lastBonusByContext === 'object')
      ? { ...raw.lastBonusByContext }
      : {}
  };
}

export function getOutfitById(outfitId) {
  return OUTFIT_MAP[outfitId] || OUTFIT_MAP.casual;
}

export function isOutfitUnlocked(wardrobe, outfitId, lifeStage = null) {
  const norm = normalizeWardrobe(wardrobe, lifeStage);
  return norm.unlockedOutfits.includes(outfitId);
}

/**
 * Determine the recommended contextual outfit for a given mapId & lifeStage.
 */
export function getRecommendedOutfitForMap(mapId, lifeStage = 'sma') {
  const stage = typeof lifeStage === 'string' ? lifeStage : (lifeStage?.stage || 'sma');
  if (mapId === 'school' && stage !== 'post_sma') return 'seragam_sma';
  if (stage === 'post_sma') {
    if (['distrik_kampus', 'kampus', 'kampus_perpus', 'kampus_kantin', 'kampus_fakultas', 'kampus_auditorium'].includes(mapId)) {
      return 'almamater_barox';
    }
    if (mapId === 'kantor') {
      return 'setelan_kantor';
    }
  }
  return 'casual';
}

/**
 * Equip a specific outfit manually from the Wardrobe Modal (at Home, Kos, or Apartemen).
 */
export function equipOutfit(wardrobe, outfitId, lifeStage = null) {
  const norm = normalizeWardrobe(wardrobe, lifeStage);
  if (!OUTFIT_MAP[outfitId]) {
    return { ok: false, wardrobe: norm, reason: 'Kostum tidak ditemukan.' };
  }
  if (!norm.unlockedOutfits.includes(outfitId)) {
    return { ok: false, wardrobe: norm, reason: 'Kostum ini terbuka setelah kamu lulus SMA!' };
  }
  return {
    ok: true,
    wardrobe: { ...norm, currentOutfit: outfitId },
    outfit: OUTFIT_MAP[outfitId]
  };
}

/**
 * Toggle Auto-Outfit switching on/off.
 */
export function setAutoOutfit(wardrobe, enabled, lifeStage = null) {
  const norm = normalizeWardrobe(wardrobe, lifeStage);
  return { ...norm, autoOutfit: Boolean(enabled) };
}

/**
 * Resolve player sprite texture key for a gender & outfitId (falls back cleanly if optional custom texture isn't loaded).
 */
export function getOutfitTextureKey(gender = 'm', outfitId = 'casual') {
  const g = (gender === 'f' || gender === 'female') ? 'f' : 'm';
  const def = getOutfitById(outfitId);
  return `char_player_${g}_${def.textureSuffix || 'casual'}`;
}

/**
 * Evaluate Auto-Outfit & Contextual Daily Appearance Bonus when entering a map!
 * Returns:
 *  - wardrobe: updated wardrobe state
 *  - changed: boolean (whether outfit switched automatically)
 *  - activeOutfit: outfit definition
 *  - bonusGranted: boolean
 *  - statGains: { penampilan?, kecerdasan?, komunikasi? }
 *  - message: friendly notice if switched and/or bonus awarded
 */
export function applyMapWardrobeContext(wardrobe, mapId, clock = {}, lifeStage = 'sma') {
  const norm = normalizeWardrobe(wardrobe, lifeStage);
  const absDay = getAbsoluteDayKey(clock);
  let nextOutfitId = norm.currentOutfit;
  let changed = false;

  if (norm.autoOutfit) {
    const rec = getRecommendedOutfitForMap(mapId, lifeStage);
    if (norm.unlockedOutfits.includes(rec) && rec !== norm.currentOutfit) {
      nextOutfitId = rec;
      changed = true;
    }
  }

  const activeOutfit = getOutfitById(nextOutfitId);
  const matchesMapContext = Array.isArray(activeOutfit.contextMaps) && activeOutfit.contextMaps.includes(mapId);
  const alreadyClaimedToday = norm.lastBonusByContext[nextOutfitId] === absDay;
  let bonusGranted = false;
  let statGains = {};
  const nextBonusLog = { ...norm.lastBonusByContext };

  if (matchesMapContext && !alreadyClaimedToday && activeOutfit.dailyBonus && Object.keys(activeOutfit.dailyBonus).length > 0) {
    bonusGranted = true;
    statGains = { ...activeOutfit.dailyBonus };
    nextBonusLog[nextOutfitId] = absDay;
  }

  const nextWardrobe = {
    ...norm,
    currentOutfit: nextOutfitId,
    lastBonusByContext: nextBonusLog
  };

  let message = '';
  if (bonusGranted) {
    const gainTxt = Object.entries(statGains).map(([k, v]) => `+${v} ${k === 'penampilan' ? 'Penampilan' : (k === 'kecerdasan' ? 'Kecerdasan' : 'Komunikasi')}`).join(', ');
    message = changed
      ? `Auto-Outfit: Memakai ${activeOutfit.name} (${gainTxt}!)`
      : `Kesan prima dengan ${activeOutfit.name}! (${gainTxt})`;
  } else if (changed && nextOutfitId !== 'casual') {
    message = `Auto-Outfit: Berganti ke ${activeOutfit.name}.`;
  }

  return {
    wardrobe: nextWardrobe,
    changed,
    activeOutfit,
    bonusGranted,
    statGains,
    message
  };
}

/**
 * characterStats.js — Character Skill & Attribute System for Life Journey v7.
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * 6 Core Attributes (0 - 100):
 *  - kekuatan    : Kebugaran & kekuatan fisik (Gym, olahraga)
 *  - kecerdasan  : Kepintaran & akademik (Sekolah, Perpustakaan > Belajar rumah, Game strategi)
 *  - komunikasi  : Kemampuan berbicara & sosial (Sekolah, Game Center, Ngobrol NPC)
 *  - kerjaTim    : Kolaborasi & kerja sama (Game Center co-op, Sekolah kelompok)
 *  - penampilan  : Perawatan diri & karisma (Toko Kosmetik, rapi di rumah)
 *  - finansial   : Literasi & disiplin keuangan (Anggaran, Menabung, Keputusan bijak)
 */

export const STAT_DEFINITIONS = [
  {
    id: 'kekuatan',
    label: 'Kekuatan',
    shortLabel: 'Kebugaran',
    icon: '💪',
    color: '#E06C53',
    description: 'Stamina & kebugaran tubuh. Dilatih paling efektif di Gym Kampung.'
  },
  {
    id: 'kecerdasan',
    label: 'Kecerdasan',
    shortLabel: 'Kepintaran',
    icon: '🧠',
    color: '#5B9BD5',
    description: 'Kemampuan berpikir & akademik. Tertinggi di Sekolah & Perpustakaan, juga bisa di rumah.'
  },
  {
    id: 'komunikasi',
    label: 'Komunikasi',
    shortLabel: 'Komunikasi',
    icon: '🗣️',
    color: '#E5B24A',
    description: 'Keterampilan berbicara & berinteraksi. Meningkat di Sekolah, Game Center, dan ngobrol NPC.'
  },
  {
    id: 'kerjaTim',
    label: 'Kerja Tim',
    shortLabel: 'Kerja Tim',
    icon: '🤝',
    color: '#6BBF73',
    description: 'Kemampuan berkolaborasi. Meningkat pesat di Game Center (co-op) dan kegiatan Sekolah.'
  },
  {
    id: 'penampilan',
    label: 'Penampilan',
    shortLabel: 'Karisma',
    icon: '✨',
    color: '#D67BB5',
    description: 'Kerapian, perawatan diri & kesan pertama. Meningkat di Toko Kosmetik dan perawatan rutin.'
  },
  {
    id: 'finansial',
    label: 'Finansial',
    shortLabel: 'Keuangan',
    icon: '💰',
    color: '#52C4B0',
    description: 'Kecakapan mengatur uang. Meningkat dari menabung, menyusun anggaran, dan keputusan bijak.'
  }
];

export const STAT_MAP = Object.fromEntries(STAT_DEFINITIONS.map(s => [s.id, s]));

export const HOBBY_PRESETS = [
  { id: 'olahraga',   label: 'Olahraga & Lari Pagi',     bonusStat: 'kekuatan',   bonusVal: 6, desc: '+6 Kekuatan awal' },
  { id: 'membaca',    label: 'Membaca & Belajar',        bonusStat: 'kecerdasan', bonusVal: 6, desc: '+6 Kecerdasan awal' },
  { id: 'organisasi', label: 'Organisasi & OSIS',        bonusStat: 'komunikasi', bonusVal: 6, desc: '+6 Komunikasi awal' },
  { id: 'esports',    label: 'Tim Game & Kolaborasi',    bonusStat: 'kerjaTim',   bonusVal: 6, desc: '+6 Kerja Tim awal' },
  { id: 'perawatan',  label: 'Gaya & Perawatan Diri',    bonusStat: 'penampilan', bonusVal: 6, desc: '+6 Penampilan awal' },
  { id: 'wirausaha',  label: 'Menabung & Catat Keuangan',bonusStat: 'finansial',  bonusVal: 6, desc: '+6 Finansial awal' }
];

/**
 * Multi-stat gains per activity.
 * Notice: Perpustakaan (+5 kecerdasan) > Belajar Mandiri di Rumah (+2 kecerdasan),
 * Sekolah boosts Kecerdasan + Komunikasi + Kerja Tim,
 * Game Center boosts Kerja Tim + Komunikasi + Kecerdasan!
 */
export const ACTIVITY_STAT_GAINS = {
  // Sekolah (multi-stat)
  ikut_pelajaran:     { kecerdasan: 6, komunikasi: 3, kerjaTim: 3 },
  pelajaran_sekolah:  { kecerdasan: 6, komunikasi: 3, kerjaTim: 3 },
  baca_perpustakaan:  { kecerdasan: 5 },
  baca_buku:          { kecerdasan: 5 },
  baca_perpus:        { kecerdasan: 5 },
  // Rumah (belajar di rumah lebih rendah dari sekolah/perpustakaan)
  belajar_mandiri:    { kecerdasan: 2 },
  nonton_tv:          { finansial: 2 },
  ganti_baju:         { penampilan: 1 },
  mandi:              { penampilan: 1, kekuatan: 1 },
  // Gym Kampung
  gym_kardio:         { kekuatan: 4 },
  gym_beban:          { kekuatan: 6 },
  gym_coach:          { kekuatan: 7, kerjaTim: 2 },
  // Toko Kosmetik
  perawatan_kosmetik: { penampilan: 5 },
  pakai_skincare:     { penampilan: 3 },
  konsultasi_skincare:{ penampilan: 3 },
  tester_skincare:    { penampilan: 2 },
  // Game Center (multi-stat: kerja tim + komunikasi + kecerdasan)
  main_game:          { kerjaTim: 5, komunikasi: 4, kecerdasan: 2 },
  claw_machine:       { kerjaTim: 1, komunikasi: 1 },
  nonton_turnamen:    { kerjaTim: 2, komunikasi: 1 },
  nongkrong_kafe:     { komunikasi: 3, kerjaTim: 2 },
  nonton_mini:        { komunikasi: 1 },
  // Minimarket & SPBU
  fotokopi:           { kecerdasan: 1 },
  isi_angin:          { finansial: 1 },
  pompa_angin_ban:    { finansial: 1 },
  // Interaksi & Finansial
  ngobrol_npc:        { komunikasi: 2 },
  setor_tabungan:     { finansial: 2 },
  susun_anggaran:     { finansial: 3 },
  keputusan_bijak:    { finansial: 3 },
  doa_ketenangan:     { finansial: 2 },
  // Post-SMA: Kuliah & Bekerja (stat tetap berkembang!)
  kuliah_kelas:       { kecerdasan: 5, komunikasi: 2, kerjaTim: 2 },
  praktikum_lab:      { kecerdasan: 6, kerjaTim: 3 },
  riset_perpus:       { kecerdasan: 5, finansial: 2 },
  nongkrong_mahasiswa:{ komunikasi: 3, kerjaTim: 2 },
  kerja_operasional:  { kekuatan: 3, kerjaTim: 3, finansial: 1 },
  kerja_marketing:    { komunikasi: 4, penampilan: 3, kerjaTim: 2 },
  kerja_analis:       { kecerdasan: 4, finansial: 4 },
  kerja_trainer:      { kekuatan: 5, komunikasi: 3 },
  sambilan_barista:   { komunikasi: 3, kerjaTim: 2 },
  sambilan_asisten:   { kecerdasan: 3, komunikasi: 2 },
  sambilan_kru_event: { kerjaTim: 4, komunikasi: 2 },
  sambilan_gym:       { kekuatan: 4, komunikasi: 1 }
};

export function clampStat(val) {
  return Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
}

/** Create initial character stats (base 15 each + optional hobby preset bonus). */
export function createCharacterStats(hobbyId = null) {
  const stats = {
    kekuatan: 15,
    kecerdasan: 15,
    komunikasi: 15,
    kerjaTim: 15,
    penampilan: 15,
    finansial: 15
  };

  if (hobbyId) {
    const preset = HOBBY_PRESETS.find(h => h.id === hobbyId);
    if (preset && preset.bonusStat in stats) {
      stats[preset.bonusStat] = clampStat(stats[preset.bonusStat] + preset.bonusVal);
    }
  }
  return stats;
}

/** Normalize partial/legacy stats object into full 6-stat structure. */
export function normalizeStats(raw) {
  const base = createCharacterStats();
  if (!raw || typeof raw !== 'object') return base;
  for (const key of Object.keys(base)) {
    if (typeof raw[key] === 'number' && Number.isFinite(raw[key])) {
      base[key] = clampStat(raw[key]);
    }
  }
  return base;
}

/** Return rank grade (F, D, C, B, A, S) and accent color for a stat value (0-100). */
export function getStatRank(val) {
  const v = clampStat(val);
  if (v >= 85) return { rank: 'S', label: 'Luar Biasa', color: '#FFD700' };
  if (v >= 70) return { rank: 'A', label: 'Unggul',     color: '#52C4B0' };
  if (v >= 50) return { rank: 'B', label: 'Baik',       color: '#6BBF73' };
  if (v >= 35) return { rank: 'C', label: 'Cukup',      color: '#5B9BD5' };
  if (v >= 20) return { rank: 'D', label: 'Dasar',      color: '#E5B24A' };
  return              { rank: 'F', label: 'Pemula',     color: '#B8A88A' };
}

/** Compute average overall stat score (0-100). */
export function getAverageStat(stats) {
  const s = normalizeStats(stats);
  const vals = Object.values(s);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

/**
 * Compute effective max energy from Kekuatan stat and active housing bonus.
 * Every 10 points of Kekuatan above 20 gives +2 max energy (up to +16),
 * plus Apartemen Studio gives +15 max energy.
 */
export function getEffectiveMaxEnergy(stats, housingId = 'rumah_ortu') {
  const s = normalizeStats(stats);
  const strBonus = Math.max(0, Math.floor((s.kekuatan - 20) / 10) * 2);
  const housingBonus = housingId === 'rumah_impian' ? 20 : (housingId === 'apartemen_studio' ? 15 : (housingId === 'kos_eksklusif' ? 5 : 0));
  return 100 + Math.min(20, strBonus) + housingBonus;
}

/**
 * Apply stat gains with optional Masjid 2x blessing and Housing multiplier.
 * Consumes 1 charge of `blessingState.statBoostCharges` if active and gains are non-empty.
 *
 * @param {object} currentStats
 * @param {object} baseGains - e.g. { kekuatan: 6 }
 * @param {object} [blessingState] - { statBoostCharges: number, ... }
 * @param {number} [housingBonusRate=0] - e.g. 0.10 for +10%, 0.15 for +15%
 * @returns {{ stats: object, appliedGains: object, boostedByMasjid: boolean, blessingState: object|null }}
 */
export function applyStatGain(currentStats, baseGains, blessingState = null, housingBonusRate = 0) {
  const stats = normalizeStats(currentStats);
  if (!baseGains || typeof baseGains !== 'object') {
    return { stats, appliedGains: {}, boostedByMasjid: false, blessingState };
  }

  const positiveEntries = Object.entries(baseGains).filter(([k, v]) => (k in stats) && Number(v) > 0);
  if (positiveEntries.length === 0) {
    return { stats, appliedGains: {}, boostedByMasjid: false, blessingState };
  }

  const hasMasjidBoost = Boolean(blessingState && blessingState.statBoostCharges > 0);
  const masjidMult = hasMasjidBoost ? 2 : 1;
  const housingMult = 1 + Math.max(0, Number(housingBonusRate) || 0);

  const nextStats = { ...stats };
  const appliedGains = {};

  for (const [key, rawVal] of positiveEntries) {
    const rawScaled = rawVal * masjidMult * housingMult;
    // Use Math.ceil when housing bonus is active so +10%/+15% perks always grant at least +1 bonus on small stats!
    const computed = Math.max(1, housingMult > 1 ? Math.ceil(rawScaled - 1e-9) : Math.round(rawScaled));
    const prev = nextStats[key];
    nextStats[key] = clampStat(prev + computed);
    const actualDelta = nextStats[key] - prev;
    if (actualDelta > 0) {
      appliedGains[key] = actualDelta;
    }
  }

  const nextBlessing = blessingState
    ? {
        ...blessingState,
        statBoostCharges: hasMasjidBoost
          ? Math.max(0, blessingState.statBoostCharges - 1)
          : (blessingState.statBoostCharges || 0)
      }
    : null;

  return {
    stats: nextStats,
    appliedGains,
    boostedByMasjid: hasMasjidBoost,
    blessingState: nextBlessing
  };
}

/**
 * Format appliedGains object into concise Indonesian display tokens.
 * Example: ["+12 💪 Kekuatan", "+4 🤝 Kerja Tim"]
 */
export function formatStatGainTokens(appliedGains) {
  if (!appliedGains) return [];
  return Object.entries(appliedGains)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => {
      const def = STAT_MAP[k];
      return def ? `+${v} ${def.icon} ${def.label}` : `+${v} ${k}`;
    });
}

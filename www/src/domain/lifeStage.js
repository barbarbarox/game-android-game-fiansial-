/**
 * lifeStage.js — Life Stage, Age Progression & Post-SMA Access Gate (Life Journey v7).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Stages:
 *  - 'sma'       : Umur 17 Tahun — Siswa Kelas 12 SMA (akses peta Distrik Pasca-SMA terbuka
 *                  untuk dilihat jalannya, tetapi gedung tertentu terkunci sampai lulus SMA!)
 *  - 'post_sma'  : Umur 18+ Tahun — Lulus SMA; bisa Kuliah (+ Kerja Sambilan) atau Bekerja
 *                  Penuh Waktu menggunakan stat hasil SMA, serta wajib menyewa Kos/Apartemen!
 */

export const INITIAL_AGE = 17;

export const POST_SMA_GATED_MAPS = new Set([
  'kampus',
  'kantor',
  'hunian_kos',
  'apartemen'
]);

export const POST_SMA_GATE_MESSAGE = 'Tempat ini bisa diakses jika kamu sudah selesai SMA.';

export function createLifeStageState() {
  return {
    stage: 'sma',          // 'sma' | 'post_sma'
    age: INITIAL_AGE,
    graduatedDay: null,
    graduatedMonth: null,
    pathway: null,         // null | 'kuliah' | 'kerja'
    graduationExamReady: false,
    smaSummarySnapshot: null
  };
}

export function normalizeLifeStage(raw, clock = null) {
  const def = createLifeStageState();
  if (!raw || typeof raw !== 'object') {
    const year = Math.max(1, clock?.year || 1);
    return { ...def, age: INITIAL_AGE + (year - 1) };
  }
  const year = Math.max(1, clock?.year || 1);
  const minAge = raw.stage === 'post_sma' ? Math.max(18, INITIAL_AGE + (year - 1)) : INITIAL_AGE + (year - 1);
  return {
    stage: raw.stage === 'post_sma' ? 'post_sma' : 'sma',
    age: Math.max(minAge, Math.round(raw.age ?? minAge)),
    graduatedDay: raw.graduatedDay ?? null,
    graduatedMonth: raw.graduatedMonth ?? null,
    pathway: raw.pathway || null,
    graduationExamReady: Boolean(raw.graduationExamReady),
    smaSummarySnapshot: raw.smaSummarySnapshot || null
  };
}

export function getLifeStageLabel(lifeStage, careerState = null) {
  const ls = normalizeLifeStage(lifeStage);
  if (ls.stage === 'sma') {
    return 'Siswa Kelas 12 SMA';
  }
  if (ls.pathway === 'kuliah') {
    return careerState?.partTimeJobId ? 'Mahasiswa & Pekerja Sambilan' : 'Mahasiswa Universitas Harmoni';
  }
  if (ls.pathway === 'kerja') {
    return careerState?.jobTitle ? `Bekerja — ${careerState.jobTitle}` : 'Pekerja Muda (Pasca-SMA)';
  }
  return 'Lulusan SMA (Siap Memilih Jalur)';
}

/**
 * Check whether the player is allowed to enter a building/map based on life stage.
 * Post-SMA buildings can be seen & approached on the town map, but blocked while still in SMA!
 */
export function canAccessLocation(state, mapId) {
  if (!POST_SMA_GATED_MAPS.has(mapId)) {
    return { allowed: true, reason: null };
  }
  const stage = state?.lifeStage?.stage || 'sma';
  if (stage !== 'post_sma') {
    return {
      allowed: false,
      reason: POST_SMA_GATE_MESSAGE
    };
  }
  return { allowed: true, reason: null };
}

/**
 * Check if player can take the SMA Graduation Exam / transition to Post-SMA.
 * Naturally unlocks automatically at Month 2 Day 1 (or manually at School once
 * player reaches Day 5+ OR average stat >= 22 so gameplay pacing feels rewarding!).
 */
export function checkGraduationEligibility(state) {
  const ls = normalizeLifeStage(state?.lifeStage, state?.clock);
  if (ls.stage === 'post_sma') {
    return { eligible: false, alreadyGraduated: true, reason: 'Kamu sudah lulus SMA.' };
  }

  const clock = state?.clock || {};
  const totalDays = clock.totalDays ?? ((clock.day || 1) - 1);
  const month = clock.month || 1;
  const stats = state?.stats || {};
  const vals = Object.values(stats).filter(v => typeof v === 'number');
  const avgStat = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 15;

  if (month >= 2 || totalDays >= 3 || avgStat >= 20) {
    return {
      eligible: true,
      alreadyGraduated: false,
      reason: 'Kamu sudah siap mengikuti Ujian Kelulusan SMA dan melangkah ke Tahap Pasca-SMA!'
    };
  }

  return {
    eligible: false,
    alreadyGraduated: false,
    reason: 'Latih kemampuanmu dulu atau jalani minimal 3 hari masa SMA untuk mengikuti Ujian Kelulusan.'
  };
}

/**
 * Graduate player from SMA into Post-SMA stage (age -> 18+).
 */
export function graduateToPostSMA(lifeStage, stats, clock = {}) {
  const cur = normalizeLifeStage(lifeStage, clock);
  return {
    ...cur,
    stage: 'post_sma',
    age: Math.max(18, cur.age + 1),
    graduatedDay: clock.day || 1,
    graduatedMonth: clock.month || 1,
    graduationExamReady: false,
    smaSummarySnapshot: { ...(stats || {}) }
  };
}

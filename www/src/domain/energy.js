/**
 * energy.js — Player energy domain logic for Life Journey (v7).
 * Supports dynamic max energy (from Kekuatan stat & Apartemen housing)
 * plus activity energy drains for SMA & Post-SMA activities.
 */

export const DEFAULT_ENERGY_CONFIG = {
  max: 100,
  start: 100,
  passiveDrainPerGameHour: 1.5,
  warnBelowPercent: 50,
  warnRearmAbovePercent: 60,
  warnText: 'Energi kamu di bawah 50%, silakan makan untuk menambahnya.',
  criticalAtPercent: 25,
  veryLowAtPercent: 10,
  veryLowSpeedMultiplier: 0.85,
  confirmIfProjectedBelowPercent: 10,
  walkDrainPerMovingSecond: 0.03,
  sleepRecoveryPerHour: 10,
  restRecoveryPerHour: 5,
  activityCosts: {
    ikut_pelajaran: {
      totalPercent: 20,
      sessions: {
        sesi1: { hours: 3 },
        sesi2: { hours: 4 }
      }
    },
    pelajaran_sekolah: { totalPercent: 20 },
    main_game: { percentPerHour: 20 },
    belajar_mandiri: { percentPerHour: 8 },
    baca_perpustakaan: { percentPerHour: 3 },
    baca_buku: { percentPerHour: 3 },
    nongkrong_kafe: { percentPerHour: 4 },
    nonton_mini: { percentPerHour: 2 },
    nonton_tv: { percentPerHour: 1 },
    tv: { percentPerHour: 1 },
    mandi: { flatPercent: 1 },
    // v7 new activities
    gym_kardio: { percentPerHour: 16 },
    gym_beban: { percentPerHour: 22 },
    gym_coach: { percentPerHour: 24 },
    perawatan_kosmetik: { flatPercent: 4 },
    kuliah_kelas: { percentPerHour: 10 },
    praktikum_lab: { percentPerHour: 11 },
    riset_perpus: { percentPerHour: 6 },
    nongkrong_mahasiswa: { percentPerHour: 3 },
    kerja_penuh: { percentPerHour: 9 },
    kerja_sambilan: { percentPerHour: 12 },
    doa_masjid: { flatPercent: 0 }
  },
  heavyActivities: [
    'belajar_mandiri',
    'ikut_pelajaran',
    'pelajaran_sekolah',
    'main_game',
    'gym_beban',
    'gym_coach',
    'kerja_penuh',
    'kerja_sambilan'
  ],
  exhausted: {
    wakeHour: 10,
    wakeEnergyPercent: 50,
    attendanceMissedIncrement: 1,
    message: 'Kamu bangun kesiangan karena kelelahan.'
  },
  makan_rumah: {
    energy: 40,
    minutes: 20,
    cost: 0
  }
};

export function createEnergyState(config = DEFAULT_ENERGY_CONFIG) {
  return {
    current: config.start ?? 100,
    max: config.max ?? 100,
    exhaustionCount: 0,
    warn50Triggered: false,
    warn25Triggered: false
  };
}

export function clampEnergy(val, max = 100) {
  return Math.max(0, Math.min(max, Math.round(val)));
}

export function changeEnergy(energyState, delta, config = DEFAULT_ENERGY_CONFIG) {
  const current = energyState.current ?? 100;
  const max = energyState.max ?? config.max ?? 100;
  const next = clampEnergy(current + delta, max);
  const pct = max > 0 ? Math.round((next / max) * 100) : 0;
  const wasExhausted = current === 0;
  const nowExhausted = next === 0;
  const exhaustionCount = (nowExhausted && !wasExhausted)
    ? (energyState.exhaustionCount || 0) + 1
    : (energyState.exhaustionCount || 0);

  let warn50Triggered = energyState.warn50Triggered || false;
  let warn25Triggered = energyState.warn25Triggered || false;

  let showWarn50 = false;
  let showWarn25 = false;

  if (pct < 50 && !warn50Triggered && next > 0) {
    showWarn50 = true;
    warn50Triggered = true;
  }
  if (pct >= 60) {
    warn50Triggered = false;
  }

  if (pct <= 25 && !warn25Triggered && next > 0) {
    showWarn25 = true;
    warn25Triggered = true;
  }
  if (pct > 30) {
    warn25Triggered = false;
  }

  return {
    state: {
      current: next,
      max,
      exhaustionCount,
      warn50Triggered,
      warn25Triggered
    },
    wasExhausted,
    nowExhausted,
    showWarn50,
    showWarn25
  };
}

export function calculateActivityDrain(activityId, minutes, config = DEFAULT_ENERGY_CONFIG) {
  if (activityId === 'ikut_pelajaran' || activityId === 'pelajaran_sekolah') {
    if (minutes <= 180) return Math.round((minutes * 20) / 420);
    if (minutes <= 240) return Math.round((minutes * 20) / 420);
    return Math.min(20, Math.round((minutes * 20) / 420));
  }
  if (activityId === 'main_game') return Math.round((20 * minutes) / 60);
  if (activityId === 'belajar_mandiri') return Math.round((8 * minutes) / 60);
  if (activityId === 'baca_perpustakaan' || activityId === 'baca_buku') return Math.round((3 * minutes) / 60);
  if (activityId === 'nongkrong_kafe') return Math.round((4 * minutes) / 60);
  if (activityId === 'nonton_mini') return Math.round((2 * minutes) / 60);
  if (activityId === 'nonton_tv' || activityId === 'tv') return Math.round((1 * minutes) / 60);
  if (activityId === 'mandi') return 1;
  // v7 activities
  if (activityId === 'gym_kardio') return Math.round((16 * minutes) / 60);
  if (activityId === 'gym_beban') return Math.round((22 * minutes) / 60);
  if (activityId === 'gym_coach') return Math.round((24 * minutes) / 60);
  if (activityId === 'perawatan_kosmetik') return 4;
  if (activityId === 'kuliah_kelas') return Math.round((10 * minutes) / 60);
  if (activityId === 'praktikum_lab') return Math.round((11 * minutes) / 60);
  if (activityId === 'riset_perpus') return Math.round((6 * minutes) / 60);
  if (activityId === 'nongkrong_mahasiswa') return Math.round((3 * minutes) / 60);
  if (activityId === 'kerja_penuh') return Math.round((9 * minutes) / 60);
  if (activityId === 'kerja_sambilan') return Math.round((12 * minutes) / 60);
  if (activityId === 'doa_masjid') return 0;

  const rates = config.activityEnergyCostPerHour || {};
  const costPerHour = rates[activityId] || 0;
  return Math.round((costPerHour * minutes) / 60);
}

export function canPerformActivity(energyState, activityId, minutes, config = DEFAULT_ENERGY_CONFIG) {
  const current = energyState?.current ?? 100;
  const cost = calculateActivityDrain(activityId, minutes, config);

  if (cost > 0 && current <= 0) {
    return {
      canPerform: false,
      cost,
      projected: 0,
      confirmRequired: false,
      confirmMessage: null,
      reason: 'Kamu terlalu lelah (Energi 0%). Beristirahatlah, makan, atau tidur terlebih dahulu!'
    };
  }

  const projected = current - cost;
  const confirmRequired = cost > 0 && projected < 10;

  return {
    canPerform: true,
    cost,
    projected,
    confirmRequired,
    confirmMessage: confirmRequired ? 'Energi tidak cukup, kamu bisa pingsan. Lanjutkan?' : null,
    reason: null
  };
}

export function getEnergyStatus(current, max = 100) {
  const percent = max > 0 ? Math.round((current / max) * 100) : 0;
  return {
    percent,
    isWarning: percent < 50 && percent > 25,
    isCritical: percent <= 25 && percent > 0,
    isExhausted: percent === 0,
    color: percent <= 25 ? '#C0654A' : '#6F9262'
  };
}

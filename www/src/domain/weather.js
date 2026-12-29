/**
 * weather.js — Dynamic Indonesian Tropical Weather & Forecast System (Life Journey v15.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * 4 atmospheric states:
 *  - cerah       : Sunny tropical morning/day
 *  - berawan     : Cool overcast breeze
 *  - gerimis     : Gentle drizzle (cozy indoor focus bonus!)
 *  - hujan_deras : Tropical downpour (cozy indoor study/prayer bonus + careful riding outdoors!)
 *
 * Calendar alignment:
 *  Game months 1..3 (Juli–Sep) & 10..12 (Apr–Jun) = Kemarau (mostly sunny/cloudy)
 *  Game months 4..9 (Okt–Mar) = Musim Hujan (higher drizzle & downpour chance)
 *  Day 1 Month 1 Year 1 is ALWAYS 'cerah' so Prolog morning feels bright & consistent!
 */

import { getAbsoluteDayKey, getDaysInMonth } from './clock.js';

export const WEATHER_TYPES = {
  cerah: {
    id: 'cerah',
    label: 'Cerah',
    shortLabel: 'Cerah',
    icon: 'sun',
    isRainy: false,
    rainIntensity: 0,
    overcastAlpha: 0,
    tip: 'Cuaca cerah bersahabat untuk jalan-jalan, olahraga, dan keliling kampung.'
  },
  berawan: {
    id: 'berawan',
    label: 'Berawan Sejuk',
    shortLabel: 'Berawan',
    icon: 'cloud',
    isRainy: false,
    rainIntensity: 0,
    overcastAlpha: 0.08,
    tip: 'Langit teduh berawan — enak banget buat jalan kaki tanpa kepanasan.'
  },
  gerimis: {
    id: 'gerimis',
    label: 'Hujan Gerimis',
    shortLabel: 'Gerimis',
    icon: 'rain',
    isRainy: true,
    rainIntensity: 0.48,
    overcastAlpha: 0.16,
    tip: 'Gerimis syahdu di luar! Belajar di dalam ruangan & berdoa di Masjid makin fokus (+1 bonus stat).'
  },
  hujan_deras: {
    id: 'hujan_deras',
    label: 'Hujan Deras',
    shortLabel: 'Hujan',
    icon: 'rain',
    isRainy: true,
    rainIntensity: 1.0,
    overcastAlpha: 0.24,
    tip: 'Hujan deras mengguyur jalanan! Cocok belajar/baca buku di dalam ruangan (+1 bonus fokus) atau naik Ojek Online.'
  }
};

function hashDay(absDay, seed = 77) {
  let x = ((absDay * 2654435761) ^ ((seed || 77) * 2246822519)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0x5bd1e995) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x % 10000) / 10000;
}

/**
 * Determine weather deterministically for a given calendar clock.
 * @param {object} clock - { day, month, year }
 * @param {number} [seed=77]
 */
export function getWeatherForDate(clock = {}, seed = 77) {
  const day = Math.max(1, clock?.day || 1);
  const month = Math.max(1, clock?.month || 1);
  const year = Math.max(1, clock?.year || 1);

  // Day 1 of Tahun 1 is always bright & sunny for the opening Prolog
  if (year === 1 && month === 1 && day === 1) {
    return WEATHER_TYPES.cerah;
  }

  const absDay = getAbsoluteDayKey({ day, month, year });
  const r = hashDay(absDay, seed);
  // Indonesian wet season: Okt (month 4) through Mar (month 9)
  const isWetSeason = month >= 4 && month <= 9;

  if (isWetSeason) {
    if (r < 0.30) return WEATHER_TYPES.cerah;
    if (r < 0.54) return WEATHER_TYPES.berawan;
    if (r < 0.80) return WEATHER_TYPES.gerimis;
    return WEATHER_TYPES.hujan_deras;
  }

  // Dry season: mostly sunny & cloudy, occasional refreshing tropical rain
  if (r < 0.56) return WEATHER_TYPES.cerah;
  if (r < 0.80) return WEATHER_TYPES.berawan;
  if (r < 0.93) return WEATHER_TYPES.gerimis;
  return WEATHER_TYPES.hujan_deras;
}

/**
 * Peek tomorrow's weather forecast for Smartphone home widget.
 */
export function getTomorrowForecast(clock = {}, seed = 77) {
  let day = (clock?.day || 1) + 1;
  let month = clock?.month || 1;
  let year = clock?.year || 1;
  const maxDays = getDaysInMonth(month);
  if (day > maxDays) {
    day = 1;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return getWeatherForDate({ day, month, year }, seed);
}

const COZY_STUDY_ACTS = new Set([
  'pelajaran_sekolah', 'ikut_pelajaran', 'baca_buku', 'baca_perpus',
  'baca_perpustakaan', 'belajar_mandiri', 'kuliah_kelas', 'kuliah_sesi'
]);

/**
 * Compute subtle immersive gameplay bonus during rainy weather.
 */
export function getWeatherActivityBonus(weatherId, activityId = '') {
  const w = WEATHER_TYPES[weatherId] || WEATHER_TYPES.cerah;
  if (!w.isRainy) return { extraGains: null, reason: null };

  if (COZY_STUDY_ACTS.has(activityId)) {
    return {
      extraGains: { kecerdasan: 1 },
      reason: 'Suasana hujan bikin fokus belajar makin tenang (+1 Kecerdasan)'
    };
  }
  if (activityId === 'doa_masjid' || activityId === 'doa_ketenangan') {
    return {
      extraGains: { finansial: 1 },
      reason: 'Teduh di serambi masjid saat hujan (+1 Finansial)'
    };
  }
  return { extraGains: null, reason: null };
}

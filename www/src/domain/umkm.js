/**
 * umkm.js — Taman Danau UMKM Booths & Self-Managed Micro Business (Life Journey v25.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

import { getAbsoluteDayKey } from './clock.js';

export const UMKM_RENT_FEE = 250000;
export const UMKM_DEFAULT_CAPITAL = 75000;

export const UMKM_BOOTH_TYPES = [
  {
    id: 'kopi',
    name: 'Booth Kopi Danau',
    icon: '☕',
    baseCapital: 60000,
    baseRevenue: 115000,
    desc: 'Es kopi gula aren & robusta seduh manual di tepi Danau Harmoni.',
    menu: [
      { id: 'kopi_aren', label: 'Es Kopi Gula Aren', price: 12000, energy: 18, statGains: { komunikasi: 1 }, desc: 'Segar & bikin melek sore (+18 Energi).' },
      { id: 'kopi_tubruk', label: 'Kopi Robusta Tubruk', price: 8000, energy: 12, statGains: { kecerdasan: 1 }, desc: 'Kopi hitam khas daerah (+12 Energi).' },
      { id: 'matcha_danau', label: 'Matcha Latte Dingin', price: 15000, energy: 22, statGains: { penampilan: 1 }, desc: 'Favorit anak muda tepi danau (+22 Energi).' }
    ]
  },
  {
    id: 'kuliner',
    name: 'Booth Kuliner Lokal',
    icon: '🍢',
    baseCapital: 75000,
    baseRevenue: 140000,
    desc: 'Jajanan kaki lima kreatif: dimsum, tahu walik, dan roti bakar.',
    menu: [
      { id: 'dimsum_lokal', label: 'Dimsum Ayam Hangat', price: 15000, energy: 30, statGains: {}, desc: 'Isi 4 potong hangat + saus pedas (+30 Energi).' },
      { id: 'tahu_walik', label: 'Tahu Walik Krispi', price: 10000, energy: 20, statGains: {}, desc: 'Gurih renyah pas buat ngemil (+20 Energi).' },
      { id: 'roti_bakar_danau', label: 'Roti Bakar Coklat Keju', price: 14000, energy: 28, statGains: { kerjaTim: 1 }, desc: 'Enak dimakan bareng teman (+28 Energi).' }
    ]
  },
  {
    id: 'kriya',
    name: 'Booth Kriya & Suvenir',
    icon: '🎨',
    baseCapital: 90000,
    baseRevenue: 165000,
    desc: 'Kerajinan tangan, totebag kanvas & gantungan kunci lukis khas daerah.',
    menu: [
      { id: 'gelang_tenun', label: 'Gelang Tenun Lokal', price: 20000, energy: 0, statGains: { penampilan: 2 }, desc: 'Aksesori estetik karya pengrajin (+2 Penampilan).' },
      { id: 'notes_kriya', label: 'Buku Catatan Daur Ulang', price: 18000, energy: 0, statGains: { finansial: 2 }, desc: 'Cocok buat mencatat anggaran harian (+2 Finansial).' },
      { id: 'gantungan_barox', label: 'Gantungan Kunci Kota', price: 15000, energy: 0, statGains: { komunikasi: 2 }, desc: 'Suvenir lucu untuk kado teman (+2 Komunikasi).' }
    ]
  }
];

export function getUmkmBoothType(boothId) {
  return UMKM_BOOTH_TYPES.find(b => b.id === boothId) || UMKM_BOOTH_TYPES[0];
}

export function createUmkmState() {
  return {
    rented: false,
    boothType: 'kopi',
    daysOperated: 0,
    totalRevenue: 0,
    totalCapitalSpent: 0,
    totalProfit: 0,
    lastRunAbsDay: -999
  };
}

export function normalizeUmkm(raw) {
  const def = createUmkmState();
  if (!raw || typeof raw !== 'object') return def;
  const boothType = UMKM_BOOTH_TYPES.some(b => b.id === raw.boothType) ? raw.boothType : 'kopi';
  return {
    rented: Boolean(raw.rented),
    boothType,
    daysOperated: Math.max(0, Math.round(Number(raw.daysOperated) || 0)),
    totalRevenue: Math.max(0, Math.round(Number(raw.totalRevenue) || 0)),
    totalCapitalSpent: Math.max(0, Math.round(Number(raw.totalCapitalSpent) || 0)),
    totalProfit: Math.round(Number(raw.totalProfit) || 0),
    lastRunAbsDay: Number.isFinite(raw.lastRunAbsDay) ? raw.lastRunAbsDay : -999
  };
}

export function rentUmkmBooth(umkmState, boothType = 'kopi') {
  const cur = normalizeUmkm(umkmState);
  const spec = getUmkmBoothType(boothType);
  if (cur.rented) {
    return { ok: true, alreadyRented: true, umkm: { ...cur, boothType: spec.id }, fee: 0, booth: spec };
  }
  return {
    ok: true,
    alreadyRented: false,
    fee: UMKM_RENT_FEE,
    booth: spec,
    umkm: { ...cur, rented: true, boothType: spec.id }
  };
}

export function canRunUmkmDay(umkmState, clock = {}) {
  const cur = normalizeUmkm(umkmState);
  if (!cur.rented) {
    return { ok: false, reason: 'Sewa booth UMKM mandiri dulu di Taman Danau.' };
  }
  const absDay = getAbsoluteDayKey(clock);
  if (cur.lastRunAbsDay === absDay) {
    return { ok: false, reason: 'Booth UMKM sudah kamu jalankan hari ini. Buka lagi besok!' };
  }
  return { ok: true, booth: getUmkmBoothType(cur.boothType) };
}

/**
 * Simulate one daily UMKM selling session.
 * Revenue scales realistically with Komunikasi, Finansial, Penampilan, weather & weekend crowd!
 */
export function runUmkmDailySession(umkmState, stats = {}, clock = {}, weatherId = 'cerah', rngSeed = 1) {
  const cur = normalizeUmkm(umkmState);
  const spec = getUmkmBoothType(cur.boothType);
  const capital = spec.baseCapital;

  const comm = Math.max(0, Math.min(100, stats?.komunikasi || 15));
  const fin = Math.max(0, Math.min(100, stats?.finansial || 15));
  const app = Math.max(0, Math.min(100, stats?.penampilan || 15));

  const skillMult = 0.85 + ((comm * 0.45 + fin * 0.35 + app * 0.20) / 100) * 0.70;
  const isWeekend = (((clock?.day || 1) - 1) % 7) >= 5;
  const weekendMult = isWeekend ? 1.25 : 1.0;
  const weatherMult = weatherId === 'hujan_deras' ? 0.78 : (weatherId === 'gerimis' ? 0.90 : 1.08);
  const jitter = 0.92 + (((Math.abs(Math.floor(rngSeed)) * 37) % 19) / 100);

  const revenue = Math.max(capital, Math.round((spec.baseRevenue * skillMult * weekendMult * weatherMult * jitter) / 1000) * 1000);
  const profit = revenue - capital;
  const absDay = getAbsoluteDayKey(clock);

  return {
    booth: spec,
    capital,
    revenue,
    profit,
    weatherNote: weatherId === 'hujan_deras' ? 'Sepi karena hujan deras' : (isWeekend ? 'Ramai pengunjung akhir pekan!' : 'Arus pembeli normal'),
    umkm: {
      ...cur,
      daysOperated: cur.daysOperated + 1,
      totalRevenue: cur.totalRevenue + revenue,
      totalCapitalSpent: cur.totalCapitalSpent + capital,
      totalProfit: cur.totalProfit + profit,
      lastRunAbsDay: absDay
    }
  };
}

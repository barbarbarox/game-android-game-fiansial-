/**
 * equipment.js — Permanent Equipment, Bengkel Motor, Klinik Kampung & Warung Services (Life Journey v25.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

import { getAbsoluteDayKey } from './clock.js';

export const EQUIPMENT_CATALOG = [
  {
    id: 'laptop_pelajar',
    name: 'Laptop Pelajar Pro',
    price: 850000,
    icon: '💻',
    category: 'teknologi',
    shortPerk: '+20% XP Kecerdasan/Skripsi & +Rp15.000/shift Analis',
    desc: 'Membantu belajar di rumah, riset perpustakaan, pengerjaan skripsi & kerja remote kantor.'
  },
  {
    id: 'sepatu_lari',
    name: 'Sepatu Lari Sport',
    price: 220000,
    icon: '👟',
    category: 'olahraga',
    shortPerk: '-20% Energi Olahraga & Gym',
    desc: 'Bantalan empuk mengurangi kelelahan saat latihan di Gym Kampung & aktivitas fisik.'
  },
  {
    id: 'payung_lipat',
    name: 'Payung Lipat Anti-Badai',
    price: 75000,
    icon: '☂️',
    category: 'harian',
    shortPerk: 'Kebal Penalti Energi Saat Hujan',
    desc: 'Melindungi tubuh saat gerimis atau hujan deras di Kampung Halaman, Pusat Kota & Kampus.'
  },
  {
    id: 'buku_ekonomi',
    name: 'Buku Referensi Ekonomi',
    price: 140000,
    icon: '📘',
    category: 'edukasi',
    shortPerk: '+25% Bonus XP Finansial',
    desc: 'Panduan praktis arus kas, investasi sehat, dan manajemen usaha UMKM.'
  },
  {
    id: 'helm_sni_hemat',
    name: 'Helm SNI & Sarung Tangan',
    price: 180000,
    icon: '🪖',
    category: 'motor',
    shortPerk: '-15% Konsumsi BBM Motor',
    desc: 'Berkendara lebih aman, nyaman, dan irit bensin saat berkeliling kota.'
  }
];

export const BENGKEL_SERVICES = [
  {
    id: 'servis_rutin',
    name: 'Servis Rutin & Cek Rem',
    price: 35000,
    minutes: 30,
    desc: 'Bersihkan busi, pelumasan rantai, dan tambah bensin darurat +15%.'
  },
  {
    id: 'tune_up_1',
    name: 'Tune-Up Hemat BBM Lv.1',
    price: 120000,
    minutes: 45,
    tuneLevel: 1,
    desc: 'Upgrade permanen: konsumsi BBM motor turun 20%!'
  },
  {
    id: 'tune_up_2',
    name: 'Tune-Up Injeksi Pro Lv.2',
    price: 260000,
    minutes: 60,
    tuneLevel: 2,
    desc: 'Upgrade permanen maksimal: konsumsi BBM motor turun 35%!'
  },
  {
    id: 'isi_angin_nitro',
    name: 'Isi Angin Nitrogen',
    price: 10000,
    minutes: 10,
    desc: 'Tekanan ban stabil & nyaman (+1 Finansial).'
  }
];

export const KLINIK_SERVICES = [
  {
    id: 'vitamin_harian',
    name: 'Paket Vitamin & Imunitas',
    price: 25000,
    minutes: 15,
    energyGain: 35,
    statGains: { kekuatan: 2 },
    dailyLimit: true,
    desc: 'Pulihkan +35 Energi & +2 Kekuatan (1x sehari).'
  },
  {
    id: 'infus_segar',
    name: 'Istirahat & Terapi Pemulihan',
    price: 55000,
    minutes: 45,
    energyFull: true,
    statGains: { kekuatan: 1, penampilan: 1 },
    dailyLimit: false,
    desc: 'Pulihkan Energi hingga 100% penuh seketika!'
  },
  {
    id: 'cek_kesehatan',
    name: 'Cek Kesehatan Ringan',
    price: 30000,
    minutes: 25,
    energyGain: 20,
    statGains: { kekuatan: 2, finansial: 1 },
    dailyLimit: true,
    desc: 'Screening kesehatan dasar & konsultasi gaya hidup sehat (+20 Energi, +2 Kekuatan).'
  }
];

export const WARUNG_SEMBAKO_PACKS = [
  {
    id: 'paket_gorengan',
    name: 'Paket Gorengan + Es Teh',
    price: 7000,
    energyGain: 18,
    statGains: {},
    desc: 'Camilan hangat murah meriah andalan pelajar (+18 Energi).'
  },
  {
    id: 'paket_nasi_hemat',
    name: 'Nasi Telur & Sambal Mbak Yanti',
    price: 10000,
    energyGain: 36,
    statGains: {},
    desc: 'Porsi kenyang ramah kantong untuk makan siang (+36 Energi).'
  },
  {
    id: 'sembako_masak',
    name: 'Paket Sembako Dapur (Masak Hemat)',
    price: 28000,
    energyGain: 0,
    statGains: { finansial: 2 },
    givesItem: { id: 'nasi_goreng', count: 2 },
    desc: 'Isi ulang stok masak rumah! Dapat 2× Nasi Goreng di tas & +2 Finansial.'
  }
];

export function createEquipmentState() {
  return {
    owned: [],
    motorTuneLevel: 0,
    lastVitaminAbsDay: -999,
    lastCheckupAbsDay: -999,
    lastServiceAbsDay: -999,
    totalServicesDone: 0
  };
}

export function normalizeEquipment(raw) {
  const def = createEquipmentState();
  if (!raw || typeof raw !== 'object') return def;
  const validIds = new Set(EQUIPMENT_CATALOG.map(e => e.id));
  const owned = Array.isArray(raw.owned)
    ? [...new Set(raw.owned.filter(id => validIds.has(id)))]
    : [];
  return {
    owned,
    motorTuneLevel: Math.max(0, Math.min(2, Math.round(Number(raw.motorTuneLevel) || 0))),
    lastVitaminAbsDay: Number.isFinite(raw.lastVitaminAbsDay) ? raw.lastVitaminAbsDay : -999,
    lastCheckupAbsDay: Number.isFinite(raw.lastCheckupAbsDay) ? raw.lastCheckupAbsDay : -999,
    lastServiceAbsDay: Number.isFinite(raw.lastServiceAbsDay) ? raw.lastServiceAbsDay : -999,
    totalServicesDone: Math.max(0, Math.round(Number(raw.totalServicesDone) || 0))
  };
}

export function getEquipmentById(id) {
  return EQUIPMENT_CATALOG.find(e => e.id === id) || null;
}

export function hasEquipment(equipmentState, id) {
  return normalizeEquipment(equipmentState).owned.includes(id);
}

export function purchaseEquipment(equipmentState, id) {
  const cur = normalizeEquipment(equipmentState);
  const item = getEquipmentById(id);
  if (!item) return { ok: false, equipment: cur, reason: 'Peralatan tidak ditemukan.' };
  if (cur.owned.includes(id)) return { ok: false, equipment: cur, reason: `${item.name} sudah kamu miliki!` };
  return {
    ok: true,
    item,
    equipment: { ...cur, owned: [...cur.owned, id] }
  };
}

export function getMotorFuelEfficiencyMultiplier(equipmentState) {
  const cur = normalizeEquipment(equipmentState);
  let mult = 1.0;
  if (cur.motorTuneLevel >= 2) mult *= 0.65;
  else if (cur.motorTuneLevel >= 1) mult *= 0.80;
  if (cur.owned.includes('helm_sni_hemat')) mult *= 0.85;
  return Number(Math.max(0.45, mult).toFixed(3));
}

export function getEquipmentStatMultipliers(equipmentState) {
  const cur = normalizeEquipment(equipmentState);
  return {
    kecerdasan: cur.owned.includes('laptop_pelajar') ? 1.20 : 1.0,
    finansial: cur.owned.includes('buku_ekonomi') ? 1.25 : 1.0,
    gymEnergyMult: cur.owned.includes('sepatu_lari') ? 0.80 : 1.0,
    rainProtected: cur.owned.includes('payung_lipat'),
    remoteShiftBonus: cur.owned.includes('laptop_pelajar') ? 15000 : 0
  };
}

export function canUseClinicService(equipmentState, serviceId, clock = {}) {
  const cur = normalizeEquipment(equipmentState);
  const svc = KLINIK_SERVICES.find(s => s.id === serviceId);
  if (!svc) return { ok: false, reason: 'Layanan klinik tidak ditemukan.' };
  const absDay = getAbsoluteDayKey(clock);
  if (svc.id === 'vitamin_harian' && cur.lastVitaminAbsDay === absDay) {
    return { ok: false, reason: 'Paket vitamin harian sudah kamu ambil hari ini. Kembali besok ya!' };
  }
  if (svc.id === 'cek_kesehatan' && cur.lastCheckupAbsDay === absDay) {
    return { ok: false, reason: 'Kamu sudah cek kesehatan hari ini.' };
  }
  return { ok: true, service: svc };
}

export function applyClinicService(equipmentState, serviceId, clock = {}) {
  const cur = normalizeEquipment(equipmentState);
  const absDay = getAbsoluteDayKey(clock);
  return {
    ...cur,
    lastVitaminAbsDay: serviceId === 'vitamin_harian' ? absDay : cur.lastVitaminAbsDay,
    lastCheckupAbsDay: serviceId === 'cek_kesehatan' ? absDay : cur.lastCheckupAbsDay
  };
}

export function applyBengkelService(equipmentState, serviceId, clock = {}) {
  const cur = normalizeEquipment(equipmentState);
  const svc = BENGKEL_SERVICES.find(s => s.id === serviceId);
  if (!svc) return { ok: false, equipment: cur, reason: 'Layanan bengkel tidak ditemukan.' };
  if (svc.tuneLevel && cur.motorTuneLevel >= svc.tuneLevel) {
    return { ok: false, equipment: cur, reason: `Motor sudah di-upgrade ke level ${cur.motorTuneLevel}!` };
  }
  const absDay = getAbsoluteDayKey(clock);
  return {
    ok: true,
    service: svc,
    equipment: {
      ...cur,
      motorTuneLevel: svc.tuneLevel ? Math.max(cur.motorTuneLevel, svc.tuneLevel) : cur.motorTuneLevel,
      lastServiceAbsDay: absDay,
      totalServicesDone: cur.totalServicesDone + 1
    }
  };
}

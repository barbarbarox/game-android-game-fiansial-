/**
 * housing.js — Housing & Monthly Rent System (Kos vs Apartemen) for Life Journey v7.
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * In Post-SMA stage, players rent housing with distinct facilities & gameplay perks:
 *  - rumah_ortu       : Free (SMA default only)
 *  - kos_sederhana    : Rp500.000/bln — Kasur & meja belajar sederhana, tidur pulih 85% energi
 *  - kos_eksklusif    : Rp1.100.000/bln — AC, kamar mandi dalam, tidur 100%, +10% stat gain
 *  - apartemen_studio : Rp2.300.000/bln — Modern studio + dapur pribadi + view kota,
 *                       tidur 100%, +15% stat gain, +15 max energi, +1 Penampilan saat bangun!
 */

export const HOUSING_OPTIONS = [
  {
    id: 'rumah_ortu',
    name: 'Rumah Orang Tua',
    tier: 'SMA',
    monthlyRent: 0,
    mapId: 'home',
    sleepRecoveryPercent: 100,
    statBonusRate: 0,
    maxEnergyBonus: 0,
    hasPrivateKitchen: true,
    morningAppearanceBonus: 0,
    smaOnly: true,
    facilities: ['Kamar Pribadi', 'Masakan Ibu Gratis', 'Celengan Ayam'],
    description: 'Rumah hangat bersama Ayah dan Ibu selama masa SMA.'
  },
  {
    id: 'kos_sederhana',
    name: 'Kos Sederhana Harmoni',
    tier: 'Hemat',
    monthlyRent: 500000,
    mapId: 'hunian_kos',
    sleepRecoveryPercent: 85,
    statBonusRate: 0,
    maxEnergyBonus: 0,
    hasPrivateKitchen: false,
    morningAppearanceBonus: 0,
    smaOnly: false,
    facilities: ['Kasur Single', 'Meja Belajar Kecil', 'Kipas Angin', 'Kamar Mandi Bersama'],
    description: 'Pilihan paling ramah kantong untuk mulai hidup mandiri setelah lulus SMA.'
  },
  {
    id: 'kos_eksklusif',
    name: 'Kos Eksklusif AC',
    tier: 'Nyaman',
    monthlyRent: 1100000,
    mapId: 'hunian_kos',
    sleepRecoveryPercent: 100,
    statBonusRate: 0.10,
    maxEnergyBonus: 5,
    hasPrivateKitchen: false,
    morningAppearanceBonus: 0,
    smaOnly: false,
    facilities: ['Kasur Empuk + AC', 'Meja Kerja Luas', 'Kamar Mandi Dalam', 'WiFi Cepat (+10% Stat)'],
    description: 'Kamar kos nyaman ber-AC yang membuat tidur lebih pulas dan fokus belajar/kerja meningkat +10%.'
  },
  {
    id: 'apartemen_studio',
    name: 'Apartemen Studio Harmoni',
    tier: 'Premium',
    monthlyRent: 2300000,
    mapId: 'apartemen',
    sleepRecoveryPercent: 100,
    statBonusRate: 0.15,
    maxEnergyBonus: 15,
    hasPrivateKitchen: true,
    morningAppearanceBonus: 1,
    smaOnly: false,
    facilities: ['Studio Modern + AC', 'Dapur Pribadi (Masak Hemat)', 'Sofa & Pemandangan Kota', 'Fresh Morning (+15% Stat, +15 Max Energi)'],
    description: 'Hunian apartemen premium dengan fasilitas lengkap, dapur sendiri, dan lingkungan yang mendongkrak produktivitas.'
  },
  {
    id: 'rumah_impian',
    name: 'Rumah Impian Pribadi',
    tier: 'Milik Sendiri',
    monthlyRent: 0,
    mapId: 'apartemen',
    sleepRecoveryPercent: 100,
    statBonusRate: 0.20,
    maxEnergyBonus: 20,
    hasPrivateKitchen: true,
    morningAppearanceBonus: 2,
    smaOnly: false,
    ownedOnly: true,
    facilities: ['Bebas Sewa Permanen!', 'Tema Kamar Kustom', 'Dapur Pribadi', 'Puncak Kenyamanan (+20% Stat, +20 Max Energi)'],
    description: 'Rumah pribadi hasil kerja keras & disiplin finansial — tanpa tagihan sewa selamanya!'
  }
];

export const HOUSING_MAP = Object.fromEntries(HOUSING_OPTIONS.map(h => [h.id, h]));

export function createHousingState() {
  return {
    currentHousingId: 'rumah_ortu',
    lastRentPaidMonth: 0,
    rentOverdue: false
  };
}

export function normalizeHousing(raw) {
  const def = createHousingState();
  if (!raw || typeof raw !== 'object') return def;
  const id = HOUSING_MAP[raw.currentHousingId] ? raw.currentHousingId : 'rumah_ortu';
  return {
    currentHousingId: id,
    lastRentPaidMonth: raw.lastRentPaidMonth ?? 0,
    rentOverdue: Boolean(raw.rentOverdue)
  };
}

export function getHousingInfo(housingStateOrId) {
  const id = typeof housingStateOrId === 'string'
    ? housingStateOrId
    : (housingStateOrId?.currentHousingId || 'rumah_ortu');
  return HOUSING_MAP[id] || HOUSING_MAP.rumah_ortu;
}

export function getPostSmaHousingOptions() {
  return HOUSING_OPTIONS.filter(h => !h.smaOnly && !h.ownedOnly);
}

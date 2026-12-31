/**
 * festivals.js — Annual Indonesian Calendar Festivals (Life Journey v26.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Game calendar starts at Month 1 = Juli, so:
 *   - Month 2 (Agustus)  : HUT Kampung Halaman
 *   - Month 4 (Oktober)  : Dies Natalis & Job Fair Universitas Barox
 *   - Month 9 (Maret)    : Festival Ramadhan & Lebaran
 */

export const ANNUAL_FESTIVALS = [
  {
    id: 'hut_kampung',
    month: 2,
    monthName: 'Agustus',
    icon: '🇮🇩',
    title: 'HUT Kampung Halaman',
    location: 'Alun-Alun Kampung Halaman',
    rewardCash: 150000,
    costCash: 0,
    statBonus: { kerjaTim: 4, komunikasi: 3 },
    desc: 'Lomba panjat pinang, bendera merah-putih di setiap gang & hadiah kemerdekaan!'
  },
  {
    id: 'dies_natalis_barox',
    month: 4,
    monthName: 'Oktober',
    icon: '🎓',
    title: 'Dies Natalis & Job Fair Universitas Barox',
    location: 'Plaza & Auditorium Universitas Barox',
    rewardCash: 200000,
    costCash: 0,
    statBonus: { kecerdasan: 4, komunikasi: 4, penampilan: 2 },
    desc: 'Bazar mahasiswa, pameran karya UMKM, dan networking karier bersama perusahaan kota!'
  },
  {
    id: 'ramadhan_lebaran',
    month: 9,
    monthName: 'Maret',
    icon: '🌙',
    title: 'Festival Ramadhan & Lebaran',
    location: 'Masjid Kampung & Rumah Orang Tua',
    rewardCash: 350000,
    costCash: 50000,
    statBonus: { finansial: 5, komunikasi: 4, kerjaTim: 2 },
    desc: 'Ngabuburit PKL hangat, berbagi sedekah Rp50.000, dan terima THR keluarga Rp350.000!'
  }
];

export function createFestivalState() {
  return {
    claimedKeys: [], // e.g. ['hut_kampung-Y1', 'dies_natalis_barox-Y2']
    totalCelebrated: 0
  };
}

export function normalizeFestivals(raw) {
  const def = createFestivalState();
  if (!raw || typeof raw !== 'object') return def;
  const claimedKeys = Array.isArray(raw.claimedKeys) ? [...new Set(raw.claimedKeys.map(String))] : [];
  return {
    claimedKeys,
    totalCelebrated: Math.max(claimedKeys.length, Math.round(Number(raw.totalCelebrated) || 0))
  };
}

export function getActiveFestivalForClock(clock = {}) {
  const m = ((Math.round(Number(clock?.month) || 1) - 1) % 12) + 1;
  return ANNUAL_FESTIVALS.find(f => f.month === m) || null;
}

export function getFestivalClaimKey(festivalId, year = 1) {
  return `${festivalId}-Y${Math.max(1, Math.round(Number(year) || 1))}`;
}

export function canCelebrateFestival(festivalState, festivalId, clock = {}) {
  const cur = normalizeFestivals(festivalState);
  const fest = ANNUAL_FESTIVALS.find(f => f.id === festivalId);
  if (!fest) return { ok: false, reason: 'Festival tidak ditemukan.' };
  const active = getActiveFestivalForClock(clock);
  if (!active || active.id !== fest.id) {
    return { ok: false, reason: `${fest.title} berlangsung setiap bulan ${fest.monthName}!` };
  }
  const key = getFestivalClaimKey(fest.id, clock?.year || 1);
  if (cur.claimedKeys.includes(key)) {
    return { ok: false, reason: `Kamu sudah merayakan ${fest.title} di Tahun ${clock?.year || 1}!` };
  }
  return { ok: true, festival: fest, claimKey: key };
}

export function celebrateFestival(festivalState, festivalId, clock = {}) {
  const chk = canCelebrateFestival(festivalState, festivalId, clock);
  if (!chk.ok) return { ok: false, festivals: normalizeFestivals(festivalState), reason: chk.reason };
  const cur = normalizeFestivals(festivalState);
  const nextKeys = [...cur.claimedKeys, chk.claimKey];
  return {
    ok: true,
    festival: chk.festival,
    rewardCash: chk.festival.rewardCash,
    costCash: chk.festival.costCash,
    statBonus: chk.festival.statBonus,
    festivals: {
      claimedKeys: nextKeys,
      totalCelebrated: nextKeys.length
    }
  };
}

/**
 * blessing.js — Masjid Al-Harmoni Prayer & Character Boost Domain Logic (Life Journey v7).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Options available at Masjid Al-Harmoni (1 prayer blessing per day):
 *  1. 'rezeki'          — Doa Kelancaran Rezeki: sets pendingRezeki=true; when player
 *                         returns Home, parents give extra pocket money (Rp50.000 - Rp120.000).
 *  2. 'boost_kemampuan' — Doa Kelancaran Ilmu & Ikhtiar: grants 2x stat gain multiplier
 *                         for the next 3 skill-training / stat-raising attempts!
 *  3. 'ketenangan'      — Doa Ketenangan Hati & Syukur: immediately restores +20 Energy
 *                         and grants +2 Literasi Finansial.
 */

export const MASJID_BLESSING_OPTIONS = [
  {
    id: 'boost_kemampuan',
    title: 'Doa Kelancaran Ilmu & Ikhtiar',
    badge: '2× Kemampuan (3× Aktivitas)',
    icon: '✨',
    description: 'Memohon kemudahan dalam belajar dan berlatih. Peningkatan semua kemampuan naik 2× lipat selama 3 kali percobaan (Gym, Sekolah, Perpustakaan, Game Center, Kosmetik).'
  },
  {
    id: 'rezeki',
    title: 'Doa Kelancaran Rezeki',
    badge: 'Rezeki Orang Tua di Rumah',
    icon: '🤲',
    description: 'Memohon kelapangan rezeki keluarga. Saat kamu pulang sampai di Rumah nanti, orang tua akan memberimu rezeki tambahan (Rp50.000 – Rp120.000).'
  },
  {
    id: 'ketenangan',
    title: 'Doa Ketenangan Hati & Syukur',
    badge: '+20 Energi & +2 Finansial',
    icon: '🌿',
    description: 'Menenangkan pikiran dan mensyukuri nikmat hari ini. Memulihkan +20 Energi seketika serta menambah +2 Literasi Finansial.'
  }
];

export function createBlessingState() {
  return {
    statBoostCharges: 0,
    pendingRezeki: false,
    lastPrayDay: -1,
    lastPrayMonth: -1,
    totalPrayers: 0,
    activeBlessingLabel: null
  };
}

export function normalizeBlessing(raw) {
  const def = createBlessingState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    statBoostCharges: Math.max(0, Math.min(10, Math.round(raw.statBoostCharges || 0))),
    pendingRezeki: Boolean(raw.pendingRezeki),
    lastPrayDay: raw.lastPrayDay ?? -1,
    lastPrayMonth: raw.lastPrayMonth ?? -1,
    totalPrayers: Math.max(0, Math.round(raw.totalPrayers || 0)),
    activeBlessingLabel: typeof raw.activeBlessingLabel === 'string' ? raw.activeBlessingLabel : null
  };
}

/**
 * Perform a prayer option at Masjid Al-Harmoni.
 * Limited to 1 main blessing per in-game day so the economy & progression stay balanced.
 */
export function prayAtMasjid(blessingState, optionId, currentDay = 1, currentMonth = 1) {
  const cur = normalizeBlessing(blessingState);

  if (cur.lastPrayDay === currentDay && cur.lastPrayMonth === currentMonth) {
    return {
      ok: false,
      blessing: cur,
      energyRestore: 0,
      statGains: {},
      message: 'Kamu sudah berdoa & menerima berkah hari ini. Kembalilah besok untuk berdoa lagi.'
    };
  }

  const next = {
    ...cur,
    lastPrayDay: currentDay,
    lastPrayMonth: currentMonth,
    totalPrayers: cur.totalPrayers + 1
  };

  if (optionId === 'boost_kemampuan') {
    next.statBoostCharges = 3;
    next.activeBlessingLabel = 'Berkah Ilmu 2×';
    return {
      ok: true,
      blessing: next,
      energyRestore: 5,
      statGains: {},
      message: 'Alhamdulillah! Hati terasa mantap. Peningkatan kemampuanmu akan menjadi 2× lipat untuk 3 aktivitas berikutnya!'
    };
  }

  if (optionId === 'rezeki') {
    next.pendingRezeki = true;
    next.activeBlessingLabel = 'Berkah Rezeki (Pulang ke Rumah)';
    return {
      ok: true,
      blessing: next,
      energyRestore: 5,
      statGains: {},
      message: 'Aamiin! Doa kelancaran rezeki telah dipanjatkan. Pulanglah ke Rumah untuk bertemu Ayah & Ibu.'
    };
  }

  if (optionId === 'ketenangan') {
    next.activeBlessingLabel = 'Hati Tenang';
    return {
      ok: true,
      blessing: next,
      energyRestore: 20,
      statGains: { finansial: 2 },
      message: 'Hati terasa sejuk dan tenang. Energimu pulih +20 dan Literasi Finansial +2!'
    };
  }

  return {
    ok: false,
    blessing: cur,
    energyRestore: 0,
    statGains: {},
    message: 'Pilihan doa tidak dikenali.'
  };
}

/**
 * Claim pending rezeki blessing when player arrives home.
 * Awards Rp50.000 - Rp120.000 (in multiples of Rp10.000).
 */
export function claimPendingRezeki(blessingState, randomValue = Math.random()) {
  const cur = normalizeBlessing(blessingState);
  if (!cur.pendingRezeki) {
    return { triggered: false, amount: 0, blessing: cur, message: null };
  }

  // Integer steps from 5 to 12 => Rp50.000 to Rp120.000
  const r = Math.max(0, Math.min(0.9999, Number(randomValue) || 0));
  const amount = (5 + Math.floor(r * 8)) * 10000;

  const next = {
    ...cur,
    pendingRezeki: false,
    activeBlessingLabel: cur.statBoostCharges > 0 ? 'Berkah Ilmu 2×' : null
  };

  return {
    triggered: true,
    amount,
    blessing: next,
    message: `Alhamdulillah! Sesampainya di rumah, Ayah & Ibu memberimu rezeki tambahan sebesar Rp${amount.toLocaleString('id-ID')}!`
  };
}

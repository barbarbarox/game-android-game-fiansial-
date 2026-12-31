/**
 * blessing.js — Masjid Kampung Prayer & Character Boost Domain Logic (Life Journey v14.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Balanced options available at Masjid Kampung (1 prayer blessing per day):
 *  1. 'boost_kemampuan' — Doa Kelancaran Ilmu & Ikhtiar: grants 2x stat gain multiplier
 *                         for the next 3 skill-training attempts (1x/day).
 *  2. 'rezeki'          — Doa Kelancaran Rezeki (WEEKLY COOLDOWN: max 1x per 7 days!):
 *                         - During SMA: parents share extra family blessing (Rp30.000 - Rp60.000) at Home.
 *                         - During Post-SMA: grants "Berkah Kelancaran Usaha" (+20% bonus pay on next 2 work shifts!).
 *  3. 'ketenangan'      — Doa Ketenangan Hati & Syukur: immediately restores +20 Energy
 *                         and grants +2 Literasi Finansial.
 */

import { getAbsoluteDayKey } from './clock.js';

export const REZEKI_COOLDOWN_DAYS = 7;

export const MASJID_BLESSING_OPTIONS = [
  {
    id: 'boost_kemampuan',
    title: 'Doa Kelancaran Ilmu & Ikhtiar',
    badge: '2× Kemampuan (3× Aktivitas)',
    icon: '✨',
    description: 'Memohon kejernihan pikiran dalam belajar dan berlatih. Peningkatan kemampuan naik 2× lipat selama 3 aktivitas latihan berikutnya.'
  },
  {
    id: 'rezeki',
    title: 'Doa Kelancaran Rezeki',
    badge: '1× / Minggu · Rezeki / Bonus Kerja',
    icon: '🤲',
    description: 'Memohon kelapangan rezeki (maks 1× per 7 hari). Masa SMA: rezeki tambahan dari keluarga di Rumah (Rp30rb–Rp60rb). Pasca-SMA: +20% bonus insentif pada 2 shift kerja berikutnya!'
  },
  {
    id: 'ketenangan',
    title: 'Doa Ketenangan Hati & Syukur',
    badge: '+20 Energi & +2 Finansial',
    icon: '🌿',
    description: 'Menenangkan pikiran dan mensyukuri nikmat hari ini. Memulihkan +20 Energi seketika serta menajamkan +2 Literasi Finansial.'
  }
];

export function createBlessingState() {
  return {
    statBoostCharges: 0,
    workBonusCharges: 0,
    pendingRezeki: false,
    lastPrayDay: -1,
    lastPrayMonth: -1,
    lastPrayAbsDay: -999,
    lastRezekiAbsDay: -999,
    totalPrayers: 0,
    activeBlessingLabel: null
  };
}

export function normalizeBlessing(raw) {
  const def = createBlessingState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    statBoostCharges: Math.max(0, Math.min(10, Math.round(raw.statBoostCharges || 0))),
    workBonusCharges: Math.max(0, Math.min(5, Math.round(raw.workBonusCharges || 0))),
    pendingRezeki: Boolean(raw.pendingRezeki),
    lastPrayDay: raw.lastPrayDay ?? -1,
    lastPrayMonth: raw.lastPrayMonth ?? -1,
    lastPrayAbsDay: raw.lastPrayAbsDay ?? -999,
    lastRezekiAbsDay: raw.lastRezekiAbsDay ?? -999,
    totalPrayers: Math.max(0, Math.round(raw.totalPrayers || 0)),
    activeBlessingLabel: typeof raw.activeBlessingLabel === 'string' ? raw.activeBlessingLabel : null
  };
}

/**
 * Perform a prayer option at Masjid Kampung.
 * Limited to 1 main blessing per in-game day; Doa Rezeki has a realistic 7-day cooldown
 * so it complements budgeting/working instead of breaking the game economy!
 *
 * @param {object} blessingState
 * @param {string} optionId
 * @param {number|object} currentDayOrClock
 * @param {number} [currentMonth=1]
 * @param {{ lifeStage?: string }} [options]
 */
export function prayAtMasjid(blessingState, optionId, currentDayOrClock = 1, currentMonth = 1, options = {}) {
  const cur = normalizeBlessing(blessingState);
  const isClockObj = currentDayOrClock && typeof currentDayOrClock === 'object';
  const currentDay = isClockObj ? (currentDayOrClock.day || 1) : (currentDayOrClock || 1);
  const resolvedMonth = isClockObj ? (currentDayOrClock.month || 1) : (currentMonth || 1);
  const absDay = isClockObj
    ? getAbsoluteDayKey(currentDayOrClock)
    : getAbsoluteDayKey({ day: currentDay, month: resolvedMonth, year: 1 });

  if (cur.lastPrayAbsDay === absDay || (cur.lastPrayAbsDay === -999 && cur.lastPrayDay === currentDay && cur.lastPrayMonth === resolvedMonth)) {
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
    lastPrayMonth: resolvedMonth,
    lastPrayAbsDay: absDay,
    totalPrayers: cur.totalPrayers + 1
  };

  if (optionId === 'boost_kemampuan') {
    const extraCharges = Math.max(0, Math.min(2, Math.round(options?.extraCharges || 0)));
    const totalCharges = 3 + extraCharges;
    next.statBoostCharges = totalCharges;
    next.activeBlessingLabel = `Berkah Ilmu 2× (${totalCharges}×)`;
    return {
      ok: true,
      blessing: next,
      energyRestore: 5,
      statGains: {},
      message: extraCharges > 0
        ? `Alhamdulillah! Berkat bimbingan Ustadz Farhan (♥5), peningkatan kemampuanmu naik 2× lipat untuk ${totalCharges} aktivitas latihan berikutnya!`
        : 'Alhamdulillah! Hati terasa mantap. Peningkatan kemampuanmu naik 2× lipat untuk 3 aktivitas latihan berikutnya!'
    };
  }

  if (optionId === 'rezeki') {
    const daysSinceLast = absDay - cur.lastRezekiAbsDay;
    if (cur.lastRezekiAbsDay >= 0 && daysSinceLast < REZEKI_COOLDOWN_DAYS) {
      const waitDays = REZEKI_COOLDOWN_DAYS - daysSinceLast;
      return {
        ok: false,
        blessing: cur,
        energyRestore: 0,
        statGains: {},
        message: `Doa Kelancaran Rezeki bisa dipanjatkan lagi ${waitDays} hari lagi (maks 1× per minggu). Kamu bisa pilih Doa Ilmu atau Ketenangan hari ini.`
      };
    }

    next.lastRezekiAbsDay = absDay;
    const isPostSma = options?.lifeStage === 'post_sma';
    if (isPostSma) {
      next.workBonusCharges = 2;
      next.activeBlessingLabel = 'Berkah Kerja +20% (2×)';
      return {
        ok: true,
        blessing: next,
        energyRestore: 5,
        statGains: {},
        message: 'Aamiin! Semangat ikhtiar meningkat — 2 shift kerja berikutnya mendapat bonus insentif +20%!'
      };
    }

    next.pendingRezeki = true;
    next.activeBlessingLabel = 'Berkah Rezeki (Pulang ke Rumah)';
    return {
      ok: true,
      blessing: next,
      energyRestore: 5,
      statGains: {},
      message: 'Aamiin! Doa kelancaran rezeki telah dipanjatkan. Pulanglah ke Rumah untuk menemui Ayah & Ibu.'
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
 * Claim pending rezeki blessing when player arrives home (SMA phase only).
 * Balanced realistic amount: Rp30.000 - Rp60.000 (in steps of Rp10.000).
 */
export function claimPendingRezeki(blessingState, randomValue = Math.random()) {
  const cur = normalizeBlessing(blessingState);
  if (!cur.pendingRezeki) {
    return { triggered: false, amount: 0, blessing: cur, message: null };
  }

  // Integer steps from 3 to 6 => Rp30.000 to Rp60.000 (balanced weekly family blessing!)
  const r = Math.max(0, Math.min(0.9999, Number(randomValue) || 0));
  const amount = (3 + Math.floor(r * 4)) * 10000;

  const next = {
    ...cur,
    pendingRezeki: false,
    activeBlessingLabel: cur.statBoostCharges > 0 ? 'Berkah Ilmu 2×' : null
  };

  return {
    triggered: true,
    amount,
    blessing: next,
    message: `Alhamdulillah! Ayah baru dapat lemburan kecil & Ibu menitipkan rezeki tambahan Rp${amount.toLocaleString('id-ID')} buatmu!`
  };
}

/**
 * Consume 1 Post-SMA work bonus charge (+20% shift bonus pay) if active.
 */
export function consumeWorkBonus(blessingState, baseShiftPay = 0) {
  const cur = normalizeBlessing(blessingState);
  if (cur.workBonusCharges <= 0 || baseShiftPay <= 0) {
    return { applied: false, bonusAmount: 0, blessing: cur };
  }
  const bonusAmount = Math.round(baseShiftPay * 0.2);
  const remaining = Math.max(0, cur.workBonusCharges - 1);
  return {
    applied: true,
    bonusAmount,
    blessing: {
      ...cur,
      workBonusCharges: remaining,
      activeBlessingLabel: remaining > 0
        ? `Berkah Kerja +20% (${remaining}×)`
        : (cur.statBoostCharges > 0 ? 'Berkah Ilmu 2×' : null)
    }
  };
}

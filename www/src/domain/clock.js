/**
 * clock.js — Game clock, 24-Hour Time & Real Indonesian Calendar System (Life Journey v13.0).
 *
 * 1 game minute = 1 real second (60 game min = 1 real min, 1440 game min = 24 real min).
 * Calendar uses real Indonesian month lengths starting in Juli (tahun ajaran SMA):
 *   Juli (31), Agustus (31), September (30), Oktober (31), November (30), Desember (31),
 *   Januari (31), Februari (28), Maret (31), April (30), Mei (31), Juni (30) -> 365 hari/tahun.
 * Weekdays (Senin - Minggu) run continuously across months & years without resetting!
 * New game starts: Senin, 1 Juli Tahun 1, 06:00 (minute 360).
 */

export const DAYS_OF_WEEK = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu'
];

export const MONTH_NAMES = [
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni'
];

export const MONTH_LENGTHS = [31, 31, 30, 31, 30, 31, 31, 28, 31, 30, 31, 30];

export const DAYS_PER_MONTH = 30;

export function getMonthName(month = 1) {
  const idx = ((Math.max(1, Math.floor(month || 1)) - 1) % 12 + 12) % 12;
  return MONTH_NAMES[idx] || 'Juli';
}

export function getDaysInMonth(month = 1) {
  const idx = ((Math.max(1, Math.floor(month || 1)) - 1) % 12 + 12) % 12;
  return MONTH_LENGTHS[idx] || 30;
}

/**
 * Compute exact 0-based elapsed calendar days since 1 Juli Tahun 1 (Senin).
 * Ensures continuous Senin..Minggu weekdays across 31/30/28-day months and years.
 */
export function getTotalDaysFromCalendar(day = 1, month = 1, year = 1) {
  const safeYear = Math.max(1, Math.floor(year || 1));
  const safeMonth = Math.max(1, Math.min(12, Math.floor(month || 1)));
  const safeDay = Math.max(1, Math.floor(day || 1));
  let elapsed = (safeYear - 1) * 365;
  for (let m = 0; m < safeMonth - 1; m++) {
    elapsed += MONTH_LENGTHS[m];
  }
  elapsed += (safeDay - 1);
  return elapsed;
}

/**
 * Return a unique, monotonically increasing absolute day integer (0, 1, 2, ...)
 * from a clock object OR numeric day key. Prevents cross-month collisions
 * (e.g. 1 Juli vs 1 Agustus) in daily cooldowns for affinity, gifts, meals & blessings!
 */
export function getAbsoluteDayKey(clockOrDay = 1) {
  if (typeof clockOrDay === 'number' && Number.isFinite(clockOrDay)) {
    return Math.floor(clockOrDay);
  }
  if (clockOrDay && typeof clockOrDay === 'object') {
    const day = clockOrDay.day ?? 1;
    const month = clockOrDay.month ?? 1;
    const year = clockOrDay.year ?? 1;
    return getTotalDaysFromCalendar(day, month, year);
  }
  return 0;
}

/**
 * Returns ISO-style day of week: 1 = Senin ... 6 = Sabtu, 7 = Minggu.
 * Continuous across month and year transitions!
 */
export function getDayOfWeek(clock = {}) {
  const day = clock.day ?? (1 + Math.floor((clock.gameMinutes ?? 0) / 1440));
  const month = clock.month ?? 1;
  const year = clock.year ?? 1;
  const elapsed = getTotalDaysFromCalendar(day, month, year);
  return ((elapsed % 7) + 7) % 7 + 1;
}

export function isWeekend(clock = {}) {
  const dow = getDayOfWeek(clock);
  return dow === 6 || dow === 7;
}

/**
 * Formats calendar date in exact Indonesian relative-year style, e.g. "21 Juli Tahun 1".
 */
export function formatCalendarDate(day = 1, month = 1, year = 1) {
  const d = Math.max(1, Math.floor(day || 1));
  const y = Math.max(1, Math.floor(year || 1));
  return `${d} ${getMonthName(month)} Tahun ${y}`;
}

export const DEFAULT_OPENING_HOURS = {
  school: { openMinute: 6 * 60 + 30, closeMinute: 15 * 60 + 30, days: [1, 2, 3, 4, 5] },
  kantin: { openMinute: 6 * 60 + 30, closeMinute: 15 * 60, days: [1, 2, 3, 4, 5] },
  minimarket: { openMinute: 7 * 60, closeMinute: 22 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  toko_kosmetik: { openMinute: 9 * 60, closeMinute: 20 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  game_center: { openMinute: 10 * 60, closeMinute: 22 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  spbu: { openMinute: 6 * 60, closeMinute: 23 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  home: { openMinute: 0, closeMinute: 24 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  // v7 new locations
  gym: { openMinute: 6 * 60, closeMinute: 21 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  masjid: { openMinute: 4 * 60, closeMinute: 22 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  kampus: { openMinute: 7 * 60, closeMinute: 18 * 60, days: [1, 2, 3, 4, 5, 6] },
  kampus_perpus: { openMinute: 7 * 60, closeMinute: 20 * 60, days: [1, 2, 3, 4, 5, 6] },
  kampus_kantin: { openMinute: 7 * 60, closeMinute: 20 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  kampus_fakultas: { openMinute: 7 * 60, closeMinute: 18 * 60, days: [1, 2, 3, 4, 5, 6] },
  kampus_auditorium: { openMinute: 8 * 60, closeMinute: 21 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  kantor: { openMinute: 8 * 60, closeMinute: 18 * 60, days: [1, 2, 3, 4, 5] },
  hunian_kos: { openMinute: 0, closeMinute: 24 * 60, days: [1, 2, 3, 4, 5, 6, 7] },
  apartemen: { openMinute: 0, closeMinute: 24 * 60, days: [1, 2, 3, 4, 5, 6, 7] }
};

export function getTimeOfDayPhase(minuteOfDay) {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  if (m >= 360 && m < 720) {
    return { phase: 'pagi', skyClass: 'sky-pagi', label: 'PAGI', emoji: '🌅' };
  } else if (m >= 720 && m < 1020) {
    return { phase: 'siang', skyClass: 'sky-siang', label: 'SIANG', emoji: '☀️' };
  } else if (m >= 1020 && m < 1140) {
    return { phase: 'sore', skyClass: 'sky-sore', label: 'SORE', emoji: '🌇' };
  } else {
    return { phase: 'malam', skyClass: 'sky-malam', label: 'MALAM', emoji: '🌙' };
  }
}

export function createClock(config = {}) {
  const initialMinute = 6 * 60;
  return {
    gameMinutes: initialMinute,
    day: 1,
    month: 1,
    year: 1,
    timeOfDay: initialMinute,
    totalDays: 0,
    accumulatedMs: 0,
    dayDurationMs: 24 * 60 * 1000,
    monthDays: config.monthDays ?? DAYS_PER_MONTH,
    totalMonths: config.months ?? 12,
    paused: false,
    finished: false,
  };
}

export function isLocationOpen(locationId, clock, openingHours = DEFAULT_OPENING_HOURS) {
  const rule = openingHours[locationId];
  if (!rule) {
    return { open: true, openMinute: 0, closeMinute: 1440 };
  }

  const dayOfWeek = getDayOfWeek(clock);
  const minuteOfDay = ((clock.gameMinutes ?? (clock.timeOfDay ?? 360)) % 1440 + 1440) % 1440;

  if (rule.days && !rule.days.includes(dayOfWeek)) {
    const dayName = DAYS_OF_WEEK[dayOfWeek - 1] || 'Hari ini';
    const isSchoolArea = locationId === 'school' || locationId === 'kantin';
    const reason = isSchoolArea
      ? `SMA Negeri 1 libur hari ${dayName}! Kembali masuk hari Senin pukul 06:30.`
      : `Tutup pada hari ${dayName}.`;
    return {
      open: false,
      reason,
      openMinute: rule.openMinute,
      closeMinute: rule.closeMinute
    };
  }

  if (minuteOfDay < rule.openMinute || minuteOfDay >= rule.closeMinute) {
    const openH = String(Math.floor(rule.openMinute / 60)).padStart(2, '0');
    const openM = String(rule.openMinute % 60).padStart(2, '0');
    const closeH = String(Math.floor(rule.closeMinute / 60)).padStart(2, '0');
    const closeM = String(rule.closeMinute % 60).padStart(2, '0');
    return {
      open: false,
      reason: `Tutup. Jam operasional: ${openH}:${openM} - ${closeH}:${closeM}.`,
      openMinute: rule.openMinute,
      closeMinute: rule.closeMinute
    };
  }

  return { open: true, openMinute: rule.openMinute, closeMinute: rule.closeMinute };
}

export function getTimeUntilWakeup(clock, targetWakeMinute = 360) {
  const currentMin = (clock.gameMinutes ?? (clock.timeOfDay ?? 360)) % 1440;
  if (currentMin < targetWakeMinute) {
    return targetWakeMinute - currentMin;
  }
  return (1440 - currentMin) + targetWakeMinute;
}

export function formatClock(clock) {
  const totalMin = clock.gameMinutes ?? (clock.timeOfDay ?? 360);
  const minuteOfDay = ((totalMin % 1440) + 1440) % 1440;
  const hours = Math.floor(minuteOfDay / 60);
  const mins = minuteOfDay % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');

  const day = clock.day ?? (1 + Math.floor(totalMin / 1440));
  const month = clock.month ?? 1;
  const year = clock.year ?? 1;
  const dayOfWeek = getDayOfWeek({ day, month, year });
  const dayIndex = dayOfWeek - 1;
  const dayName = DAYS_OF_WEEK[dayIndex] || 'Senin';
  const monthName = getMonthName(month);
  const calendarDate = formatCalendarDate(day, month, year);
  const phaseInfo = getTimeOfDayPhase(minuteOfDay);

  return {
    day,
    month,
    monthName,
    year,
    dayIndex,
    dayOfWeek,
    dayName,
    isWeekend: dayOfWeek === 6 || dayOfWeek === 7,
    timeString: `${hh}:${mm}`,
    calendarDate,
    dateString: calendarDate,
    minuteOfDay,
    phase: phaseInfo.phase,
    skyClass: phaseInfo.skyClass,
    phaseLabel: phaseInfo.label,
    emoji: phaseInfo.emoji
  };
}

function advanceTimeSubstep(clock, stepMinutes, openingHours) {
  const events = [];
  const prevMin = clock.gameMinutes ?? (clock.timeOfDay ?? 360);
  const nextMin = prevMin + stepMinutes;

  const prevMod = prevMin % 1440;
  const nextMod = nextMin % 1440;

  const prevHour = Math.floor(prevMod / 60);
  const nextHour = Math.floor(nextMod / 60);

  const prevPhase = getTimeOfDayPhase(prevMod).phase;
  const nextPhase = getTimeOfDayPhase(nextMod).phase;

  for (const [locId] of Object.entries(openingHours)) {
    const wasOpen = isLocationOpen(locId, { ...clock, gameMinutes: prevMin }, openingHours).open;
    const nowOpen = isLocationOpen(locId, { ...clock, gameMinutes: nextMin }, openingHours).open;
    if (wasOpen !== nowOpen) {
      events.push({ type: 'openStateChanged', locationId: locId, open: nowOpen, minute: nextMin });
    }
  }

  if (prevHour !== nextHour || Math.floor(prevMin / 60) !== Math.floor(nextMin / 60)) {
    events.push({ type: 'hourChanged', hour: nextHour, minuteOfDay: nextMod, gameMinutes: nextMin });
  }

  if (prevPhase !== nextPhase) {
    events.push({ type: 'phaseChanged', from: prevPhase, to: nextPhase, info: getTimeOfDayPhase(nextMod) });
  }

  let day = clock.day ?? 1;
  let month = clock.month ?? 1;
  let year = clock.year ?? 1;
  let totalDays = clock.totalDays ?? 0;
  let finished = clock.finished ?? false;

  const prevDayIndex = Math.floor(prevMin / 1440);
  const nextDayIndex = Math.floor(nextMin / 1440);

  if (nextDayIndex > prevDayIndex) {
    const daysGained = nextDayIndex - prevDayIndex;
    for (let d = 0; d < daysGained; d++) {
      totalDays += 1;
      day += 1;

      const monthLen = getDaysInMonth(month);
      let rolledMonth = false;
      let oldMonth = month;
      if (day > monthLen) {
        oldMonth = month;
        month += 1;
        day = 1;
        rolledMonth = true;
        if (month > 12) {
          month = 1;
          year += 1;
          events.push({ type: 'yearChanged', newYear: year });
        }
      }

      const dow = getDayOfWeek({ day, month, year });

      events.push({
        type: 'dayChanged',
        day,
        month,
        monthName: getMonthName(month),
        year,
        dayOfWeek: dow,
        dayName: DAYS_OF_WEEK[dow - 1] || 'Senin',
        totalDays
      });

      if (dow === 1) {
        events.push({ type: 'allowance_due', day, month, year, reason: 'weekly_allowance' });
      }

      if (rolledMonth) {
        events.push({ type: 'monthChanged', oldMonth, newMonth: month, monthName: getMonthName(month), day: 1, year });
      }
    }
  }

  const updatedClock = {
    ...clock,
    gameMinutes: nextMin,
    timeOfDay: nextMod,
    day,
    month,
    year,
    totalDays,
    finished
  };

  return { clock: updatedClock, events };
}

export function advanceTime(clock, minutes, reason = 'tick', openingHours = DEFAULT_OPENING_HOURS) {
  if (clock.paused || clock.finished || minutes <= 0) {
    return { clock, events: [] };
  }

  let currentClock = { ...clock };
  const allEvents = [];
  let remaining = Math.round(minutes);

  while (remaining > 0) {
    const step = Math.min(remaining, 5);
    const { clock: nextClock, events: stepEvents } = advanceTimeSubstep(currentClock, step, openingHours);
    currentClock = nextClock;
    allEvents.push(...stepEvents);
    remaining -= step;
  }

  return { clock: currentClock, events: allEvents };
}

export function tick(clock, deltaMs, openingHours = DEFAULT_OPENING_HOURS) {
  if (clock.paused || clock.finished) {
    return { clock, events: [] };
  }

  const accumulatedMs = (clock.accumulatedMs ?? 0) + deltaMs;
  const minutesToAdvance = Math.floor(accumulatedMs / 1000);
  const remainingMs = accumulatedMs % 1000;

  if (minutesToAdvance > 0) {
    const { clock: advancedClock, events } = advanceTime(
      { ...clock, accumulatedMs: remainingMs },
      minutesToAdvance,
      'tick',
      openingHours
    );
    return { clock: advancedClock, events };
  }

  return { clock: { ...clock, accumulatedMs: remainingMs }, events: [] };
}

export function advanceDay(clock, openingHours = DEFAULT_OPENING_HOURS) {
  return advanceTime(clock, 1440, 'advance_day', openingHours);
}

export function getTimeOfDay(clock) {
  const m = (clock.gameMinutes ?? (clock.timeOfDay ?? 360)) % 1440;
  return getTimeOfDayPhase(m).phase;
}

export function pauseClock(clock) {
  return { ...clock, paused: true };
}

export function resumeClock(clock) {
  return { ...clock, paused: false };
}

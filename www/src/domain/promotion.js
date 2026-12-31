/**
 * promotion.js — 4-Tier Career Promotion Ladder at PT Barox Jaya (Life Journey v26.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

import { getAverageStat } from './characterStats.js';

export const CAREER_RANKS = [
  {
    level: 0,
    id: 'junior',
    label: 'Junior',
    salaryMult: 1.0,
    requiredShifts: 0,
    requiredAvgStat: 0,
    bonusCash: 0,
    statBonus: {},
    perk: 'Gaji & shift standar PT Barox Jaya.'
  },
  {
    level: 1,
    id: 'staff',
    label: 'Staff',
    salaryMult: 1.2,
    requiredShifts: 6,
    requiredAvgStat: 30,
    bonusCash: 300000,
    statBonus: { komunikasi: 2, kerjaTim: 2 },
    perk: 'Gaji pokok & honor shift +20% permanen!'
  },
  {
    level: 2,
    id: 'senior',
    label: 'Senior',
    salaryMult: 1.45,
    requiredShifts: 14,
    requiredAvgStat: 42,
    bonusCash: 600000,
    statBonus: { kecerdasan: 3, finansial: 3 },
    perk: 'Gaji pokok & honor shift +45% permanen!'
  },
  {
    level: 3,
    id: 'manager',
    label: 'Manager',
    salaryMult: 1.8,
    requiredShifts: 24,
    requiredAvgStat: 55,
    bonusCash: 1200000,
    statBonus: { komunikasi: 4, finansial: 4, kerjaTim: 3 },
    perk: 'Puncak karier PT Barox Jaya: gaji & shift +80% permanen!'
  }
];

export function getRankByLevel(level = 0) {
  const safe = Math.max(0, Math.min(CAREER_RANKS.length - 1, Math.round(Number(level) || 0)));
  return CAREER_RANKS[safe];
}

export function getSalaryMultiplierForRank(level = 0) {
  return getRankByLevel(level).salaryMult;
}

export function evaluatePromotionEligibility(careerState, stats) {
  const rankLevel = Math.max(0, Math.min(3, Math.round(Number(careerState?.rankLevel) || 0)));
  const shifts = Math.max(0, Math.round(Number(careerState?.shiftsCompleted) || 0));
  const avgStat = getAverageStat(stats);

  if (rankLevel >= CAREER_RANKS.length - 1) {
    return {
      canPromote: false,
      isMaxRank: true,
      currentRank: getRankByLevel(rankLevel),
      nextRank: null,
      shifts,
      avgStat,
      reason: 'Selamat! Kamu sudah berada di puncak jabatan Manager PT Barox Jaya!'
    };
  }

  const nextRank = getRankByLevel(rankLevel + 1);
  const missing = [];
  if (!careerState?.jobId) missing.push('Aktif bekerja penuh waktu di PT Barox Jaya terlebih dahulu');
  if (shifts < nextRank.requiredShifts) missing.push(`Total shift ${shifts}/${nextRank.requiredShifts}`);
  if (avgStat < nextRank.requiredAvgStat) missing.push(`Rata-rata stat ${avgStat}/${nextRank.requiredAvgStat}`);

  return {
    canPromote: missing.length === 0,
    isMaxRank: false,
    currentRank: getRankByLevel(rankLevel),
    nextRank,
    shifts,
    avgStat,
    reason: missing.length === 0
      ? `Siap promosi ke jabatan ${nextRank.label} (${nextRank.perk})!`
      : `Syarat ${nextRank.label}: ${missing.join(' · ')}.`
  };
}

export function promoteCareerRank(careerState, stats) {
  const ev = evaluatePromotionEligibility(careerState, stats);
  if (!ev.canPromote || !ev.nextRank) {
    return { ok: false, career: careerState, reason: ev.reason };
  }
  return {
    ok: true,
    newRank: ev.nextRank,
    bonusCash: ev.nextRank.bonusCash,
    statBonus: ev.nextRank.statBonus,
    career: {
      ...(careerState || {}),
      rankLevel: ev.nextRank.level,
      rankLabel: ev.nextRank.label
    }
  };
}

/**
 * endgameMissions.js — Long-Term Endless Missions M14–M20 (Life Journey v26.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

import { getTotalPortfolioValue } from './investment.js';
import { getTotalDepositsValue } from './bank.js';

export const ENDGAME_MISSION_DEFS = [
  { id: 'M14', title: 'Lulus Sarjana Cumlaude di Universitas Barox' },
  { id: 'M15', title: 'Raih Promosi Staff atau Senior di PT Barox Jaya' },
  { id: 'M16', title: 'Capai Puncak Jabatan Manager PT Barox Jaya' },
  { id: 'M17', title: 'Capai Total Omzet UMKM Mandiri Rp1.000.000' },
  { id: 'M18', title: 'Bangun Portofolio Investasi & Deposito Rp10.000.000' },
  { id: 'M19', title: 'Rayakan Minimal 2 Festival Tahunan' },
  { id: 'M20', title: 'Miliki Rumah Impian Sendiri (Bebas Sewa Permanen)' }
];

export function evaluateEndgameMissionStatus(state = {}) {
  const acad = state.academics || {};
  const career = state.career || {};
  const umkm = state.umkm || {};
  const ownership = state.ownership || {};
  const festivals = state.festivals || {};
  const combinedInvest = getTotalPortfolioValue(state.investment) + getTotalDepositsValue(state.bank);

  return {
    M14: Boolean(acad.graduated && String(acad.graduationPredicate || '').toLowerCase().includes('cumlaude')),
    M15: (career.rankLevel || 0) >= 1,
    M16: (career.rankLevel || 0) >= 3,
    M17: (umkm.totalRevenue || 0) >= 1000000,
    M18: combinedInvest >= 10000000,
    M19: (festivals.totalCelebrated || 0) >= 2,
    M20: Boolean(ownership.owned)
  };
}

/**
 * Append missing M14–M20 entries for Post-SMA players & update completion flags.
 * Returns { missions, newlyCompleted }.
 */
export function syncEndgameMissions(state = {}) {
  const base = Array.isArray(state.missions) ? state.missions.map(m => ({ ...m })) : [];
  const isPostSma = state.lifeStage?.stage === 'post_sma';
  if (!isPostSma) return { missions: base, newlyCompleted: [] };

  const statusMap = evaluateEndgameMissionStatus(state);
  const byId = new Map(base.map(m => [m.id, m]));
  const newlyCompleted = [];

  for (const def of ENDGAME_MISSION_DEFS) {
    const done = Boolean(statusMap[def.id]);
    const existing = byId.get(def.id);
    if (!existing) {
      base.push({ id: def.id, title: def.title, completed: done });
      if (done) newlyCompleted.push(def.id);
    } else if (!existing.completed && done) {
      existing.completed = true;
      newlyCompleted.push(def.id);
    }
  }
  return { missions: base, newlyCompleted };
}

/**
 * notificationBadges.js — Pure HarmoniOS Live Notification Badge Engine (v21.0).
 * Zero DOM / Phaser dependencies (100% unit-testable in Node.js!).
 *
 * Computes actionable per-app badges (Grid + Bottom Dock) and the aggregate
 * HUD "Menu HP" red alert badge so players never miss:
 *  - Unseen NPC Heart Events (Stage 5+)
 *  - Overdue Rent / Tuition or Post-SMA pathway setup
 *  - Broken Phone Charger (E11)
 *  - Unclaimed Monthly SMA Allowance
 *  - Graduation Exam / Bab 5 Ending readiness
 */

import { NPC_REGISTRY, normalizeAffinity } from '../../domain/affinity.js';
import { getHeartEventChapterForNpc, hasSeenChapter } from '../../domain/story.js';
import { normalizeLifeStage, checkGraduationEligibility } from '../../domain/lifeStage.js';
import { normalizeHousing } from '../../domain/housing.js';
import { normalizeCareer } from '../../domain/career.js';
import { checkEndingEligibility } from '../../domain/ending.js';

/**
 * Compute live per-app badges & aggregate HUD alert counter from game state.
 * @param {object} state
 * @returns {{
 *   perApp: Record<string, { text: string, tone: 'urgent'|'info'|'ok', reason: string }>,
 *   hudAlertCount: number,
 *   reasons: string[]
 * }}
 */
export function computePhoneBadges(state = {}) {
  const perApp = {};
  const reasons = [];
  let hudAlertCount = 0;

  const ls = normalizeLifeStage(state.lifeStage, state.clock);
  const housing = normalizeHousing(state.housing);
  const career = normalizeCareer(state.career);
  const affinity = normalizeAffinity(state.affinity);
  const flags = state.flags || {};
  const clock = state.clock || { day: 1, month: 1, year: 1 };

  // 1. Kontak & Keakraban — unseen Stage 5+ Heart Events!
  let unseenHearts = 0;
  for (const npcId of Object.keys(NPC_REGISTRY)) {
    const stage = affinity[npcId]?.stage || 3;
    if (stage >= 5) {
      const ch = getHeartEventChapterForNpc(npcId);
      if (ch && !hasSeenChapter(state.story, ch.id)) {
        unseenHearts++;
      }
    }
  }
  if (unseenHearts > 0) {
    perApp.kontak = {
      text: String(unseenHearts),
      tone: 'urgent',
      reason: `${unseenHearts} Side-Story keakraban siap dibuka`
    };
    hudAlertCount += unseenHearts;
    reasons.push(perApp.kontak.reason);
  }

  // 2. Karier & Kos — overdue bills OR Post-SMA needs pathway/housing choice!
  const hasOverdueBill = Boolean(housing.rentOverdue || career.tuitionOverdue);
  const needsPostSmaSetup = ls.stage === 'post_sma' && !career.collegeTierId && !career.jobId;
  if (hasOverdueBill) {
    perApp.karier = {
      text: '!',
      tone: 'urgent',
      reason: housing.rentOverdue ? 'Tagihan sewa kos/apartemen jatuh tempo' : 'Tagihan UKT kuliah perlu dilunasi'
    };
    hudAlertCount += 1;
    reasons.push(perApp.karier.reason);
  } else if (needsPostSmaSetup) {
    perApp.karier = {
      text: '!',
      tone: 'urgent',
      reason: 'Pilih jalur Kuliah / Kerja Pasca-SMA'
    };
    hudAlertCount += 1;
    reasons.push(perApp.karier.reason);
  }

  // 3. Tabungan & Dompet — broken charger OR unclaimed monthly SMA allowance (month >= 2)!
  const curMonth = Math.max(1, clock.month || 1);
  const curYear = Math.max(1, clock.year || 1);
  const allowanceKey = curYear > 1 ? `received_allowance_y${curYear}_m${curMonth}` : `received_allowance_month${curMonth}`;
  const allowanceReady = ls.stage === 'sma' && (curMonth >= 2 || curYear > 1) && !flags[allowanceKey];
  if (flags.charger_broken) {
    perApp.setelan = {
      text: '!',
      tone: 'urgent',
      reason: 'Charger HP rusak — servis di Beranda HP'
    };
    hudAlertCount += 1;
    reasons.push('Charger HP rusak');
  }
  if (allowanceReady) {
    perApp.tabungan = {
      text: '!',
      tone: 'urgent',
      reason: 'Uang saku bulanan dari Ibu sudah bisa diambil di Rumah'
    };
    hudAlertCount += 1;
    reasons.push('Uang saku bulanan siap diambil');
  }

  // 4. Misi — Graduation Exam / Ending climax readiness (urgent) OR active mission count (info)
  const gradReady = ls.stage === 'sma' && checkGraduationEligibility(state).eligible;
  const endingReady = ls.stage === 'post_sma' && !hasSeenChapter(state.story, 'ch5_puncak_kemandirian') && checkEndingEligibility(state).eligible;
  const activeMissions = (state.missions || []).filter(m => !m.completed).length;

  if (gradReady) {
    perApp.misi = { text: '!', tone: 'urgent', reason: 'Ujian Kelulusan SMA sudah siap diikuti!' };
    hudAlertCount += 1;
    reasons.push('Ujian Kelulusan SMA siap');
  } else if (endingReady) {
    perApp.misi = { text: '!', tone: 'urgent', reason: 'Bab 5 & Tonggak Masa Depan siap dibuka!' };
    hudAlertCount += 1;
    reasons.push('Bab 5 siap dibuka');
  } else if (activeMissions > 0) {
    perApp.misi = { text: String(activeMissions), tone: 'info', reason: `${activeMissions} misi aktif` };
  }

  return {
    perApp,
    hudAlertCount,
    reasons
  };
}

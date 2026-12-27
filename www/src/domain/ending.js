/**
 * ending.js — Multiple Life Endings & Epilogue Evaluator for Life Journey (v10.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Evaluates the player's entire journey from Class 12 SMA into Post-SMA independence
 * across 3 distinct canonical Life Endings + Special Achievement Titles:
 *   1. ending_sarjana     — Sarjana Mandiri Berprestasi (Academic & Scholarship Mastery)
 *   2. ending_profesional — Profesional Muda Merdeka Finansial (Career & Wealth Mastery)
 *   3. ending_pejuang     — Pejuang Mandiri & Sahabat Kota Harmoni (Resilience, Community & Balance)
 */

import { getCash, getSavings, getNetWorth } from './ledger.js';
import { normalizeStats, getAverageStat } from './characterStats.js';
import { normalizeAffinity } from './affinity.js';
import { normalizeHousing, getHousingInfo } from './housing.js';
import { normalizeCareer, getJobById, getCollegeTierById } from './career.js';
import { normalizeLifeStage } from './lifeStage.js';

export const LIFE_ENDINGS = {
  ending_sarjana: {
    id: 'ending_sarjana',
    chapterId: 'ending_sarjana',
    badge: 'ENDING I · JALUR AKADEMIK',
    title: 'Sarjana Mandiri Berprestasi',
    subtitle: 'Menembus Universitas Harmoni dengan kecerdasan, disiplin finansial, dan kemandirian sejati.',
    accent: '#2B6CB0',
    bgTint: '#EEF6FF',
    imageTemplate: 'assets/stories/ending_sarjana_{gender}.webp',
    epilogueNote: 'Dengan prestasi akademik yang cemerlang dan tabungan yang terjaga rapi, masa depanmu di Universitas Harmoni terbuka luas menuju karier profesional kelas atas.'
  },
  ending_profesional: {
    id: 'ending_profesional',
    chapterId: 'ending_profesional',
    badge: 'ENDING II · JALUR KARIER & KEMANDIRIAN',
    title: 'Profesional Muda Merdeka Finansial',
    subtitle: 'Meniti karier cemerlang di Pusat Kota Harmoni dengan hunian mandiri dan dana darurat kokoh.',
    accent: '#2E8B57',
    bgTint: '#ECFBF0',
    imageTemplate: 'assets/stories/ending_profesional_{gender}.webp',
    epilogueNote: 'Etos kerjamu di Gedung Perkantoran Harmoni membuahkan kepercayaan besar. Kamu sukses membayar sewa tepat waktu sekaligus membangun fondasi kekayaan sejak usia muda.'
  },
  ending_pejuang: {
    id: 'ending_pejuang',
    chapterId: 'ending_pejuang',
    badge: 'ENDING III · JALUR KESEIMBANGAN & PERSAHABATAN',
    title: 'Pejuang Mandiri & Sahabat Kota Harmoni',
    subtitle: 'Tumbuh tangguh lewat pengalaman nyata, persahabatan erat, dan langkah mandiri di Kota Harmoni.',
    accent: '#C46B2B',
    bgTint: '#FFF7E8',
    imageTemplate: 'assets/stories/ending_pejuang_{gender}.webp',
    epilogueNote: 'Hidup bukan hanya tentang angka di rekening, tapi tentang karakter, ketangguhan menghadapi ujian, dan orang-orang yang tumbuh bersamamu di Kota Harmoni.'
  }
};

/**
 * Check whether the player is eligible to trigger Bab 5 & the Ending Evaluation.
 * Triggers naturally once Post-SMA AND:
 *  - Month >= 3, OR
 *  - Completed >= 4 Post-SMA activities (shifts + classes) AND living in Kos/Apartemen (or Net Worth >= Rp2.000.000)
 */
export function checkEndingEligibility(state) {
  const ls = normalizeLifeStage(state?.lifeStage, state?.clock);
  if (ls.stage !== 'post_sma') {
    return {
      eligible: false,
      reason: 'Selesaikan dulu Ujian Kelulusan SMA dan jalani kehidupan Pasca-SMA di Pusat Kota.'
    };
  }
  const month = state?.clock?.month || 1;
  const career = normalizeCareer(state?.career);
  const housing = normalizeHousing(state?.housing);
  const netWorth = getNetWorth(state?.ledger);
  const shifts = career.shiftsCompleted || 0;
  const hasPath = Boolean(career.collegeTierId || career.jobId || career.partTimeJobId);
  const hasIndependentHousing = housing.currentHousingId !== 'rumah_ortu';

  if (month >= 3 || (hasPath && (shifts >= 3 || hasIndependentHousing || netWorth >= 2000000))) {
    return {
      eligible: true,
      reason: 'Perjalananmu di Pusat Kota sudah matang untuk membuka Bab 5 & Epilog Masa Depan!'
    };
  }

  return {
    eligible: false,
    reason: 'Pilih jalur Kuliah/Kerja di Pusat Kota dan sewa Kos/Apartemen atau capai Bulan 3 untuk membuka Bab 5 & Epilog!'
  };
}

/**
 * Compute the player's canonical Life Ending, score summary, and special achievement titles!
 * @param {object} state
 */
export function evaluateLifeEnding(state) {
  const stats = normalizeStats(state?.stats);
  const avgStat = getAverageStat(stats);
  const cash = getCash(state?.ledger);
  const savings = getSavings(state?.ledger);
  const netWorth = cash + savings;
  const ls = normalizeLifeStage(state?.lifeStage, state?.clock);
  const housing = normalizeHousing(state?.housing);
  const housingInfo = getHousingInfo(housing);
  const career = normalizeCareer(state?.career);
  const job = career.jobId ? getJobById(career.jobId) : (career.partTimeJobId ? getJobById(career.partTimeJobId) : null);
  const college = career.collegeTierId ? getCollegeTierById(career.collegeTierId) : null;
  const affinity = normalizeAffinity(state?.affinity);
  const flags = state?.flags || {};

  const closeFriendsCount = Object.values(affinity).filter(a => (a?.stage || 0) >= 5).length;
  const heartEventsCount = (state?.story?.seenChapters || []).filter(id => id.startsWith('heart_')).length;

  // Determine Ending I / II / III cleanly based on pathway, stats & financial mastery
  const isAcademicPath = Boolean(college) && (ls.pathway === 'kuliah' || stats.kecerdasan >= 28);
  const isCareerMastery = Boolean(career.jobId) && (netWorth >= 2000000 || housing.currentHousingId === 'apartemen_studio' || !housing.rentOverdue);

  let endingDef;
  if (isAcademicPath && (!career.jobId || stats.kecerdasan >= stats.finansial)) {
    endingDef = LIFE_ENDINGS.ending_sarjana;
  } else if (isCareerMastery) {
    endingDef = LIFE_ENDINGS.ending_profesional;
  } else if (isAcademicPath) {
    endingDef = LIFE_ENDINGS.ending_sarjana;
  } else {
    endingDef = LIFE_ENDINGS.ending_pejuang;
  }

  // Compute Special Titles / Milestones earned during the playthrough
  const titles = [];
  if (flags.helped_family_motor) {
    titles.push('Pahlawan Keluarga (Dana Darurat untuk Ayah)');
  }
  if (flags.fomo_choice === 'negotiate') {
    titles.push('Negosiator Anti-FOMO');
  } else if (flags.fomo_choice === 'save') {
    titles.push('Penjaga Anggaran Disiplin');
  }
  if (savings >= 1000000) {
    titles.push('Penabung Andal (Tabungan ≥ Rp1 Juta)');
  }
  if (college?.id === 'beasiswa_penuh') {
    titles.push('Peraih Beasiswa Penuh Universitas Harmoni');
  }
  if (housing.currentHousingId === 'apartemen_studio') {
    titles.push('Penghuni Apartemen Studio Mandiri');
  }
  if (closeFriendsCount >= 3 || heartEventsCount >= 2) {
    titles.push(`Sahabat Sejati Kota Harmoni (${closeFriendsCount} NPC Tahap 5+)`);
  }
  if ((state?.eventsResolved || 0) >= 3) {
    titles.push(`Bijak Hadapi Dilema (${state.eventsResolved} Keputusan Finansial)`);
  }
  if (titles.length === 0) {
    titles.push('Lulusan Tangguh Kota Harmoni');
  }

  // Overall Literacy & Life Score (0..100)
  const wealthScore = Math.min(30, Math.round((netWorth / 2500000) * 30));
  const statScore = Math.min(35, Math.round((avgStat / 50) * 35));
  const bondScore = Math.min(18, closeFriendsCount * 4 + heartEventsCount * 4);
  const milestoneScore = Math.min(22,
    (flags.helped_family_motor ? 6 : 0) +
    (housing.currentHousingId !== 'rumah_ortu' ? 5 : 0) +
    (!housing.rentOverdue ? 4 : 0) +
    (college?.id === 'beasiswa_penuh' ? 5 : (college ? 2 : 0)) +
    ((state?.eventsResolved || 0) >= 3 ? 3 : 0)
  );
  const totalScore = Math.min(100, Math.max(40, wealthScore + statScore + bondScore + milestoneScore));

  let rank = 'A';
  if (totalScore >= 88) rank = 'S';
  else if (totalScore >= 74) rank = 'A';
  else if (totalScore >= 58) rank = 'B';
  else rank = 'C';

  return {
    ending: endingDef,
    rank,
    totalScore,
    titles,
    summary: {
      age: ls.age,
      month: state?.clock?.month || 1,
      cash,
      savings,
      netWorth,
      avgStat,
      housingName: housingInfo.name,
      collegeName: college?.name || 'Belum Kuliah',
      jobTitle: job?.title || 'Belum Bekerja',
      closeFriendsCount,
      heartEventsCount,
      eventsResolved: state?.eventsResolved || 0
    }
  };
}

/**
 * ending.js — Multiple Life Endings & Epilogue Evaluator for Life Journey (v10.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Evaluates the player's entire journey from Class 12 SMA into Post-SMA independence
 * across 3 distinct canonical Life Endings + Special Achievement Titles:
 *   1. ending_sarjana     — Sarjana Mandiri Berprestasi (Academic & Scholarship Mastery)
 *   2. ending_profesional — Profesional Muda Merdeka Finansial (Career & Wealth Mastery)
 *   3. ending_pejuang     — Pejuang Mandiri & Sahabat Kampung Halaman (Resilience, Community & Balance)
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
    badge: 'TONGGAK I · JALUR AKADEMIK',
    title: 'Sarjana Mandiri Berprestasi',
    subtitle: 'Menembus Universitas dengan kecerdasan, disiplin finansial, dan kemandirian sejati.',
    accent: '#2B6CB0',
    bgTint: '#EEF6FF',
    imageTemplate: 'assets/stories/ending_sarjana_{gender}.webp',
    epilogueNote: 'Ini bukan akhir permainan! Kamu tetap bisa melanjutkan kuliah, menaikkan seluruh kemampuan hingga 100, bergonta-ganti pekerjaan, dan mempererat hubungan dengan semua warga.'
  },
  ending_profesional: {
    id: 'ending_profesional',
    chapterId: 'ending_profesional',
    badge: 'TONGGAK II · JALUR KARIER MANDIRI',
    title: 'Profesional Muda Merdeka Finansial',
    subtitle: 'Meniti karier cemerlang di Pusat Kota dengan hunian mandiri dan dana darurat kokoh.',
    accent: '#2E8B57',
    bgTint: '#ECFBF0',
    imageTemplate: 'assets/stories/ending_profesional_{gender}.webp',
    epilogueNote: 'Ini baru awal perjalanan kariermu! Kamu tetap bebas berpindah bidang kerja, upgrade hunian, mengambil kuliah, menaikkan stat, dan berinteraksi dengan seluruh karakter.'
  },
  ending_pejuang: {
    id: 'ending_pejuang',
    chapterId: 'ending_pejuang',
    badge: 'TONGGAK III · KESEIMBANGAN & PERSAHABATAN',
    title: 'Pejuang Mandiri & Sahabat Kampung',
    subtitle: 'Tumbuh tangguh lewat pengalaman nyata, persahabatan erat, dan langkah mandiri dari Kampung Halaman ke Pusat Kota.',
    accent: '#C46B2B',
    bgTint: '#FFF7E8',
    imageTemplate: 'assets/stories/ending_pejuang_{gender}.webp',
    epilogueNote: 'Perjalanan Pasca-SMA terus berlanjut tanpa batas! Terus latih kemampuanmu, coba berbagai karier baru, dan jalin kisah seru bersama semua warga.'
  }
};

/**
 * Check whether the player is eligible to trigger Bab 5 & the Ending Evaluation (v14.0 Realistic Pacing).
 * Requires Post-SMA independence AND real lived experience:
 *  - Independent housing (Kos / Apartemen, not rumah_ortu)
 *  - At least 6 shifts/classes completed (OR Month >= 3 in Post-SMA)
 *  - Has passed at least 1 monthly billing cycle (month >= 2 or lastRentPaidMonth > 0) without rent overdue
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
  const totalWorkStudy = (career.shiftsCompleted || 0) + (career.classesAttended || 0);
  const hasPath = Boolean(career.collegeTierId || career.jobId || career.partTimeJobId);
  const hasIndependentHousing = housing.currentHousingId !== 'rumah_ortu';
  const passedBillingCycle = month >= 2 || (housing.lastRentPaidMonth || 0) > 0;

  if (month >= 3 || (hasPath && hasIndependentHousing && passedBillingCycle && totalWorkStudy >= 6 && !housing.rentOverdue)) {
    return {
      eligible: true,
      reason: 'Perjalananmu di Pusat Kota sudah matang untuk membuka Bab 5 & Tonggak Masa Depan!'
    };
  }

  return {
    eligible: false,
    reason: `Jalani dulu hidup mandiri: pilih Kuliah/Kerja, sewa Kos/Apartemen, capai ≥ 6 shift/kelas (saat ini ${totalWorkStudy}/6), dan lewati minimal 1 bulan tagihan lunas!`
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
  const netWorth = getNetWorth(state?.ledger);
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
    titles.push(`Sahabat Sejati Kampung & Kota (${closeFriendsCount} NPC Tahap 5+)`);
  }
  if ((state?.eventsResolved || 0) >= 3) {
    titles.push(`Bijak Hadapi Dilema (${state.eventsResolved} Keputusan Finansial)`);
  }
  if (flags.post_sma_ambition === 'kuliah' && college) {
    titles.push('Konsisten Menepati Visi Akademik');
  } else if (flags.post_sma_ambition === 'kerja' && career.jobId) {
    titles.push('Konsisten Meniti Karier Mandiri');
  } else if (flags.post_sma_ambition === 'balance' && college && career.partTimeJobId) {
    titles.push('Master Keseimbangan Kuliah & Kerja');
  }
  if (titles.length === 0) {
    titles.push('Lulusan Tangguh Kampung Halaman');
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

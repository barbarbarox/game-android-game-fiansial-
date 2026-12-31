/**
 * career.js — Post-SMA College, Part-Time Jobs, and Full-Time Careers (Life Journey v7).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Uses the player's 6 SMA stats directly to unlock scholarships, jobs, salaries,
 * and ongoing skill growth while working or studying!
 */

import { normalizeStats } from './characterStats.js';
import { getSalaryMultiplierForRank, getRankByLevel } from './promotion.js';

export const COLLEGE_TIERS = [
  {
    id: 'beasiswa_penuh',
    name: 'Beasiswa Penuh Prestasi',
    monthlyTuition: 0,
    requirements: { kecerdasan: 55, finansial: 35 },
    badge: 'GRATIS UKT',
    description: 'Bebas biaya kuliah bulanan berkat kecerdasan dan kedisiplinan finansial selama SMA!'
  },
  {
    id: 'beasiswa_parsial',
    name: 'Beasiswa Parsial (50%)',
    monthlyTuition: 350000,
    requirements: { kecerdasan: 35 },
    badge: 'HEMAT 50%',
    description: 'Potongan separuh biaya kuliah bulanan (Rp350.000/bulan).'
  },
  {
    id: 'reguler',
    name: 'Jalur Reguler',
    monthlyTuition: 750000,
    requirements: {},
    badge: 'TERBUKA',
    description: 'Jalur kuliah reguler (Rp750.000/bulan). Bisa dibantu dengan kerja sambilan!'
  }
];

export const FULL_TIME_JOBS = [
  {
    id: 'kerja_operasional',
    title: 'Staf Operasional Junior',
    department: 'Operasional & Logistik',
    monthlySalary: 2200000,
    shiftPay: 110000,
    shiftMinutes: 240,
    requirements: {},
    statGains: { kekuatan: 3, kerjaTim: 3, finansial: 1 },
    description: 'Pekerjaan entry-level terbuka untuk semua lulusan SMA. Melatih ketahanan fisik & kerja tim.'
  },
  {
    id: 'kerja_marketing',
    title: 'Marketing & Public Relations',
    department: 'Komunikasi & Brand',
    monthlySalary: 3200000,
    shiftPay: 160000,
    shiftMinutes: 240,
    requirements: { komunikasi: 35, penampilan: 30 },
    statGains: { komunikasi: 4, penampilan: 3, kerjaTim: 2 },
    description: 'Mengelola relasi klien & kampanye produk. Butuh komunikasi lancar dan penampilan menarik.'
  },
  {
    id: 'kerja_trainer',
    title: 'Personal Trainer Profesional',
    department: 'Kebugaran & Kesehatan',
    monthlySalary: 3400000,
    shiftPay: 170000,
    shiftMinutes: 240,
    requirements: { kekuatan: 45, komunikasi: 25 },
    statGains: { kekuatan: 5, komunikasi: 3 },
    description: 'Membimbing kebugaran klien di pusat kebugaran & korporat. Gaji menjanjikan!'
  },
  {
    id: 'kerja_analis',
    title: 'Analis Keuangan Junior',
    department: 'Finansial & Akuntansi',
    monthlySalary: 3900000,
    shiftPay: 195000,
    shiftMinutes: 240,
    requirements: { kecerdasan: 45, finansial: 40 },
    statGains: { kecerdasan: 4, finansial: 4 },
    description: 'Karier bergengsi dengan gaji tertinggi bagi lulusan cerdas yang disiplin mengelola keuangan.'
  }
];

export const PART_TIME_JOBS = [
  {
    id: 'sambilan_barista',
    title: 'Barista Kafe Paruh Waktu',
    shiftPay: 65000,
    shiftMinutes: 150,
    requirements: { komunikasi: 25 },
    statGains: { komunikasi: 3, kerjaTim: 2 },
    description: 'Shift sore fleksibel untuk mahasiswa. Melatih komunikasi & pelayanan.'
  },
  {
    id: 'sambilan_asisten',
    title: 'Asisten Perpustakaan & Lab',
    shiftPay: 85000,
    shiftMinutes: 150,
    requirements: { kecerdasan: 35 },
    statGains: { kecerdasan: 3, komunikasi: 2 },
    description: 'Membantu riset & administrasi kampus dengan bayaran tinggi.'
  },
  {
    id: 'sambilan_kru_event',
    title: 'Kru Event & Turnamen',
    shiftPay: 75000,
    shiftMinutes: 150,
    requirements: { kerjaTim: 30 },
    statGains: { kerjaTim: 4, komunikasi: 2 },
    description: 'Mengelola acara komunitas & turnamen kota bersama tim.'
  },
  {
    id: 'sambilan_gym',
    title: 'Asisten Pelatih Gym',
    shiftPay: 75000,
    shiftMinutes: 150,
    requirements: { kekuatan: 30 },
    statGains: { kekuatan: 4, komunikasi: 1 },
    description: 'Membantu Coach Tegar di Gym Kampung sambil menjaga kebugaran.'
  }
];

export const REQUIRED_MONTHLY_SHIFTS = 6;
export const BASE_SALARY_RATIO = 0.6;

export function createCareerState() {
  return {
    pathway: null,           // null | 'kuliah' | 'kerja'
    collegeTierId: null,     // 'beasiswa_penuh' | 'beasiswa_parsial' | 'reguler'
    jobId: null,             // full-time job id
    jobTitle: null,
    partTimeJobId: null,     // optional part-time job while in college
    partTimeTitle: null,
    shiftsCompleted: 0,
    shiftsThisMonth: 0,
    classesAttended: 0,
    classesThisMonth: 0,
    rankLevel: 0,
    rankLabel: 'Junior',
    lastSalaryMonth: 0,
    lastTuitionPaidMonth: 0,
    tuitionOverdue: false
  };
}

export function normalizeCareer(raw) {
  const def = createCareerState();
  if (!raw || typeof raw !== 'object') return def;
  const rankLevel = Math.max(0, Math.min(3, Math.round(raw.rankLevel || 0)));
  return {
    ...def,
    ...raw,
    rankLevel,
    rankLabel: getRankByLevel(rankLevel).label,
    shiftsCompleted: Math.max(0, Math.round(raw.shiftsCompleted || 0)),
    shiftsThisMonth: Math.max(0, Math.round(raw.shiftsThisMonth || 0)),
    classesAttended: Math.max(0, Math.round(raw.classesAttended || 0)),
    classesThisMonth: Math.max(0, Math.round(raw.classesThisMonth || 0))
  };
}

/**
 * Compute hybrid monthly base salary payout for a full-time employee at month rollover:
 *  - >= 6 shifts completed this month -> 100% of Base Salary (60% of monthlySalary)
 *  - 3..5 shifts completed -> pro-rata share of Base Salary
 *  - < 3 shifts -> Rp0 (attendance warning from HR)
 * Note: Individual shifts ALSO pay immediate daily shiftPay upon completion!
 */
export function computeMonthlyBaseSalary(careerState) {
  const c = normalizeCareer(careerState);
  if (!c.jobId) return { amount: 0, tier: 'none', shifts: c.shiftsThisMonth, required: REQUIRED_MONTHLY_SHIFTS, job: null, message: '' };
  const job = FULL_TIME_JOBS.find(j => j.id === c.jobId);
  if (!job) return { amount: 0, tier: 'none', shifts: c.shiftsThisMonth, required: REQUIRED_MONTHLY_SHIFTS, job: null, message: '' };

  const rankMult = getSalaryMultiplierForRank(c.rankLevel);
  const fullBase = Math.round(job.monthlySalary * BASE_SALARY_RATIO * rankMult);
  if (c.shiftsThisMonth >= REQUIRED_MONTHLY_SHIFTS) {
    return {
      amount: fullBase,
      tier: 'full',
      shifts: c.shiftsThisMonth,
      required: REQUIRED_MONTHLY_SHIFTS,
      job,
      message: `Gaji Pokok ${job.title} cair penuh (+Rp${fullBase.toLocaleString('id-ID')})`
    };
  }
  if (c.shiftsThisMonth >= 3) {
    const prorated = Math.round((fullBase * c.shiftsThisMonth) / REQUIRED_MONTHLY_SHIFTS / 10000) * 10000;
    return {
      amount: prorated,
      tier: 'prorata',
      shifts: c.shiftsThisMonth,
      required: REQUIRED_MONTHLY_SHIFTS,
      job,
      message: `Gaji Pokok ${job.title} pro-rata (${c.shiftsThisMonth}/${REQUIRED_MONTHLY_SHIFTS} shift: +Rp${prorated.toLocaleString('id-ID')})`
    };
  }
  return {
    amount: 0,
    tier: 'warning',
    shifts: c.shiftsThisMonth,
    required: REQUIRED_MONTHLY_SHIFTS,
    job,
    message: `Evaluasi HR Pak Hendra: kehadiran ${job.title} baru ${c.shiftsThisMonth}/${REQUIRED_MONTHLY_SHIFTS} shift — Gaji Pokok bulan ini tertahan.`
  };
}

/** Check if player stats satisfy a requirement object like { kecerdasan: 45, finansial: 40 }. */
export function meetsRequirements(stats, requirements = {}) {
  const s = normalizeStats(stats);
  const missing = [];
  for (const [key, minVal] of Object.entries(requirements || {})) {
    if ((s[key] || 0) < minVal) {
      missing.push({ stat: key, required: minVal, current: s[key] || 0 });
    }
  }
  return { met: missing.length === 0, missing };
}

export function getBestCollegeTier(stats) {
  for (const tier of COLLEGE_TIERS) {
    if (meetsRequirements(stats, tier.requirements).met) {
      return tier;
    }
  }
  return COLLEGE_TIERS[COLLEGE_TIERS.length - 1];
}

export function getJobById(jobId) {
  return FULL_TIME_JOBS.find(j => j.id === jobId)
    || PART_TIME_JOBS.find(j => j.id === jobId)
    || null;
}

export function getCollegeTierById(tierId) {
  return COLLEGE_TIERS.find(t => t.id === tierId) || COLLEGE_TIERS[2];
}

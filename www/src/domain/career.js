/**
 * career.js — Post-SMA College, Part-Time Jobs, and Full-Time Careers (Life Journey v7).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Uses the player's 6 SMA stats directly to unlock scholarships, jobs, salaries,
 * and ongoing skill growth while working or studying!
 */

import { normalizeStats } from './characterStats.js';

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
    description: 'Membantu Coach Tegar di Gym Harmoni sambil menjaga kebugaran.'
  }
];

export function createCareerState() {
  return {
    pathway: null,           // null | 'kuliah' | 'kerja'
    collegeTierId: null,     // 'beasiswa_penuh' | 'beasiswa_parsial' | 'reguler'
    jobId: null,             // full-time job id
    jobTitle: null,
    partTimeJobId: null,     // optional part-time job while in college
    partTimeTitle: null,
    shiftsCompleted: 0,
    classesAttended: 0,
    lastSalaryMonth: 0,
    lastTuitionPaidMonth: 0,
    tuitionOverdue: false
  };
}

export function normalizeCareer(raw) {
  const def = createCareerState();
  if (!raw || typeof raw !== 'object') return def;
  return { ...def, ...raw };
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

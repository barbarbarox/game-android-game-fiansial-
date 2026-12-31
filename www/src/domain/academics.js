/**
 * academics.js — Real University Academic System for Universitas Barox (Life Journey v22.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Features:
 *  - 3 Indonesian University Majors (Manajemen Keuangan S.E., Teknik Informatika S.Kom., Ilmu Komunikasi S.I.Kom.)
 *  - Semester 1–8 progression with SKS tracking (18 SKS / semester, 144 SKS total)
 *  - Mid-Term (UTS at >= 9 SKS) & Final Exam (UAS at >= 18 SKS) with curated interactive Indonesian quiz questions
 *  - Dynamic Semester IPS & Cumulative IPK (0.00–4.00) computed from real stats, study quality & exam answers
 *  - Dynamic IPK-based Scholarship Auto-Evaluation (IPK >= 3.50 -> Beasiswa Penuh GRATIS UKT; IPK >= 3.10 -> Parsial 50%)
 *  - 3 Campus Student Clubs / UKM (Bisnis & Investasi, Olahraga & Kebugaran, Media & Seni)
 *  - Semester 7–8 Skripsi (Thesis) research workflow guided by Prof. Darmawan
 *  - Official Wisuda Sarjana (Graduation Ceremony) at Auditorium Universitas Barox with Cumlaude/Sangat Memuaskan/Memuaskan honors!
 */

import { getAbsoluteDayKey } from './clock.js';

export const SEMESTER_SKS_TARGET = 18;
export const UTS_SKS_THRESHOLD = 9;
export const MAX_SEMESTER = 8;
export const WISUDA_GRANT_AMOUNT = 1500000;

export const CAMPUS_MAJORS = [
  {
    id: 'manajemen_keuangan',
    name: 'Manajemen & Literasi Keuangan',
    degreeSuffix: 'S.E.',
    faculty: 'Fakultas Ekonomi & Bisnis Barox',
    primaryStat: 'finansial',
    skripsiTopic: 'Strategi Kemandirian Finansial & Investasi Sehat Generasi Muda',
    desc: 'Fokus pada pengelolaan aset, anggaran, bisnis UMKM, dan literasi investasi.'
  },
  {
    id: 'teknik_informatika',
    name: 'Sains Komputer & Informatika',
    degreeSuffix: 'S.Kom.',
    faculty: 'Fakultas Sains & Teknologi',
    primaryStat: 'kecerdasan',
    skripsiTopic: 'Perancangan Aplikasi Manajemen Anggaran Cerdas Berbasis Web & Mobile',
    desc: 'Fokus pada pemrograman, praktikum laboratorium komputasi, dan analisis data.'
  },
  {
    id: 'ilmu_komunikasi',
    name: 'Ilmu Komunikasi & Bisnis Digital',
    degreeSuffix: 'S.I.Kom.',
    faculty: 'Fakultas Komunikasi & Humaniora',
    primaryStat: 'komunikasi',
    skripsiTopic: 'Komunikasi Persuasif & Penguatan Branding UMKM Daerah di Era Digital',
    desc: 'Fokus pada public speaking, relasi media, manajemen tim, dan pemasaran.'
  }
];

export const CAMPUS_UKMS = [
  {
    id: 'ukm_bisnis',
    name: 'UKM Bisnis & Investasi',
    shortName: 'Bisnis & Investasi',
    color: '#0D9488',
    tagline: 'Bedah pasar modal, simulasi UMKM & diskusi keuangan mahasiswa',
    statGains: { finansial: 4, komunikasi: 3, kerjaTim: 1 },
    durationMinutes: 75,
    energyCost: 10,
    activityText: 'Diskusi strategi bisnis & simulasi portofolio bareng anggota UKM Bisnis & Investasi!'
  },
  {
    id: 'ukm_olahraga',
    name: 'UKM Olahraga & Kebugaran',
    shortName: 'Olahraga & Kebugaran',
    color: '#EA580C',
    tagline: 'Futsal kampus, lari lintas taman sungai & latihan fisik tim',
    statGains: { kekuatan: 5, kerjaTim: 3 },
    durationMinutes: 75,
    energyCost: 15,
    activityText: 'Latihan bareng & sparing seru bersama teman-teman UKM Olahraga Universitas Barox!'
  },
  {
    id: 'ukm_media',
    name: 'UKM Media, Jurnalistik & Seni',
    shortName: 'Media & Seni',
    color: '#7C3AED',
    tagline: 'Fotografi kampus, buletin mahasiswa, podcast & panggung kreatif',
    statGains: { komunikasi: 4, penampilan: 3, kerjaTim: 2 },
    durationMinutes: 75,
    energyCost: 10,
    activityText: 'Liputan mading, sesi podcast mahasiswa & proyek kreatif bareng Alya di UKM Media & Seni!'
  }
];

export const ACADEMIC_ACTIVITY_SKS = {
  kuliah_kelas: { sks: 3, quality: 10, label: 'Kuliah Kelas Rektorat' },
  kuliah_sesi: { sks: 3, quality: 10, label: 'Kuliah Kelas' },
  praktikum_lab: { sks: 4, quality: 15, label: 'Praktikum Lab Fakultas Sains' },
  riset_perpus: { sks: 2, quality: 14, label: 'Riset Intensif Perpustakaan Pusat' },
  riset_laptop: { sks: 2, quality: 11, label: 'Riset Laptop Perpustakaan' },
  seminar_tamu: { sks: 2, quality: 14, label: 'Seminar Tamu Auditorium' }
};

export const EXAM_QUESTION_BANK = [
  {
    id: 'q_fin_1',
    major: 'all',
    q: 'Dalam perencanaan keuangan mahasiswa mandiri, porsi dana darurat idealnya disisihkan dari mana?',
    options: [
      'Langsung disisihkan di awal saat menerima gaji/uang bulanan',
      'Menunggu sisa uang di akhir bulan kalau kebetulan tidak habis',
      'Meminjam pinjaman online berbunga tinggi saat mendesak'
    ],
    correct: 0
  },
  {
    id: 'q_fin_2',
    major: 'all',
    q: 'Jika biaya sewa kos dan makan wajib memakan 55% pemasukan, tindakan paling bijak untuk sisa 45% adalah?',
    options: [
      'Habiskan semua untuk gaya hidup agar tidak FOMO',
      'Bagi jelas antara tabungan/investasi, dana darurat, dan hiburan terukur',
      'Biarkan tanpa pencatatan agar tidak pusing melihat angka'
    ],
    correct: 1
  },
  {
    id: 'q_fin_3',
    major: 'all',
    q: 'Apa perbedaan utama antara tabungan darurat dengan instrumen investasi jangka panjang?',
    options: [
      'Dana darurat harus likuid/mudah dicairkan kapan saja, investasi mengejar pertumbuhan jangka panjang',
      'Keduanya sama persis dan tidak perlu dipisahkan',
      'Investasi selalu pasti untung harian tanpa risiko apa pun'
    ],
    correct: 0
  },
  {
    id: 'q_sci_1',
    major: 'teknik_informatika',
    q: 'Dalam kerja tim pengembangan proyek sains & aplikasi, mengapa dokumentasi & pembagian tugas itu krusial?',
    options: [
      'Supaya satu orang saja yang mengerjakan semuanya',
      'Agar setiap anggota paham tanggung jawab, meminimalkan bug & tumpang tindih kerja',
      'Hanya untuk formalitas laporan akhir tanpa dampak nyata'
    ],
    correct: 1
  },
  {
    id: 'q_sci_2',
    major: 'all',
    q: 'Ketika hasil praktikum laboratorium berbeda dari hipotesis awal, sikap ilmiah yang tepat adalah?',
    options: [
      'Mengubah angka data agar cocok dengan dugaan awal',
      'Mencatat data apa adanya, mengevaluasi variabel & menganalisis penyebab perbedaan',
      'Menghapus seluruh catatan praktikum'
    ],
    correct: 1
  },
  {
    id: 'q_kom_1',
    major: 'ilmu_komunikasi',
    q: 'Kunci utama presentasi akademik & sidang skripsi yang meyakinkan di hadapan dosen penguji adalah?',
    options: [
      'Membaca seluruh paragraf panjang di slide tanpa menatap audiens',
      'Struktur argumen runtut, data terverifikasi, serta komunikasi lugas & tenang',
      'Berbicara secepat mungkin agar sesi segera berakhir'
    ],
    correct: 1
  },
  {
    id: 'q_fin_4',
    major: 'manajemen_keuangan',
    q: 'Saat merintis usaha sampingan UMKM di kampus, langkah pertama untuk menjaga arus kas sehat adalah?',
    options: [
      'Memisahkan uang kas pribadi dengan modal & omzet usaha secara tegas',
      'Mencampur semua uang di satu dompet supaya praktis',
      'Menjual barang di bawah harga modal terus-menerus tanpa perhitungan'
    ],
    correct: 0
  },
  {
    id: 'q_acad_1',
    major: 'all',
    q: 'Bagaimana strategi terbaik menjaga IPK tetap tinggi sembari menjalani kerja sambilan mahasiswa?',
    options: [
      'Begadang semalam suntuk hanya menjelang ujian akhir',
      'Mengatur jadwal kelas, riset perpustakaan rutin, istirahat cukup & disiplin manajemen waktu',
      'Bolos kelas demi mengejar shift lembur setiap hari'
    ],
    correct: 1
  },
  {
    id: 'q_acad_2',
    major: 'all',
    q: 'Mengapa mempertahankan IPK ≥ 3,50 sangat berdampak besar pada kondisi finansial mahasiswa?',
    options: [
      'Membuka peluang Beasiswa Penuh Prestasi sehingga bebas biaya UKT bulanan',
      'Tidak berpengaruh apa-apa terhadap keuangan',
      'Membuat harga makanan kantin jadi naik dua kali lipat'
    ],
    correct: 0
  }
];

export function getMajorById(majorId) {
  return CAMPUS_MAJORS.find(m => m.id === majorId) || CAMPUS_MAJORS[0];
}

export function getUkmById(ukmId) {
  return CAMPUS_UKMS.find(u => u.id === ukmId) || null;
}

export function createAcademicsState() {
  return {
    enrolled: false,
    majorId: 'manajemen_keuangan',
    semester: 1,
    sksCurrentSemester: 0,
    sksTotal: 0,
    utsDoneThisSemester: false,
    utsScoreThisSemester: 0,
    uasSem8Passed: false,
    studyQualityPoints: 0,
    ipk: 0,
    semesterHistory: [],
    ukmId: null,
    ukmSessionsCount: 0,
    lastUkmAbsDay: -999,
    lastSeminarAbsDay: -999,
    seminarsAttended: 0,
    skripsiProgress: 0,
    skripsiDone: false,
    graduated: false,
    graduationPredicate: null,
    degreeSuffix: null,
    graduatedDate: null
  };
}

export function normalizeAcademics(raw, careerState = null) {
  const def = createAcademicsState();
  const base = (raw && typeof raw === 'object') ? { ...def, ...raw } : { ...def };
  const autoEnrolled = Boolean(base.enrolled || careerState?.collegeTierId);
  const sem = Math.max(1, Math.min(MAX_SEMESTER, Math.round(base.semester || 1)));
  const history = Array.isArray(base.semesterHistory) ? base.semesterHistory.map(h => ({
    semester: Math.max(1, Math.round(h.semester || 1)),
    ips: Math.max(0, Math.min(4, Number(h.ips) || 0)),
    sks: Math.max(0, Math.round(h.sks || SEMESTER_SKS_TARGET)),
    gradeLetter: h.gradeLetter || 'B'
  })) : [];

  const computedIpk = history.length > 0
    ? Number((history.reduce((acc, h) => acc + h.ips, 0) / history.length).toFixed(2))
    : Number((Math.max(0, Math.min(4, Number(base.ipk) || 0))).toFixed(2));

  return {
    ...def,
    ...base,
    enrolled: autoEnrolled,
    majorId: getMajorById(base.majorId).id,
    semester: sem,
    sksCurrentSemester: Math.max(0, Math.min(SEMESTER_SKS_TARGET, Math.round(base.sksCurrentSemester || 0))),
    sksTotal: Math.max(0, Math.round(base.sksTotal || 0)),
    utsDoneThisSemester: Boolean(base.utsDoneThisSemester),
    utsScoreThisSemester: Math.max(0, Math.min(100, Math.round(base.utsScoreThisSemester || 0))),
    uasSem8Passed: Boolean(base.uasSem8Passed),
    studyQualityPoints: Math.max(0, Math.round(base.studyQualityPoints || 0)),
    ipk: computedIpk,
    semesterHistory: history,
    ukmId: getUkmById(base.ukmId)?.id || null,
    ukmSessionsCount: Math.max(0, Math.round(base.ukmSessionsCount || 0)),
    lastUkmAbsDay: Number.isFinite(base.lastUkmAbsDay) ? base.lastUkmAbsDay : -999,
    lastSeminarAbsDay: Number.isFinite(base.lastSeminarAbsDay) ? base.lastSeminarAbsDay : -999,
    seminarsAttended: Math.max(0, Math.round(base.seminarsAttended || 0)),
    skripsiProgress: Math.max(0, Math.min(100, Math.round(base.skripsiProgress || 0))),
    skripsiDone: Boolean(base.skripsiDone || (base.skripsiProgress || 0) >= 100),
    graduated: Boolean(base.graduated)
  };
}

export function enrollUniversity(academics, majorId = null) {
  const cur = normalizeAcademics(academics);
  return {
    ...cur,
    enrolled: true,
    majorId: majorId ? getMajorById(majorId).id : cur.majorId
  };
}

export function setCampusMajor(academics, majorId) {
  const cur = normalizeAcademics(academics);
  return {
    ...cur,
    majorId: getMajorById(majorId).id
  };
}

/**
 * Record an academic session (Kuliah, Praktikum Lab, Riset Perpus, Seminar)
 * and award SKS + preparation quality toward the active semester!
 */
export function recordAcademicActivity(academics, activityId, stats = {}) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled || cur.graduated) {
    return { academics: cur, sksGained: 0, utsJustReady: false, uasJustReady: false };
  }
  const spec = ACADEMIC_ACTIVITY_SKS[activityId];
  if (!spec) {
    return { academics: cur, sksGained: 0, utsJustReady: false, uasJustReady: false };
  }
  if (cur.semester >= MAX_SEMESTER && cur.uasSem8Passed) {
    return { academics: cur, sksGained: 0, utsJustReady: false, uasJustReady: false };
  }

  const prevSks = cur.sksCurrentSemester;
  const nextSks = Math.min(SEMESTER_SKS_TARGET, prevSks + spec.sks);
  const actualGained = Math.max(0, nextSks - prevSks);
  const intelBonus = Math.min(8, Math.floor((stats?.kecerdasan || 20) / 12));
  const nextQuality = Math.min(120, cur.studyQualityPoints + spec.quality + intelBonus);

  const next = {
    ...cur,
    sksCurrentSemester: nextSks,
    sksTotal: cur.sksTotal + actualGained,
    studyQualityPoints: nextQuality
  };

  return {
    academics: next,
    sksGained: actualGained,
    utsJustReady: !cur.utsDoneThisSemester && prevSks < UTS_SKS_THRESHOLD && nextSks >= UTS_SKS_THRESHOLD,
    uasJustReady: prevSks < SEMESTER_SKS_TARGET && nextSks >= SEMESTER_SKS_TARGET
  };
}

export function canTakeUts(academics) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled) return { ok: false, reason: 'Daftar kuliah Universitas Barox dulu di aplikasi Karier & Kos di HP.' };
  if (cur.graduated || cur.uasSem8Passed) return { ok: false, reason: 'Seluruh ujian semester 1–8 sudah selesai!' };
  if (cur.utsDoneThisSemester) return { ok: false, reason: `UTS Semester ${cur.semester} sudah kamu selesaikan. Kumpulkan 18 SKS untuk mengikuti UAS!` };
  if (cur.sksCurrentSemester < UTS_SKS_THRESHOLD) {
    return {
      ok: false,
      reason: `Kumpulkan minimal ${UTS_SKS_THRESHOLD} SKS dulu di Semester ${cur.semester} (saat ini ${cur.sksCurrentSemester}/${UTS_SKS_THRESHOLD} SKS).`
    };
  }
  return { ok: true, reason: `UTS Semester ${cur.semester} siap diikuti!` };
}

export function canTakeUas(academics) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled) return { ok: false, reason: 'Daftar kuliah Universitas Barox dulu di aplikasi Karier & Kos di HP.' };
  if (cur.graduated || cur.uasSem8Passed) return { ok: false, reason: 'Seluruh ujian semester 1–8 sudah selesai!' };
  if (!cur.utsDoneThisSemester) {
    return { ok: false, reason: `Selesaikan UTS Semester ${cur.semester} terlebih dahulu sebelum mengikuti UAS.` };
  }
  if (cur.sksCurrentSemester < SEMESTER_SKS_TARGET) {
    return {
      ok: false,
      reason: `Penuhi ${SEMESTER_SKS_TARGET} SKS Semester ${cur.semester} dulu (saat ini ${cur.sksCurrentSemester}/${SEMESTER_SKS_TARGET} SKS).`
    };
  }
  return { ok: true, reason: `UAS Semester ${cur.semester} siap diikuti!` };
}

/** Draw 3 deterministic/varied quiz questions for an exam session. */
export function pickExamQuestions(majorId = 'manajemen_keuangan', semester = 1, kind = 'uts') {
  const pool = EXAM_QUESTION_BANK.filter(q => q.major === 'all' || q.major === majorId);
  const seed = (semester * 7 + (kind === 'uas' ? 3 : 1)) % pool.length;
  const picked = [];
  for (let i = 0; i < 3 && i < pool.length; i++) {
    picked.push(pool[(seed + i * 2) % pool.length]);
  }
  return picked;
}

export function completeUts(academics, quizCorrect = 2, totalQuiz = 3, stats = {}) {
  const cur = normalizeAcademics(academics);
  const quizRatio = totalQuiz > 0 ? Math.max(0, Math.min(1, quizCorrect / totalQuiz)) : 0.7;
  const statBase = Math.min(35, Math.round(((stats?.kecerdasan || 20) / 100) * 35));
  const prepBase = Math.min(25, Math.round((cur.studyQualityPoints / 60) * 25));
  const quizScore = Math.round(quizRatio * 40);
  const totalScore = Math.max(55, Math.min(100, statBase + prepBase + quizScore));

  const next = {
    ...cur,
    utsDoneThisSemester: true,
    utsScoreThisSemester: totalScore,
    studyQualityPoints: Math.min(130, cur.studyQualityPoints + Math.round(totalScore * 0.25))
  };

  return {
    academics: next,
    score: totalScore,
    gradeLetter: scoreToLetter(totalScore)
  };
}

export function scoreToLetter(score) {
  if (score >= 88) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 73) return 'B+';
  if (score >= 66) return 'B';
  return 'B-';
}

export function evaluateScholarshipByIpk(ipk, currentCollegeTierId = 'reguler') {
  const val = Number(ipk) || 0;
  if (val >= 3.50 && currentCollegeTierId !== 'beasiswa_penuh') {
    return {
      upgraded: true,
      newTierId: 'beasiswa_penuh',
      label: 'Beasiswa Penuh Prestasi (GRATIS UKT!)',
      reason: `IPK kamu mencapai ${val.toFixed(2)} (≥ 3.50) — otomatis naik ke Beasiswa Penuh Prestasi!`
    };
  }
  if (val >= 3.10 && currentCollegeTierId === 'reguler') {
    return {
      upgraded: true,
      newTierId: 'beasiswa_parsial',
      label: 'Beasiswa Parsial (HEMAT 50% UKT!)',
      reason: `IPK kamu mencapai ${val.toFixed(2)} (≥ 3.10) — resmi mendapat potongan 50% UKT!`
    };
  }
  return { upgraded: false, newTierId: currentCollegeTierId, label: '', reason: '' };
}

/**
 * Complete Final Exam (UAS) for the active semester:
 *  - Computes Semester IPS (2.50..4.00) & Cumulative IPK
 *  - Advances to next semester (or completes Semester 8)
 *  - Evaluates dynamic IPK Scholarship Upgrade!
 */
export function completeSemesterUas(academics, quizCorrect = 2, totalQuiz = 3, stats = {}, currentCollegeTierId = 'reguler') {
  const cur = normalizeAcademics(academics);
  const completedSem = cur.semester;
  const quizRatio = totalQuiz > 0 ? Math.max(0, Math.min(1, quizCorrect / totalQuiz)) : 0.7;

  // Compute balanced IPS (0.00..4.00) from: base 2.35 + intel (up to 0.65) + study quality (up to 0.40) + UTS (up to 0.25) + UAS quiz (up to 0.45) + UKM bonus (0.08)
  const intelPart = Math.min(0.65, ((stats?.kecerdasan || 20) / 85) * 0.65);
  const prepPart = Math.min(0.40, (cur.studyQualityPoints / 90) * 0.40);
  const utsPart = Math.min(0.25, ((cur.utsScoreThisSemester || 70) / 100) * 0.25);
  const quizPart = quizRatio * 0.45;
  const ukmBonus = cur.ukmId ? 0.08 : 0;

  const rawIps = 2.25 + intelPart + prepPart + utsPart + quizPart + ukmBonus;
  const ips = Number(Math.max(2.40, Math.min(4.00, rawIps)).toFixed(2));
  const gradeLetter = ips >= 3.70 ? 'A' : (ips >= 3.35 ? 'A-' : (ips >= 3.00 ? 'B+' : 'B'));

  const nextHistory = [
    ...cur.semesterHistory.filter(h => h.semester !== completedSem),
    { semester: completedSem, ips, sks: SEMESTER_SKS_TARGET, gradeLetter }
  ].sort((a, b) => a.semester - b.semester);

  const nextIpk = Number((nextHistory.reduce((acc, h) => acc + h.ips, 0) / nextHistory.length).toFixed(2));
  const scholarship = evaluateScholarshipByIpk(nextIpk, currentCollegeTierId);

  const finishedFinalSem = completedSem >= MAX_SEMESTER;
  const next = {
    ...cur,
    semester: finishedFinalSem ? MAX_SEMESTER : completedSem + 1,
    sksCurrentSemester: finishedFinalSem ? SEMESTER_SKS_TARGET : 0,
    utsDoneThisSemester: finishedFinalSem ? true : false,
    utsScoreThisSemester: finishedFinalSem ? cur.utsScoreThisSemester : 0,
    uasSem8Passed: finishedFinalSem ? true : cur.uasSem8Passed,
    studyQualityPoints: 0,
    ipk: nextIpk,
    semesterHistory: nextHistory
  };

  return {
    academics: next,
    completedSemester: completedSem,
    ips,
    ipk: nextIpk,
    gradeLetter,
    scholarship,
    skripsiUnlockedNow: completedSem === 6 && !finishedFinalSem,
    allSemestersDone: finishedFinalSem
  };
}

export function joinCampusUkm(academics, ukmId) {
  const cur = normalizeAcademics(academics);
  const ukm = getUkmById(ukmId);
  if (!ukm) return { ok: false, academics: cur, reason: 'UKM tidak ditemukan.' };
  return {
    ok: true,
    academics: { ...cur, ukmId: ukm.id },
    ukm
  };
}

export function canPerformUkmActivity(academics, clock = {}) {
  const cur = normalizeAcademics(academics);
  if (!cur.ukmId) return { ok: false, reason: 'Pilih dan gabung salah satu UKM Kampus dulu!' };
  const absDay = getAbsoluteDayKey(clock);
  if (cur.lastUkmAbsDay === absDay) {
    return { ok: false, reason: 'Kamu sudah ikut kegiatan UKM hari ini! Lanjut lagi besok ya.' };
  }
  return { ok: true, reason: '' };
}

export function recordUkmActivity(academics, clock = {}) {
  const cur = normalizeAcademics(academics);
  const ukm = getUkmById(cur.ukmId);
  const absDay = getAbsoluteDayKey(clock);
  return {
    academics: {
      ...cur,
      ukmSessionsCount: cur.ukmSessionsCount + 1,
      lastUkmAbsDay: absDay,
      studyQualityPoints: Math.min(130, cur.studyQualityPoints + 6)
    },
    ukm
  };
}

export function canAttendSeminar(academics, clock = {}) {
  const cur = normalizeAcademics(academics);
  const absDay = getAbsoluteDayKey(clock);
  const diff = absDay - (cur.lastSeminarAbsDay ?? -999);
  if (diff < 7) {
    return { ok: false, reason: `Seminar Tamu berikutnya dijadwalkan ${7 - diff} hari lagi di Auditorium.` };
  }
  return { ok: true, reason: 'Seminar Tamu & Kuliah Umum hari ini terbuka di Auditorium!' };
}

export function recordSeminarAttended(academics, clock = {}, stats = {}) {
  const cur = normalizeAcademics(academics);
  const absDay = getAbsoluteDayKey(clock);
  const sksRes = recordAcademicActivity(cur, 'seminar_tamu', stats);
  return {
    academics: {
      ...sksRes.academics,
      lastSeminarAbsDay: absDay,
      seminarsAttended: cur.seminarsAttended + 1
    },
    sksGained: sksRes.sksGained
  };
}

export function workOnSkripsi(academics, stats = {}) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled) return { ok: false, academics: cur, reason: 'Kamu belum terdaftar sebagai mahasiswa Universitas Barox.' };
  if (cur.semester < 7) {
    return {
      ok: false,
      academics: cur,
      reason: `Skripsi baru dibuka mulai Semester 7 (kamu masih di Semester ${cur.semester}).`
    };
  }
  if (cur.skripsiProgress >= 100) {
    return { ok: false, academics: cur, reason: 'Skripsi kamu sudah rampung 100%! Siapkan dirimu untuk Wisuda di Auditorium!' };
  }
  const intel = stats?.kecerdasan || 30;
  const gain = Math.min(34, 20 + Math.floor(intel / 8));
  const nextProg = Math.min(100, cur.skripsiProgress + gain);
  return {
    ok: true,
    academics: {
      ...cur,
      skripsiProgress: nextProg,
      skripsiDone: nextProg >= 100,
      studyQualityPoints: Math.min(130, cur.studyQualityPoints + 12)
    },
    gain,
    progress: nextProg,
    completedNow: cur.skripsiProgress < 100 && nextProg >= 100
  };
}

export function checkWisudaEligibility(academics) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled) {
    return { eligible: false, alreadyGraduated: false, reason: 'Daftar dan tempuh kuliah di Universitas Barox terlebih dahulu.' };
  }
  if (cur.graduated) {
    return { eligible: false, alreadyGraduated: true, reason: `Kamu sudah diwisuda sebagai Sarjana (${cur.degreeSuffix} · ${cur.graduationPredicate})!` };
  }
  const missing = [];
  if (cur.semester < MAX_SEMESTER || !cur.uasSem8Passed) {
    missing.push(`Selesaikan kuliah & UAS hingga Semester ${MAX_SEMESTER} (saat ini Semester ${cur.semester}${cur.uasSem8Passed ? ' ✓' : `, ${cur.sksCurrentSemester}/${SEMESTER_SKS_TARGET} SKS`})`);
  }
  if (cur.skripsiProgress < 100) {
    missing.push(`Selesaikan Skripsi hingga 100% di Perpustakaan/Lab (saat ini ${cur.skripsiProgress}%)`);
  }
  if (missing.length > 0) {
    return { eligible: false, alreadyGraduated: false, reason: missing.join(' · ') };
  }
  return {
    eligible: true,
    alreadyGraduated: false,
    reason: 'Selamat! Semua syarat akademik & Skripsi 100% terpenuhi — Panggung Wisuda Sarjana siap digelar!'
  };
}

export function getGraduationPredicate(ipk) {
  const val = Number(ipk) || 0;
  if (val >= 3.51) return 'Cumlaude (Dengan Pujian)';
  if (val >= 3.01) return 'Sangat Memuaskan';
  return 'Memuaskan';
}

export function completeWisuda(academics, calendarDate = 'Tahun 2') {
  const cur = normalizeAcademics(academics);
  const major = getMajorById(cur.majorId);
  const predicate = getGraduationPredicate(cur.ipk || 3.25);
  return {
    academics: {
      ...cur,
      graduated: true,
      graduationPredicate: predicate,
      degreeSuffix: major.degreeSuffix,
      graduatedDate: calendarDate
    },
    major,
    predicate,
    degreeSuffix: major.degreeSuffix,
    ipk: cur.ipk || 3.25,
    grantAmount: WISUDA_GRANT_AMOUNT,
    statBonus: { kecerdasan: 5, komunikasi: 5, kerjaTim: 4, penampilan: 4, finansial: 5 }
  };
}

export function getAcademicStatusSummary(academics) {
  const cur = normalizeAcademics(academics);
  if (!cur.enrolled) {
    return { badge: 'Belum Kuliah', nextHint: 'Daftar kuliah Universitas Barox di aplikasi Karier & Kos.' };
  }
  if (cur.graduated) {
    return {
      badge: `Lulus Sarjana (${cur.degreeSuffix})`,
      nextHint: `IPK ${cur.ipk.toFixed(2)} · ${cur.graduationPredicate}. Bebas lanjut berkarier & eksplorasi!`
    };
  }
  if (checkWisudaEligibility(cur).eligible) {
    return {
      badge: 'SIAP WISUDA!',
      nextHint: 'Kunjungi Auditorium Universitas Barox untuk Prosesi Wisuda Sarjana!'
    };
  }
  if (canTakeUas(cur).ok) {
    return {
      badge: `UAS Sem ${cur.semester} Siap!`,
      nextHint: 'Kunjungi Fakultas Sains & Teknologi untuk mengikuti UAS & cetak KHS!'
    };
  }
  if (canTakeUts(cur).ok) {
    return {
      badge: `UTS Sem ${cur.semester} Siap!`,
      nextHint: 'Kunjungi Fakultas Sains & Teknologi untuk mengikuti UTS Semester ini!'
    };
  }
  if (cur.semester >= 7 && cur.skripsiProgress < 100) {
    return {
      badge: `Sem ${cur.semester} · Skripsi ${cur.skripsiProgress}%`,
      nextHint: 'Kerjakan Skripsi di Perpustakaan Pusat & penuhi SKS semester ini.'
    };
  }
  return {
    badge: `Semester ${cur.semester}/${MAX_SEMESTER} · ${cur.sksCurrentSemester}/${SEMESTER_SKS_TARGET} SKS`,
    nextHint: `Hadiri Kuliah, Praktikum Lab, atau Riset Perpustakaan (${cur.ipk > 0 ? `IPK ${cur.ipk.toFixed(2)}` : 'Belum ada IPK'}).`
  };
}

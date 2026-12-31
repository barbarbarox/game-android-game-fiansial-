/**
 * story.js — Visual Novel Story Chapter Registry & State Manager (Life Journey v10.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Includes:
 *  - Main Story Arc: Bab 0, Bab 1, Bab 1.5 (FOMO), Bab 2 (Masjid), Bab 2.5 (Dana Darurat),
 *    Bab 3 (Kelulusan), Bab 4 (Pusat Kota), Bab 5 (Puncak Kemandirian)
 *  - 5 Building Introductions (Mini Mart, Toko Cantik, SPBU, Gym, Pixel Arena)
 *  - 4 Heart Events (Side-Story Keakraban Tahap 5: Budi, Rani, Coach Tegar, Ayah & Ibu)
 *  - 3 Canonical Life Endings (Sarjana Mandiri, Profesional Merdeka, Pejuang Harmoni)
 */

export const STORY_CHAPTERS = [
  // ── CERITA UTAMA (BABAK I–III) ─────────────────────────────────────────
  {
    id: 'ch0_prolog',
    category: 'main',
    number: 'Bab 0',
    title: 'Pagi di Tahun Terakhir SMA',
    subtitle: 'Tantangan kemandirian finansial dan langkah pertama menuju masa depan.',
    file: 'data/stories/ch0_prolog.json',
    trigger: 'after_character_create',
    thumbnail: 'assets/stories/ch0_scene1_room_{gender}.webp'
  },
  {
    id: 'ch1_sekolah',
    category: 'main',
    number: 'Bab 1',
    title: 'Obrolan di Koridor SMA',
    subtitle: 'Berdiskusi dengan Budi & Rani tentang cita-cita kuliah, kerja, dan melatih kemampuan.',
    file: 'data/stories/ch1_sekolah.json',
    trigger: 'first_enter_school',
    thumbnail: 'assets/stories/ch1_scene1_corridor_{gender}.webp'
  },
  {
    id: 'ch1b_ujian_fomo',
    category: 'main',
    number: 'Bab 1.5',
    title: 'Ujian FOMO di Pixel Arena',
    subtitle: 'Dilema antara ikut ajakan gaya hidup mahal atau menjaga rencana tabungan bersama sahabat.',
    file: 'data/stories/ch1b_ujian_fomo.json',
    trigger: 'sma_day6_fomo',
    thumbnail: 'assets/stories/ch1b_fomo_arcade_{gender}.webp'
  },
  {
    id: 'ch2_masjid',
    category: 'main',
    number: 'Bab 2',
    title: 'Teduh di Senja Hari',
    subtitle: 'Menemukan keseimbangan antara ikhtiar, rasa cukup (qanaah), dan doa di Masjid Kampung.',
    file: 'data/stories/ch2_masjid.json',
    trigger: 'first_enter_masjid',
    thumbnail: 'assets/stories/ch2_scene1_mosque_dusk.webp'
  },
  {
    id: 'ch2b_dana_darurat',
    category: 'main',
    number: 'Bab 2.5',
    title: 'Malam Ketika Motor Ayah Mogok',
    subtitle: 'Titik balik emosional tentang arti nyata Dana Darurat di saat keluarga membutuhkan.',
    file: 'data/stories/ch2b_dana_darurat.json',
    trigger: 'sma_day12_family_crisis',
    thumbnail: 'assets/stories/ch2b_family_crisis_{gender}.webp'
  },
  {
    id: 'ch3_kelulusan',
    category: 'main',
    number: 'Bab 3',
    title: 'Gerbang Masa Depan',
    subtitle: 'Hari kelulusan SMA dan langkah pertama menuju Pusat Kota.',
    file: 'data/stories/ch3_kelulusan.json',
    trigger: 'graduation',
    thumbnail: 'assets/stories/ch3_scene1_graduation_{gender}.webp'
  },
  {
    id: 'ch4_langkah_mandiri',
    category: 'main',
    number: 'Bab 4',
    title: 'Kunci Kamar & Hari Pertama di Pusat Kota',
    subtitle: 'Memulai hidup dewasa bersama Bu Ratna, Kak Nadia, dan Pak Hendra di Pusat Kota.',
    file: 'data/stories/ch4_langkah_mandiri.json',
    trigger: 'first_enter_post_sma',
    thumbnail: 'assets/stories/ch4_pusat_kota_{gender}.webp'
  },
  {
    id: 'ch5_puncak_kemandirian',
    category: 'main',
    number: 'Bab 5',
    title: 'Satu Langkah Menuju Masa Depan',
    subtitle: 'Refleksi perjalanan dari bangku SMA hingga kemandirian di Pusat Kota sebelum Epilog.',
    file: 'data/stories/ch5_puncak_kemandirian.json',
    trigger: 'ending_climax',
    thumbnail: 'assets/stories/ch3_scene2_newchapter_{gender}.webp'
  },

  // ── PERKENALAN LOKASI KOTA HARMONI ─────────────────────────────────────
  {
    id: 'ch_intro_minimarket',
    category: 'intro',
    number: 'Perkenalan · Mini Mart',
    title: 'Sapaan Hangat di Mini Mart Kampung',
    subtitle: 'Berkenalan dengan Rian dan belajar tips belanja cerdas sesuai anggaran.',
    file: 'data/stories/ch_intro_minimarket.json',
    trigger: 'first_enter_minimarket',
    thumbnail: 'assets/stories/intro_minimarket_{gender}.webp'
  },
  {
    id: 'ch_intro_kosmetik',
    category: 'intro',
    number: 'Perkenalan · Toko Cantik',
    title: 'Tips Merawat Diri Bareng Mbak Maya',
    subtitle: 'Mengenal Mbak Maya dan belajar perawatan harian ramah kantong pelajar.',
    file: 'data/stories/ch_intro_kosmetik.json',
    trigger: 'first_enter_toko_kosmetik',
    thumbnail: 'assets/stories/intro_kosmetik_{gender}.webp'
  },
  {
    id: 'ch_intro_spbu',
    category: 'intro',
    number: 'Perkenalan · SPBU Kampung',
    title: 'Obrolan Santai di SPBU Bareng Bang Dodi',
    subtitle: 'Berkenalan dengan Bang Dodi dan belajar trik hemat bensin & cek ban.',
    file: 'data/stories/ch_intro_spbu.json',
    trigger: 'first_enter_spbu',
    thumbnail: 'assets/stories/intro_spbu_{gender}.webp'
  },
  {
    id: 'ch_intro_gym',
    category: 'intro',
    number: 'Perkenalan · Gym Kampung',
    title: 'Pemanasan Perdana Bareng Coach Tegar',
    subtitle: 'Mengenal Coach Tegar dan memulai langkah menjaga kebugaran tubuh.',
    file: 'data/stories/ch_intro_gym.json',
    trigger: 'first_enter_gym',
    thumbnail: 'assets/stories/intro_gym_{gender}.webp'
  },
  {
    id: 'ch_intro_arcade',
    category: 'intro',
    number: 'Perkenalan · Pixel Arena',
    title: 'Mabar Seru Bareng Kak Riko di Pixel Arena',
    subtitle: 'Berkenalan dengan Kak Riko dan mengasah strategi serta kerja tim.',
    file: 'data/stories/ch_intro_arcade.json',
    trigger: 'first_enter_game_center',
    thumbnail: 'assets/stories/intro_arcade_{gender}.webp'
  },
  {
    id: 'ch_intro_kampus',
    category: 'intro',
    number: 'Perkenalan · Universitas Barox',
    title: 'Langkah Pertama di Gerbang Universitas Barox',
    subtitle: 'Disambut Pak Slamet & Kak Nadia di gerbang kampus tepi sungai berbatu.',
    file: 'data/stories/ch_intro_kampus.json',
    trigger: 'first_enter_distrik_kampus',
    thumbnail: 'assets/stories/intro_kampus_{gender}.webp'
  },

  // ── SIDE-STORY KEAKRABAN TAHAP 5 (HEART EVENTS — 100% ALL 15 NPC!) ────
  {
    id: 'heart_budi_s5',
    category: 'heart',
    npcId: 'npc_budi',
    requiredStage: 5,
    number: 'Side-Story · Budi ♥5',
    title: 'Budi & Jebakan Cicilan Konsol',
    subtitle: 'Membantu Budi menghindari jeratan cicilan ilegal dan menyusun target tabungan nyata.',
    file: 'data/stories/heart_budi_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch1b_fomo_arcade_{gender}.webp'
  },
  {
    id: 'heart_rani_s5',
    category: 'heart',
    npcId: 'npc_rani',
    requiredStage: 5,
    number: 'Side-Story · Rani ♥5',
    title: 'Rani di Bawah Tekanan Beasiswa',
    subtitle: 'Menemani Rani mengatur ritme belajar dan kesehatan mental jelang seleksi kuliah.',
    file: 'data/stories/heart_rani_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch1_scene2_future_{gender}.webp'
  },
  {
    id: 'heart_tegar_s5',
    category: 'heart',
    npcId: 'npc_coach_tegar',
    requiredStage: 5,
    number: 'Side-Story · Coach Tegar ♥5',
    title: 'Kisah Gym Pertama Coach Tegar',
    subtitle: 'Cerita perjuangan Coach Tegar merintis Gym Kampung dari nol lewat disiplin menabung.',
    file: 'data/stories/heart_tegar_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_gym_{gender}.webp'
  },
  {
    id: 'heart_keluarga_s5',
    category: 'heart',
    npcId: 'npc_ibu',
    altNpcIds: ['npc_ayah'],
    requiredStage: 5,
    number: 'Side-Story · Keluarga ♥5',
    title: 'Catatan Tua Ayah & Resep Rahasia Ibu',
    subtitle: 'Momen hangat saat Ayah dan Ibu membuka buku keuangan keluarga pertama mereka.',
    file: 'data/stories/heart_keluarga_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch0_scene2_breakfast_{gender}.webp'
  },
  {
    id: 'heart_nadia_s5',
    category: 'heart',
    npcId: 'npc_kak_nadia',
    requiredStage: 5,
    number: 'Side-Story · Kak Nadia ♥5',
    title: 'Dilema Riset, Beasiswa & Burnout Kak Nadia',
    subtitle: 'Membantu Kak Nadia menyeimbangkan revisi riset beasiswa dan kolaborasi tim di Universitas Barox.',
    file: 'data/stories/heart_nadia_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ending_sarjana_{gender}.webp'
  },
  {
    id: 'heart_hendra_s5',
    category: 'heart',
    npcId: 'npc_pak_hendra',
    requiredStage: 5,
    number: 'Side-Story · Pak Hendra ♥5',
    title: 'Integritas Karier & Meja HR Pak Hendra',
    subtitle: 'Kisah keteguhan Pak Hendra menjaga keadilan seleksi karier dan membuka peluang bagi pekerja jujur.',
    file: 'data/stories/heart_hendra_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ending_profesional_{gender}.webp'
  },
  {
    id: 'heart_ratna_s5',
    category: 'heart',
    npcId: 'npc_bu_ratna',
    requiredStage: 5,
    number: 'Side-Story · Bu Ratna ♥5',
    title: 'Tiga Kamar Pertama: Kisah Bu Ratna Merintis Kos',
    subtitle: 'Perjalanan inspiratif Bu Ratna membangun hunian Pusat Kota dari tiga kamar papan berkat disiplin menabung.',
    file: 'data/stories/heart_ratna_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch4_pusat_kota_{gender}.webp'
  },
  {
    id: 'heart_ustadz_s5',
    category: 'heart',
    npcId: 'npc_ustadz_farhan',
    requiredStage: 5,
    number: 'Side-Story · Ustadz Farhan ♥5',
    title: 'Amanah Kotak Sedekah & Solidaritas Kampung',
    subtitle: 'Belajar makna transparansi pencatatan dana sosial dan keberkahan harta di Masjid Kampung.',
    file: 'data/stories/heart_ustadz_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch2_scene2_ustadz_{gender}.webp'
  },
  {
    id: 'heart_anto_s5',
    category: 'heart',
    npcId: 'npc_pak_anto',
    requiredStage: 5,
    number: 'Side-Story · Pak Anto ♥5',
    title: 'Malam Hujan di Pos Kamling & Solidaritas Warga',
    subtitle: 'Obrolan hangat teh jahe bersama Pak Anto tentang gotong royong dan kebanggaan Kampung Halaman.',
    file: 'data/stories/heart_anto_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ending_pejuang_{gender}.webp'
  },
  {
    id: 'heart_maya_s5',
    category: 'heart',
    npcId: 'npc_mbak_maya',
    requiredStage: 5,
    number: 'Side-Story · Mbak Maya ♥5',
    title: 'Mbak Maya & Jebakan Tren Skincare Overpriced',
    subtitle: 'Prinsip jujur Mbak Maya menolak produk viral kemahalan demi kesehatan kulit dan kantong warga.',
    file: 'data/stories/heart_maya_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_kosmetik_{gender}.webp'
  },
  {
    id: 'heart_rian_s5',
    category: 'heart',
    npcId: 'npc_kasir_mini',
    requiredStage: 5,
    number: 'Side-Story · Rian ♥5',
    title: 'Catatan Shift Malam & Impian Toko Rian',
    subtitle: 'Mengintip buku rencana bisnis Rian dan menyusun strategi modal usaha kecil tanpa utang.',
    file: 'data/stories/heart_rian_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_minimarket_{gender}.webp'
  },
  {
    id: 'heart_dodi_s5',
    category: 'heart',
    npcId: 'npc_bang_dodi',
    requiredStage: 5,
    number: 'Side-Story · Bang Dodi ♥5',
    title: 'Bang Dodi, Bensin Hemat & Bengkel Impiannya',
    subtitle: 'Obrolan santai bersama Bang Dodi tentang kejujuran usaha bengkel dan mengelola modal bertahap.',
    file: 'data/stories/heart_dodi_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_spbu_{gender}.webp'
  },
  {
    id: 'heart_riko_s5',
    category: 'heart',
    npcId: 'npc_operator_game',
    requiredStage: 5,
    number: 'Side-Story · Kak Riko ♥5',
    title: 'Kak Riko & Turnamen Sehat Tanpa Candu',
    subtitle: 'Misi Kak Riko menjaga Pixel Arena tetap menjadi wadah strategi dan kerja tim yang sehat bagi pelajar.',
    file: 'data/stories/heart_riko_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_arcade_{gender}.webp'
  },
  {
    id: 'heart_sri_s5',
    category: 'heart',
    npcId: 'npc_sri',
    requiredStage: 5,
    number: 'Side-Story · Ibu Sri ♥5',
    title: 'Buku Utang Jajan & Kehangatan Dapur Bu Sri',
    subtitle: 'Kisah mengharukan alumni yang kembali melunasi nasi kuning lama dan ketulusan hati Ibu Sri.',
    file: 'data/stories/heart_sri_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/ch0_scene2_breakfast_{gender}.webp'
  },
  {
    id: 'heart_prof_s5',
    category: 'heart',
    npcId: 'npc_prof_darmawan',
    requiredStage: 5,
    number: 'Side-Story · Prof. Darmawan ♥5',
    title: 'Surat Lama di Laci Laboratorium Prof. Darmawan',
    subtitle: 'Kisah keteguhan Prof. Darmawan melewati penolakan beasiswa hingga lulus terbaik.',
    file: 'data/stories/heart_prof_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_kampus_{gender}.webp'
  },
  {
    id: 'heart_alya_s5',
    category: 'heart',
    npcId: 'npc_alya',
    requiredStage: 5,
    number: 'Side-Story · Alya ♥5',
    title: 'Di Balik Senyum Ceria Alya & Festival UKM',
    subtitle: 'Momen jujur bersama Alya menyelamatkan panggung festival kampus saat dana sponsor dipangkas.',
    file: 'data/stories/heart_alya_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_kampus_{gender}.webp'
  },
  {
    id: 'heart_slamet_s5',
    category: 'heart',
    npcId: 'npc_pak_slamet',
    requiredStage: 5,
    number: 'Side-Story · Pak Slamet ♥5',
    title: 'Secangkir Kopi Sore di Pos Gerbang Pak Slamet',
    subtitle: 'Cerita dua belas tahun Pak Slamet menabung dari pos gerbang demi wisuda anaknya.',
    file: 'data/stories/heart_slamet_s5.json',
    trigger: 'affinity_stage_5',
    thumbnail: 'assets/stories/intro_kampus_{gender}.webp'
  },

  // ── 3 TONGGAK PENCAPAIAN PASCA-SMA (PERMAINAN TERUS BERLANJUT!) ───────
  {
    id: 'ending_sarjana',
    category: 'ending',
    number: 'Tonggak I',
    title: 'Sarjana Mandiri Berprestasi',
    subtitle: 'Tonggak jalur Universitas — meraih beasiswa, prestasi akademik & tetap bebas lanjut berkarier.',
    file: 'data/stories/ending_sarjana.json',
    trigger: 'ending_sarjana',
    thumbnail: 'assets/stories/ending_sarjana_{gender}.webp'
  },
  {
    id: 'ending_profesional',
    category: 'ending',
    number: 'Tonggak II',
    title: 'Profesional Muda Merdeka Finansial',
    subtitle: 'Tonggak jalur Perkantoran — karier gemilang, hunian mandiri & tetap bebas ganti pekerjaan.',
    file: 'data/stories/ending_profesional.json',
    trigger: 'ending_profesional',
    thumbnail: 'assets/stories/ending_profesional_{gender}.webp'
  },
  {
    id: 'ending_pejuang',
    category: 'ending',
    number: 'Tonggak III',
    title: 'Pejuang Mandiri & Sahabat Kampung',
    subtitle: 'Tonggak keseimbangan & persahabatan — tumbuh tangguh bersama keluarga & seluruh warga.',
    file: 'data/stories/ending_pejuang.json',
    trigger: 'ending_pejuang',
    thumbnail: 'assets/stories/ending_pejuang_{gender}.webp'
  }
];

/** Map canonical NPC ID -> dedicated Stage 5 Heart Event chapter ID (100% ALL 15 NPCs!). */
export const HEART_EVENT_BY_NPC = {
  npc_budi: 'heart_budi_s5',
  npc_rani: 'heart_rani_s5',
  npc_coach_tegar: 'heart_tegar_s5',
  npc_ibu: 'heart_keluarga_s5',
  npc_ayah: 'heart_keluarga_s5',
  npc_kak_nadia: 'heart_nadia_s5',
  npc_pak_hendra: 'heart_hendra_s5',
  npc_bu_ratna: 'heart_ratna_s5',
  npc_ustadz_farhan: 'heart_ustadz_s5',
  npc_pak_anto: 'heart_anto_s5',
  npc_mbak_maya: 'heart_maya_s5',
  npc_kasir_mini: 'heart_rian_s5',
  npc_bang_dodi: 'heart_dodi_s5',
  npc_operator_game: 'heart_riko_s5',
  npc_sri: 'heart_sri_s5',
  npc_prof_darmawan: 'heart_prof_s5',
  npc_alya: 'heart_alya_s5',
  npc_pak_slamet: 'heart_slamet_s5'
};

export function createStoryState() {
  return {
    seenChapters: [],
    unlockedGallery: [],
    choicesMade: {},
    endingReached: null,
    endingsUnlocked: []
  };
}

export function normalizeStoryState(raw) {
  const def = createStoryState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    seenChapters: Array.isArray(raw.seenChapters) ? [...new Set(raw.seenChapters)] : [],
    unlockedGallery: Array.isArray(raw.unlockedGallery) ? [...new Set(raw.unlockedGallery)] : [],
    choicesMade: raw.choicesMade && typeof raw.choicesMade === 'object' ? { ...raw.choicesMade } : {},
    endingReached: typeof raw.endingReached === 'string' ? raw.endingReached : null,
    endingsUnlocked: Array.isArray(raw.endingsUnlocked) ? [...new Set(raw.endingsUnlocked)] : []
  };
}

export function hasSeenChapter(storyState, chapterId) {
  const norm = normalizeStoryState(storyState);
  return norm.seenChapters.includes(chapterId);
}

export function markChapterSeen(storyState, chapterId) {
  const norm = normalizeStoryState(storyState);
  if (!norm.seenChapters.includes(chapterId)) {
    norm.seenChapters.push(chapterId);
  }
  if (!norm.unlockedGallery.includes(chapterId)) {
    norm.unlockedGallery.push(chapterId);
  }
  if (chapterId.startsWith('ending_')) {
    norm.endingReached = chapterId;
    if (!norm.endingsUnlocked.includes(chapterId)) {
      norm.endingsUnlocked.push(chapterId);
    }
  }
  return norm;
}

export function getChapterMeta(chapterId) {
  return STORY_CHAPTERS.find(c => c.id === chapterId) || null;
}

export function getHeartEventChapterForNpc(npcId) {
  const chId = HEART_EVENT_BY_NPC[npcId];
  return chId ? getChapterMeta(chId) : null;
}

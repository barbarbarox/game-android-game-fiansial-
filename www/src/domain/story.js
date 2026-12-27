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
    subtitle: 'Menemukan keseimbangan antara ikhtiar, rasa cukup (qanaah), dan doa di Masjid Al-Harmoni.',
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
    subtitle: 'Hari kelulusan SMA dan langkah pertama menuju Pusat Kota Harmoni.',
    file: 'data/stories/ch3_kelulusan.json',
    trigger: 'graduation',
    thumbnail: 'assets/stories/ch3_scene1_graduation_{gender}.webp'
  },
  {
    id: 'ch4_langkah_mandiri',
    category: 'main',
    number: 'Bab 4',
    title: 'Kunci Kamar & Hari Pertama di Pusat Kota',
    subtitle: 'Memulai hidup dewasa bersama Bu Ratna, Kak Nadia, dan Pak Hendra di Pusat Kota Harmoni.',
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
    title: 'Sapaan Hangat di Mini Mart Harmoni',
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
    number: 'Perkenalan · SPBU Harmoni',
    title: 'Obrolan Santai di SPBU Bareng Bang Dodi',
    subtitle: 'Berkenalan dengan Bang Dodi dan belajar trik hemat bensin & cek ban.',
    file: 'data/stories/ch_intro_spbu.json',
    trigger: 'first_enter_spbu',
    thumbnail: 'assets/stories/intro_spbu_{gender}.webp'
  },
  {
    id: 'ch_intro_gym',
    category: 'intro',
    number: 'Perkenalan · Gym Harmoni',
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

  // ── SIDE-STORY KEAKRABAN TAHAP 5 (HEART EVENTS!) ───────────────────────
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
    subtitle: 'Cerita perjuangan Coach Tegar merintis Gym Harmoni dari nol lewat disiplin menabung.',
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

  // ── 3 ENDING KEHIDUPAN ─────────────────────────────────────────────────
  {
    id: 'ending_sarjana',
    category: 'ending',
    number: 'Ending I',
    title: 'Sarjana Mandiri Berprestasi',
    subtitle: 'Epilog jalur Universitas Harmoni — meraih beasiswa, prestasi akademik, dan tabungan sehat.',
    file: 'data/stories/ending_sarjana.json',
    trigger: 'ending_sarjana',
    thumbnail: 'assets/stories/ending_sarjana_{gender}.webp'
  },
  {
    id: 'ending_profesional',
    category: 'ending',
    number: 'Ending II',
    title: 'Profesional Muda Merdeka Finansial',
    subtitle: 'Epilog jalur Perkantoran Harmoni — karier gemilang, hunian mandiri, dan dana darurat kokoh.',
    file: 'data/stories/ending_profesional.json',
    trigger: 'ending_profesional',
    thumbnail: 'assets/stories/ending_profesional_{gender}.webp'
  },
  {
    id: 'ending_pejuang',
    category: 'ending',
    number: 'Ending III',
    title: 'Pejuang Mandiri & Sahabat Kota Harmoni',
    subtitle: 'Epilog jalur keseimbangan & persahabatan — tumbuh tangguh bersama keluarga dan warga kota.',
    file: 'data/stories/ending_pejuang.json',
    trigger: 'ending_pejuang',
    thumbnail: 'assets/stories/ending_pejuang_{gender}.webp'
  }
];

/** Map canonical NPC ID -> dedicated Stage 5 Heart Event chapter ID (if available). */
export const HEART_EVENT_BY_NPC = {
  npc_budi: 'heart_budi_s5',
  npc_rani: 'heart_rani_s5',
  npc_coach_tegar: 'heart_tegar_s5',
  npc_ibu: 'heart_keluarga_s5',
  npc_ayah: 'heart_keluarga_s5'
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

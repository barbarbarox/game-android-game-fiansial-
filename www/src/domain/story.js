/**
 * story.js — Visual Novel Story Chapter Registry & State Manager (Life Journey v7).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

export const STORY_CHAPTERS = [
  {
    id: 'ch0_prolog',
    number: 'Bab 0',
    title: 'Pagi di Tahun Terakhir SMA',
    subtitle: 'Awal langkah menuju kemandirian finansial dan masa depan.',
    file: 'data/stories/ch0_prolog.json',
    trigger: 'after_character_create',
    thumbnail: 'assets/stories/ch0_scene1_room_m.webp'
  },
  {
    id: 'ch1_sekolah',
    number: 'Bab 1',
    title: 'Obrolan di Koridor SMA',
    subtitle: 'Berdiskusi dengan Budi tentang cita-cita kuliah, kerja, dan melatih kemampuan.',
    file: 'data/stories/ch1_sekolah.json',
    trigger: 'first_enter_school',
    thumbnail: 'assets/stories/ch1_scene1_corridor_m.webp'
  },
  {
    id: 'ch2_masjid',
    number: 'Bab 2',
    title: 'Teduh di Senja Hari',
    subtitle: 'Menemukan keseimbangan antara ikhtiar, syukur, dan doa di Masjid Al-Harmoni.',
    file: 'data/stories/ch2_masjid.json',
    trigger: 'first_enter_masjid',
    thumbnail: 'assets/stories/ch2_scene1_mosque_dusk.webp'
  },
  {
    id: 'ch_intro_minimarket',
    number: 'Perkenalan · Mini Mart',
    title: 'Sapaan Hangat di Mini Mart Harmoni',
    subtitle: 'Berkenalan dengan Rian dan belajar tips belanja cerdas sesuai anggaran.',
    file: 'data/stories/ch_intro_minimarket.json',
    trigger: 'first_enter_minimarket',
    thumbnail: 'assets/stories/intro_minimarket_m.webp'
  },
  {
    id: 'ch_intro_kosmetik',
    number: 'Perkenalan · Toko Cantik',
    title: 'Tips Merawat Diri Bareng Mbak Maya',
    subtitle: 'Mengenal Mbak Maya dan belajar perawatan harian ramah kantong pelajar.',
    file: 'data/stories/ch_intro_kosmetik.json',
    trigger: 'first_enter_toko_kosmetik',
    thumbnail: 'assets/stories/intro_kosmetik_m.webp'
  },
  {
    id: 'ch_intro_spbu',
    number: 'Perkenalan · SPBU Harmoni',
    title: 'Obrolan Santai di SPBU Bareng Bang Dodi',
    subtitle: 'Berkenalan dengan Bang Dodi dan belajar trik hemat bensin & cek ban.',
    file: 'data/stories/ch_intro_spbu.json',
    trigger: 'first_enter_spbu',
    thumbnail: 'assets/stories/intro_spbu_m.webp'
  },
  {
    id: 'ch_intro_gym',
    number: 'Perkenalan · Gym Harmoni',
    title: 'Pemanasan Perdana Bareng Coach Tegar',
    subtitle: 'Mengenal Coach Tegar dan memulai langkah menjaga kebugaran tubuh.',
    file: 'data/stories/ch_intro_gym.json',
    trigger: 'first_enter_gym',
    thumbnail: 'assets/stories/intro_gym_m.webp'
  },
  {
    id: 'ch_intro_arcade',
    number: 'Perkenalan · Pixel Arena',
    title: 'Mabar Seru Bareng Kak Riko di Pixel Arena',
    subtitle: 'Berkenalan dengan Kak Riko dan mengasah strategi serta kerja tim.',
    file: 'data/stories/ch_intro_arcade.json',
    trigger: 'first_enter_game_center',
    thumbnail: 'assets/stories/intro_arcade_m.webp'
  },
  {
    id: 'ch3_kelulusan',
    number: 'Bab 3',
    title: 'Gerbang Masa Depan',
    subtitle: 'Hari kelulusan SMA dan langkah pertama menuju kehidupan dewasa.',
    file: 'data/stories/ch3_kelulusan.json',
    trigger: 'graduation',
    thumbnail: 'assets/stories/ch3_scene1_graduation_m.webp'
  }
];

export function createStoryState() {
  return {
    seenChapters: [],
    unlockedGallery: [],
    choicesMade: {}
  };
}

export function normalizeStoryState(raw) {
  const def = createStoryState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    seenChapters: Array.isArray(raw.seenChapters) ? [...new Set(raw.seenChapters)] : [],
    unlockedGallery: Array.isArray(raw.unlockedGallery) ? [...new Set(raw.unlockedGallery)] : [],
    choicesMade: raw.choicesMade && typeof raw.choicesMade === 'object' ? { ...raw.choicesMade } : {}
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
  return norm;
}

export function getChapterMeta(chapterId) {
  return STORY_CHAPTERS.find(c => c.id === chapterId) || null;
}

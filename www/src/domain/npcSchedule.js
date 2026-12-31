/**
 * npcSchedule.js — Single-Source-of-Truth Daily Schedule & Anti-Duplication Engine (Life Journey v7.5).
 *
 * INVARIANT (Strictly Enforced):
 *  At ANY minute of ANY day (0..1439, Senin..Minggu), each of the 12 canonical NPCs
 *  can exist on AT MOST ONE map (or `null` when resting off-map at their private home).
 *  An NPC can NEVER appear in two locations at the same time (e.g., Budi is in `school`
 *  during 07:00-14:30, NEVER simultaneously in `town_hub` and `school`!).
 */

import { NPC_REGISTRY } from './affinity.js';
import { getDayOfWeek } from './clock.js';

export const MAP_LABELS = {
  home: 'Rumah',
  town_hub: 'Kampung Halaman',
  kota_pusat: 'Pusat Kota',
  distrik_kampus: 'Universitas Barox',
  school: 'SMA Negeri 1',
  minimarket: 'Mini Mart Kampung',
  toko_kosmetik: 'Toko Cantik Kosmetik',
  spbu: 'SPBU Kampung',
  game_center: 'Pixel Arena Game Center',
  gym: 'Gym Kebugaran',
  masjid: 'Masjid Kampung',
  kampus: 'Gedung Utama Universitas Barox',
  kampus_perpus: 'Perpustakaan Pusat Universitas Barox',
  kampus_kantin: 'Student Center & Kantin Kampus',
  kampus_fakultas: 'Fakultas Sains & Teknologi',
  kampus_auditorium: 'Auditorium Universitas Barox',
  kantor: 'Gedung Perkantoran',
  hunian_kos: 'Rumah Kos Pusat Kota',
  apartemen: 'Apartemen Studio'
};

const h = (hr, mn = 0) => hr * 60 + mn;

/**
 * Visual sprite metadata & default dialogue per canonical NPC.
 */
export const NPC_SPAWN_META = {
  npc_ibu: {
    id: 'npc_ibu',
    name: 'Ibu',
    role: 'Ibu Rumah Tangga',
    assetId: 'npc_sheet_family',
    dialogId: 'dia_ibu_home'
  },
  npc_ayah: {
    id: 'npc_ayah',
    name: 'Ayah',
    role: 'Kepala Keluarga',
    assetId: 'npc_sheet_family',
    dialogId: 'dia_ayah_home'
  },
  npc_budi: {
    id: 'npc_budi',
    name: 'Budi',
    role: 'Sahabat Sekelas',
    assetId: 'npc_budi',
    dialogId: 'dia_budi_school'
  },
  npc_rani: {
    id: 'npc_rani',
    name: 'Rani',
    role: 'Teman Sekelas',
    assetId: 'npc_siti',
    dialogId: 'dia_rani_game'
  },
  npc_sri: {
    id: 'npc_sri',
    name: 'Ibu Sri',
    role: 'Pemilik Kantin',
    assetId: 'npc_sheet_vendors',
    dialogId: 'dia_sri_kantin'
  },
  npc_kasir_mini: {
    id: 'npc_kasir_mini',
    name: 'Rian',
    role: 'Kasir Minimarket',
    assetId: 'npc_sheet_vendors',
    dialogId: 'dia_maya_minimarket'
  },
  npc_mbak_maya: {
    id: 'npc_mbak_maya',
    name: 'Mbak Maya',
    role: 'Beauty Advisor',
    assetId: 'npc_sheet_vendors',
    dialogId: 'dia_cindy_kosmetik'
  },
  npc_bang_dodi: {
    id: 'npc_bang_dodi',
    name: 'Bang Dodi',
    role: 'Petugas SPBU',
    assetId: 'npc_sheet_vendors',
    dialogId: 'dia_doni_spbu'
  },
  npc_operator_game: {
    id: 'npc_operator_game',
    name: 'Kak Riko',
    role: 'Operator Game Center',
    assetId: 'npc_sheet_vendors',
    dialogId: 'dia_riko_game'
  },
  npc_pak_anto: {
    id: 'npc_pak_anto',
    name: 'Pak Anto',
    role: 'Penjaga Lingkungan Kota',
    assetId: 'npc_pak_anto',
    dialogId: 'dia_pak_anto_hub'
  },
  npc_coach_tegar: {
    id: 'npc_coach_tegar',
    name: 'Coach Tegar',
    role: 'Pelatih Gym Kampung',
    assetId: 'npc_coach_tegar',
    dialogId: 'dia_coach_gym'
  },
  npc_ustadz_farhan: {
    id: 'npc_ustadz_farhan',
    name: 'Ustadz Farhan',
    role: 'Pengurus Masjid',
    assetId: 'npc_ustadz_farhan',
    dialogId: 'dia_ustadz_masjid'
  },
  npc_bu_ratna: {
    id: 'npc_bu_ratna',
    name: 'Bu Ratna',
    role: 'Pengelola Kos & Apartemen',
    assetId: 'npc_bu_ratna',
    dialogId: 'dia_ratna_kos'
  },
  npc_pak_hendra: {
    id: 'npc_pak_hendra',
    name: 'Pak Hendra',
    role: 'Manajer HR Perkantoran',
    assetId: 'npc_pak_hendra',
    dialogId: 'dia_hendra_kantor'
  },
  npc_kak_nadia: {
    id: 'npc_kak_nadia',
    name: 'Kak Nadia',
    role: 'Asisten Dosen & Senior',
    assetId: 'npc_kak_nadia',
    dialogId: 'dia_nadia_kampus'
  },
  npc_prof_darmawan: {
    id: 'npc_prof_darmawan',
    name: 'Prof. Darmawan',
    role: 'Dosen Pembimbing & Kajur',
    assetId: 'npc_prof_darmawan',
    dialogId: 'dia_prof_darmawan'
  },
  npc_alya: {
    id: 'npc_alya',
    name: 'Alya',
    role: 'Ketua UKM Kampus',
    assetId: 'npc_alya',
    dialogId: 'dia_alya_kampus'
  },
  npc_pak_slamet: {
    id: 'npc_pak_slamet',
    name: 'Pak Slamet',
    role: 'Satpam Universitas Barox',
    assetId: 'npc_satpam_kampus',
    dialogId: 'dia_pak_slamet'
  }
};

/**
 * Daily non-overlapping schedule slots per canonical NPC.
 * Each slot covers [start, end) in minutes of day (0..1440).
 * `days`: 'weekday' (1..5), 'weekend' (6..7), or 'all' (1..7).
 * First matching slot wins -> GUARANTEES each NPC exists on at most 1 map!
 */
export const NPC_SCHEDULES = {
  npc_budi: [
    // Senin-Jumat: berangkat -> SEKOLAH -> nongkrong dekat Alun-Alun/PKL -> mabar di Game Center
    { days: 'weekday', start: h(6, 0), end: h(7, 0), mapId: 'town_hub', x: 11.5, y: 13.4, activity: 'Berangkat menuju SMA Negeri 1' },
    { days: 'weekday', start: h(7, 0), end: h(14, 30), mapId: 'school', x: 13.0, y: 5.5, activity: 'Mengikuti pelajaran di SMA' },
    { days: 'weekday', start: h(14, 30), end: h(17, 0), mapId: 'town_hub', x: 25.4, y: 14.4, activity: 'Jajan es krim & santai di tenda PKL Alun-Alun' },
    { days: 'weekday', start: h(17, 0), end: h(21, 0), mapId: 'game_center', x: 10.5, y: 6.0, activity: 'Main arcade di Game Center' },
    // Sabtu-Minggu: olahraga pagi di Gym -> sore di Alun-Alun -> Game Center
    { days: 'weekend', start: h(8, 0), end: h(12, 0), mapId: 'gym', x: 11, y: 11, activity: 'Latihan kebugaran akhir pekan' },
    { days: 'weekend', start: h(12, 0), end: h(14, 0), mapId: 'town_hub', x: 30.4, y: 21.5, activity: 'Main bola di Lapangan Kampung Halaman' },
    { days: 'weekend', start: h(14, 0), end: h(21, 0), mapId: 'game_center', x: 10.5, y: 6.0, activity: 'Mabar akhir pekan di Game Center' }
  ],

  npc_rani: [
    // Senin-Jumat: SEKOLAH -> jalan dekat Alun-Alun/Kosmetik -> mabar sore di Game Center
    { days: 'weekday', start: h(6, 15), end: h(7, 0), mapId: 'town_hub', x: 15.0, y: 13.4, activity: 'Berangkat ke SMA Negeri 1' },
    { days: 'weekday', start: h(7, 0), end: h(14, 30), mapId: 'school', x: 14.5, y: 16.5, activity: 'Belajar & membaca di perpustakaan SMA' },
    { days: 'weekday', start: h(14, 30), end: h(16, 30), mapId: 'town_hub', x: 37.8, y: 11.4, activity: 'Jalan sore dekat Toko Kosmetik' },
    { days: 'weekday', start: h(16, 30), end: h(20, 30), mapId: 'game_center', x: 8.5, y: 6.0, activity: 'Main rhythm & co-op di Game Center' },
    // Sabtu-Minggu: Toko Kosmetik pagi -> Pusat Kota siang -> Game Center sore
    { days: 'weekend', start: h(9, 0), end: h(13, 0), mapId: 'toko_kosmetik', x: 9.5, y: 6.5, activity: 'Melihat skincare di Toko Cantik' },
    { days: 'weekend', start: h(13, 0), end: h(15, 0), mapId: 'kota_pusat', x: 48.0, y: 49.8, activity: 'Jalan santai di Taman Air Mancur & Danau Pusat Kota' },
    { days: 'weekend', start: h(15, 0), end: h(20, 0), mapId: 'game_center', x: 8.5, y: 6.0, activity: 'Mabar sore di Game Center' }
  ],

  npc_ibu: [
    { days: 'all', start: h(5, 0), end: h(9, 30), mapId: 'home', x: 20, y: 13.5, activity: 'Menyiapkan sarapan di dapur' },
    { days: 'all', start: h(9, 30), end: h(11, 0), mapId: 'minimarket', x: 10, y: 8, activity: 'Belanja kebutuhan dapur di Mini Mart' },
    { days: 'all', start: h(11, 0), end: h(22, 0), mapId: 'home', x: 20, y: 13.5, activity: 'Mengurus rumah & memasak' },
    { days: 'all', start: h(22, 0), end: h(24, 0), mapId: 'home', x: 12.9, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'left' },
    { days: 'all', start: h(0, 0), end: h(5, 0), mapId: 'home', x: 12.9, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'left' }
  ],

  npc_ayah: [
    // Senin-Jumat: pagi di rumah -> kerja di Gedung Perkantoran -> sore/malam di rumah -> tidur 22:00
    { days: 'weekday', start: h(5, 0), end: h(7, 30), mapId: 'home', x: 12, y: 15.5, activity: 'Sarapan & minum kopi sebelum kerja' },
    { days: 'weekday', start: h(7, 30), end: h(16, 30), mapId: 'kantor', x: 11, y: 6.5, activity: 'Bekerja di Gedung Perkantoran' },
    { days: 'weekday', start: h(16, 30), end: h(22, 0), mapId: 'home', x: 12, y: 15.5, activity: 'Bersantai bersama keluarga di rumah' },
    { days: 'weekday', start: h(22, 0), end: h(24, 0), mapId: 'home', x: 14.3, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'right' },
    { days: 'weekday', start: h(0, 0), end: h(5, 0), mapId: 'home', x: 14.3, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'right' },
    // Sabtu-Minggu: rumah -> masjid siang -> rumah -> tidur 22:00
    { days: 'weekend', start: h(5, 0), end: h(11, 30), mapId: 'home', x: 12, y: 15.5, activity: 'Santai akhir pekan di rumah' },
    { days: 'weekend', start: h(11, 30), end: h(13, 30), mapId: 'masjid', x: 6, y: 12.5, activity: 'Beribadah di Masjid Kampung' },
    { days: 'weekend', start: h(13, 30), end: h(22, 0), mapId: 'home', x: 12, y: 15.5, activity: 'Kumpul keluarga di rumah' },
    { days: 'weekend', start: h(22, 0), end: h(24, 0), mapId: 'home', x: 14.3, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'right' },
    { days: 'weekend', start: h(0, 0), end: h(5, 0), mapId: 'home', x: 14.3, y: 4.9, activity: 'Tertidur pulas di kamar', sleeping: true, bedSide: 'right' }
  ],

  npc_sri: [
    { days: 'weekday', start: h(6, 30), end: h(15, 30), mapId: 'school', x: 22, y: 4, activity: 'Berjualan di Kantin SMA' },
    { days: 'weekday', start: h(15, 30), end: h(17, 30), mapId: 'minimarket', x: 10, y: 11, activity: 'Belanja bahan dagangan kantin' }
  ],

  npc_kasir_mini: [
    { days: 'all', start: h(7, 0), end: h(22, 0), mapId: 'minimarket', x: 5, y: 12, activity: 'Menjaga kasir Mini Mart' }
  ],

  npc_mbak_maya: [
    { days: 'all', start: h(9, 0), end: h(20, 0), mapId: 'toko_kosmetik', x: 14, y: 9, activity: 'Melayani pelanggan di Toko Cantik' }
  ],

  npc_bang_dodi: [
    { days: 'all', start: h(6, 0), end: h(23, 0), mapId: 'spbu', x: 7, y: 5, activity: 'Bertugas mengisi BBM di SPBU Kampung' }
  ],

  npc_operator_game: [
    { days: 'all', start: h(10, 0), end: h(22, 0), mapId: 'game_center', x: 6.2, y: 11.2, activity: 'Mengelola mesin arcade & kafe boba' }
  ],

  npc_pak_anto: [
    { days: 'all', start: h(6, 0), end: h(12, 0), mapId: 'town_hub', x: 11.6, y: 26.4, activity: 'Patroli pagi kawasan Rumah, Pos Kamling & Masjid' },
    { days: 'all', start: h(12, 0), end: h(13, 30), mapId: 'masjid', x: 6, y: 12.5, activity: 'Sholat Dzuhur & istirahat di Masjid Kampung' },
    { days: 'all', start: h(13, 30), end: h(22, 0), mapId: 'town_hub', x: 32.6, y: 27.1, activity: 'Menjaga ketertiban Alun-Alun & Jembatan Kampung' },
    { days: 'all', start: h(22, 0), end: h(24, 0), mapId: 'town_hub', x: 3.4, y: 19.6, activity: 'Ronda malam di Pos Kamling RT 01' },
    { days: 'all', start: h(0, 0), end: h(6, 0), mapId: 'town_hub', x: 3.4, y: 19.6, activity: 'Ronda dini hari di Pos Kamling Kampung Halaman' }
  ],

  npc_coach_tegar: [
    { days: 'all', start: h(6, 0), end: h(7, 30), mapId: 'town_hub', x: 30.4, y: 19.8, activity: 'Jogging pagi mengelilingi Lapangan Kampung Halaman' },
    { days: 'all', start: h(7, 30), end: h(21, 0), mapId: 'gym', x: 11, y: 7.5, activity: 'Melatih kebugaran di Gym' }
  ],

  npc_ustadz_farhan: [
    { days: 'all', start: h(4, 0), end: h(22, 0), mapId: 'masjid', x: 14, y: 4.2, activity: 'Membimbing & melayani jamaah Masjid' }
  ],

  // ── 3 NPC Baru Pusat Kota & Universitas Barox (Zero Overlap Guaranteed!) ──
  npc_bu_ratna: [
    { days: 'all', start: h(6, 0), end: h(13, 0), mapId: 'hunian_kos', x: 9.5, y: 6.2, activity: 'Mengecek kebersihan & buku sewa Rumah Kos' },
    { days: 'all', start: h(13, 0), end: h(15, 30), mapId: 'kota_pusat', x: 42.0, y: 52.8, activity: 'Jalan santai & cek fasilitas kawasan hunian Pusat Kota' },
    { days: 'all', start: h(15, 30), end: h(21, 30), mapId: 'apartemen', x: 11.5, y: 9.5, activity: 'Mengelola lobi & kenyamanan Apartemen Studio' }
  ],

  npc_pak_hendra: [
    { days: 'weekday', start: h(7, 30), end: h(18, 0), mapId: 'kantor', x: 15.5, y: 6.2, activity: 'Memimpin HR & wawancara karier di Perkantoran' },
    { days: 'weekday', start: h(18, 0), end: h(20, 30), mapId: 'kota_pusat', x: 61.5, y: 17.8, activity: 'Santai sore habis jam kantor di depan PT Barox Jaya' },
    { days: 'weekend', start: h(9, 0), end: h(14, 0), mapId: 'kota_pusat', x: 24.0, y: 39.8, activity: 'Ngopi akhir pekan di kawasan UMKM Taman Danau' }
  ],

  npc_kak_nadia: [
    { days: 'weekday', start: h(7, 0), end: h(16, 0), mapId: 'kampus', x: 15.5, y: 6.0, activity: 'Membimbing mahasiswa & asistensi di Gedung Utama Universitas Barox' },
    { days: 'weekday', start: h(16, 0), end: h(18, 0), mapId: 'distrik_kampus', x: 40.5, y: 34.8, activity: 'Santai sore menikmati taman sungai angsa di Universitas Barox' },
    { days: 'weekday', start: h(18, 0), end: h(20, 0), mapId: 'kota_pusat', x: 24.8, y: 40.0, activity: 'Diskusi komunitas mahasiswa di Taman Danau & UMKM' },
    { days: 'weekend', start: h(8, 30), end: h(13, 0), mapId: 'kampus', x: 15.5, y: 6.0, activity: 'Menyiapkan materi riset & beasiswa di Universitas Barox' },
    { days: 'weekend', start: h(13, 0), end: h(16, 30), mapId: 'distrik_kampus', x: 54.5, y: 34.8, activity: 'Membaca & bersantai di tepi Sungai Berbatu Universitas Barox' }
  ],

  // ── 3 NPC Kanonis Baru Khusus Universitas Barox (Zero Overlap Guaranteed!) ──
  npc_prof_darmawan: [
    { days: 'weekday', start: h(7, 30), end: h(13, 0), mapId: 'kampus_fakultas', x: 16.0, y: 4.8, activity: 'Mengajar & mengawasi ujian di Fakultas Sains & Teknologi' },
    { days: 'weekday', start: h(13, 0), end: h(16, 0), mapId: 'kampus_perpus', x: 12.0, y: 4.8, activity: 'Membimbing skripsi & meneliti jurnal di Perpustakaan Pusat' },
    { days: 'weekday', start: h(16, 0), end: h(18, 30), mapId: 'kampus_auditorium', x: 12.0, y: 6.2, activity: 'Mempersiapkan seminar & prosesi akademik di Auditorium' },
    { days: 'weekend', start: h(9, 0), end: h(13, 0), mapId: 'kampus_perpus', x: 12.0, y: 4.8, activity: 'Membaca referensi & menyusun kurikulum di Perpustakaan Pusat' },
    { days: 'weekend', start: h(13, 0), end: h(16, 0), mapId: 'distrik_kampus', x: 52.4, y: 28.4, activity: 'Berjalan santai menikmati taman Plaza Akademik' }
  ],

  npc_alya: [
    { days: 'weekday', start: h(7, 30), end: h(11, 30), mapId: 'kampus_kantin', x: 15.2, y: 5.8, activity: 'Mengurus pendaftaran 3 UKM & acara mahasiswa di Student Center' },
    { days: 'weekday', start: h(11, 30), end: h(14, 30), mapId: 'kampus_perpus', x: 15.5, y: 11.4, activity: 'Belajar kelompok & menyusun artikel buletin di Perpustakaan Pusat' },
    { days: 'weekday', start: h(14, 30), end: h(18, 0), mapId: 'distrik_kampus', x: 69.0, y: 34.8, activity: 'Santai sore & rapat santai UKM di tepi Sungai Berbatu' },
    { days: 'weekday', start: h(18, 0), end: h(20, 0), mapId: 'kampus_kantin', x: 15.2, y: 5.8, activity: 'Membereskan perlengkapan Student Center sebelum pulang' },
    { days: 'weekend', start: h(8, 30), end: h(14, 0), mapId: 'kampus_kantin', x: 15.2, y: 5.8, activity: 'Rapat akhir pekan & kegiatan seru UKM di Student Center' },
    { days: 'weekend', start: h(14, 0), end: h(18, 0), mapId: 'kampus_auditorium', x: 12.0, y: 12.4, activity: 'Gladi resik acara seni & seminar mahasiswa di Auditorium' }
  ],

  npc_pak_slamet: [
    { days: 'all', start: h(5, 0), end: h(14, 0), mapId: 'distrik_kampus', x: 43.4, y: 61.8, activity: 'Menjaga Pos Satpam & gerbang utama Universitas Barox' },
    { days: 'all', start: h(14, 0), end: h(21, 0), mapId: 'distrik_kampus', x: 52.4, y: 61.8, activity: 'Mengatur keamanan gerbang & parkiran Universitas Barox' },
    { days: 'all', start: h(21, 0), end: h(24, 0), mapId: 'distrik_kampus', x: 43.4, y: 61.8, activity: 'Ronda malam di Pos Satpam Universitas Barox' },
    { days: 'all', start: h(0, 0), end: h(5, 0), mapId: 'distrik_kampus', x: 43.4, y: 61.8, activity: 'Berjaga dini hari di Pos Satpam Universitas Barox' }
  ]
};

/**
 * Post-SMA Evolved Schedules (v14.0): Once the player graduates SMA, Budi & Rani
 * graduate too! They stop attending SMA classes every morning and move into their
 * real Post-SMA routines (Budi as event/arcade crew & Pusat Kota visitor; Rani as college student!).
 */
export const POST_SMA_SCHEDULES = {
  npc_budi: [
    { days: 'weekday', start: h(8, 0), end: h(12, 30), mapId: 'kota_pusat', x: 16.0, y: 17.6, activity: 'Kerja paruh waktu & antar perlengkapan event di Mall Ling' },
    { days: 'weekday', start: h(12, 30), end: h(15, 30), mapId: 'distrik_kampus', x: 68.0, y: 25.4, activity: 'Nongkrong & jajan siang di Student Center Universitas Barox' },
    { days: 'weekday', start: h(15, 30), end: h(21, 30), mapId: 'game_center', x: 10.5, y: 6.0, activity: 'Bantu Kak Riko jadi kru turnamen di Pixel Arena' },
    { days: 'weekend', start: h(8, 0), end: h(12, 0), mapId: 'gym', x: 11, y: 11, activity: 'Latihan kebugaran akhir pekan di Gym Kampung' },
    { days: 'weekend', start: h(12, 0), end: h(14, 30), mapId: 'town_hub', x: 30.4, y: 21.5, activity: 'Main bola bareng anak kampung di Lapangan' },
    { days: 'weekend', start: h(14, 30), end: h(21, 0), mapId: 'game_center', x: 10.5, y: 6.0, activity: 'Nongkrong & mabar akhir pekan di Pixel Arena' }
  ],
  npc_rani: [
    { days: 'weekday', start: h(7, 30), end: h(14, 30), mapId: 'kampus', x: 11.5, y: 8.5, activity: 'Mengikuti perkuliahan & diskusi di Universitas Barox' },
    { days: 'weekday', start: h(14, 30), end: h(17, 30), mapId: 'distrik_kampus', x: 26.2, y: 34.8, activity: 'Mengerjakan tugas kuliah & lihat angsa di Taman Sungai Universitas Barox' },
    { days: 'weekday', start: h(17, 30), end: h(20, 30), mapId: 'game_center', x: 8.5, y: 6.0, activity: 'Refreshing main rhythm habis kuliah di Pixel Arena' },
    { days: 'weekend', start: h(9, 0), end: h(13, 0), mapId: 'toko_kosmetik', x: 9.5, y: 6.5, activity: 'Cari skincare hemat di Toko Cantik' },
    { days: 'weekend', start: h(13, 0), end: h(16, 0), mapId: 'kota_pusat', x: 24.0, y: 39.8, activity: 'Jalan santai akhir pekan di Taman Danau & UMKM' },
    { days: 'weekend', start: h(16, 0), end: h(20, 0), mapId: 'game_center', x: 8.5, y: 6.0, activity: 'Mabar sore bareng sahabat di Pixel Arena' }
  ],
  // v23.0 Evolved Weekend & Evening Schedules for Kota & Kampung NPCs in Year 2+ (Zero Overlap!)
  npc_bu_ratna: [
    { days: 'weekday', start: h(6, 0), end: h(13, 0), mapId: 'hunian_kos', x: 9.5, y: 6.2, activity: 'Mengecek kebersihan & buku sewa Rumah Kos' },
    { days: 'weekday', start: h(13, 0), end: h(15, 30), mapId: 'kota_pusat', x: 48.0, y: 49.4, activity: 'Menikmati angin siang di Taman Air Mancur Pusat Kota' },
    { days: 'weekday', start: h(15, 30), end: h(21, 30), mapId: 'apartemen', x: 11.5, y: 9.5, activity: 'Mengelola lobi & kenyamanan Apartemen Studio' },
    { days: 'weekend', start: h(7, 0), end: h(12, 0), mapId: 'hunian_kos', x: 9.5, y: 6.2, activity: 'Menyapa penghuni & cek fasilitas akhir pekan di Rumah Kos' },
    { days: 'weekend', start: h(12, 0), end: h(16, 0), mapId: 'kota_pusat', x: 23.2, y: 40.4, activity: 'Belanja jajanan lokal & bersantai di UMKM Taman Danau' },
    { days: 'weekend', start: h(16, 0), end: h(21, 30), mapId: 'apartemen', x: 11.5, y: 9.5, activity: 'Santai sore bersama penghuni di Apartemen Studio' }
  ],
  npc_pak_hendra: [
    { days: 'weekday', start: h(7, 30), end: h(18, 0), mapId: 'kantor', x: 15.5, y: 6.2, activity: 'Memimpin HR & mentoring karyawan muda di PT Barox Jaya' },
    { days: 'weekday', start: h(18, 0), end: h(20, 30), mapId: 'kota_pusat', x: 61.5, y: 17.8, activity: 'Santai sore lepas jam kantor di depan PT Barox Jaya' },
    { days: 'weekend', start: h(8, 30), end: h(14, 0), mapId: 'kota_pusat', x: 24.0, y: 39.8, activity: 'Ngopi akhir pekan & mengamati UMKM di Taman Danau' },
    { days: 'weekend', start: h(14, 0), end: h(17, 30), mapId: 'distrik_kampus', x: 40.5, y: 34.8, activity: 'Jalan santai akhir pekan melihat suasana Universitas Barox' }
  ],
  npc_coach_tegar: [
    { days: 'weekday', start: h(6, 0), end: h(7, 30), mapId: 'town_hub', x: 30.4, y: 19.8, activity: 'Jogging pagi mengelilingi Lapangan Kampung Halaman' },
    { days: 'weekday', start: h(7, 30), end: h(21, 0), mapId: 'gym', x: 11, y: 7.5, activity: 'Melatih kebugaran warga & mahasiswa di Gym Kampung' },
    { days: 'weekend', start: h(6, 0), end: h(8, 30), mapId: 'town_hub', x: 30.4, y: 19.8, activity: 'Memimpin senam & lari pagi warga di Lapangan Kampung' },
    { days: 'weekend', start: h(8, 30), end: h(17, 0), mapId: 'gym', x: 11, y: 7.5, activity: 'Melatih sesi akhir pekan di Gym Kampung' },
    { days: 'weekend', start: h(17, 0), end: h(19, 30), mapId: 'town_hub', x: 26.8, y: 14.4, activity: 'Santai sore sambil minum isotonik di sekitar Alun-Alun' }
  ]
};

export const NPC_INTRO_GATES = {
  npc_budi: {
    chapterId: 'ch1_sekolah',
    homeMap: 'school',
    hint: 'Belum berjumpa · Kunjungi SMA Negeri 1 dulu'
  },
  npc_rani: {
    chapterId: 'ch1_sekolah',
    homeMap: 'school',
    hint: 'Belum berjumpa · Kunjungi SMA Negeri 1 dulu'
  }
};

function matchesDayRule(ruleDays, dayOfWeek) {
  if (ruleDays === 'all') return true;
  if (ruleDays === 'weekday') return dayOfWeek >= 1 && dayOfWeek <= 5;
  if (ruleDays === 'weekend') return dayOfWeek === 6 || dayOfWeek === 7;
  return Array.isArray(ruleDays) && ruleDays.includes(dayOfWeek);
}

/**
 * Determine the SINGLE authoritative location of a canonical NPC at the given clock.
 * Returns null if the NPC is currently off-map (resting at their private home).
 *
 * @param {string} npcId
 * @param {object} clock
 * @param {{ tutorialActive?: boolean, tutorialStepId?: string }} [options]
 * @returns {{ npcId: string, mapId: string, x: number, y: number, activity: string, mapLabel: string }|null}
 */
export function getNpcLocation(npcId, clock = {}, options = {}) {
  const dayOfWeek = getDayOfWeek(clock);
  const rawMin = clock.timeOfDay ?? (clock.gameMinutes ?? 360);
  const minuteOfDay = ((Math.floor(rawMin) % 1440) + 1440) % 1440;

  // Tutorial safety override: keep essential tutorial NPCs at their tutorial spot
  // ONLY while the player still needs them (still strictly 1 location, zero duplication!).
  if (options.tutorialActive) {
    const sid = options.tutorialStepId || '';
    if (npcId === 'npc_ibu' && ['T01', 'T02', 'T03', 'T04', 'T05', 'T06'].includes(sid)) {
      return { npcId, mapId: 'home', x: 20, y: 13.5, activity: 'Menunggumu di dapur (Tutorial)', mapLabel: MAP_LABELS.home };
    }
    if (npcId === 'npc_sri' && ['T08', 'T09', 'T10', 'T11'].includes(sid)) {
      return { npcId, mapId: 'school', x: 22, y: 4, activity: 'Melayani di Kantin SMA', mapLabel: MAP_LABELS.school };
    }
    if (npcId === 'npc_kasir_mini' && sid === 'T14') {
      return { npcId, mapId: 'minimarket', x: 5, y: 12, activity: 'Menjaga kasir Mini Mart', mapLabel: MAP_LABELS.minimarket };
    }
    if (npcId === 'npc_mbak_maya' && sid === 'T15') {
      return { npcId, mapId: 'toko_kosmetik', x: 14, y: 9, activity: 'Melayani di Toko Cantik', mapLabel: MAP_LABELS.toko_kosmetik };
    }
    if (npcId === 'npc_bang_dodi' && sid === 'T17') {
      return { npcId, mapId: 'spbu', x: 7, y: 5, activity: 'Bertugas di SPBU Kampung', mapLabel: MAP_LABELS.spbu };
    }
  }

  const isPostSma = options?.lifeStage === 'post_sma';
  const slots = (isPostSma && POST_SMA_SCHEDULES[npcId]) ? POST_SMA_SCHEDULES[npcId] : NPC_SCHEDULES[npcId];
  if (!slots) return null;

  const introGate = NPC_INTRO_GATES[npcId];
  const hasIntroFilter = Array.isArray(options.seenChapters);
  const needsIntro = !isPostSma && Boolean(introGate && hasIntroFilter && !options.seenChapters.includes(introGate.chapterId));

  for (const slot of slots) {
    if (matchesDayRule(slot.days, dayOfWeek) && minuteOfDay >= slot.start && minuteOfDay < slot.end) {
      // Do not spawn gated NPCs (e.g. Budi & Rani) outside their intro building before first meeting!
      if (needsIntro && slot.mapId !== introGate.homeMap) {
        return null;
      }
      return {
        npcId,
        mapId: slot.mapId,
        x: slot.x,
        y: slot.y,
        activity: slot.activity,
        sleeping: Boolean(slot.sleeping),
        bedSide: slot.bedSide || null,
        mapLabel: MAP_LABELS[slot.mapId] || slot.mapId
      };
    }
  }

  return null;
}

/**
 * Get the list of NPC spawn definitions currently present on `mapId` at `clock`.
 * Guarantees zero duplicate NPCs across all maps simultaneously!
 *
 * @param {string} mapId
 * @param {object} clock
 * @param {{ tutorialActive?: boolean, tutorialStepId?: string }} [options]
 * @returns {object[]}
 */
export function getNPCsAtMap(mapId, clock = {}, options = {}) {
  const result = [];
  for (const npcId of Object.keys(NPC_SCHEDULES)) {
    const loc = getNpcLocation(npcId, clock, options);
    if (loc && loc.mapId === mapId) {
      const meta = NPC_SPAWN_META[npcId] || { id: npcId, name: NPC_REGISTRY[npcId]?.name || npcId };
      result.push({
        ...meta,
        x: loc.x,
        y: loc.y,
        sleeping: Boolean(loc.sleeping),
        bedSide: loc.bedSide || null,
        currentActivity: loc.activity
      });
    }
  }
  return result;
}

/**
 * Get human-readable live whereabouts string for Status/Relations UI.
 */
export function formatNpcWhereabouts(npcId, clock = {}, options = {}) {
  const introGate = NPC_INTRO_GATES[npcId];
  if (introGate && Array.isArray(options.seenChapters) && !options.seenChapters.includes(introGate.chapterId)) {
    return introGate.hint;
  }
  const loc = getNpcLocation(npcId, clock, options);
  if (!loc) {
    return 'Sedang istirahat di rumah';
  }
  return `${loc.mapLabel} · ${loc.activity}`;
}

/**
 * Signature string representing the exact set of NPCs & positions currently on `mapId`.
 * Used by World/MapManager to detect schedule transitions smoothly without unnecessary respawns.
 */
export function getMapNpcScheduleSignature(mapId, clock = {}, options = {}) {
  const list = getNPCsAtMap(mapId, clock, options);
  return list.map(n => `${n.id}@${n.x},${n.y}${n.sleeping ? ':Z' : ''}`).join('|');
}

/**
 * ambientCitizens.js — Time-Scheduled Decorative Citizen NPCs for Map 1 (Life Journey v8.4).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Populates Kawasan Awal (`town_hub`) and its interior buildings (Masjid, Mini Mart,
 * Gym, Toko Kosmetik, SPBU, Game Center) with non-interactive Stardew/Citampi pixel
 * citizens on realistic time-of-day schedules — e.g. jamaah praying in Masjid during
 * prayer times, shoppers in Mini Mart, gym-goers morning/evening, commuters at Halte Bus!
 */

const h = (hr, mn = 0) => hr * 60 + mn;

/**
 * Each citizen entry has non-overlapping daily slots across Map 1 locations.
 * All spawned entries carry `decorative: true` (non-interactive background life).
 */
export const AMBIENT_CITIZEN_SCHEDULES = [
  // ── 1. Bapak Peci (Jamaah Masjid waktu sholat + santai taman pagi) ────
  {
    id: 'warga_bapak_peci',
    assetId: 'npc_warga_bapak_peci',
    slots: [
      { start: h(4, 30),  end: h(6, 0),   mapId: 'masjid',   x: 7.0,  y: 6.5 },
      { start: h(6, 30),  end: h(8, 30),  mapId: 'town_hub', x: 13.0, y: 26.4 },
      { start: h(11, 45), end: h(13, 30), mapId: 'masjid',   x: 7.0,  y: 6.5 },
      { start: h(15, 0),  end: h(16, 30), mapId: 'masjid',   x: 7.0,  y: 6.5 },
      { start: h(17, 45), end: h(20, 30), mapId: 'masjid',   x: 7.0,  y: 6.5 }
    ]
  },

  // ── 2. Ibu Mukena (Jamaah saf belakang Masjid saat waktu sholat) ──────
  {
    id: 'warga_ibu_mukena',
    assetId: 'npc_warga_ibu_mukena',
    slots: [
      { start: h(4, 30),  end: h(6, 0),   mapId: 'masjid',   x: 14.5, y: 10.0 },
      { start: h(11, 45), end: h(13, 30), mapId: 'masjid',   x: 14.5, y: 10.0 },
      { start: h(15, 0),  end: h(16, 30), mapId: 'masjid',   x: 14.5, y: 10.0 },
      { start: h(17, 45), end: h(20, 30), mapId: 'masjid',   x: 14.5, y: 10.0 }
    ]
  },

  // ── 3. Pemuda Koko (Jamaah Masjid & santai Gazebo Taman sore) ─────────
  {
    id: 'warga_pemuda_koko',
    assetId: 'npc_warga_pemuda_koko',
    slots: [
      { start: h(4, 45),  end: h(6, 0),   mapId: 'masjid',   x: 13.5, y: 6.5 },
      { start: h(11, 45), end: h(13, 15), mapId: 'masjid',   x: 13.5, y: 6.5 },
      { start: h(15, 30), end: h(17, 30), mapId: 'town_hub', x: 33.8, y: 27.1 },
      { start: h(17, 45), end: h(20, 15), mapId: 'masjid',   x: 13.5, y: 6.5 }
    ]
  },

  // ── 4. Ibu Belanja (Mini Mart pagi/sore & trotoar jalanan) ────────────
  {
    id: 'warga_ibu_belanja',
    assetId: 'npc_warga_ibu_belanja',
    slots: [
      { start: h(7, 30),  end: h(10, 30), mapId: 'minimarket', x: 14.5, y: 12.6 },
      { start: h(10, 30), end: h(12, 30), mapId: 'town_hub',   x: 31.2, y: 11.6 },
      { start: h(16, 0),  end: h(19, 30), mapId: 'minimarket', x: 14.5, y: 12.6 }
    ]
  },

  // ── 5. Bapak Belanja (SPBU siang & Mini Mart siang/malam) ─────────────
  {
    id: 'warga_bapak_belanja',
    assetId: 'npc_warga_bapak_belanja',
    slots: [
      { start: h(9, 30),  end: h(12, 0),  mapId: 'spbu',       x: 14.0, y: 10.0 },
      { start: h(12, 30), end: h(15, 30), mapId: 'minimarket', x: 17.5, y: 10.2 },
      { start: h(19, 0),  end: h(21, 30), mapId: 'minimarket', x: 17.5, y: 10.2 }
    ]
  },

  // ── 6. Pria Gym (Latihan di Gym pagi/sore & nonton esports malam) ─────
  {
    id: 'warga_gym_pria',
    assetId: 'npc_warga_gym_pria',
    slots: [
      { start: h(6, 30),  end: h(10, 30), mapId: 'gym',         x: 16.5, y: 6.0 },
      { start: h(16, 0),  end: h(19, 0),  mapId: 'gym',         x: 16.5, y: 6.0 },
      { start: h(19, 0),  end: h(21, 30), mapId: 'game_center', x: 13.0, y: 8.2 }
    ]
  },

  // ── 7. Wanita Gym (Kardio Gym pagi/sore & Toko Kosmetik siang) ────────
  {
    id: 'warga_gym_wanita',
    assetId: 'npc_warga_gym_wanita',
    slots: [
      { start: h(7, 0),   end: h(10, 0),  mapId: 'gym',           x: 5.0, y: 6.0 },
      { start: h(12, 0),  end: h(15, 30), mapId: 'toko_kosmetik', x: 9.5, y: 9.2 },
      { start: h(16, 30), end: h(19, 30), mapId: 'gym',           x: 5.0, y: 6.0 }
    ]
  },

  // ── 8. Remaja Gamer (Pixel Arena siang-malam & jajan Mini Mart pagi) ──
  {
    id: 'warga_remaja_gamer',
    assetId: 'npc_warga_remaja_gamer',
    slots: [
      { start: h(10, 0),  end: h(12, 0),  mapId: 'minimarket',  x: 7.5, y: 6.2 },
      { start: h(12, 30), end: h(21, 30), mapId: 'game_center', x: 5.5, y: 5.8 }
    ]
  },

  // ── 9. Mahasiswi (Toko Kosmetik, trotoar kota & Mini Mart sore) ───────
  {
    id: 'warga_mahasiswi',
    assetId: 'npc_warga_mahasiswi',
    slots: [
      { start: h(9, 30),  end: h(13, 30), mapId: 'toko_kosmetik', x: 5.5,  y: 9.2 },
      { start: h(13, 30), end: h(16, 0),  mapId: 'town_hub',      x: 33.4, y: 14.5 },
      { start: h(16, 0),  end: h(19, 30), mapId: 'toko_kosmetik', x: 5.5,  y: 9.2 }
    ]
  },

  // ── 10. Pekerja Kantoran (SPBU pagi, Halte Bus jam berangkat & pulang) ─
  {
    id: 'warga_pekerja',
    assetId: 'npc_warga_pekerja',
    slots: [
      { start: h(6, 15),  end: h(8, 0),   mapId: 'town_hub', x: 53.2, y: 13.2 },
      { start: h(8, 0),   end: h(9, 45),  mapId: 'spbu',     x: 11.0, y: 10.0 },
      { start: h(16, 30), end: h(18, 30), mapId: 'spbu',     x: 11.0, y: 10.0 },
      { start: h(18, 30), end: h(20, 30), mapId: 'town_hub', x: 53.2, y: 13.2 }
    ]
  },

  // ── 11. Pemuda Trendy (Pirang-karamel · Mata Hijau: PKL, Kopi Harmoni & Mall) ──
  {
    id: 'warga_pemuda_trendy',
    assetId: 'npc_warga_pemuda_trendy',
    slots: [
      { start: h(7, 0),   end: h(11, 0),  mapId: 'kota_pusat', x: 35.0, y: 18.4 },
      { start: h(11, 30), end: h(15, 30), mapId: 'kota_pusat', x: 24.0, y: 39.8, flipX: true },
      { start: h(16, 0),  end: h(20, 30), mapId: 'town_hub',   x: 29.8, y: 16.9 },
      { start: h(20, 30), end: h(22, 30), mapId: 'game_center', x: 14.5, y: 6.2 }
    ]
  },

  // ── 12. Gadis Hijab Pastel (Hijab Lavender · Mata Hazel: Mini Mart, Kampus & Taman) ──
  {
    id: 'warga_hijab_pastel',
    assetId: 'npc_warga_hijab_pastel',
    slots: [
      { start: h(6, 30),  end: h(9, 30),  mapId: 'town_hub',   x: 25.6, y: 11.4 },
      { start: h(10, 0),  end: h(14, 30), mapId: 'kampus',     x: 8.5,  y: 8.5 },
      { start: h(15, 0),  end: h(18, 30), mapId: 'kota_pusat', x: 14.5, y: 40.0 },
      { start: h(19, 0),  end: h(21, 0),  mapId: 'town_hub',   x: 34.4, y: 16.9, flipX: true }
    ]
  },

  // ── 13. Anak Kampung (Rambut Merah-Cokelat · Mata Biru: Taman Bermain & Lapangan!) ──
  {
    id: 'warga_anak_kampung',
    assetId: 'npc_warga_anak_kampung',
    slots: [
      { start: h(6, 0),   end: h(8, 0),   mapId: 'town_hub', x: 26.2, y: 25.8 },
      { start: h(12, 30), end: h(15, 30), mapId: 'town_hub', x: 28.4, y: 26.2, flipX: true },
      { start: h(15, 30), end: h(18, 0),  mapId: 'town_hub', x: 27.6, y: 21.4 },
      { start: h(18, 0),  end: h(19, 30), mapId: 'town_hub', x: 24.4, y: 16.9 }
    ]
  },

  // ── 14. Cewek Sporty (Kuncir Biru Malam · Mata Ungu: Jogging Alun-Alun & Gym) ──
  {
    id: 'warga_cewek_sporty',
    assetId: 'npc_warga_cewek_sporty',
    slots: [
      { start: h(5, 30),  end: h(8, 30),  mapId: 'town_hub',   x: 34.2, y: 22.0, flipX: true },
      { start: h(9, 0),   end: h(12, 0),  mapId: 'gym',        x: 7.5,  y: 11.2 },
      { start: h(15, 30), end: h(18, 30), mapId: 'kota_pusat', x: 24.0, y: 50.8 },
      { start: h(19, 0),  end: h(21, 0),  mapId: 'town_hub',   x: 35.8, y: 26.2 }
    ]
  },

  // ── 15. Nenek Kampung (Rambut Perak · Kebaya Batik: Pos Kamling, PKL & Rumah Kos) ──
  {
    id: 'warga_nenek',
    assetId: 'npc_warga_nenek',
    slots: [
      { start: h(6, 0),   end: h(9, 30),  mapId: 'town_hub',   x: 8.6,  y: 17.5 },
      { start: h(9, 30),  end: h(12, 30), mapId: 'town_hub',   x: 26.8, y: 16.9 },
      { start: h(14, 0),  end: h(17, 0),  mapId: 'hunian_kos', x: 5.5,  y: 9.0 },
      { start: h(17, 0),  end: h(19, 30), mapId: 'town_hub',   x: 8.6,  y: 25.8, flipX: true }
    ]
  },

  // ── 16. Abang Ojol (Jaket Hijau-Hitam Ikonik: Halte Bus, Jalan Raya & Pusat Kota!) ──
  {
    id: 'warga_ojol',
    assetId: 'npc_warga_ojol',
    slots: [
      { start: h(6, 0),   end: h(10, 0),  mapId: 'town_hub',   x: 49.4, y: 12.6 },
      { start: h(10, 0),  end: h(14, 0),  mapId: 'kota_pusat', x: 13.2, y: 30.6 },
      { start: h(14, 0),  end: h(18, 0),  mapId: 'town_hub',   x: 22.8, y: 12.6, flipX: true },
      { start: h(18, 0),  end: h(22, 0),  mapId: 'town_hub',   x: 47.4, y: 36.8 }
    ]
  },

  // ── 17. Musisi Indie (Rambut Merah Anggur · Mata Emas: Game Center, Kopi & Alun-Alun) ──
  {
    id: 'warga_musisi_indie',
    assetId: 'npc_warga_musisi_indie',
    slots: [
      { start: h(9, 0),   end: h(13, 0),  mapId: 'kota_pusat',  x: 25.8, y: 39.8, flipX: true },
      { start: h(13, 30), end: h(17, 30), mapId: 'game_center', x: 12.5, y: 10.5 },
      { start: h(18, 0),  end: h(21, 30), mapId: 'town_hub',    x: 32.8, y: 26.2 },
      { start: h(21, 30), end: h(23, 0),  mapId: 'town_hub',    x: 52.8, y: 36.8 }
    ]
  },

  // ── 18. Wanita Karier (Rambut Cokelat Kemerahan · Mata Biru Toska: Bank, Kantor & Mall) ──
  {
    id: 'warga_wanita_karier',
    assetId: 'npc_warga_wanita_karier',
    slots: [
      { start: h(7, 30),  end: h(12, 0),  mapId: 'kantor',        x: 6.5,  y: 9.2 },
      { start: h(12, 0),  end: h(14, 0),  mapId: 'kota_pusat',    x: 48.0, y: 36.2 },
      { start: h(14, 0),  end: h(17, 30), mapId: 'kota_pusat',    x: 62.0, y: 17.8, flipX: true },
      { start: h(18, 0),  end: h(20, 30), mapId: 'toko_kosmetik', x: 11.8, y: 11.4 },
      { start: h(20, 30), end: h(22, 30), mapId: 'apartemen',     x: 6.5,  y: 10.5 }
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  // v24.0 DISTRIK KAMPUS — UNIVERSITAS BAROX (Colorful Anime Students, Hijabers, Lecturers & Ojol!)
  // NOTE: Pak Slamet (`npc_pak_slamet`) is now a full canonical interactive NPC in npcSchedule.js!
  // ══════════════════════════════════════════════════════════════════════

  // ── 19. Clara (Mahasiswi Rambut Blonde Emas — Perpustakaan & Taman Sungai) ──
  {
    id: 'kampus_clara_blonde',
    assetId: 'npc_mhs_blonde',
    displayName: 'Clara',
    role: 'Mahasiswi Ekonomi',
    interactivePeer: true,
    slots: [
      { start: h(7, 30), end: h(12, 0),  mapId: 'kampus_perpus', x: 4.5, y: 12.2 },
      { start: h(12, 0), end: h(15, 30), mapId: 'kampus_kantin', x: 4.8, y: 9.8 },
      { start: h(15, 30), end: h(19, 30), mapId: 'distrik_kampus', x: 26.2, y: 34.4 }
    ]
  },

  // ── 20. Hana (Mahasiswi Rambut Silver/Putih — Lab Sains & Auditorium) ──
  {
    id: 'kampus_hana_silver',
    assetId: 'npc_mhs_silver',
    displayName: 'Hana',
    role: 'Mahasiswi Informatika',
    interactivePeer: true,
    slots: [
      { start: h(7, 0),  end: h(12, 30), mapId: 'kampus_fakultas', x: 5.5, y: 10.6 },
      { start: h(12, 30), end: h(16, 0), mapId: 'distrik_kampus', x: 16.5, y: 34.4 },
      { start: h(16, 0), end: h(20, 0),  mapId: 'kampus_auditorium', x: 6.2, y: 11.2 }
    ]
  },

  // ── 21. Salsabila (Mahasiswi Hijab Mint — Perpustakaan, Student Center & Tugu) ──
  {
    id: 'kampus_salsabila_hijab',
    assetId: 'npc_mhs_hijab_mint',
    displayName: 'Salsabila',
    role: 'Mahasiswi Bisnis & UKM',
    interactivePeer: true,
    slots: [
      { start: h(7, 30), end: h(11, 30), mapId: 'distrik_kampus', x: 42.4, y: 28.4 },
      { start: h(11, 30), end: h(15, 30), mapId: 'kampus_kantin', x: 10.4, y: 9.8 },
      { start: h(15, 30), end: h(19, 30), mapId: 'kampus_perpus', x: 19.2, y: 12.2 }
    ]
  },

  // ── 22. Nisa (Mahasiswi Hijab Dusty Rose — Taman Sungai & Auditorium) ──
  {
    id: 'kampus_nisa_hijab',
    assetId: 'npc_mhs_hijab_rose',
    displayName: 'Nisa',
    role: 'Mahasiswi Komunikasi',
    interactivePeer: true,
    slots: [
      { start: h(8, 0),  end: h(12, 30), mapId: 'distrik_kampus', x: 40.2, y: 43.8 },
      { start: h(12, 30), end: h(16, 30), mapId: 'kampus_auditorium', x: 17.6, y: 11.2 },
      { start: h(16, 30), end: h(20, 0),  mapId: 'distrik_kampus', x: 68.0, y: 25.4 }
    ]
  },

  // ── 23. Rika (Mahasiswi Auburn/Redhead Sporty — Jogging Sungai & Student Center) ──
  {
    id: 'kampus_rika_redhead',
    assetId: 'npc_mhs_redhead',
    displayName: 'Rika',
    role: 'Kapten UKM Olahraga',
    interactivePeer: true,
    slots: [
      { start: h(6, 0),  end: h(9, 30),  mapId: 'distrik_kampus', x: 11.5, y: 43.8 },
      { start: h(10, 0), end: h(14, 30), mapId: 'kampus_kantin', x: 18.0, y: 12.0 },
      { start: h(15, 0), end: h(19, 30), mapId: 'distrik_kampus', x: 7.0, y: 34.4 }
    ]
  },

  // ── 24. Fajar (Mahasiswa Rambut Biru Safir — Fakultas Sains & Plaza) ──
  {
    id: 'kampus_fajar_blue',
    assetId: 'npc_mhs_blueboy',
    displayName: 'Fajar',
    role: 'Asisten Lab Informatika',
    interactivePeer: true,
    slots: [
      { start: h(7, 30), end: h(12, 0),  mapId: 'kampus_fakultas', x: 9.2, y: 10.6 },
      { start: h(12, 0), end: h(15, 30), mapId: 'distrik_kampus', x: 54.8, y: 43.8 },
      { start: h(15, 30), end: h(19, 30), mapId: 'distrik_kampus', x: 43.4, y: 48.2 }
    ]
  },

  // ── 25. Mahasiswi Fakultas Sains (Santai di bangku taman sungai & Perpustakaan) ──
  {
    id: 'kampus_mahasiswi_1',
    assetId: 'npc_warga_mahasiswi',
    displayName: 'Laras',
    role: 'Mahasiswi Sastra',
    interactivePeer: true,
    slots: [
      { start: h(7, 0),  end: h(11, 30), mapId: 'distrik_kampus', x: 27.0, y: 25.4 },
      { start: h(11, 30), end: h(15, 0), mapId: 'distrik_kampus', x: 16.5, y: 34.4 },
      { start: h(15, 0), end: h(19, 30), mapId: 'kampus_perpus', x: 7.8, y: 10.6 }
    ]
  },

  // ── 26. Mahasiswa Trendy (Depan Fakultas Sains & Student Center) ──
  {
    id: 'kampus_pemuda_1',
    assetId: 'npc_warga_pemuda_trendy',
    displayName: 'Dimas',
    role: 'Mahasiswa Bisnis',
    interactivePeer: true,
    slots: [
      { start: h(7, 0),  end: h(11, 0),  mapId: 'distrik_kampus', x: 10.0, y: 25.4 },
      { start: h(11, 0), end: h(15, 30), mapId: 'kampus_kantin', x: 7.8, y: 12.2 },
      { start: h(15, 30), end: h(19, 30), mapId: 'distrik_kampus', x: 79.2, y: 34.4 }
    ]
  },

  // ── 27. Mahasiswi Berhijab Pastel (Tepi Sungai & Plaza Auditorium) ──
  {
    id: 'kampus_hijab_1',
    assetId: 'npc_warga_hijab_pastel',
    displayName: 'Aisyah',
    role: 'Mahasiswi Manajemen',
    interactivePeer: true,
    slots: [
      { start: h(7, 30), end: h(12, 30), mapId: 'distrik_kampus', x: 85.0, y: 25.4 },
      { start: h(12, 30), end: h(16, 30), mapId: 'kampus_perpus', x: 12.0, y: 11.8 },
      { start: h(16, 30), end: h(20, 0), mapId: 'distrik_kampus', x: 25.8, y: 43.8 }
    ]
  },

  // ── 28. Mahasiswa Musisi Indie (Nongkrong Student Center & tepi Sungai) ──
  {
    id: 'kampus_musisi_1',
    assetId: 'npc_warga_musisi_indie',
    displayName: 'Bimo',
    role: 'Pengurus UKM Seni',
    interactivePeer: true,
    slots: [
      { start: h(8, 30), end: h(13, 0),  mapId: 'distrik_kampus', x: 68.0, y: 25.4 },
      { start: h(13, 0), end: h(17, 30), mapId: 'kampus_auditorium', x: 8.6, y: 14.0 },
      { start: h(17, 30), end: h(21, 0), mapId: 'distrik_kampus', x: 54.5, y: 34.4 }
    ]
  },

  // ── 29. Dosen Muda Pria (Cek jadwal Plaza Rektorat & parkir) ──
  {
    id: 'kampus_dosen_pria',
    assetId: 'npc_warga_pekerja',
    slots: [
      { start: h(7, 0),  end: h(12, 0),  mapId: 'distrik_kampus', x: 52.6, y: 28.4 },
      { start: h(12, 0), end: h(16, 0),  mapId: 'distrik_kampus', x: 15.2, y: 62.1 },
      { start: h(16, 0), end: h(18, 30), mapId: 'distrik_kampus', x: 71.5, y: 52.9 }
    ]
  },

  // ── 30. Dosen Wanita (Plaza Perpustakaan & bangku timur Sungai Berbatu) ──
  {
    id: 'kampus_dosen_wanita',
    assetId: 'npc_warga_wanita_karier',
    slots: [
      { start: h(8, 0),  end: h(13, 0),  mapId: 'distrik_kampus', x: 26.2, y: 34.4 },
      { start: h(13, 30), end: h(17, 30), mapId: 'distrik_kampus', x: 83.8, y: 43.8 }
    ]
  },

  // ── 31. Abang Ojol Kampus (Mangkal dekat Halte Bus & Gerbang Universitas Barox!) ──
  {
    id: 'kampus_ojol_1',
    assetId: 'npc_warga_ojol',
    slots: [
      { start: h(6, 30), end: h(13, 30), mapId: 'distrik_kampus', x: 25.8, y: 62.4 },
      { start: h(13, 30), end: h(21, 0), mapId: 'distrik_kampus', x: 54.5, y: 62.4, flipX: true }
    ]
  }
];

/**
 * Return decorative (or interactive campus peer) citizens currently present on `mapId` at `clock`.
 */
export function getAmbientCitizensAtMap(mapId, clock = {}) {
  const rawMin = clock.timeOfDay ?? (clock.gameMinutes ?? 360);
  const minuteOfDay = ((Math.floor(rawMin) % 1440) + 1440) % 1440;
  const active = [];

  for (const citizen of AMBIENT_CITIZEN_SCHEDULES) {
    for (const slot of citizen.slots) {
      if (slot.mapId === mapId && minuteOfDay >= slot.start && minuteOfDay < slot.end) {
        active.push({
          id: citizen.id,
          assetId: citizen.assetId,
          displayName: citizen.displayName || null,
          role: citizen.role || null,
          interactivePeer: Boolean(citizen.interactivePeer),
          x: slot.x,
          y: slot.y,
          decorative: !citizen.interactivePeer,
          flipX: Boolean(slot.flipX)
        });
        break;
      }
    }
  }
  return active;
}

/** Signature string so MapManager re-syncs cleanly when ambient citizens arrive/depart. */
export function getAmbientCitizensSignature(mapId, clock = {}) {
  return getAmbientCitizensAtMap(mapId, clock)
    .map(c => `${c.id}@${c.x},${c.y}`)
    .join('|');
}

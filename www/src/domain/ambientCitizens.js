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
      { start: h(6, 30),  end: h(8, 30),  mapId: 'town_hub', x: 13.5, y: 28.4 },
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
      { start: h(15, 30), end: h(17, 30), mapId: 'town_hub', x: 10.4, y: 29.0 },
      { start: h(17, 45), end: h(20, 15), mapId: 'masjid',   x: 13.5, y: 6.5 }
    ]
  },

  // ── 4. Ibu Belanja (Mini Mart pagi/sore & trotoar jalanan) ────────────
  {
    id: 'warga_ibu_belanja',
    assetId: 'npc_warga_ibu_belanja',
    slots: [
      { start: h(7, 30),  end: h(10, 30), mapId: 'minimarket', x: 14.5, y: 12.6 },
      { start: h(10, 30), end: h(12, 30), mapId: 'town_hub',   x: 26.2, y: 14.0 },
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
      { start: h(19, 0),  end: h(21, 30), mapId: 'game_center', x: 18.5, y: 6.2 }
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
      { start: h(12, 30), end: h(21, 30), mapId: 'game_center', x: 6.0, y: 6.0 }
    ]
  },

  // ── 9. Mahasiswi (Toko Kosmetik, trotoar kota & Mini Mart sore) ───────
  {
    id: 'warga_mahasiswi',
    assetId: 'npc_warga_mahasiswi',
    slots: [
      { start: h(9, 30),  end: h(13, 30), mapId: 'toko_kosmetik', x: 5.5,  y: 9.2 },
      { start: h(13, 30), end: h(16, 0),  mapId: 'town_hub',      x: 33.8, y: 14.0 },
      { start: h(16, 0),  end: h(19, 30), mapId: 'toko_kosmetik', x: 5.5,  y: 9.2 }
    ]
  },

  // ── 10. Pekerja Kantoran (SPBU pagi, Halte Bus jam berangkat & pulang) ─
  {
    id: 'warga_pekerja',
    assetId: 'npc_warga_pekerja',
    slots: [
      { start: h(6, 15),  end: h(8, 0),   mapId: 'town_hub', x: 40.3, y: 14.1 },
      { start: h(8, 0),   end: h(9, 45),  mapId: 'spbu',     x: 11.0, y: 10.0 },
      { start: h(16, 30), end: h(18, 30), mapId: 'spbu',     x: 11.0, y: 10.0 },
      { start: h(18, 30), end: h(20, 30), mapId: 'town_hub', x: 40.3, y: 14.1 }
    ]
  }
];

/**
 * Return decorative (non-interactive) ambient citizens currently present on `mapId` at `clock`.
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
          x: slot.x,
          y: slot.y,
          decorative: true,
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

/**
 * ojekOnline.js — Ojek Online ("HarJek") Ride-Hailing Domain Module (Life Journey v8.2).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Rules:
 *  - Flat fare (Rp7.000) to ANY destination within the player's CURRENT exterior map/area
 *    (Kawasan Awal `town_hub` OR Pusat Kota `kota_pusat`).
 *  - Works seamlessly even when ordered from INSIDE any building (indoor pickup!).
 *  - Drops the player directly on a clear walkable sidewalk right in front of the
 *    ordered building's entrance door.
 *  - Advances game time by 8 minutes with zero energy cost.
 *  - Records the Rp7.000 fare in the double-entry ledger under `transportasi`.
 */

import { WORLD_AREAS, resolveAreaForMap } from './worldAtlas.js';
import { getCash, createExpenseEntry } from './ledger.js';

export const OJEK_FLAT_FARE = 7000;
export const OJEK_RIDE_MINUTES = 8;

/**
 * Verified collision-free exterior drop-off tile coordinates right in front of
 * each building's front door (using the same tile convention as MapManager spawns).
 */
export const OJEK_DROPOFF_COORDS = {
  // ── Kampung Halaman (town_hub, 60x40 Citampi Kabupaten v11) ───────
  home:          [6.4, 26.2],
  school:        [7.2, 11.4],
  masjid:        [15.2, 26.2],
  alun_alun:     [30.4, 14.2],
  minimarket:    [31.8, 11.4],
  toko_kosmetik: [38.5, 11.4],
  spbu:          [53.2, 21.8],
  gym:           [40.4, 37.6],
  game_center:   [50.8, 37.6],
  kos_kampung:   [16.8, 37.6],
  halte_awal:    [51.8, 12.6],

  // ── Pusat Kota (kota_pusat, 96x60 Compact Citampi Orthographic Metropolis + Danau UMKM v17.1) ──
  halte_kota:           [10.5, 30.6],
  kantor:               [63.0, 17.8],
  hunian_kos:           [39.2, 52.8],
  apartemen:            [56.8, 52.8],
  obj_dekor_mall:       [16.0, 17.6],
  obj_taman_danau_umkm: [24.0, 39.6],
  obj_dekor_taman_air:  [48.0, 49.8],
  obj_dekor_kafe:       [35.0, 18.4],
  obj_dekor_bank:       [48.0, 36.2],
  obj_dekor_menara:     [91.5, 18.2],
  obj_dekor_bioskop:    [92.2, 48.0],
  obj_dekor_hotel:      [76.2, 48.0],

  // ── Distrik Kampus — Universitas Barox (distrik_kampus, 96x72 v20.0) ──
  halte_kampus:          [20.5, 62.6],
  gerbang_unibarox:      [48.0, 62.6],
  parkir_kampus:         [26.0, 50.6],
  taman_sungai_barox:    [48.0, 35.4],
  tugu_unibarox:         [48.0, 31.6],
  kampus:                [48.0, 23.6],
  obj_kampus_fakultas:   [10.5, 23.6],
  obj_kampus_perpus:     [27.5, 23.6],
  obj_kampus_kantin:     [68.5, 23.6],
  obj_kampus_auditorium: [85.5, 23.6]
};

export const OJEK_DRIVERS = [
  { name: 'Bang Rudi',   plate: 'H 4120 RM', vehicle: 'Skutik Hijau' },
  { name: 'Mas Wahyu',   plate: 'H 3088 HM', vehicle: 'Skutik Hitam' },
  { name: 'Bang Agus',   plate: 'H 5519 KT', vehicle: 'Skutik Merah' },
  { name: 'Mbak Santi',  plate: 'H 2741 PR', vehicle: 'Skutik Putih' },
  { name: 'Pak Hendra',  plate: 'H 6104 JN', vehicle: 'Skutik Biru' },
  { name: 'Mas Dimas',   plate: 'H 4892 SL', vehicle: 'Skutik Abu' }
];

/**
 * Pick a deterministic-yet-varied driver for an order.
 * @param {object} [clock]
 * @param {string} [destId]
 */
export function pickOjekDriver(clock = {}, destId = '') {
  const seed = (clock.day || 1) * 31 + Math.floor((clock.timeOfDay || 480) / 10) + destId.length * 7;
  return OJEK_DRIVERS[Math.abs(seed) % OJEK_DRIVERS.length];
}

/**
 * Resolve the active Ojek Online area, pickup label, and available destinations
 * for the player's current map (supports both outdoor streets & indoor rooms!).
 *
 * @param {string} currentMapId
 */
export function getOjekAreaContext(currentMapId = 'home') {
  const mapId = currentMapId || 'home';
  const areaId = resolveAreaForMap(mapId);
  const area = WORLD_AREAS[areaId] || WORLD_AREAS.town_hub;
  const isIndoor = mapId !== 'town_hub' && mapId !== 'kota_pusat' && mapId !== 'distrik_kampus';

  const currentBuilding = isIndoor
    ? area.buildings.find(b => b.id === mapId)
    : null;

  const destinations = area.buildings
    .filter(b => Array.isArray(OJEK_DROPOFF_COORDS[b.id]))
    .map(b => ({
      id: b.id,
      name: b.name,
      short: b.short,
      category: b.category,
      color: b.color,
      areaId,
      dropOff: OJEK_DROPOFF_COORDS[b.id],
      postSmaOnly: Boolean(b.postSmaOnly),
      decorative: Boolean(b.decorative),
      isCurrentBuilding: isIndoor && b.id === mapId
    }));

  return {
    areaId,
    areaName: area.name,
    areaSubtitle: area.subtitle,
    isIndoor,
    pickupLabel: isIndoor
      ? `Depan ${currentBuilding?.name || 'Bangunan Saat Ini'} (Dalam Ruangan)`
      : `Jalanan ${area.name}`,
    flatFare: OJEK_FLAT_FARE,
    rideMinutes: OJEK_RIDE_MINUTES,
    destinations
  };
}

/**
 * Validate whether an Ojek Online order can be placed from `state` to `destinationId`.
 * @param {object} state
 * @param {string} destinationId
 * @returns {{ ok: boolean, reason: string|null, destination: object|null, fare: number }}
 */
export function canOrderOjek(state, destinationId) {
  const ctx = getOjekAreaContext(state?.currentMap || 'home');
  const dest = ctx.destinations.find(d => d.id === destinationId);
  if (!dest) {
    return {
      ok: false,
      reason: 'Tujuan berada di luar kawasan ini. Naik Bus di Halte Bus untuk pindah kawasan.',
      destination: null,
      fare: OJEK_FLAT_FARE
    };
  }
  if (dest.isCurrentBuilding) {
    return {
      ok: false,
      reason: `Kamu sedang berada di dalam ${dest.name}.`,
      destination: dest,
      fare: OJEK_FLAT_FARE
    };
  }
  const cash = getCash(state?.ledger);
  if (cash < OJEK_FLAT_FARE) {
    return {
      ok: false,
      reason: `Saldo Kas kurang! Butuh Rp${OJEK_FLAT_FARE.toLocaleString('id-ID')} untuk ongkos ojek online.`,
      destination: dest,
      fare: OJEK_FLAT_FARE
    };
  }
  return { ok: true, reason: null, destination: dest, fare: OJEK_FLAT_FARE };
}

/**
 * Build the balanced double-entry ledger transaction for an Ojek Online ride.
 */
export function createOjekExpense(clock, destinationName) {
  const day = clock?.day || 1;
  const month = clock?.month || 1;
  const minuteOfDay = clock?.timeOfDay ?? 480;
  return createExpenseEntry(
    day,
    month,
    'transportasi',
    OJEK_FLAT_FARE,
    `Ojek Online ke ${destinationName}`,
    minuteOfDay
  );
}

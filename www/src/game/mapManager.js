/**
 * mapManager.js — Map management, interior rendering, and transition system.
 * Complies with Rule 70 (Interior Maps & Buildings) and Rule 72 (Time Integration).
 *
 * ARCHITECTURE NOTE:
 * MapManager is the SOLE owner of all visual layers (ground, walls, furniture, NPCs).
 * World.js bootstraps once and delegates ALL map rendering to MapManager.
 * clearCurrentMap() destroys every Phaser game object created by this manager
 * before renderCurrentMap() builds the new one — no overlap possible.
 */

import { isLocationOpen, DEFAULT_OPENING_HOURS, getTimeOfDay } from '../domain/clock.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { canAccessLocation } from '../domain/lifeStage.js';
import { getNPCsAtMap, getMapNpcScheduleSignature } from '../domain/npcSchedule.js';
import { getAmbientCitizensAtMap, getAmbientCitizensSignature } from '../domain/ambientCitizens.js';
import { audioManager } from './audioManager.js';

/** Floor colour palette for interior tiles (v9.5 unified bright Citampi x Stardew palettes) */
const FLOOR_COLORS = {
  lantai_kayu_kamar: { base: 0xD2A97B, line: 0xB38658, plank: true },
  keramik_kamar_mandi: { base: 0x9AD0EC, alt: 0x88C2E2, line: 0x6DA9CC, checker: true },
  keramik_ruang_tamu: { base: 0xEFE4CD, alt: 0xE7D9BC, line: 0xD2C1A0, checker: true },
  keramik_dapur: { base: 0xDCE8E2, alt: 0xCFE0D7, line: 0xB2C9BE, checker: true },
  lantai_koridor: { base: 0xE6DEC9, alt: 0xDDD3BA, line: 0xC6B99E, checker: true },
  lantai_kelas: { base: 0xD4B083, line: 0xB79062, plank: true },
  lantai_kantin: { base: 0xEFE3CC, alt: 0xE4D4B8, line: 0xCEBA99, checker: true },
  keramik_minimarket: { base: 0xF5EBD6, alt: 0xE8DEC6, line: 0xC4B395, checker: true, textureKey: 'floor_minimarket_tile' },
  keramik_kosmetik_pastel: { base: 0xF5E1E9, alt: 0xEED4DF, line: 0xDEC0CD, checker: true },
  // v9.1 Bright SPBU Kampung Multi-Zone Flooring
  lantai_kios_spbu: { base: 0xD4DAE2, line: 0xBAC3CE },
  lantai_spbu_jalur: { base: 0xBCC5D2, line: 0xA4AFBF },
  lantai_spbu_kios: { base: 0xF7F2E6, alt: 0xECE4D2, line: 0xD8CEB8, checker: true },
  lantai_spbu_tunggu: { base: 0xEFEBE0, alt: 0xE6E0D2, line: 0xCFC8B8, checker: true },
  lantai_spbu_pulau: { base: 0xE6EBF2, line: 0xC6CFD9 },
  // v9.2 Bright Retro-Pop Pixel Arena Game Center Flooring
  lantai_arcade_neon: { base: 0xECE8F8, line: 0xD6CEEE },
  lantai_arcade_play: { base: 0xCCF2EB, line: 0xA2DFD4 },
  lantai_arcade_kafe: { base: 0xFFF3E2, alt: 0xF7E4C8, line: 0xE2CBA8, checker: true },
  lantai_arcade_stage: { base: 0xD8DDF8, line: 0xBAC2EE },
  // v9.1 Bright Sunlit Gym Kampung Multi-Zone Flooring
  lantai_gym: { base: 0xE2C498, line: 0xC7A372, plank: true },
  lantai_gym_turf: { base: 0x7BC680, line: 0x62AC68 },
  lantai_gym_karet: { base: 0xC4D1DE, line: 0xA8B8C8 },
  lantai_gym_resepsi: { base: 0xF6EFE2, alt: 0xECE2D0, line: 0xD8CBB4, checker: true },
  // v9.5 Bright Sunlit Masjid & Post-SMA Pusat Kota Interiors
  lantai_masjid: { base: 0xF2ECDC, alt: 0xE8E0CB, line: 0xD2C7AE, checker: true },
  lantai_masjid_karpet: { base: 0x2F8564, line: 0x22684D },
  lantai_kos: { base: 0xDEC49E, line: 0xC2A378, plank: true },
  lantai_apartemen: { base: 0xDFBE94, line: 0xC49E70, plank: true },
  lantai_kampus: { base: 0xEFEAE0, alt: 0xE4DDD0, line: 0xCFC5B4, checker: true },
  lantai_perpus_kampus: { base: 0xE5CCA8, line: 0xCAAE86, plank: true },
  lantai_karpet_perpus: { base: 0x4A7C6F, line: 0x3A655A },
  lantai_kantin_kampus: { base: 0xF7EFE2, alt: 0xEDE2D0, line: 0xD8C9B0, checker: true },
  lantai_lounge_kampus: { base: 0xE8D4B8, line: 0xCEB696, plank: true },
  lantai_lab_kampus: { base: 0xE6EEF4, alt: 0xD9E4EE, line: 0xC1D0DF, checker: true },
  lantai_auditorium: { base: 0xEADAC2, line: 0xD0BC9E, plank: true },
  lantai_karpet_merah: { base: 0xA83A4B, line: 0x8A2C3B },
  lantai_kantor: { base: 0xE4EBF3, alt: 0xD8E2EE, line: 0xBFCBDA, checker: true },
};

/** Exterior ground colour palette */
const GROUND_COLORS = {
  rumput: 0x4A6B3E,
  jalan: 0x2C3A54,
  tanah: 0x7E7259,
  trotoar: 0xA89878,
  pasir: 0xC8B080,
};

/**
 * v21.0 Per-District Lazy Exterior Terrain Plate Registry.
 * Only the active exterior district's terrain plate is kept in WebGL VRAM at any moment,
 * cutting Android peak GPU texture memory by ~40-60 MB with zero visual degradation!
 */
export const EXTERIOR_TERRAIN_PATHS = {
  terrain_plate_kampung_v10: 'assets/terrain/terrain_plate_kampung_v10.webp',
  terrain_plate_kota_v17: 'assets/terrain/terrain_plate_kota_v17.webp',
  terrain_plate_kampus_v20: 'assets/terrain/terrain_plate_kampus_v20.webp'
};

export class MapManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} indexData - data/maps/index.json
   */
  constructor(scene, indexData) {
    this.scene = scene;
    this.indexData = indexData;
    this.currentMapId = null;
    this.currentLayout = null;

    // All Phaser game objects created for the current map are tracked here
    // so clearCurrentMap() can destroy them all cleanly.
    this._mapObjects = [];   // generic displayObjects
    this._mapTweens = [];    // bobbing markers / animations owned by current map
    this._occluders = [];    // exterior buildings & tall trees that smoothly fade when player walks behind them
    this._outdoorBenches = []; // v18.0 exterior benches on town_hub & kota_pusat (sitting slots + facing)
    this._colliderBodies = []; // physics rectangles
    this._colliderRects = [];  // pixel rects for player translation collision
    this._activeNpcDefs = [];
    this._lastNpcScheduleSig = '';
    this.isTransitioning = false;
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Initialise and load a map layout (no transition animation).
   * @param {string} mapId
   * @param {string|number[]} [spawnTarget='default']
   */
  async loadMap(mapId, spawnTarget = 'default') {
    this.currentMapId = mapId;

    const mapMeta = this.indexData.maps.find(m => m.id === mapId)
      || { id: mapId, file: `data/maps/${mapId}.layout.json` };

    // Fetch layout (use cache if available)
    let layout = this.scene.cache.json.get(`layout_${mapId}`);
    if (!layout) {
      try {
        const res = await fetch(mapMeta.file);
        layout = await res.json();
        this.scene.cache.json.add(`layout_${mapId}`, layout);
      } catch (err) {
        console.error(`[MapManager] Failed to load map: ${mapMeta.file}`, err);
        return;
      }
    }

    this.currentLayout = layout;

    // Destroy everything from the previous map first
    this.clearCurrentMap();

    // v21.0 Lazy-load active exterior terrain plate & evict other districts' plates from GPU VRAM!
    if (layout.type !== 'interior' && layout.terrain?.assetId) {
      await this._ensureTerrainPlateLoaded(layout.terrain.assetId);
    }

    // Build the new map
    this._renderMap(layout);

    // Position player at spawn
    this._positionPlayer(layout, spawnTarget);

    // Update camera bounds (User feedback: provide camera padding so room corners are never obscured by HUD)
    const tileSize = layout.world?.tileSize || 32;
    const mapW = (layout.world?.widthTiles || 40) * tileSize;
    const mapH = (layout.world?.heightTiles || 24) * tileSize;

    // v18.0 Exact INTEGER 2.0x zoom on 1280x720 framebuffer:
    // Every 1x1 world texel maps to an EXACT 2x2 canvas pixel block -> 100% ZERO map/asset vibration!
    const targetZoom = 2.0;
    this.scene.cameras.main.setZoom(targetZoom);
    this.scene.cameras.main.roundPixels = false;

    if (layout.type === 'interior') {
      const padX = tileSize * 6;
      const padY = tileSize * 4;
      this.scene.cameras.main.setBounds(-padX, -padY, mapW + padX * 2, mapH + padY * 2);
    } else {
      this.scene.cameras.main.setBounds(0, 0, mapW, mapH);
    }

    if (this.scene._positionPromptText) {
      this.scene._positionPromptText();
    }

    if (this.scene._player) {
      if (this.scene._player.isSitting) {
        this.scene._player.standUp(this._colliderRects);
      }
      this.scene.cameras.main.startFollow(this.scene._player.sprite, false, 0.22, 0.22);
    }

    // Persist current map in store
    const store = this.scene.game.registry.get('store');
    if (store) store.setState({ currentMap: mapId });
    emit(DOMAIN_EVENTS.MAP_CHANGED, { mapId });

    if (this.scene._initNavGrid) {
      this.scene._initNavGrid();
    }

    if (this.scene._syncParkedMotor) {
      this.scene._syncParkedMotor();
    }

    // v7 Dynamic Lighting, v12.9 Ambient Wildlife & BGM per location!
    if (this.scene._lightingSystem) {
      this.scene._lightingSystem.configureForMap(layout);
    }
    if (this.scene._ambientLife) {
      this.scene._ambientLife.configureForMap(layout);
    }
    const clock = store?.getState()?.clock || {};
    audioManager.playForLocation(mapId, getTimeOfDay(clock));

    // v7 Hook: check story chapter triggers & pending Masjid Rezeki when arriving Home!
    if (this.scene._onMapLoaded) {
      this.scene._onMapLoaded(mapId, layout);
    }
  }

  /**
   * Transition to another map with a 200 ms fade.
   * Checks Post-SMA Life-Stage Gate AND Opening Hours before allowing entry.
   */
  transitionTo(targetMapId, targetSpawn = 'default', openingHoursId = null) {
    if (this.isTransitioning) return;

    const store = this.scene.game.registry.get('store');
    const state = store?.getState() || {};

    // v7 Post-SMA Life-Stage Gate ("Tempat ini bisa diakses jika kamu sudah selesai SMA.")
    const accessCheck = canAccessLocation(state, targetMapId);
    if (!accessCheck.allowed) {
      audioManager.playSfx('warning');
      if (this.scene.showPromptFeedback) {
        this.scene.showPromptFeedback(`🔒 ${accessCheck.reason}`, 3800);
      }
      return;
    }

    // Opening-hours guard (skip for hub, home, and rented housing)
    const clock = state.clock || {};
    const checkId = openingHoursId || targetMapId;

    if (targetMapId !== 'town_hub' && targetMapId !== 'kota_pusat' && targetMapId !== 'distrik_kampus' && targetMapId !== 'home' &&
      targetMapId !== 'hunian_kos' && targetMapId !== 'apartemen' &&
      DEFAULT_OPENING_HOURS[checkId]) {
      const status = isLocationOpen(checkId, clock);
      if (!status.open) {
        audioManager.playSfx('warning');
        if (this.scene.showPromptFeedback) {
          this.scene.showPromptFeedback(`[TUTUP] ${status.reason}`);
        }
        return;
      }
    }

    this.isTransitioning = true;
    audioManager.playSfx('door');

    try { this.scene.cameras.main.fadeOut(200, 10, 15, 26); } catch (_) { }

    const failsafe = setTimeout(() => { this.isTransitioning = false; }, 3000);

    setTimeout(async () => {
      try {
        await this.loadMap(targetMapId, targetSpawn);
      } catch (err) {
        console.error('[MapManager] Error during transition:', err);
      }
      try { this.scene.cameras.main.fadeIn(200, 10, 15, 26); } catch (_) { }
      setTimeout(() => {
        clearTimeout(failsafe);
        this.isTransitioning = false;
      }, 250);
    }, 200);
  }

  /**
   * Destroy every Phaser game object owned by this manager.
   * Must be called before rendering a new map.
   */
  clearCurrentMap() {
    if (this.scene && this.scene._removeParkedMotor) {
      this.scene._removeParkedMotor();
    }
    for (const tw of this._mapTweens || []) {
      try { tw.stop(); tw.remove(); } catch (_) { }
    }
    this._mapTweens = [];
    for (const obj of this._mapObjects) {
      if (obj && !obj.destroyed) {
        try { obj.destroy(); } catch (_) { }
      }
    }
    this._mapObjects = [];
    this._occluders = [];
    this._outdoorBenches = [];

    for (const body of this._colliderBodies) {
      if (body && !body.destroyed) {
        try { body.destroy(); } catch (_) { }
      }
    }
    this._colliderBodies = [];
    this._colliderRects = [];
  }

  // ─── Internals ────────────────────────────────────────────────────────────

  /**
   * Dynamically load the requested exterior terrain plate on demand and evict
   * any inactive exterior district plates so GPU VRAM stays lean on Android devices.
   */
  _ensureTerrainPlateLoaded(assetId) {
    const texMgr = this.scene?.textures;
    if (!texMgr || !assetId) return Promise.resolve();

    // Free inactive exterior district terrain plates from GPU VRAM
    for (const key of Object.keys(EXTERIOR_TERRAIN_PATHS)) {
      if (key !== assetId && texMgr.exists(key)) {
        try { texMgr.remove(key); } catch (_) { }
      }
    }

    if (texMgr.exists(assetId)) return Promise.resolve();

    const url = EXTERIOR_TERRAIN_PATHS[assetId] || `assets/terrain/${assetId}.webp`;
    return new Promise((resolve) => {
      const loader = this.scene?.load;
      if (!loader) { resolve(); return; }

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        loader.off(`filecomplete-image-${assetId}`, done);
        loader.off('loaderror', onErr);
        clearTimeout(timer);
        resolve();
      };
      const onErr = (fileObj) => {
        if (!fileObj || fileObj.key === assetId) done();
      };
      const timer = setTimeout(done, 6000);

      loader.once(`filecomplete-image-${assetId}`, done);
      loader.on('loaderror', onErr);
      loader.image(assetId, url);
      if (!loader.isLoading()) {
        loader.start();
      }
    });
  }

  /** Spawn player at the correct tile position for spawnTarget */
  _positionPlayer(layout, spawnTarget) {
    const tileSize = layout.world?.tileSize || 32;
    let spawnX = 5;
    let spawnY = 5;

    if (Array.isArray(spawnTarget) && spawnTarget.length >= 2) {
      [spawnX, spawnY] = spawnTarget;
    } else if (typeof spawnTarget === 'string' && layout.world?.spawns?.[spawnTarget]) {
      ({ x: spawnX, y: spawnY } = layout.world.spawns[spawnTarget]);
    } else if (layout.world?.spawns?.default) {
      ({ x: spawnX, y: spawnY } = layout.world.spawns.default);
    } else if (layout.world?.spawn) {
      ({ x: spawnX, y: spawnY } = layout.world.spawn);
    }

    const store = this.scene.game.registry.get('store');
    const savedPos = store?.getState()?.playerPos;

    if (spawnTarget === 'saved' && savedPos?.x && savedPos?.y && this.scene._player) {
      this.scene._player.sprite.x = savedPos.x;
      this.scene._player.sprite.y = savedPos.y;
    } else if (this.scene._player) {
      this.scene._player.sprite.x = (spawnX + 0.5) * tileSize;
      this.scene._player.sprite.y = (spawnY + 0.5) * tileSize;
    }
    // Always verify spawn / saved position against active colliders so exiting ANY building
    // or loading a save can NEVER leave the player stuck inside a car, wall, or prop!
    if (this.scene._player?.ensureSafePosition) {
      this.scene._player.ensureSafePosition(this._colliderRects);
    }
    if (this.scene._player?.syncVisuals) {
      this.scene._player.syncVisuals();
    }
  }

  /** Master render routine */
  _renderMap(layout) {
    if (layout.type === 'interior') {
      this._renderInterior(layout);
    } else {
      this._renderExterior(layout);
    }
    this._renderFurniture(layout);
    this._buildColliders(layout);
    this._spawnNPCs(layout);
    this._registerInteractables(layout);
  }

  // ── Interior rendering ───────────────────────────────────────────────────

  _parseHexColor(val, fallback) {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const cleaned = val.trim().replace(/^#/, '').replace(/^0x/i, '');
      const parsed = parseInt(cleaned, 16);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return fallback;
  }

  _shadeCss(hex, deltaR, deltaG = deltaR, deltaB = deltaR) {
    const r = Math.max(0, Math.min(255, ((hex >> 16) & 255) + deltaR));
    const g = Math.max(0, Math.min(255, ((hex >> 8) & 255) + deltaG));
    const b = Math.max(0, Math.min(255, (hex & 255) + deltaB));
    return `rgb(${r},${g},${b})`;
  }

  /**
   * Bake & cache a crisp 64x64 2px-pixel-art floor texture swatch for tileSprite rendering.
   * Gives all 12 interiors tactile Stardew x Citampi grain at 1 WebGL quad per floor zone!
   */
  _ensureInteriorFloorTexture(floorType, theme) {
    const texKey = `__lj_v12_floor_${floorType || 'default'}`;
    if (this.scene.textures.exists(texKey)) return texKey;
    if (typeof this.scene.textures.createCanvas !== 'function') return null;

    const ctex = this.scene.textures.createCanvas(texKey, 64, 64);
    if (!ctex) return null;
    const ctx = ctex.getContext();
    if (!ctx) return null;

    // Deterministic LCG seeded by floorType so pattern never flickers
    let seed = 2166136261;
    for (let i = 0; i < String(floorType).length; i++) {
      seed = Math.imul(seed ^ String(floorType).charCodeAt(i), 16777619) >>> 0;
    }
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const base = theme.base ?? 0xD2A97B;
    const alt = theme.alt ?? base;
    const line = theme.line ?? 0x9A7852;

    if (theme.plank) {
      // Warm Stardew oak/teak floorboards (4 rows of 16px planks with grain, bevels & seams)
      const plankH = 16;
      for (let row = 0; row < 4; row++) {
        const py = row * plankH;
        const tint = (row % 2 === 0) ? 0 : -6;
        ctx.fillStyle = this._shadeCss(base, tint, tint, tint);
        ctx.fillRect(0, py, 64, plankH);

        // Top 2px warm highlight bevel & bottom 2px recessed plank groove
        ctx.fillStyle = this._shadeCss(base, tint + 12, tint + 10, tint + 6);
        ctx.fillRect(0, py, 64, 2);
        ctx.fillStyle = this._shadeCss(line, -10, -10, -8);
        ctx.fillRect(0, py + plankH - 2, 64, 2);

        // Subtle 2px pixel wood grain dashes
        for (let g = 0; g < 6; g++) {
          const gx = Math.floor(rand() * 28) * 2;
          const gy = py + 4 + Math.floor(rand() * 4) * 2;
          const gw = (2 + Math.floor(rand() * 4)) * 2;
          const gd = rand() > 0.45 ? -9 : 7;
          ctx.fillStyle = this._shadeCss(base, tint + gd, tint + gd, tint + gd);
          ctx.fillRect(gx, gy, Math.min(gw, 64 - gx), 2);
        }

        // Staggered vertical plank joint seam + tiny brass nail dots
        const seamX = (row % 2 === 0) ? 16 : 48;
        ctx.fillStyle = this._shadeCss(line, -14, -14, -12);
        ctx.fillRect(seamX, py, 2, plankH);
        ctx.fillStyle = this._shadeCss(base, tint + 10, tint + 8, tint + 5);
        ctx.fillRect(seamX + 2, py + 2, 2, plankH - 4);
        ctx.fillStyle = this._shadeCss(line, -22, -20, -18);
        ctx.fillRect(seamX - 4, py + 4, 2, 2);
        ctx.fillRect(seamX - 4, py + plankH - 6, 2, 2);
      }
    } else if (theme.checker) {
      // Crisp 32x32 checkered ceramic / terrazzo tiles with 2px bevel, grout & speckles
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const x0 = tx * 32;
          const y0 = ty * 32;
          const tileHex = ((tx + ty) % 2 === 1) ? alt : base;

          ctx.fillStyle = this._shadeCss(tileHex, 0);
          ctx.fillRect(x0, y0, 32, 32);

          // Top & left crisp 2px ceramic highlight
          ctx.fillStyle = this._shadeCss(tileHex, 10, 10, 8);
          ctx.fillRect(x0, y0, 30, 2);
          ctx.fillRect(x0, y0, 2, 30);

          // Bottom-right subtle inner bevel shade
          ctx.fillStyle = this._shadeCss(tileHex, -8, -8, -6);
          ctx.fillRect(x0 + 2, y0 + 28, 28, 2);
          ctx.fillRect(x0 + 28, y0 + 2, 2, 28);

          // 2px pixel tile grout lines along right & bottom edges
          ctx.fillStyle = this._shadeCss(line, -4, -4, -2);
          ctx.fillRect(x0, y0 + 30, 32, 2);
          ctx.fillRect(x0 + 30, y0, 2, 32);

          // Organic 2x2 ceramic/terrazzo micro-specks
          for (let s = 0; s < 6; s++) {
            const sx = x0 + 4 + Math.floor(rand() * 11) * 2;
            const sy = y0 + 4 + Math.floor(rand() * 11) * 2;
            const sd = rand() > 0.5 ? 6 : -7;
            ctx.fillStyle = this._shadeCss(tileHex, sd, sd, sd);
            ctx.fillRect(sx, sy, 2, 2);
          }
        }
      }
    } else if (floorType === 'lantai_masjid_karpet') {
      // Woven emerald prayer carpet with subtle gold-jade pixel motif
      ctx.fillStyle = this._shadeCss(base, 0);
      ctx.fillRect(0, 0, 64, 64);
      // Soft woven horizontal saf lines
      ctx.fillStyle = this._shadeCss(line, -4, -2, -2);
      ctx.fillRect(0, 0, 64, 2);
      ctx.fillRect(0, 32, 64, 2);
      ctx.fillStyle = this._shadeCss(base, 26, 22, 6);
      ctx.fillRect(0, 2, 64, 2);
      ctx.fillRect(0, 34, 64, 2);
      // Subtle woven diamonds
      for (let rx = 8; rx < 64; rx += 16) {
        for (let ry = 14; ry < 64; ry += 32) {
          ctx.fillStyle = this._shadeCss(base, 14, 14, 6);
          ctx.fillRect(rx, ry, 2, 2);
          ctx.fillRect(rx - 2, ry + 2, 2, 2);
          ctx.fillRect(rx + 2, ry + 2, 2, 2);
          ctx.fillRect(rx, ry + 4, 2, 2);
        }
      }
    } else if (floorType === 'lantai_gym_turf') {
      // Indoor sprint turf with crisp 2px pixel grass tufts & lane dashes
      ctx.fillStyle = this._shadeCss(base, 0);
      ctx.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 24; i++) {
        const gx = Math.floor(rand() * 31) * 2;
        const gy = Math.floor(rand() * 31) * 2;
        ctx.fillStyle = rand() > 0.5 ? this._shadeCss(base, 12, 14, 6) : this._shadeCss(line, -4, -4, -2);
        ctx.fillRect(gx, gy, 2, 2);
      }
    } else {
      // Matte concrete / rubber / arcade tiles with 32x32 expansion joints & tactile grain
      ctx.fillStyle = this._shadeCss(base, 0);
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = this._shadeCss(line, 0);
      ctx.fillRect(0, 30, 64, 2);
      ctx.fillRect(0, 62, 64, 2);
      ctx.fillRect(30, 0, 2, 64);
      ctx.fillRect(62, 0, 2, 64);
      // Light inner edge
      ctx.fillStyle = this._shadeCss(base, 7, 7, 7);
      ctx.fillRect(0, 0, 30, 2);
      ctx.fillRect(32, 32, 30, 2);
      for (let i = 0; i < 20; i++) {
        const sx = Math.floor(rand() * 30) * 2;
        const sy = Math.floor(rand() * 30) * 2;
        const sd = rand() > 0.5 ? 6 : -7;
        ctx.fillStyle = this._shadeCss(base, sd, sd, sd);
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    ctex.refresh();
    try {
      ctex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    } catch (_) { }
    return texKey;
  }

  /**
   * Bake & cache a subtle 64x64 2px-pixel plaster wall swatch so interior walls have warm tactile grain.
   */
  _ensureInteriorWallTexture(wallHex) {
    const texKey = `__lj_v12_wall_${wallHex.toString(16)}`;
    if (this.scene.textures.exists(texKey)) return texKey;
    if (typeof this.scene.textures.createCanvas !== 'function') return null;

    const ctex = this.scene.textures.createCanvas(texKey, 64, 64);
    if (!ctex) return null;
    const ctx = ctex.getContext();
    if (!ctx) return null;

    let seed = (wallHex ^ 0x9E3779B9) >>> 0;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.fillStyle = this._shadeCss(wallHex, 0);
    ctx.fillRect(0, 0, 64, 64);

    // Subtle warm horizontal plaster bands & 2x2 mineral specks
    for (let y = 0; y < 64; y += 8) {
      if ((y / 8) % 2 === 1) {
        ctx.fillStyle = this._shadeCss(wallHex, -4, -4, -3);
        ctx.fillRect(0, y, 64, 2);
      }
    }
    for (let i = 0; i < 34; i++) {
      const px = Math.floor(rand() * 32) * 2;
      const py = Math.floor(rand() * 32) * 2;
      const d = rand() > 0.5 ? 6 : -6;
      ctx.fillStyle = this._shadeCss(wallHex, d, d, d);
      ctx.fillRect(px, py, 2, 2);
    }

    ctex.refresh();
    try {
      ctex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    } catch (_) { }
    return texKey;
  }

  _renderInterior(layout) {
    const tileSize = layout.world?.tileSize || 32;
    const mapW = (layout.world?.widthTiles || 24) * tileSize;
    const mapH = (layout.world?.heightTiles || 18) * tileSize;
    const iTheme = layout.interiorTheme || null;

    // Full void background — warm/soft ambient frame for themed interiors instead of pitch black
    const bg = this.scene.add.graphics();
    const voidCol = this._parseHexColor(iTheme?.voidColor, 0x0a0f1a);
    bg.fillStyle(voidCol, 1.0);
    bg.fillRect(-2000, -2000, mapW + 4000, mapH + 4000);
    bg.setDepth(-200);
    this._mapObjects.push(bg);

    const gfx = this.scene.add.graphics();
    gfx.setDepth(-8);
    this._mapObjects.push(gfx);

    // 1. Textured Pixel-Art Floor Zones (custom AI seamless tiles OR cached 64x64 2px-grid tileSprites)
    for (const fl of layout.floors || []) {
      const theme = FLOOR_COLORS[fl.type] || { base: 0x8D6346, line: 0x6E4C33 };
      const fx = fl.x * tileSize;
      const fy = fl.y * tileSize;
      const fw = fl.w * tileSize;
      const fh = fl.h * tileSize;

      const customTexKey = fl.textureKey || theme.textureKey || null;
      const patKey = (customTexKey && this.scene.textures.exists(customTexKey))
        ? customTexKey
        : this._ensureInteriorFloorTexture(fl.type, theme);
      if (patKey && typeof this.scene.add.tileSprite === 'function') {
        const tsprite = this.scene.add.tileSprite(fx, fy, fw, fh, patKey);
        tsprite.setOrigin(0, 0).setDepth(-10);
        this._mapObjects.push(tsprite);

        // Subtle inner-perimeter floor shadow frame around each room zone for grounded Stardew depth
        gfx.fillStyle(0x1C120A, 0.08);
        gfx.fillRect(fx, fy, fw, 4);
        gfx.fillRect(fx, fy, 4, fh);
        gfx.fillRect(fx + fw - 4, fy, 4, fh);
      } else {
        gfx.fillStyle(theme.base, 1.0);
        gfx.fillRect(fx, fy, fw, fh);
        gfx.lineStyle(1, theme.line, 0.36);
        for (let x = fl.x; x <= fl.x + fl.w; x++) gfx.lineBetween(x * tileSize, fy, x * tileSize, fy + fh);
        for (let y = fl.y; y <= fl.y + fl.h; y++) gfx.lineBetween(fx, y * tileSize, fx + fw, y * tileSize);
      }
    }

    // 2. Textured Pixel Walls + Wainscoting Panels + Multi-Step Ambient Occlusion!
    const wallCrown = this._parseHexColor(iTheme?.wallCrown, 0x7A4E2D);
    const wallUpper = this._parseHexColor(iTheme?.wallUpper, 0xF5EFE2);
    const wallLower = this._parseHexColor(iTheme?.wallLower, 0xD2A97B);
    const wallBase = this._parseHexColor(iTheme?.wallBase, 0x6B4326);
    const wallSide = this._parseHexColor(iTheme?.wallSide, 0x8F6844);
    const wallStripe = iTheme?.wallStripe ? this._parseHexColor(iTheme.wallStripe, 0x4AB266) : null;
    const wallStripe2 = iTheme?.wallStripe2 ? this._parseHexColor(iTheme.wallStripe2, 0x2C82C9) : null;
    const wallTexKey = this._ensureInteriorWallTexture(wallUpper);

    for (const w of layout.walls || []) {
      const wx = w.x * tileSize;
      const wy = w.y * tileSize;
      const ww = w.w * tileSize;
      const wh = w.h * tileSize;
      const isBackWall = (w.role === 'back_wall') || (w.h >= 1.5 && w.w > w.h);

      if (isBackWall) {
        // 1. Textured upper plaster wall (tileSprite)
        if (wallTexKey && typeof this.scene.add.tileSprite === 'function') {
          const wallPatch = this.scene.add.tileSprite(wx, wy, ww, wh, wallTexKey);
          wallPatch.setOrigin(0, 0).setDepth(-9);
          this._mapObjects.push(wallPatch);
        } else {
          gfx.fillStyle(wallUpper, 1.0);
          gfx.fillRect(wx, wy, ww, wh);
        }

        // 2. Stepped pixel crown molding + highlight lip + underside shadow
        gfx.fillStyle(wallCrown, 1.0);
        gfx.fillRect(wx, wy, ww, 6);
        gfx.fillStyle(0xFFFFFF, 0.20);
        gfx.fillRect(wx, wy + 2, ww, 2);
        gfx.fillStyle(0x1E120A, 0.22);
        gfx.fillRect(wx, wy + 6, ww, 2);

        // 3. Detailed wainscoting / ceramic dado panels (bottom ~38% of wall)
        const wainscotH = Math.max(12, Math.round((wh * 0.38) / 2) * 2);
        const wainscotY = wy + wh - wainscotH;
        gfx.fillStyle(wallLower, 1.0);
        gfx.fillRect(wx, wainscotY, ww, wainscotH);
        // Chair rail top highlight & drop line
        gfx.fillStyle(0xFFFFFF, 0.24);
        gfx.fillRect(wx, wainscotY, ww, 2);
        gfx.fillStyle(wallBase, 0.35);
        gfx.fillRect(wx, wainscotY - 2, ww, 2);

        // Framed 32px inset wall panels along wainscoting
        if (wainscotH >= 14) {
          for (let px = wx + 4; px + 24 <= wx + ww; px += 32) {
            gfx.fillStyle(wallBase, 0.16);
            gfx.fillRect(px, wainscotY + 4, 24, wainscotH - 10);
            gfx.fillStyle(0xFFFFFF, 0.14);
            gfx.fillRect(px + 2, wainscotY + 6, 20, 2);
          }
        }

        // 4. Optional crisp brand/sport accent stripe(s) along chair rail
        if (wallStripe !== null) {
          gfx.fillStyle(wallStripe, 1.0);
          gfx.fillRect(wx, wainscotY - 6, ww, 4);
        }
        if (wallStripe2 !== null) {
          gfx.fillStyle(wallStripe2, 1.0);
          gfx.fillRect(wx, wainscotY - 2, ww, 4);
        }

        // 5. Crisp pixel baseboard trim + multi-step Ambient Occlusion shadow onto floor!
        gfx.fillStyle(wallBase, 1.0);
        gfx.fillRect(wx, wy + wh - 4, ww, 4);
        gfx.fillStyle(0xFFFFFF, 0.12);
        gfx.fillRect(wx, wy + wh - 6, ww, 2);

        // 3-step pixel AO gradient beneath wall meeting floor
        gfx.fillStyle(0x1C120B, 0.20);
        gfx.fillRect(wx, wy + wh, ww, 4);
        gfx.fillStyle(0x1C120B, 0.10);
        gfx.fillRect(wx, wy + wh + 4, ww, 4);
        gfx.fillStyle(0x1C120B, 0.04);
        gfx.fillRect(wx, wy + wh + 8, ww, 4);
      } else {
        // Side / partition perimeter walls with 2px pixel bevel & subtle floor contact AO
        gfx.fillStyle(wallSide, 1.0);
        gfx.fillRect(wx, wy, ww, wh);
        // Subtle 2px vertical wood/stone trim highlight along top/inner edge
        gfx.fillStyle(wallCrown, 1.0);
        gfx.fillRect(wx, wy, ww, 6);
        gfx.fillStyle(0xFFFFFF, 0.16);
        gfx.fillRect(wx + 2, wy + 2, Math.max(0, ww - 4), 2);
        gfx.fillStyle(wallBase, 1.0);
        gfx.fillRect(wx, wy + wh - 4, ww, 4);
        gfx.lineStyle(2, wallBase, 0.45);
        gfx.strokeRect(wx + 1, wy + 1, Math.max(0, ww - 2), Math.max(0, wh - 2));

        // Ambient occlusion drop shadow along bottom & sides of partition walls
        gfx.fillStyle(0x1C120B, 0.16);
        gfx.fillRect(wx, wy + wh, ww, 4);
        gfx.fillStyle(0x1C120B, 0.08);
        gfx.fillRect(wx + ww, wy, 4, wh);
        gfx.fillRect(wx - 4, wy, 4, wh);
      }
    }

    // Painted Floor Details (lanes, safety curbs, turf ticks, daylight shafts, subtle signage!)
    if (Array.isArray(layout.floorDetails) && layout.floorDetails.length > 0) {
      this._renderFloorDetails(layout.floorDetails, tileSize);
    }

    // Doorways & Archways (Rule 73: clear visual doorways, thresholds & archway frames)
    for (const d of layout.doorways || []) {
      this._renderDoorway(d, tileSize);
    }
  }

  _renderFloorDetails(details, tileSize) {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(-6);
    this._mapObjects.push(gfx);

    for (const fd of details) {
      const x = fd.x * tileSize;
      const y = fd.y * tileSize;
      const w = (fd.w || 1) * tileSize;
      const h = (fd.h || 1) * tileSize;
      const alpha = fd.alpha ?? 1.0;

      if (fd.kind === 'rect') {
        gfx.fillStyle(this._parseHexColor(fd.color, 0xFFFFFF), alpha);
        gfx.fillRect(x, y, w, h);
        if (fd.borderColor) {
          gfx.lineStyle(fd.borderWidth || 2, this._parseHexColor(fd.borderColor, 0x444444), fd.borderAlpha ?? 0.85);
          gfx.strokeRect(x, y, w, h);
        }
      } else if (fd.kind === 'stripe_curb') {
        // Painted red-white or yellow-black alternating safety curb around islands/zones
        const colA = this._parseHexColor(fd.colorA, 0xE03C31);
        const colB = this._parseHexColor(fd.colorB, 0xF8F9FA);
        const seg = fd.segmentPx || 16;
        const thick = fd.thickPx || 6;
        // Top & bottom borders
        for (let px = 0, idx = 0; px < w; px += seg, idx++) {
          const sw = Math.min(seg, w - px);
          gfx.fillStyle(idx % 2 === 0 ? colA : colB, alpha);
          gfx.fillRect(x + px, y, sw, thick);
          gfx.fillRect(x + px, y + h - thick, sw, thick);
        }
        // Left & right borders
        for (let py = 0, idx = 0; py < h; py += seg, idx++) {
          const sh = Math.min(seg, h - py);
          gfx.fillStyle(idx % 2 === 0 ? colA : colB, alpha);
          gfx.fillRect(x, y + py, thick, sh);
          gfx.fillRect(x + w - thick, y + py, thick, sh);
        }
      } else if (fd.kind === 'dashed_line') {
        const col = this._parseHexColor(fd.color, 0xFFFFFF);
        const dash = fd.dashPx || 14;
        const gap = fd.gapPx || 10;
        const thick = fd.thickPx || 3;
        gfx.fillStyle(col, alpha);
        if (fd.orientation === 'horizontal') {
          for (let px = x; px < x + w; px += dash + gap) {
            gfx.fillRect(px, y, Math.min(dash, x + w - px), thick);
          }
        } else {
          for (let py = y; py < y + h; py += dash + gap) {
            gfx.fillRect(x, py, thick, Math.min(dash, y + h - py));
          }
        }
      } else if (fd.kind === 'zebra') {
        const col = this._parseHexColor(fd.color, 0xF7F8FA);
        const barW = fd.barPx || 10;
        const gap = fd.gapPx || 8;
        gfx.fillStyle(col, alpha);
        for (let px = x; px < x + w; px += barW + gap) {
          gfx.fillRect(px, y, Math.min(barW, x + w - px), h);
        }
      } else if (fd.kind === 'sunbeam') {
        // Warm sunlit window shaft streaming diagonally down onto floor!
        const col = this._parseHexColor(fd.color, 0xFFF7D6);
        const slant = (fd.slantTiles ?? 1.2) * tileSize;
        gfx.fillStyle(col, fd.alpha ?? 0.22);
        gfx.beginPath();
        gfx.moveTo(x, y);
        gfx.lineTo(x + w, y);
        gfx.lineTo(x + w + slant, y + h);
        gfx.lineTo(x + slant, y + h);
        gfx.closePath();
        gfx.fillPath();
      } else if (fd.kind === 'text') {
        const lbl = this.scene.add.text(x, y, fd.label || '', {
          font: `bold ${fd.fontSize || 9}px monospace`,
          fill: fd.color || '#FFFFFF',
          stroke: fd.stroke || '#334155',
          strokeThickness: fd.strokeThickness ?? 2,
          align: 'center'
        }).setOrigin(0.5, 0.5).setAlpha(alpha).setDepth(-5);
        this._mapObjects.push(lbl);
      }
    }
  }

  /**
   * Render visually distinct doorway archways, thresholds, and pillar posts
   */
  _renderDoorway(d, tileSize) {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(-5);
    this._mapObjects.push(gfx);

    const x = d.x * tileSize;
    const y = d.y * tileSize;
    const w = (d.w || 1) * tileSize;
    const h = (d.h || 1) * tileSize;

    if (d.orientation === 'vertical') {
      // 1. Floor threshold / parquet runner bridging the rooms
      const pad = 10;
      gfx.fillStyle(0x7C5236, 1.0);
      gfx.fillRect(x - pad, y, w + pad * 2, h);

      // Brass transition strips on both left and right edges
      gfx.fillStyle(0xD9A441, 0.95);
      gfx.fillRect(x - pad, y, 4, h);
      gfx.fillRect(x + w + pad - 4, y, 4, h);

      // Wood plank lines
      gfx.lineStyle(1, 0x543622, 0.7);
      for (let py = y + 16; py < y + h; py += 16) {
        gfx.lineBetween(x - pad, py, x + w + pad, py);
      }

      // 2. Doorway Pillars / Jambs (Tiang Kusen Pintu) at top and bottom wall terminations
      // Top Pillar Cap
      gfx.fillStyle(0x5A3825, 1.0);
      gfx.fillRect(x - 4, y - 8, w + 8, 12);
      gfx.fillStyle(0x9E6D48, 1.0);
      gfx.fillRect(x - 4, y - 8, w + 8, 4);
      gfx.fillStyle(0xD9A441, 1.0);
      gfx.fillRect(x - 4, y + 2, w + 8, 2);

      // Bottom Pillar Cap
      gfx.fillStyle(0x5A3825, 1.0);
      gfx.fillRect(x - 4, y + h - 4, w + 8, 12);
      gfx.fillStyle(0x9E6D48, 1.0);
      gfx.fillRect(x - 4, y + h - 4, w + 8, 4);
      gfx.fillStyle(0xD9A441, 1.0);
      gfx.fillRect(x - 4, y + h + 6, w + 8, 2);

      // Overhead archway beam hint
      gfx.fillStyle(0x1F2A44, 0.4);
      gfx.fillRect(x - pad, y, w + pad * 2, 8);

      // 3. Directional Floor Sign
      const textX = x + w / 2;
      const textY = y + h / 2;
      const labelStr = d.type === 'archway' ? '◀ TAMU  ·  DAPUR ▶' : (d.label || 'PINTU');
      const passageLabel = this.scene.add.text(
        textX, textY,
        labelStr,
        {
          font: 'bold 9px monospace',
          fill: '#F7EEDA',
          stroke: '#121A2E',
          strokeThickness: 2,
          align: 'center'
        }
      ).setOrigin(0.5, 0.5).setDepth(-3).setRotation(-Math.PI / 2);
      this._mapObjects.push(passageLabel);

    } else {
      // Horizontal doorway (bedroom doors, bathroom doors, entrance)
      // 1. Floor threshold
      gfx.fillStyle(0x7C5236, 1.0);
      gfx.fillRect(x, y - 4, w, h + 8);

      // Brass edges
      gfx.fillStyle(0xD9A441, 0.95);
      gfx.fillRect(x, y - 4, w, 3);
      gfx.fillRect(x, y + h + 1, w, 3);

      // Wood plank lines
      gfx.lineStyle(1, 0x543622, 0.7);
      for (let px = x + 16; px < x + w; px += 16) {
        gfx.lineBetween(px, y - 4, px, y + h + 4);
      }

      // Left & Right Door Frame Jambs
      gfx.fillStyle(0x5A3825, 1.0);
      gfx.fillRect(x - 4, y - 6, 6, h + 12);
      gfx.fillRect(x + w - 2, y - 6, 6, h + 12);
      gfx.fillStyle(0x9E6D48, 1.0);
      gfx.fillRect(x - 4, y - 6, 2, h + 12);
      gfx.fillRect(x + w + 2, y - 6, 2, h + 12);

      if (d.label) {
        const lbl = this.scene.add.text(
          x + w / 2, y + h / 2,
          d.label,
          {
            font: 'bold 8px monospace',
            fill: '#F7EEDA',
            stroke: '#121A2E',
            strokeThickness: 2,
            align: 'center'
          }
        ).setOrigin(0.5, 0.5).setDepth(-3);
        this._mapObjects.push(lbl);
      }
    }
  }

  // ── Exterior rendering ───────────────────────────────────────────────────

  _renderExterior(layout) {
    const tileSize = layout.world?.tileSize || 32;
    const mapW = (layout.world?.widthTiles || 40) * tileSize;
    const mapH = (layout.world?.heightTiles || 24) * tileSize;

    // Rule 76 §4: Plate terrain with fallback to procedural ground
    const plateKey = layout.terrain?.assetId && this.scene.textures.exists(layout.terrain.assetId)
      ? layout.terrain.assetId
      : (this.scene.textures.exists('terrain_plate_kampung_v10') ? 'terrain_plate_kampung_v10' : 'terrain_plate_hub_v8');
    const usePlate = this.scene.textures.exists(plateKey) && (layout.terrain?.mode !== 'procedural');

    if (usePlate) {
      const plate = this.scene.add.image(0, 0, plateKey);
      plate.setOrigin(0, 0).setDepth(-200);
      this._mapObjects.push(plate);
    } else {
      const gfx = this.scene.add.graphics();
      gfx.setDepth(-200);
      this._mapObjects.push(gfx);

      // Base grass
      gfx.fillStyle(GROUND_COLORS.rumput, 1.0);
      gfx.fillRect(0, 0, mapW, mapH);

      // Zone overrides
      for (const g of layout.ground || []) {
        const color = GROUND_COLORS[g.type] ?? GROUND_COLORS.tanah;
        gfx.fillStyle(color, 1.0);
        gfx.fillRect(g.x * tileSize, g.y * tileSize, g.w * tileSize, g.h * tileSize);
      }

      // Subtle tile grid
      gfx.lineStyle(1, 0x000000, 0.06);
      for (let x = 0; x <= mapW; x += tileSize) gfx.lineBetween(x, 0, x, mapH);
      for (let y = 0; y <= mapH; y += tileSize) gfx.lineBetween(0, y, mapW, y);
    }

    // Buildings
    for (const obj of layout.objects || []) this._renderExteriorObject(obj, tileSize);

    // Props
    for (const p of layout.props || []) this._renderProp(p, tileSize);

    // v11.0 Signature Citampi Overhead Utility Power Lines (sagging dark cables above rooftops!)
    if (Array.isArray(layout.powerLines) && layout.powerLines.length > 0) {
      this._renderPowerLines(layout.powerLines, tileSize);
    }

    // v11.0 Signature Citampi Floating "IN ↓" Doorway Signifiers for Enterable Buildings!
    this._renderDoorEntryMarkers(layout, tileSize);
  }

  /**
   * Render authentic Citampi-style stepped 2x2 pixel-art overhead utility cables
   * strictly parallel to streets (zero blurry anti-aliased vector diagonals).
   */
  _renderPowerLines(powerLines, tileSize) {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(2400);
    this._mapObjects.push(gfx);

    for (const line of powerLines) {
      const [x1t, y1t] = line.from || [0, 0];
      const [x2t, y2t] = line.to || [0, 0];
      const x1 = x1t * tileSize;
      const y1 = y1t * tileSize;
      const x2 = x2t * tileSize;
      const y2 = y2t * tileSize;
      const strands = Math.min(2, line.strands ?? 2);
      const baseSag = Math.round((line.sag ?? 12) * 0.72);
      const spanLen = Math.hypot(x2 - x1, y2 - y1);
      const samples = Math.max(24, Math.ceil(spanLen / 2));

      for (let s = 0; s < strands; s++) {
        const offsetY = s * 4;
        const sag = baseSag + s * 3;
        const wireAlpha = s === 0 ? 0.54 : 0.38;
        gfx.fillStyle(0x252236, wireAlpha);

        let lastBx = -9999;
        let lastBy = -9999;
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const px = x1 + (x2 - x1) * t;
          const py = y1 + (y2 - y1) * t + offsetY + Math.sin(t * Math.PI) * sag;
          const bx = Math.round(px / 2) * 2;
          const by = Math.round(py / 2) * 2;
          if (bx !== lastBx || by !== lastBy) {
            gfx.fillRect(bx, by, 2, 2);
            lastBx = bx;
            lastBy = by;
          }
        }
      }

      // Tiny ceramic pole insulator highlight pixels at endpoints
      gfx.fillStyle(0xD8D4CC, 0.75);
      gfx.fillRect(Math.round(x1 / 2) * 2, Math.round(y1 / 2) * 2, 2, 2);
      gfx.fillRect(Math.round(x2 / 2) * 2, Math.round(y2 / 2) * 2, 2, 2);
    }
  }

  /**
   * Render Citampi Stories-style floating bobbing "IN ↓" doorway markers over
   * enterable building doors & bus stops so interactive entrances stand out clearly
   * amidst densely clustered neighborhood buildings.
   */
  _renderDoorEntryMarkers(layout, tileSize) {
    const store = this.scene.game.registry.get('store');
    const isPostSma = store?.getState()?.lifeStage?.stage === 'post_sma';

    for (const inter of layout.interactables || []) {
      if (inter.type !== 'door' && inter.type !== 'bus_stop') continue;
      const cx = (inter.x + (inter.w || 2) / 2) * tileSize;
      const baseY = inter.y * tileSize - 12;
      const isLocked = Boolean(inter.postSmaOnly && !isPostSma);
      const tag = inter.type === 'bus_stop' ? 'BUS' : 'IN';

      const wrap = this.scene.add.container(cx, baseY);
      wrap.setDepth(2150);

      const txt = this.scene.add.text(0, -11, tag, {
        font: 'bold 11px monospace',
        fill: isLocked ? '#FFE08A' : '#FFFFFF',
        stroke: '#1C1412',
        strokeThickness: 3.5,
        align: 'center'
      }).setOrigin(0.5, 0.5);

      const arrow = this.scene.add.graphics();
      // Downward white chevron with dark Citampi outline
      arrow.fillStyle(0x1C1412, 1.0);
      arrow.fillTriangle(-7, -2, 7, -2, 0, 8);
      arrow.fillStyle(isLocked ? 0xF5C35A : 0xFFFFFF, 1.0);
      arrow.fillTriangle(-5, -1, 5, -1, 0, 6);

      wrap.add([txt, arrow]);
      this._mapObjects.push(wrap);

      if (this.scene.tweens) {
        const tw = this.scene.tweens.add({
          targets: wrap,
          y: baseY - 4,
          duration: 680,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
        this._mapTweens.push(tw);
      }
    }
  }

  _renderExteriorObject(obj, tileSize) {
    const x = obj.x * tileSize;
    const y = obj.y * tileSize;
    const w = (obj.footprint?.w || 4) * tileSize;
    const h = (obj.footprint?.h || 3) * tileSize;

    if (this.scene.textures.exists(obj.assetId)) {
      const img = this.scene.add.image(x, y, obj.assetId);
      img.setOrigin(0.5, 1.0).setDepth(y);
      this._mapObjects.push(img);

      // Register building as smooth occlusion-fader when player walks behind it!
      const sw = img.displayWidth || img.width || w;
      const sh = img.displayHeight || img.height || h;
      this._occluders.push({
        sprite: img,
        left: x - sw / 2 + 8,
        right: x + sw / 2 - 8,
        top: y - sh,
        bottom: y - 4,
        baseY: y,
        fadeAlpha: 0.42
      });
      // v16.0 Clean Citampi architecture: rely on crisp architectural facade signage & floating "IN ↓" door markers (zero cluttered rooftop text boxes!)
    } else {
      const gfx = this.scene.add.graphics();
      gfx.fillStyle(0x2C3A54, 1);
      gfx.fillRect(x - w / 2, y - h, w, h);
      gfx.lineStyle(2, 0xD9A441, 1);
      gfx.strokeRect(x - w / 2, y - h, w, h);
      gfx.setDepth(y);
      this._mapObjects.push(gfx);

      const lbl = this.scene.add.text(x, y - h * 0.6, obj.label || obj.id || obj.type || '', {
        font: 'bold 11px monospace', fill: '#F7EEDA', stroke: '#0a0f1a', strokeThickness: 2,
        align: 'center', wordWrap: { width: w - 8 }
      }).setOrigin(0.5, 0.5).setDepth(y + 1);
      this._mapObjects.push(lbl);
    }
  }

  _renderProp(p, tileSize) {
    const x = p.x * tileSize + tileSize / 2;
    const y = p.y * tileSize + tileSize;
    if (this.scene.textures.exists(p.assetId)) {
      const img = this.scene.add.image(x, y, p.assetId);
      const isBridgeFloor = (
        p.assetId === 'prop_jembatan_kampus_utama' ||
        p.assetId === 'prop_jembatan_kayu_batu'
      );
      const isWalkableFloor = Boolean(
        p.floorLayer ||
        isBridgeFloor ||
        p.assetId === 'prop_tangga_trotoar' ||
        p.assetId === 'prop_dermaga_danau' ||
        p.assetId === 'prop_teratai_danau' ||
        p.assetId === 'prop_batu_sungai_1' ||
        p.assetId === 'prop_batu_sungai_2' ||
        p.assetId === 'prop_batu_alang_danau'
      );
      const isHorizFence = (
        p.assetId === 'prop_pagar_parkir_h' ||
        p.assetId === 'prop_pagar_sambung' ||
        p.assetId === 'prop_pagar_taman_kota' ||
        p.assetId === 'prop_pagar_danau' ||
        p.assetId === 'prop_pagar_kayu_panjang' ||
        p.assetId === 'prop_pagar_batu_h' ||
        p.assetId === 'prop_pagar_sungai_batu'
      );
      const isOverheadArch = (
        p.assetId === 'prop_gerbang_unibarox' ||
        p.assetId === 'prop_kanopi_parkir'
      );
      // Bridges sit at -120 (ABOVE river swans/ducks at -135 so birds swim cleanly UNDER bridges,
      // yet well BELOW walking characters!). River rocks/stairs/piers sit at -150.
      // Overhead arches/canopies sort slightly above ground (+28) so players & vehicles pass cleanly underneath!
      const depth = isBridgeFloor
        ? -120
        : (isWalkableFloor ? -150 : (isOverheadArch ? y + 28 : (isHorizFence ? y - 14 : y)));
      img.setOrigin(0.5, 1.0).setDepth(depth);
      this._mapObjects.push(img);

      // v18.0 Register outdoor benches on town_hub & kota_pusat for Player & NPC sitting!
      if (this.currentLayout?.type !== 'interior' && p.assetId?.startsWith('prop_bangku_')) {
        const aid = p.assetId;
        let facing = 'down';
        if (aid.endsWith('_kanan')) facing = 'right';
        else if (aid.endsWith('_kiri')) facing = 'left';
        else if (aid.endsWith('_belakang')) facing = 'up';

        const benchId = `bench_${this.currentMapId}_${this._outdoorBenches.length}`;
        let slots, standPos, hitBox;
        if (facing === 'right') {
          slots = [
            { x: x + 4, y: y - 24, depth: depth + 4 },
            { x: x + 4, y: y - 4, depth: depth + 6 }
          ];
          standPos = { x: x + 28, y: y - 14 };
          hitBox = { x: p.x - 0.3, y: p.y - 1.1, w: 1.8, h: 2.3 };
        } else if (facing === 'left') {
          slots = [
            { x: x - 4, y: y - 24, depth: depth + 4 },
            { x: x - 4, y: y - 4, depth: depth + 6 }
          ];
          standPos = { x: x - 28, y: y - 14 };
          hitBox = { x: p.x - 0.5, y: p.y - 1.1, w: 1.8, h: 2.3 };
        } else if (facing === 'up') {
          // Backrest faces camera -> character sits behind backrest (depth = depth - 2) with head/shoulders cleanly above wood slats!
          slots = [
            { x: x - 16, y: y - 12, depth: depth - 2 },
            { x: x + 16, y: y - 12, depth: depth - 2 }
          ];
          standPos = { x, y: y + 18 };
          hitBox = { x: p.x - 0.8, y: p.y - 0.5, w: 2.6, h: 1.7 };
        } else {
          slots = [
            { x: x - 16, y: y - 4, depth: depth + 4 },
            { x: x + 16, y: y - 4, depth: depth + 4 }
          ];
          standPos = { x, y: y + 18 };
          hitBox = { x: p.x - 0.8, y: p.y - 0.5, w: 2.6, h: 1.7 };
        }
        this._outdoorBenches.push({
          id: benchId,
          assetId: aid,
          tileX: p.x,
          tileY: p.y,
          x,
          y,
          depth,
          facing,
          slots,
          standPos,
          hitBox
        });
      }

      // Tall canopies & wide tall props (trees, PKL/UMKM tents, gazebos, park arch, buses, billboards) softly turn semi-transparent behind player
      if (!isWalkableFloor && (
        p.assetId?.includes('tree') ||
        p.assetId === 'prop_pohon_kota' ||
        p.assetId === 'prop_pohon_kelapa' ||
        p.assetId === 'prop_pohon_rindang_danau' ||
        p.assetId === 'prop_pohon_tabebuya' ||
        p.assetId?.startsWith('prop_tenda_pkl') ||
        p.assetId?.startsWith('prop_umkm_') ||
        p.assetId === 'prop_gazebo_danau' ||
        p.assetId === 'prop_gerbang_taman' ||
        p.assetId === 'prop_gerbang_unibarox' ||
        p.assetId === 'prop_kanopi_parkir' ||
        p.assetId === 'prop_pergola_kayu' ||
        p.assetId === 'prop_tugu_unibarox' ||
        p.assetId === 'prop_pos_satpam_kampus' ||
        p.assetId === 'prop_bus_kota' ||
        p.assetId === 'prop_papan_iklan_kota'
      )) {
        const sw = img.displayWidth || img.width || 64;
        const sh = img.displayHeight || img.height || 96;
        this._occluders.push({
          sprite: img,
          left: x - sw / 2 + 8,
          right: x + sw / 2 - 8,
          top: y - sh,
          bottom: y - 6,
          baseY: y,
          fadeAlpha: 0.50
        });
      }
    }
  }

  /**
   * Smoothly fade exterior buildings & tall trees to semi-transparent whenever the
   * player walks behind them, keeping the character clearly visible without hiding the building.
   */
  updateOcclusionFade(playerX, playerY, dtMs = 16) {
    if (!this._occluders || this._occluders.length === 0) return;
    const pLeft = playerX - 14;
    const pRight = playerX + 14;
    const pTop = playerY - 56;
    const pBottom = playerY - 4;
    const step = Math.min(1, Math.max(0.08, (dtMs || 16) / 110));

    for (let i = 0; i < this._occluders.length; i++) {
      const occ = this._occluders[i];
      if (!occ.sprite || occ.sprite.destroyed) continue;
      const isBehind = playerY < occ.baseY - 4 &&
        pRight > occ.left && pLeft < occ.right &&
        pBottom > occ.top && pTop < occ.bottom;
      const target = isBehind ? occ.fadeAlpha : 1.0;
      const cur = occ.sprite.alpha;
      if (Math.abs(cur - target) > 0.008) {
        occ.sprite.setAlpha(cur + (target - cur) * step);
      } else if (cur !== target) {
        occ.sprite.setAlpha(target);
      }
    }
  }

  // ── Furniture ────────────────────────────────────────────────────────────

  _renderFurniture(layout) {
    const tileSize = layout.world?.tileSize || 32;

    for (const f of layout.furniture || []) {
      const px = f.x * tileSize;
      const py = f.y * tileSize;
      const fw = f.w * tileSize;
      const fh = f.h * tileSize;
      const isDecal = f.class_ === 'floor_decal' || f.type?.includes('karpet') || f.type?.includes('keset');
      const depth = isDecal ? 2 : (f.class_ === 'wall_decor' ? 4 : (py + fh));

      const container = this.scene.add.container(px, py);
      container.setDepth(depth);
      this._mapObjects.push(container);

      let textureKey = f.assetId;
      if (!this.scene.textures.exists(textureKey)) {
        const altKey = textureKey?.endsWith('_v4') ? textureKey.slice(0, -3) : `${textureKey}_v4`;
        if (this.scene.textures.exists(altKey)) {
          textureKey = altKey;
        } else if (f.fallbackAssetId && this.scene.textures.exists(f.fallbackAssetId)) {
          textureKey = f.fallbackAssetId;
        } else if (f.type && this.scene.textures.exists(`furn_${f.type}`)) {
          textureKey = `furn_${f.type}`;
        } else if (f.type && this.scene.textures.exists(`furn_${f.type}_v4`)) {
          textureKey = `furn_${f.type}_v4`;
        }
      }

      container.furnitureData = { ...f, resolvedTexture: textureKey, hasSprite: this.scene.textures.exists(textureKey) };

      if (this.scene.textures.exists(textureKey)) {
        const sprite = this.scene.add.sprite(fw / 2, fh, textureKey);
        sprite.setOrigin(0.5, 1.0);
        const tex = this.scene.textures.get(textureKey).getSourceImage();
        if (tex.width > 0) {
          const scale = Math.min(fw / tex.width, fh / tex.height, 1.5);
          sprite.setScale(scale);
        }
        container.add(sprite);
      } else {
        // Coloured placeholder with label
        const gfx = this.scene.add.graphics();
        const fillColor = this._furnitureColor(f.type || f.id);
        gfx.fillStyle(fillColor, isDecal ? 0.6 : 0.95);
        gfx.fillRect(0, 0, fw, fh);
        // Top highlight (fake 3-D)
        if (!isDecal && f.class_ !== 'wall_decor') {
          gfx.fillStyle(0xFFFFFF, 0.08);
          gfx.fillRect(0, 0, fw, Math.min(8, fh * 0.25));
        }
        gfx.lineStyle(2, 0xD9A441, 0.9);
        gfx.strokeRect(0, 0, fw, fh);
        container.add(gfx);

        const fontSize = Math.max(7, Math.min(10, Math.floor(fw / 7)));
        const lbl = this.scene.add.text(
          fw / 2, fh / 2,
          f.label || f.type || f.id,
          {
            fontSize: `${fontSize}px`,
            fontFamily: 'monospace',
            color: '#F7EEDA',
            stroke: '#0a0f1a',
            strokeThickness: 1,
            align: 'center',
            wordWrap: { width: fw - 6 }
          }
        ).setOrigin(0.5);
        container.add(lbl);
      }

      // Physics collider for furniture (Rule 73 §5: non-decorative items get collision footprint)
      const isDecorative = isDecal || f.class_ === 'wall_decor' || f.collidable === false;
      if (!isDecorative && this.scene._player) {
        const fpw = f.footprint?.w ? f.footprint.w * tileSize : (fw > 16 ? fw - 8 : fw);
        const fph = f.footprint?.h ? f.footprint.h * tileSize : Math.max(16, Math.floor(fh * 0.4));
        const fpx = px + fw / 2;
        const fpy = py + fh - fph / 2;
        this._addStaticBody(fpx, fpy, fpw, fph, f.id || f.type || 'furn');
      }
    }

    // Exit/door tile markers
    for (const int of layout.interactables || []) {
      if (int.type === 'exit') this._renderExitMarker(int, tileSize);
    }
  }

  _renderExitMarker(int, tileSize) {
    const px = int.x * tileSize;
    const py = int.y * tileSize;
    const fw = (int.w || 1) * tileSize;
    const fh = (int.h || 1) * tileSize;

    const gfx = this.scene.add.graphics();
    // Golden diamond on floor
    gfx.fillStyle(0xD9A441, 0.3);
    gfx.fillRect(px + 4, py + 4, fw - 8, fh - 8);
    gfx.lineStyle(2, 0xD9A441, 0.8);
    gfx.strokeRect(px + 2, py + 2, fw - 4, fh - 4);
    gfx.setDepth(py - 1);
    this._mapObjects.push(gfx);
  }

  _furnitureColor(type = '') {
    const t = type.toLowerCase();
    if (t.includes('kasur') || t.includes('bed')) return 0x2E4080;
    if (t.includes('meja')) return 0x4A3828;
    if (t.includes('kursi') || t.includes('sofa')) return 0x3A2E5A;
    if (t.includes('lemari') || t.includes('rak')) return 0x1E3A30;
    if (t.includes('kompor') || t.includes('dapur')) return 0x5A2020;
    if (t.includes('kulkas') || t.includes('chiller')) return 0x1A4055;
    if (t.includes('tv') || t.includes('layar')) return 0x151520;
    if (t.includes('kasir') || t.includes('counter')) return 0x402818;
    if (t.includes('arcade')) return 0x280040;
    if (t.includes('etalase') || t.includes('display')) return 0x1A3040;
    return 0x1F2A44;
  }

  // ── Colliders ────────────────────────────────────────────────────────────

  _buildColliders(layout) {
    if (!this.scene._player) return;
    const tileSize = layout.world?.tileSize || 32;
    const mapW = (layout.world?.widthTiles || 40) * tileSize;
    const mapH = (layout.world?.heightTiles || 24) * tileSize;

    // Map boundary walls
    const boundaries = [
      { cx: -tileSize / 2, cy: mapH / 2, w: tileSize, h: mapH },
      { cx: mapW + tileSize / 2, cy: mapH / 2, w: tileSize, h: mapH },
      { cx: mapW / 2, cy: -tileSize / 2, w: mapW, h: tileSize },
      { cx: mapW / 2, cy: mapH + tileSize / 2, w: mapW, h: tileSize },
    ];
    for (const b of boundaries) this._addStaticBody(b.cx, b.cy, b.w, b.h);

    // Layout-defined colliders
    for (const c of layout.colliders || []) {
      this._addStaticBody(
        c.x * tileSize + (c.w * tileSize) / 2,
        c.y * tileSize + (c.h * tileSize) / 2,
        c.w * tileSize,
        c.h * tileSize
      );
    }

    // Exterior object footprints
    for (const obj of layout.objects || []) {
      const x = obj.x * tileSize;
      const y = obj.y * tileSize;
      const fw = (obj.footprint?.w || 4) * tileSize;
      const fh = (obj.footprint?.h || 2) * tileSize;
      this._addStaticBody(x, y - fh / 2, fw, fh);
    }

    // Trees, parked vehicles, PKL stalls, urban plaza props, fences & utility poles get crisp solid colliders
    for (const p of layout.props || []) {
      if (p.walkable) continue;
      const px = p.x * tileSize + tileSize / 2;
      const py = p.y * tileSize + tileSize;
      if (p.assetId?.includes('tree') || p.assetId === 'prop_pohon_kelapa' ||
        p.assetId === 'prop_pohon_kota' || p.assetId === 'prop_pohon_rindang_danau' || p.assetId === 'prop_pohon_tabebuya') {
        // Root-only tight base collider (18x12 at bottom root): blocks bottom root, lets player pass behind trunk/canopy with smooth fade!
        this._addStaticBody(px, py - 7, 18, 12, p.assetId);
      } else if (p.assetId === 'prop_pagar_parkir_h') {
        // Exact visual base collider so horizontal parking fence blocks BEFORE player overlaps it!
        this._addStaticBody(px, py - 14, 122, 22, p.assetId);
      } else if (p.assetId === 'prop_pagar_sambung') {
        this._addStaticBody(px, py - 14, 68, 22, p.assetId);
      } else if (p.assetId === 'prop_planter_sudut') {
        this._addStaticBody(px, py - 16, 62, 28, p.assetId);
      } else if (p.assetId === 'prop_rak_sepeda_kota') {
        this._addStaticBody(px, py - 20, 78, 34, p.assetId);
      } else if (p.assetId === 'prop_peta_kota_sign') {
        this._addStaticBody(px, py - 11, 44, 18, p.assetId);
      } else if (p.assetId === 'prop_pagar_parkir_v') {
        this._addStaticBody(px, py - 92, 20, 180, p.assetId);
      } else if (p.assetId === 'prop_pagar_taman_kota' || p.assetId === 'prop_pagar_danau') {
        this._addStaticBody(px, py - 14, 92, 20, p.assetId);
      } else if (p.assetId === 'prop_pos_parkir') {
        this._addStaticBody(px - 22, py - 18, 56, 30, p.assetId);
      } else if (p.assetId?.startsWith('prop_umkm_')) {
        this._addStaticBody(px, py - 24, 112, 42, p.assetId);
      } else if (p.assetId === 'prop_gazebo_danau') {
        this._addStaticBody(px, py - 34, 126, 62, p.assetId);
      } else if (p.assetId?.includes('mobil_topdown')) {
        this._addStaticBody(px, py - 48, 52, 84, p.assetId);
      } else if (p.assetId?.includes('mobil')) {
        this._addStaticBody(px, py - 14, 84, 24, p.assetId);
      } else if (p.assetId?.includes('bus_kota')) {
        this._addStaticBody(px, py - 18, 152, 32, p.assetId);
      } else if (p.assetId?.includes('motor_')) {
        this._addStaticBody(px, py - 9, 34, 16, p.assetId);
      } else if (p.assetId?.includes('gerobak_') || p.assetId?.includes('pkl_') || p.assetId?.includes('tenda_pkl_')) {
        this._addStaticBody(px, py - 18, 68, 30, p.assetId);
      } else if (p.assetId?.includes('perosotan_')) {
        this._addStaticBody(px, py - 20, 112, 32, p.assetId);
      } else if (p.assetId === 'prop_jungkat_jungkit') {
        this._addStaticBody(px, py - 10, 62, 16, p.assetId);
      } else if (p.assetId === 'prop_kuda_per') {
        this._addStaticBody(px, py - 9, 24, 14, p.assetId);
      } else if (p.assetId === 'prop_planter_kota') {
        this._addStaticBody(px, py - 14, 104, 24, p.assetId);
      } else if (p.assetId === 'prop_taman_bunga_batu') {
        this._addStaticBody(px, py - 14, 88, 24, p.assetId);
      } else if (p.assetId === 'prop_bangku_kota' || p.assetId === 'prop_bangku_danau' ||
        p.assetId === 'prop_bangku_kota_belakang' || p.assetId === 'prop_bangku_danau_belakang' ||
        p.assetId === 'prop_bangku_taman_hias') {
        this._addStaticBody(px, py - 11, 66, 20, p.assetId);
      } else if (p.assetId === 'prop_bangku_kota_kanan' || p.assetId === 'prop_bangku_kota_kiri' ||
        p.assetId === 'prop_bangku_danau_kanan' || p.assetId === 'prop_bangku_danau_kiri') {
        this._addStaticBody(px, py - 28, 24, 52, p.assetId);
      } else if (p.assetId === 'prop_vending_machine') {
        this._addStaticBody(px, py - 10, 36, 20, p.assetId);
      } else if (p.assetId === 'prop_papan_iklan_kota') {
        this._addStaticBody(px, py - 9, 46, 16, p.assetId);
      } else if (p.assetId === 'prop_bollard_kota') {
        this._addStaticBody(px, py - 8, 46, 14, p.assetId);
      } else if (p.assetId === 'prop_tiang_listrik' || p.assetId === 'prop_tiang_listrik_kota' || p.assetId === 'prop_lampu_lalu_lintas') {
        this._addStaticBody(px, py - 8, 16, 14, p.assetId);
      } else if (p.assetId === 'prop_pagar_kayu_panjang') {
        this._addStaticBody(px, py - 12, 90, 18, p.assetId);
      } else if (p.assetId === 'prop_tong_pilah_kota' || p.assetId === 'prop_rambu_sepeda_kota') {
        this._addStaticBody(px, py - 9, 46, 16, p.assetId);
      } else if (p.assetId === 'prop_tong_sampah_kaleng' || p.assetId === 'prop_ban_bekas' || p.assetId === 'prop_cone_jalan') {
        this._addStaticBody(px, py - 8, 22, 14, p.assetId);
      }
    }
  }

  _addStaticBody(cx, cy, w, h, name = '') {
    // PlayerController uses pure-AABB `_colliderRects` directly (zero unused Arcade Physics allocations -> smoother 60 FPS!)
    this._colliderRects.push({
      x: cx - w / 2,
      y: cy - h / 2,
      w,
      h,
      cx,
      cy,
      name
    });
  }

  getOutdoorBenches() {
    return this._outdoorBenches || [];
  }

  getColliderRects() {
    return this._colliderRects || [];
  }

  getLayout(mapId) {
    if (!mapId || mapId === this.currentMapId) return this.currentLayout;
    return this.scene.cache.json.get(`layout_${mapId}`) || null;
  }

  getActiveNPCDefs() {
    return this._activeNpcDefs || [];
  }

  _getScheduleContext() {
    const store = this.scene.game.registry.get('store');
    const st = store?.getState?.() || {};
    const tutStep = this.scene._tutorialManager?.getCurrentStep?.();
    return {
      clock: st.clock || { day: 1, timeOfDay: 360 },
      options: {
        tutorialActive: Boolean(this.scene._tutorialManager?.isActive?.()),
        tutorialStepId: tutStep?.id || '',
        seenChapters: st.story?.seenChapters || [],
        lifeStage: st.lifeStage?.stage || 'sma'
      }
    };
  }

  listNPCs(mapId) {
    const targetId = mapId || this.currentMapId;
    const { clock, options } = this._getScheduleContext();
    return getNPCsAtMap(targetId, clock, options).map(n => n.id);
  }

  runCollisionProbe(mapId) {
    const layout = this.getLayout(mapId) || this.currentLayout;
    if (!layout) {
      return { mapId, allPassed: false, error: 'Layout tidak ditemukan' };
    }

    const colliders = (mapId && mapId !== this.currentMapId)
      ? this.getCollidersForLayout(layout)
      : this._colliderRects;

    let testedCount = 0;
    let passedCount = 0;
    const details = [];

    for (const c of colliders) {
      // Skip outer world boundary lines
      if (c.name?.includes('batas_')) continue;

      testedCount++;
      const probeX = c.x + c.w / 2;
      const probeY = c.y + c.h / 2;
      const hw = 8;
      const hh = 5;

      const left = probeX - hw;
      const right = probeX + hw;
      const top = probeY - hh;
      const bottom = probeY + hh;

      const isBlocked = (right > c.x && left < c.x + c.w && bottom > c.y && top < c.y + c.h);
      if (isBlocked) {
        passedCount++;
        details.push({ name: c.name || 'unnamed', blocked: true, rect: [c.x, c.y, c.w, c.h] });
      } else {
        details.push({ name: c.name || 'unnamed', blocked: false, rect: [c.x, c.y, c.w, c.h] });
      }
    }

    return {
      mapId: mapId || this.currentMapId,
      totalColliders: colliders.length,
      testedCount,
      passedCount,
      allPassed: testedCount > 0 && passedCount === testedCount,
      details
    };
  }

  getCollidersForLayout(layout) {
    const tileSize = layout.world?.tileSize || 32;
    const rects = [];
    for (const c of layout.colliders || []) {
      rects.push({
        name: c.name || 'collider',
        x: c.x * tileSize,
        y: c.y * tileSize,
        w: c.w * tileSize,
        h: c.h * tileSize
      });
    }
    for (const obj of layout.objects || []) {
      const x = obj.x * tileSize;
      const y = obj.y * tileSize;
      const fw = (obj.footprint?.w || 4) * tileSize;
      const fh = (obj.footprint?.h || 2) * tileSize;
      rects.push({
        name: obj.id || obj.assetId || 'object',
        x: x - fw / 2,
        y: y - fh,
        w: fw,
        h: fh
      });
    }
    for (const f of layout.furniture || []) {
      const isDecorative = f.class_ === 'floor_decal' || f.class_ === 'wall_decor' || f.collidable === false;
      if (!isDecorative) {
        const px = f.x * tileSize;
        const py = f.y * tileSize;
        const fw = f.w * tileSize;
        const fh = f.h * tileSize;
        const fpw = f.footprint?.w ? f.footprint.w * tileSize : (fw > 16 ? fw - 8 : fw);
        const fph = f.footprint?.h ? f.footprint.h * tileSize : Math.max(16, Math.floor(fh * 0.4));
        rects.push({
          name: f.id || f.type || 'furniture',
          x: px + (fw - fpw) / 2,
          y: py + fh - fph,
          w: fpw,
          h: fph
        });
      }
    }
    return rects;
  }

  // ── NPCs (v7.5 Unique Schedule Engine + v7.7 Decorative Ambient NPCs) ────

  _getAmbientNPCs(layout, clock) {
    const mapId = layout?.id || this.currentMapId;
    const staticAmbient = (layout?.ambientNpcs || []).map(a => ({ ...a, decorative: true }));
    const timedCitizens = getAmbientCitizensAtMap(mapId, clock || {});
    return [...staticAmbient, ...timedCitizens];
  }

  _spawnNPCs(layout) {
    if (!this.scene._npcManager) return;
    const mapId = layout?.id || this.currentMapId;
    const { clock, options } = this._getScheduleContext();
    const scheduled = getNPCsAtMap(mapId, clock, options);
    const ambient = this._getAmbientNPCs(layout, clock);
    this._activeNpcDefs = scheduled;
    this._lastNpcScheduleSig = `${getMapNpcScheduleSignature(mapId, clock, options)}||${getAmbientCitizensSignature(mapId, clock)}`;
    this.scene._npcManager.setNPCs([...scheduled, ...ambient], layout, this._outdoorBenches);
  }

  /**
   * Re-sync NPCs on the active map whenever in-game clock advances.
   * On exterior maps (town_hub & kota_pusat), uses smooth walking arrival/departure diffing
   * instead of abrupt pop-in/pop-out!
   */
  syncNPCsForTime() {
    if (!this.currentMapId || !this.scene._npcManager) return;
    if (document.querySelector('.dialogue-overlay.visible')) return;
    const { clock, options } = this._getScheduleContext();
    const sig = `${getMapNpcScheduleSignature(this.currentMapId, clock, options)}||${getAmbientCitizensSignature(this.currentMapId, clock)}`;
    if (sig !== this._lastNpcScheduleSig) {
      this._lastNpcScheduleSig = sig;
      const scheduled = getNPCsAtMap(this.currentMapId, clock, options);
      const ambient = this._getAmbientNPCs(this.currentLayout, clock);
      this._activeNpcDefs = scheduled;
      if (typeof this.scene._npcManager.syncNPCs === 'function') {
        this.scene._npcManager.syncNPCs([...scheduled, ...ambient], this.currentLayout, this._outdoorBenches);
      } else {
        this.scene._npcManager.setNPCs([...scheduled, ...ambient], this.currentLayout, this._outdoorBenches);
      }
    }
  }

  // ── Interactables ─────────────────────────────────────────────────────────

  _registerInteractables(layout) {
    const base = [...(layout.interactables || [])];
    // v18.0 Append exterior outdoor benches as interactive seats (town_hub & kota_pusat ONLY!)
    if (layout?.type !== 'interior' && this._outdoorBenches.length > 0) {
      for (const b of this._outdoorBenches) {
        base.push({
          id: b.id,
          type: 'bench',
          x: b.hitBox.x,
          y: b.hitBox.y,
          w: b.hitBox.w,
          h: b.hitBox.h,
          benchRef: b,
          prompt: 'Tekan [E] Duduk di Bangku'
        });
      }
    }
    this.scene._interactables = base;
    if (this.scene._interactablesManager?.setInteractables) {
      this.scene._interactablesManager.setInteractables(base);
    }
  }
}

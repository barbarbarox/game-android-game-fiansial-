/**
 * lightingSystem.js — High-FPS Mobile-Optimized Dynamic Day/Sunset/Night Lighting,
 * Streetlamp Illumination, Building Window Glows & Night Fireflies (v8.8).
 *
 * Mobile GPU Optimizations:
 *  - Zero-work Daytime fast-path (hides RT & graphics completely -> 0 GPU cost 07:00-15:45).
 *  - Half-resolution (480x270 scaled 2x) darkness RenderTexture -> 75% less fillrate!
 *  - Dirty-checked RT redraw (only re-erases when camera/player moves or >=120ms elapsed)
 *    and skips micro fairy-bulb FBO erases (uses additive sprites only).
 *  - Viewport-culled fireflies & throttled halo/window graphics updates (10-24 Hz).
 */

export class LightingSystem {
  constructor(scene) {
    this.scene = scene;
    this._rt = null;
    this._rtScale = 0.5; // Half-res 480x270 scaled 2x -> 4x faster on Android Mali/Adreno!
    this._lightSources = [];
    this._cutoutLights = [];
    this._glowSprites = [];
    this._windowGlowGfx = null;
    this._fireflies = [];
    this._isExterior = true;
    this._lastTimeOfDay = 480;
    this._nightFactor = 0;

    // Performance throttling / dirty state
    this._isDayClean = false;
    this._lastRtUpdateMs = -9999;
    this._lastRtScrollX = NaN;
    this._lastRtScrollY = NaN;
    this._lastRtPlayerX = NaN;
    this._lastRtPlayerY = NaN;
    this._lastRtAlpha = -1;
    this._lastGfxUpdateMs = -9999;
    this._lastFireflyUpdateMs = -9999;

    this._ensureLightTextures();
    this._createDarknessLayer();
  }

  _ensureLightTextures() {
    if (!this.scene.textures.exists('lj_light_radial')) {
      const size = 128; // 128x128 is silky-smooth for soft radial gradients & 4x lighter VRAM
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
      g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.72)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      this.scene.textures.addCanvas('lj_light_radial', canvas);
    }

    if (!this.scene.textures.exists('lj_firefly_glow')) {
      const size = 32;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      // Soft glowing bioluminescent outer halo + crisp bright warm-gold core!
      const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0.0, 'rgba(255,255,215,1.0)');
      g.addColorStop(0.22, 'rgba(240,255,130,0.92)');
      g.addColorStop(0.55, 'rgba(195,245,82,0.38)');
      g.addColorStop(1.0, 'rgba(165,230,70,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      // Crisp 2x2 pixel-art firefly core right at center
      ctx.fillStyle = 'rgba(255,255,235,1.0)';
      ctx.fillRect(15, 15, 2, 2);
      this.scene.textures.addCanvas('lj_firefly_glow', canvas);
    }
  }

  _createDarknessLayer() {
    const viewW = this.scene.cameras.main.width || 960;
    const viewH = this.scene.cameras.main.height || 540;
    this._lastCamW = viewW;
    this._lastCamH = viewH;
    const rtW = Math.round(viewW * this._rtScale);
    const rtH = Math.round(viewH * this._rtScale);
    this._rt = this.scene.add.renderTexture(viewW / 2, viewH / 2, rtW, rtH);
    this._rt.setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(4500);
    this._rt.setScale(1 / this._rtScale);
    this._rt.setVisible(false);

    this._brush = this.scene.make.image({ key: 'lj_light_radial', add: false });
    this._brush.setOrigin(0.5, 0.5);

    this._windowGlowGfx = this.scene.add.graphics();
    this._windowGlowGfx.setDepth(4450);
    this._windowGlowGfx.setVisible(false);
  }

  configureForMap(layout) {
    this._clearMapLights();
    this._isDayClean = false;
    this._lastRtUpdateMs = -9999;
    this._lastGfxUpdateMs = -9999;
    this._lastFireflyUpdateMs = -9999;
    this._lastRtAlpha = -1;
    if (!layout) return;

    const ts = layout.world?.tileSize || 32;
    this._isExterior = layout.type !== 'interior';

    // 1. Exterior Streetlamps & Night-Adaptive Decorative Garden Lights
    for (const p of layout.props || []) {
      const cx = p.x * ts + ts / 2;
      const by = p.y * ts + ts;
      if (p.assetId === 'prop_street_lamp' || p.assetId === 'prop_lampu_jalan_kota') {
        const ly = p.y * ts - 18;
        this._addLightSource(cx, ly, 130, 0xFFD97D, 0.45, 'lamp', null, { cutout: true });
        this._addLightSource(cx, ly + 30, 105, 0xFFBE55, 0.25, 'lamp_ground', null, { cutout: false });
      } else if (p.assetId === 'prop_lampu_taman_hias' || p.assetId === 'prop_lampu_taman_klasik' || p.assetId === 'prop_lampu_taman_ganda') {
        const isTall = p.assetId === 'prop_lampu_taman_klasik' || p.assetId === 'prop_lampu_taman_ganda';
        this._addLightSource(cx, by - (isTall ? 92 : 37), isTall ? 105 : 74, 0xFFD26A, isTall ? 0.30 : 0.22, 'decor_lamp', null, { dotR: 4.0, twinkle: 1.6, cutout: true });
        this._addLightSource(cx, by - 12, isTall ? 78 : 52, 0xE89B38, 0.12, 'lamp_ground', null, { cutout: false });
      } else if (p.assetId === 'prop_pagar_batu_sudut') {
        this._addLightSource(cx, by - 118, 86, 0xFFD678, 0.26, 'decor_lamp', null, { dotR: 3.6, twinkle: 1.4, cutout: true });
      } else if (p.assetId === 'prop_lampu_pilar_masjid') {
        this._addLightSource(cx, by - 42, 78, 0xFFD266, 0.22, 'decor_lamp', null, { dotR: 4.2, twinkle: 1.5, cutout: true });
        this._addLightSource(cx, by - 12, 54, 0x62C996, 0.08, 'lamp_ground', null, { cutout: false });
      } else if (p.assetId === 'prop_lampu_hias_gantung') {
        this._addLightSource(cx, by - 24, 86, 0xFFBC58, 0.16, 'decor_arch', null, { cutout: true });
        const bulbs = [
          [-26, -34, 0xFFD966],
          [-13, -30, 0xFF9E64],
          [0,   -28, 0xFFE680],
          [13,  -30, 0xFF9E64],
          [26,  -34, 0xFFD966]
        ];
        for (const [dx, dy, col] of bulbs) {
          this._addLightSource(cx + dx, by + dy, 15, col, 0.22, 'fairy_bulb', null, { dotR: 2.8, twinkle: 3.4, cutout: false });
        }
      } else if (p.assetId === 'prop_semak_lampu') {
        this._addLightSource(cx, by - 14, 38, 0xFFCC66, 0.12, 'decor_bush', null, { cutout: false });
        const sparkles = [[-10, -15], [-3, -20], [5, -14], [10, -18]];
        for (const [dx, dy] of sparkles) {
          this._addLightSource(cx + dx, by + dy, 9, 0xFFE27A, 0.20, 'fairy_bulb', null, { dotR: 1.8, twinkle: 4.2, cutout: false });
        }
      } else if (p.assetId === 'prop_gazebo_taman') {
        this._addLightSource(cx, by - 36, 92, 0xFFC252, 0.24, 'decor_lamp', null, { dotR: 4.5, twinkle: 1.6, cutout: true });
        this._addLightSource(cx, by - 10, 66, 0xE69938, 0.10, 'lamp_ground', null, { cutout: false });
      } else if (p.assetId === 'prop_gerobak_martabak' || p.assetId === 'prop_pkl_angkringan' || p.assetId === 'prop_pkl_bakso') {
        // Warm street-food stall neon/bulb glow at dusk & night!
        this._addLightSource(cx, by - 42, 86, 0xFFD266, 0.28, 'decor_lamp', null, { dotR: 4.2, twinkle: 1.2, cutout: true });
        this._addLightSource(cx, by - 10, 58, 0xFFAC44, 0.12, 'lamp_ground', null, { cutout: false });
      } else if (p.assetId === 'prop_lampu_lalu_lintas') {
        this._addLightSource(cx, by - 92, 62, 0xFF7A66, 0.24, 'decor_lamp', null, { dotR: 3.2, twinkle: 0.9, cutout: false });
      } else if (p.assetId === 'prop_vending_machine') {
        this._addLightSource(cx, by - 40, 56, 0x9CEBFF, 0.22, 'decor_lamp', null, { dotR: 2.5, twinkle: 0.6, cutout: true });
      } else if (p.assetId?.startsWith('prop_tenda_pkl_')) {
        this._addLightSource(cx, by - 34, 68, 0xFFD980, 0.18, 'decor_lamp', null, { dotR: 3.0, twinkle: 1.4, cutout: false });
      }
    }

    // 2. Building Window & Lantern Lights
    for (const nl of layout.nightLights || []) {
      const lx = nl.x * ts;
      const ly = nl.y * ts;
      const radius = nl.radius || 75;
      const color = typeof nl.color === 'string' ? parseInt(nl.color.replace('#', ''), 16) : (nl.color || 0xFFE08A);
      this._addLightSource(lx, ly, radius, color, nl.intensity ?? 0.36, 'window', nl.rect || null, { cutout: true });
    }
    for (const obj of layout.objects || []) {
      for (const nl of obj.nightLights || []) {
        const lx = obj.x * ts + (nl.dx || 0);
        const ly = obj.y * ts + (nl.dy || -48);
        const color = typeof nl.color === 'string' ? parseInt(nl.color.replace('#', '').replace('0x', ''), 16) : (nl.color || 0xFFE08A);
        this._addLightSource(lx, ly, nl.radius || 80, color, nl.intensity ?? 0.34, 'window', null, { cutout: true });
      }
    }

    // 3. Interior warm indoor lamps (ceiling LEDs keep commercial interiors cozy & bright!)
    if (!this._isExterior) {
      this._brightInterior = Boolean(layout.interiorTheme?.brightInterior);
      if (Array.isArray(layout.indoorLights) && layout.indoorLights.length > 0) {
        for (const il of layout.indoorLights) {
          const lx = il.x * ts;
          const ly = il.y * ts;
          const rad = il.radius || 170;
          const col = typeof il.color === 'string'
            ? parseInt(il.color.replace('#', '').replace('0x', ''), 16)
            : (il.color || 0xFFF2CC);
          this._addLightSource(lx, ly, rad, col, il.intensity ?? 0.14, 'interior_lamp', null, { cutout: true });
        }
      } else {
        for (const fl of layout.floors || []) {
          const cx = (fl.x + fl.w / 2) * ts;
          const cy = (fl.y + fl.h / 2) * ts;
          const rad = Math.max(fl.w, fl.h) * ts * 0.65;
          this._addLightSource(cx, cy, rad, 0xFFE9B0, 0.16, 'interior_lamp', null, { cutout: true });
        }
      }
    } else {
      this._brightInterior = false;
    }

    // 4. Night Fireflies on exterior maps
    if (this._isExterior) {
      this._spawnFireflies(layout, ts);
    }

    this.update(this._lastTimeOfDay, 0, performance.now());
  }

  _addLightSource(x, y, radius, color, intensity, type, rect = null, extra = null) {
    const glow = this.scene.add.image(x, y, 'lj_light_radial');
    glow.setOrigin(0.5, 0.5);
    glow.setDisplaySize(radius * 2, radius * 2);
    glow.setTint(color);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    glow.setDepth(4510);
    glow.setAlpha(0);
    glow.setVisible(false);
    this._glowSprites.push(glow);

    const entry = {
      x, y, radius, color, intensity, type, rect, glow,
      dotR: extra?.dotR || 0,
      twinkle: extra?.twinkle || 2.5,
      cutout: extra?.cutout !== false
    };
    this._lightSources.push(entry);
    if (entry.cutout) {
      this._cutoutLights.push(entry);
    }
  }

  _spawnFireflies(layout, ts) {
    const mapW = (layout.world?.widthTiles || 40) * ts;
    const mapH = (layout.world?.heightTiles || 24) * ts;

    // Anchor fireflies naturally around trees, riverbank bushes, lakeside meadows, Pos Kamling & parks
    const anchors = [];
    for (const p of layout.props || []) {
      if (p.assetId?.includes('tree') || p.assetId?.includes('kelapa') ||
          p.assetId?.includes('pohon') || p.assetId?.includes('bush') ||
          p.assetId?.includes('bunga') || p.assetId?.includes('semak') ||
          p.assetId?.includes('jamur') || p.assetId?.includes('gazebo') ||
          p.assetId?.includes('alang')) {
        anchors.push({ x: p.x * ts + 16, y: p.y * ts - 6 });
      }
    }
    // Add cozy riverbank & Alun-Alun meadow hotspots on Kampung Halaman
    if (layout.id === 'town_hub') {
      for (const [rx, ry] of [
        [8, 28.5], [16, 28.5], [24, 28.0], [31, 28.2], [38, 28.4],
        [46, 29.5], [53, 30.0], [26, 21.5], [34, 21.5], [11, 17.5]
      ]) {
        anchors.push({ x: rx * ts, y: ry * ts });
      }
    }
    // Add lush lakeside meadow & UMKM promenade firefly hotspots in Pusat Kota v17!
    if (layout.id === 'kota_pusat') {
      for (const [lx, ly] of [
        [8, 51], [15, 52], [22, 51], [26, 56], [27, 63], [24, 70],
        [16, 72], [8, 71], [5, 62], [6, 54], [13, 62], [51, 47]
      ]) {
        anchors.push({ x: lx * ts, y: ly * ts });
      }
    }
    // Add lush rocky river park & garden firefly hotspots in Universitas Barox v20!
    if (layout.id === 'distrik_kampus') {
      for (const [kx, ky] of [
        [10, 35], [17, 36], [28, 35], [36, 36], [44, 35], [52, 35],
        [62, 35], [71, 36], [82, 35], [88, 36], [12, 43], [33, 43],
        [63, 43], [84, 43], [18, 22], [36, 22], [58, 22], [77, 22]
      ]) {
        anchors.push({ x: kx * ts, y: ky * ts });
      }
    }

    const tints = [0xF6FF92, 0xFFE97D, 0xD2FF85, 0xFFF3A8];
    const count = layout.id === 'town_hub' ? 40 : ((layout.id === 'kota_pusat' || layout.id === 'distrik_kampus') ? 38 : 22);
    for (let i = 0; i < count; i++) {
      let bx, by;
      if (anchors.length > 0) {
        const a = anchors[(i * 5 + Math.floor(Math.random() * 3)) % anchors.length];
        bx = Math.max(32, Math.min(mapW - 32, a.x + (Math.random() - 0.5) * 96));
        by = Math.max(32, Math.min(mapH - 32, a.y + (Math.random() - 0.5) * 76));
      } else {
        bx = 48 + Math.random() * (mapW - 96);
        by = 48 + Math.random() * (mapH - 96);
      }
      const baseScale = 0.65 + Math.random() * 0.55;
      const sp = this.scene.add.image(bx, by, 'lj_firefly_glow');
      sp.setDepth(4525);
      sp.setBlendMode(Phaser.BlendModes.ADD);
      sp.setTint(tints[i % tints.length]);
      sp.setScale(baseScale);
      sp.setAlpha(0);
      sp.setVisible(false);

      this._fireflies.push({
        sprite: sp,
        baseX: bx,
        baseY: by,
        baseScale,
        phaseX: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        phaseBlink: Math.random() * Math.PI * 2,
        speedX: 0.45 + Math.random() * 0.55,
        speedY: 0.38 + Math.random() * 0.50,
        blinkSpeed: 1.0 + Math.random() * 1.3,
        rangeX: 20 + Math.random() * 28,
        rangeY: 14 + Math.random() * 22
      });
    }
  }

  _clearMapLights() {
    for (const g of this._glowSprites) {
      if (g && !g.destroyed) g.destroy();
    }
    this._glowSprites = [];
    this._lightSources = [];
    this._cutoutLights = [];

    for (const f of this._fireflies) {
      if (f.sprite && !f.sprite.destroyed) f.sprite.destroy();
    }
    this._fireflies = [];

    if (this._windowGlowGfx) {
      this._windowGlowGfx.clear();
      this._windowGlowGfx.setVisible(false);
    }
  }

  _evaluateCycle(timeOfDay) {
    const hours = ((timeOfDay / 60) % 24 + 24) % 24;

    // Indoors: well-lit rooms stay bright & pleasant! Only add subtle cozy evening LED warmth after 17:30.
    if (!this._isExterior) {
      const maxIndoorShade = this._brightInterior ? 0.06 : 0.14;
      if (hours >= 6.5 && hours < 17.5) {
        return { color: 0x000000, alpha: 0, lampPower: 0, fireflyPower: 0 };
      }
      if (hours >= 17.5 && hours < 19.0) {
        const t = (hours - 17.5) / 1.5;
        return { color: 0x262038, alpha: t * maxIndoorShade, lampPower: t * 0.85, fireflyPower: 0 };
      }
      if (hours >= 19.0 || hours < 5.0) {
        return { color: 0x1A2238, alpha: maxIndoorShade, lampPower: 0.9, fireflyPower: 0 };
      }
      const t = (hours - 5.0) / 1.5;
      return { color: 0x262038, alpha: Math.max(0, (1 - t) * maxIndoorShade), lampPower: Math.max(0, 1 - t), fireflyPower: 0 };
    }

    if (hours >= 7 && hours < 15.75) {
      return { color: 0x000000, alpha: 0, lampPower: 0, fireflyPower: 0 };
    }
    if (hours >= 15.75 && hours < 18) {
      const t = (hours - 15.75) / 2.25;
      const lamp = hours >= 17.15 ? Math.min(1, (hours - 17.15) / 0.85) : 0;
      const firefly = hours >= 17.45 ? Math.min(0.45, ((hours - 17.45) / 0.55) * 0.45) : 0;
      return {
        color: t < 0.65 ? 0xB85624 : 0x262854,
        alpha: 0.05 + t * 0.34,
        lampPower: lamp,
        fireflyPower: firefly
      };
    }
    if (hours >= 18 && hours < 19.5) {
      const t = (hours - 18) / 1.5;
      return {
        color: 0x0B1530,
        alpha: 0.38 + t * 0.24,
        lampPower: 1.0,
        fireflyPower: Math.min(1, 0.45 + t * 0.55)
      };
    }
    if (hours >= 19.5 || hours < 4.75) {
      return {
        color: 0x081026,
        alpha: 0.62,
        lampPower: 1.0,
        fireflyPower: 1.0
      };
    }
    const t = (hours - 4.75) / 2.25;
    return {
      color: t < 0.5 ? 0x162244 : 0xB8783C,
      alpha: Math.max(0, (1 - t) * 0.56),
      lampPower: Math.max(0, 1 - t * 1.5),
      fireflyPower: Math.max(0, 1 - t * 2.5)
    };
  }

  update(timeOfDay, delta = 16, elapsedMs = 0) {
    this._lastTimeOfDay = timeOfDay ?? this._lastTimeOfDay;
    const cycle = this._evaluateCycle(this._lastTimeOfDay);
    this._nightFactor = cycle.lampPower;

    // ZERO-COST DAYTIME FAST PATH: hide darkness RT, glows & fireflies ONCE, then skip every frame!
    if (cycle.alpha <= 0.01 && cycle.lampPower <= 0.01 && cycle.fireflyPower <= 0.01) {
      if (!this._isDayClean) {
        if (this._rt) {
          this._rt.clear();
          this._rt.setVisible(false);
        }
        if (this._windowGlowGfx) {
          this._windowGlowGfx.clear();
          this._windowGlowGfx.setVisible(false);
        }
        for (const ls of this._lightSources) {
          ls.glow.setVisible(false);
        }
        for (const f of this._fireflies) {
          f.sprite.setVisible(false);
        }
        this._isDayClean = true;
      }
      return;
    }
    this._isDayClean = false;

    const cam = this.scene.cameras.main;
    const zoom = cam.zoom || 1;
    const camW = cam.width || 960;
    const camH = cam.height || 540;
    const viewX = cam.worldView?.x ?? (cam.scrollX || 0);
    const viewY = cam.worldView?.y ?? (cam.scrollY || 0);
    const viewW = cam.worldView?.width ?? (camW / zoom);
    const viewH = cam.worldView?.height ?? (camH / zoom);
    const nowMs = elapsedMs || performance.now();
    const sec = nowMs / 1000;
    const pl = this.scene._player;
    const plX = pl?.sprite ? pl.sprite.x : 0;
    const plY = pl?.sprite ? pl.sprite.y : 0;

    // 1. Half-Resolution Darkness RenderTexture — camera-zoom & ultrawide resize-compensated!
    if (this._rt) {
      if (camW !== this._lastCamW || camH !== this._lastCamH) {
        this._lastCamW = camW;
        this._lastCamH = camH;
        const rtW = Math.max(16, Math.round(camW * this._rtScale));
        const rtH = Math.max(16, Math.round(camH * this._rtScale));
        if (typeof this._rt.resize === 'function') this._rt.resize(rtW, rtH);
        this._lastRtAlpha = -1;
      }
      if (cycle.alpha > 0.01) {
        this._rt.setVisible(true);
        this._rt.setPosition(camW / 2, camH / 2);
        this._rt.setScale((1 / this._rtScale) / zoom);
        const movedCam = Math.abs(viewX - this._lastRtScrollX) >= 1.2 || Math.abs(viewY - this._lastRtScrollY) >= 1.2;
        const movedPl = Math.abs(plX - this._lastRtPlayerX) >= 2.0 || Math.abs(plY - this._lastRtPlayerY) >= 2.0;
        const alphaChanged = Math.abs(cycle.alpha - this._lastRtAlpha) >= 0.015;
        const dtRt = nowMs - this._lastRtUpdateMs;
        const timeDue = dtRt >= 160;

        if (alphaChanged || timeDue || ((movedCam || movedPl) && dtRt >= 32)) {
          this._lastRtUpdateMs = nowMs;
          this._lastRtScrollX = viewX;
          this._lastRtScrollY = viewY;
          this._lastRtPlayerX = plX;
          this._lastRtPlayerY = plY;
          this._lastRtAlpha = cycle.alpha;

          const s = this._rtScale;
          this._rt.clear();
          this._rt.fill(cycle.color, cycle.alpha);

          if (cycle.lampPower > 0.02) {
            for (const ls of this._cutoutLights) {
              const sx = (ls.x - viewX) * zoom;
              const sy = (ls.y - viewY) * zoom;
              const sr = ls.radius * zoom;
              if (sx < -sr || sx > camW + sr || sy < -sr || sy > camH + sr) {
                continue;
              }
              const r = sr * (0.68 + 0.32 * cycle.lampPower);
              this._brush.setDisplaySize(r * 2 * s, r * 2 * s);
              this._brush.setAlpha(Math.min(1, cycle.lampPower * 0.92));
              this._rt.erase(this._brush, sx * s, sy * s);
            }

            if (pl?.sprite) {
              const px = (plX - viewX) * zoom * s;
              const py = (plY - 24 - viewY) * zoom * s;
              this._brush.setDisplaySize(130 * zoom * s, 130 * zoom * s);
              this._brush.setAlpha(0.45 * cycle.lampPower);
              this._rt.erase(this._brush, px, py);
            }
          }
        }
      } else {
        this._rt.setVisible(false);
      }
    }

    // 2. Warm additive halos, fairy bulbs & window panes — throttled cleanly to ~10 Hz (100ms)!
    if (nowMs - this._lastGfxUpdateMs >= 100) {
      this._lastGfxUpdateMs = nowMs;
      if (this._windowGlowGfx) {
        this._windowGlowGfx.clear();
        if (cycle.lampPower > 0.05) {
          this._windowGlowGfx.setVisible(true);
          for (const ls of this._lightSources) {
            const wx = ls.x - viewX;
            const wy = ls.y - viewY;
            const onScreen = wx >= -ls.radius - 32 && wx <= viewW + ls.radius + 32 &&
                             wy >= -ls.radius - 32 && wy <= viewH + ls.radius + 32;
            if (!onScreen) {
              ls.glow.setVisible(false);
              continue;
            }
            const twSpeed = ls.twinkle || 2.5;
            const twDepth = ls.type === 'fairy_bulb' ? 0.22 : 0.05;
            const pulse = (1 - twDepth) + Math.sin(sec * twSpeed + ls.x * 0.07 + ls.y * 0.05) * twDepth;
            ls.glow.setVisible(true);
            ls.glow.setAlpha(ls.intensity * cycle.lampPower * pulse);

            if (ls.dotR > 0) {
              this._windowGlowGfx.fillStyle(ls.color, Math.min(1, 0.88 * cycle.lampPower * pulse));
              this._windowGlowGfx.fillCircle(ls.x, ls.y, ls.dotR);
              this._windowGlowGfx.fillStyle(0xFFFDF0, Math.min(1, 0.72 * cycle.lampPower * pulse));
              this._windowGlowGfx.fillCircle(ls.x, ls.y, Math.max(1.2, ls.dotR * 0.45));
            }
            if (ls.rect) {
              const ts = 32;
              this._windowGlowGfx.fillStyle(ls.color, 0.55 * cycle.lampPower);
              this._windowGlowGfx.fillRect(ls.rect.x * ts, ls.rect.y * ts, ls.rect.w * ts, ls.rect.h * ts);
            }
          }
        } else {
          this._windowGlowGfx.setVisible(false);
          for (const ls of this._lightSources) {
            ls.glow.setVisible(false);
          }
        }
      }
    }

    // 3. Night Fireflies — silky bioluminescent drifting & pulsing (~28 Hz + viewport culling!)
    if (this._fireflies.length > 0 && nowMs - this._lastFireflyUpdateMs >= 35) {
      this._lastFireflyUpdateMs = nowMs;
      if (cycle.fireflyPower <= 0.02) {
        for (const f of this._fireflies) f.sprite.setVisible(false);
      } else {
        for (const f of this._fireflies) {
          const wx = f.baseX - viewX;
          const wy = f.baseY - viewY;
          if (wx < -72 || wx > viewW + 72 || wy < -72 || wy > viewH + 72) {
            f.sprite.setVisible(false);
            continue;
          }
          // Dual-harmonic lazy floating path (rises slightly as glow peaks!)
          const wave = Math.sin(sec * f.blinkSpeed + f.phaseBlink);
          const blink = Math.max(0, wave);
          const flash = blink * blink;
          const nx = f.baseX + Math.sin(sec * f.speedX + f.phaseX) * f.rangeX + Math.cos(sec * f.speedX * 0.5 + f.phaseY) * 6;
          const ny = f.baseY + Math.cos(sec * f.speedY + f.phaseY) * f.rangeY - flash * 5;
          f.sprite.setVisible(true);
          f.sprite.setPosition(nx, ny);
          f.sprite.setScale(f.baseScale * (0.72 + 0.52 * flash));
          f.sprite.setAlpha(cycle.fireflyPower * (0.16 + 0.84 * flash));
        }
      }
    }
  }

  isNight() {
    return this._nightFactor >= 0.5;
  }

  destroy() {
    this._clearMapLights();
    if (this._rt) this._rt.destroy();
    if (this._brush) this._brush.destroy();
    if (this._windowGlowGfx) this._windowGlowGfx.destroy();
  }
}

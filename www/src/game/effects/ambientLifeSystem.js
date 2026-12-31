/**
 * ambientLifeSystem.js — Living World Ambient Critters (v12.9)
 *
 * Adds cozy, mobile-optimized (60 FPS, zero physics colliders) ambient life to exterior maps:
 *  - Kampung Cats (Kucing Oren & Calico): stroll along safe sidewalks/plazas, pause briefly
 *    to sit/nap, flick/blink naturally, and react with a tiny floating heart when the player passes nearby.
 *  - Colorful Butterflies (4 variants, 3-frame wing flap): flutter organically between flowers,
 *    bushes, and blooming trees during daytime (06:00–17:45), perch gently on blossoms, and
 *    startle playfully if the player walks right up to them.
 */

const TOWN_HUB_CAT_ROUTES = [
  // Oren 1: Main Commercial Boulevard (Sekolah -> Warung -> Klinik -> Mini Mart -> Kosmetik)
  {
    key: 'critter_cat_oren',
    speed: 30,
    points: [
      [10.5, 11.4], [15.5, 11.6], [19.8, 12.2], [24.2, 11.5],
      [29.5, 11.4], [34.8, 11.4], [39.2, 11.6], [31.5, 12.6], [18.5, 12.8]
    ]
  },
  // Calico 1: Home / Masjid / Pos Kamling neighborhood lane
  {
    key: 'critter_cat_calico',
    speed: 27,
    points: [
      [5.5, 25.8], [9.5, 25.9], [14.8, 26.0], [18.8, 25.8],
      [19.5, 21.0], [14.0, 17.8], [8.5, 17.6], [4.5, 21.5]
    ]
  },
  // Oren 2: Alun-Alun North PKL Promenade & Riverside Plaza
  {
    key: 'critter_cat_oren',
    speed: 28,
    points: [
      [23.5, 17.3], [27.5, 17.4], [31.5, 17.4], [36.5, 17.3],
      [38.8, 21.5], [36.2, 26.2], [31.5, 26.4], [24.0, 26.4], [21.5, 21.5]
    ]
  },
  // Calico 2: Southern Street (Gym -> Pixel Arena Game Center -> residential strip)
  {
    key: 'critter_cat_calico',
    speed: 29,
    points: [
      [35.0, 37.3], [40.5, 37.4], [45.5, 37.2], [50.8, 37.4],
      [55.5, 37.3], [48.0, 38.2], [38.0, 38.1]
    ]
  }
];

const KOTA_PUSAT_CAT_ROUTES = [
  // Oren: Lakeside UMKM Promenade & Taman Danau Harmoni Curved Stone Trail!
  {
    key: 'critter_cat_oren',
    speed: 26,
    points: [
      [10.2, 39.8], [16.5, 39.8], [23.8, 39.8], [24.4, 46.5],
      [23.8, 53.5], [22.4, 56.2], [14.5, 56.3], [7.2, 56.0], [23.8, 52.5], [23.8, 41.0]
    ]
  },
  // Calico: Central Taman Air Mancur Plaza & Back-Alley between Kos/Apartemen
  {
    key: 'critter_cat_calico',
    speed: 28,
    points: [
      [44.5, 43.8], [51.5, 43.8], [51.5, 50.2], [44.5, 50.2]
    ]
  },
  // Oren 2: North Citampi Elevated Ruko Kuliner Terrace & Cozy Back-Alley!
  {
    key: 'critter_cat_oren',
    speed: 29,
    points: [
      [29.5, 18.6], [36.5, 18.6], [44.0, 18.6], [51.0, 18.6],
      [51.5, 12.2], [40.0, 12.2], [29.0, 12.2]
    ]
  }
];

const DISTRIK_KAMPUS_CAT_ROUTES = [
  // Campus Oren: Academic Plaza & Perpustakaan <-> Tugu Universitas Barox
  {
    key: 'critter_cat_oren',
    speed: 27,
    points: [
      [14.5, 24.0], [26.0, 24.0], [38.5, 24.2], [44.0, 25.0],
      [44.0, 31.2], [32.0, 32.0], [20.5, 31.8], [12.0, 29.0]
    ]
  },
  // Campus Calico: Student Center <-> North Riverside Cobblestone Promenade & Gazebo!
  {
    key: 'critter_cat_calico',
    speed: 26,
    points: [
      [56.5, 24.0], [68.5, 24.0], [82.0, 24.0], [84.0, 31.0],
      [71.0, 34.8], [58.0, 34.8], [52.0, 31.5]
    ]
  }
];

// v18.2 Sidewalk Passersby: 12 AI-upgraded citizens with TRUE 4-direction side/back/front walk sprites!
const PASSERBY_CITIZEN_POOL = [
  'npc_warga_pemuda_trendy',
  'npc_warga_hijab_pastel',
  'npc_warga_cewek_sporty',
  'npc_warga_pekerja',
  'npc_warga_mahasiswi',
  'npc_warga_wanita_karier',
  'npc_warga_musisi_indie',
  'npc_warga_ibu_belanja',
  'npc_warga_bapak_belanja',
  'npc_warga_ojol',
  'npc_warga_remaja_gamer',
  'npc_warga_nenek'
];

const TOWN_HUB_PASSERBY_ROUTES = [
  // Main commercial boulevard sidewalk (west road edge -> past School/Warung/Klinik/MiniMart/Kosmetik -> east edge)
  { points: [[1.0, 11.8], [14.0, 11.8], [31.5, 11.8], [46.0, 11.8], [58.8, 12.6]] },
  // Reverse commercial boulevard lower sidewalk
  { points: [[58.8, 14.2], [43.0, 14.2], [26.0, 14.2], [11.0, 14.2], [1.0, 14.2]] },
  // Alun-Alun north promenade -> east side -> south lane
  { points: [[19.5, 17.2], [30.0, 17.2], [39.5, 17.2], [40.2, 26.2], [58.8, 37.2]] },
  // South neighborhood street (from behind Masjid/Home past Gym & Pixel Arena to east edge)
  { points: [[1.4, 26.2], [16.5, 26.2], [21.0, 26.2], [34.5, 37.4], [58.8, 37.4]] }
];

const KOTA_PUSAT_PASSERBY_ROUTES = [
  // North Elevated Ruko Kuliner Terrace (alley west -> past Kopi/Bakery/Ramen/Resto -> alley east)
  { points: [[28.2, 12.4], [28.2, 19.2], [40.0, 19.2], [51.6, 19.2], [51.6, 12.4]] },
  // Main Avenue South Sidewalk (west edge -> past Halte Bus -> Bank Kota -> Bioskop/Hotel -> east edge)
  { points: [[1.2, 30.8], [18.0, 30.8], [42.0, 30.8], [68.0, 30.8], [94.6, 30.8]] },
  // Main Avenue Reverse Sidewalk (east -> west)
  { points: [[94.6, 31.8], [74.0, 31.8], [48.0, 31.8], [22.0, 31.8], [1.2, 31.8]] },
  // Lakeside UMKM Promenade & Taman Danau East Trail (entering park gate -> around lake -> south lane)
  { points: [[4.4, 39.6], [15.5, 39.6], [24.2, 39.6], [24.2, 55.6], [11.5, 55.8], [4.4, 55.6]] },
  // South Residential Boulevard (Rumah Kos -> Taman Air Mancur -> Apartemen -> Hotel -> east edge)
  { points: [[31.5, 52.8], [48.0, 52.8], [64.0, 52.8], [80.0, 52.8], [94.6, 52.8]] },
  // Central Commercial Plaza Sidewalk (past Bank Kota -> south toward Taman Air Mancur -> west)
  { points: [[61.8, 38.4], [48.0, 38.4], [34.5, 38.4], [34.5, 52.6], [58.0, 52.6]] }
];

const DISTRIK_KAMPUS_PASSERBY_ROUTES = [
  // 1. South Campus Front Sidewalk (past Halte Bus & Main Gate "UNIVERSITAS BAROX")
  { points: [[2.0, 62.5], [20.5, 62.5], [48.0, 62.5], [72.0, 62.5], [94.0, 62.5]] },
  // 2. Main Gate -> Grand Herringbone Boulevard -> Main Bridge -> Tugu Plaza -> Rektorat!
  { points: [[20.5, 62.6], [47.2, 62.6], [47.2, 52.0], [47.2, 41.0], [47.2, 32.0], [43.5, 28.0], [48.0, 23.6]] },
  // 3. North Riverside Cobblestone Promenade (West Bridge -> Gazebos -> Main Bridge -> East Bridge)
  { points: [[6.0, 35.4], [20.5, 35.4], [38.0, 35.4], [48.0, 35.4], [66.0, 35.4], [75.5, 35.4], [90.0, 35.4]] },
  // 4. South Riverside Promenade overlooking Swans & Ducks!
  { points: [[90.0, 43.2], [75.5, 43.2], [58.0, 43.2], [48.0, 43.2], [30.0, 43.2], [20.5, 43.2], [6.0, 43.2]] },
  // 5. Grand Academic Plaza (Fakultas Sains <-> Perpustakaan <-> Student Center <-> Auditorium)
  { points: [[10.5, 23.8], [27.5, 23.8], [43.5, 24.4], [52.5, 24.4], [68.5, 23.8], [85.5, 23.8]] },
  // 6. East Parking Walkway -> East Bridge -> Student Center
  { points: [[86.0, 50.6], [75.5, 50.6], [75.5, 43.0], [75.5, 35.0], [68.5, 24.2]] }
];

export class AmbientLifeSystem {
  constructor(scene) {
    this.scene = scene;
    this._cats = [];
    this._butterflies = [];
    this._hearts = [];
    this._waterGlints = [];
    this._lakeZones = [];
    this._lakeRipples = [];
    this._lakeRippleGfx = null;
    this._nextRippleCooldownMs = 600;
    this._riverZones = [];
    this._riverRipples = [];
    this._riverRippleGfx = null;
    this._riverGlints = [];
    this._waterfowl = [];
    this._nextRiverRippleMs = 450;
    this._passersby = [];
    this._iceCreamVendor = null;
    this._isExterior = false;
    this._lastUpdateMs = 0;
  }

  configureForMap(layout) {
    this._clear();
    if (!layout || layout.type === 'interior') {
      this._isExterior = false;
      return;
    }

    this._isExterior = true;
    const ts = layout.world?.tileSize || 32;
    this._spawnCats(layout, ts);
    this._spawnButterflies(layout, ts);
    this._spawnLakeGlints(layout, ts);
    this._spawnRiverLife(layout, ts);
    this._spawnIceCreamVendor(layout, ts);
    this._spawnPassersby(layout, ts);
    this._spawnTraffic(layout, ts);
  }

  _spawnTraffic(layout, ts) {
    this._traffic = [];
    const lanesByMap = {
      town_hub: [
        { y: 13.7, dir: 1, speed: 58, asset: 'prop_mobil_putih', startX: 8 },
        { y: 12.9, dir: -1, speed: 62, asset: 'prop_mobil_sedan_merah', startX: 46 }
      ],
      kota_pusat: [
        { y: 25.4, dir: 1, speed: 66, asset: 'prop_mobil_putih', startX: 12 },
        { y: 26.5, dir: -1, speed: 70, asset: 'prop_mobil_suv_biru', startX: 78 },
        { y: 54.6, dir: 1, speed: 56, asset: 'prop_mobil_sedan_merah', startX: 52 }
      ]
    };
    const lanes = lanesByMap[layout.id] || [];
    const mapW = (layout.world?.widthTiles || 60) * ts;
    for (const lane of lanes) {
      if (!this.scene.textures.exists(lane.asset)) continue;
      const sp = this.scene.add.image(lane.startX * ts, lane.y * ts, lane.asset);
      sp.setOrigin(0.5, 0.85);
      sp.setFlipX(lane.dir < 0);
      sp.setScale(0.92);
      sp.setAlpha(0.94);
      sp.setDepth(lane.y * ts + 4);
      this._traffic.push({ sprite: sp, dir: lane.dir, speed: lane.speed, minX: -90, maxX: mapW + 90 });
    }
  }

  _updateTraffic(dtSec, scrollX, scrollY, camW, camH) {
    if (!this._traffic || this._traffic.length === 0) return;
    for (const car of this._traffic) {
      car.sprite.x += car.dir * car.speed * dtSec;
      if (car.dir > 0 && car.sprite.x > car.maxX) car.sprite.x = car.minX;
      if (car.dir < 0 && car.sprite.x < car.minX) car.sprite.x = car.maxX;
      const onScreen = car.sprite.x >= scrollX - 110 && car.sprite.x <= scrollX + camW + 110 &&
        car.sprite.y >= scrollY - 80 && car.sprite.y <= scrollY + camH + 80;
      car.sprite.setVisible(onScreen);
    }
  }

  _spawnCats(layout, ts) {
    const routes = layout.id === 'kota_pusat'
      ? KOTA_PUSAT_CAT_ROUTES
      : (layout.id === 'distrik_kampus'
        ? DISTRIK_KAMPUS_CAT_ROUTES
        : (layout.id === 'town_hub' ? TOWN_HUB_CAT_ROUTES : []));

    for (let i = 0; i < routes.length; i++) {
      const cfg = routes[i];
      if (!this.scene.textures.exists(cfg.key)) continue;

      const pts = cfg.points.map(([tx, ty]) => ({ x: tx * ts, y: ty * ts }));
      const startIdx = i % pts.length;
      const start = pts[startIdx];
      const nextIdx = (startIdx + 1) % pts.length;

      // Grounding shadow
      const shadow = this.scene.add.ellipse(start.x, start.y - 1, 20, 7, 0x1A1410, 0.34);
      shadow.setDepth(start.y - 2);

      const sprite = this.scene.add.sprite(start.x, start.y, cfg.key, 0);
      sprite.setOrigin(0.5, 1.0);
      sprite.setDepth(start.y);

      const startsSitting = i % 2 === 1;
      this._cats.push({
        sprite,
        shadow,
        key: cfg.key,
        points: pts,
        targetIdx: nextIdx,
        dir: 1,
        speed: cfg.speed + (Math.random() - 0.5) * 4,
        state: startsSitting ? 'sit' : 'walk',
        stateTimer: startsSitting ? (1800 + Math.random() * 2500) : (4500 + Math.random() * 4500),
        animTimer: Math.random() * 400,
        animStep: 0,
        heartCooldown: 0,
        facingRight: true
      });
    }
  }

  _spawnButterflies(layout, ts) {
    if (!this.scene.textures.exists('critter_butterflies')) return;

    // Collect natural flower, bush & tree perches directly from the active map layout
    const perches = [];
    for (const p of layout.props || []) {
      const aid = p.assetId || '';
      if (aid === 'prop_pot_bunga' || aid === 'prop_bunga_taman' || aid === 'prop_flowerpot' || aid === 'prop_taman_bunga_batu' || aid === 'prop_teratai_danau') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts + 10, kind: 'flower' });
      } else if (aid === 'prop_tree_bunga' || aid === 'prop_pohon_tabebuya') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts - 28, kind: 'blossom_tree' });
      } else if (aid === 'prop_tree_large' || aid === 'prop_tree_small' || aid === 'prop_pohon_rindang_danau') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts - 34, kind: 'tree' });
      } else if (aid === 'prop_rumput_semak' || aid === 'prop_semak_lampu' || aid === 'prop_batu_alang_danau') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts + 12, kind: 'bush' });
      }
    }
    if (perches.length === 0) return;

    const count = layout.id === 'distrik_kampus' ? 14 : 12;
    for (let i = 0; i < count; i++) {
      // Pick flowers/blossom trees preferentially, with natural variety across map
      const startPerch = perches[(i * 7 + Math.floor(Math.random() * 5)) % perches.length];
      const targetPerch = this._pickNearbyPerch(perches, startPerch);
      const variant = i % 4; // 0: Golden Monarch, 1: Sky Blue, 2: Sakura Pink, 3: Cream-Lemon
      const baseFrame = variant * 3; // 3 frames per variant: 0=open, 1=mid, 2=closed

      const x = startPerch.x + (Math.random() - 0.5) * 18;
      const y = startPerch.y + (Math.random() - 0.5) * 14;

      const shadow = this.scene.add.ellipse(x, y + 18, 7, 3, 0x1A1814, 0.22);
      shadow.setDepth(Math.max(10, y - 5));

      const sprite = this.scene.add.sprite(x, y, 'critter_butterflies', baseFrame);
      sprite.setOrigin(0.5, 0.5);
      sprite.setDepth(2550); // Gracefully floats above flowers, trees & heads, below night overlay

      const startPerched = i % 3 === 0;
      this._butterflies.push({
        sprite,
        shadow,
        perches,
        baseFrame,
        x,
        y,
        tx: targetPerch.x + (Math.random() - 0.5) * 14,
        ty: targetPerch.y + (Math.random() - 0.5) * 12,
        speed: 24 + Math.random() * 14,
        state: startPerched ? 'perch' : 'fly',
        stateTimer: startPerched ? (2200 + Math.random() * 3500) : 0,
        phase: Math.random() * Math.PI * 2,
        flapTimer: Math.random() * 120,
        flapStep: 0
      });
    }
  }

  _pickNearbyPerch(perches, from) {
    // Prefer perches 90..360px away so butterflies dance naturally across nearby blooms & trees
    const nearby = [];
    for (const p of perches) {
      const d = Math.hypot(p.x - from.x, p.y - from.y);
      if (d >= 70 && d <= 360) nearby.push(p);
    }
    if (nearby.length > 0) {
      return nearby[Math.floor(Math.random() * nearby.length)];
    }
    return perches[Math.floor(Math.random() * perches.length)];
  }

  _spawnTinyHeart(x, y) {
    const txt = this.scene.add.text(x, y - 24, '♥', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#FF7EA5',
      stroke: '#3A1822',
      strokeThickness: 2
    }).setOrigin(0.5).setDepth(2600);

    this._hearts.push({
      obj: txt,
      life: 1100,
      maxLife: 1100,
      vy: -16
    });
  }

  _spawnLakeGlints(layout, ts) {
    const zones = layout.lakeZones || [];
    this._lakeZones = [];
    this._lakeRipples = [];
    if (zones.length > 0) {
      this._lakeRippleGfx = this.scene.add.graphics();
      this._lakeRippleGfx.setDepth(-142);
      this._nextRippleCooldownMs = 350;
    }

    for (const z of zones) {
      const cx = z.cx * ts;
      const cy = z.cy * ts;
      const rx = z.rx * ts * 0.72;
      const ry = z.ry * ts * 0.68;
      this._lakeZones.push({ cx, cy, rx, ry });

      // Seed 2 gentle starting ripples so lake immediately feels alive on entry
      for (let r = 0; r < 2; r++) {
        this._spawnSingleLakeRipple({ cx, cy, rx, ry }, r * 0.45);
      }

      for (let i = 0; i < 18; i++) {
        const ang = (i * 2.39996); // golden angle distribution across lake surface
        const rad = Math.sqrt((i + 0.5) / 18);
        const gx = cx + Math.cos(ang) * rx * rad;
        const gy = cy + Math.sin(ang) * ry * rad;
        const w = 6 + (i % 3) * 4;
        const rect = this.scene.add.rectangle(gx, gy, w, 2, 0xE6F9FF, 0.55);
        rect.setDepth(-140);
        this._waterGlints.push({
          obj: rect,
          baseX: gx,
          baseY: gy,
          phase: i * 1.13,
          speed: 1.4 + (i % 4) * 0.35
        });
      }
    }
  }

  _spawnSingleLakeRipple(zone, initialAgeRatio = 0) {
    if (!zone) return;
    // Pick a natural organic spot strictly inside the inner water ellipse (avoiding shoreline & pier!)
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 0.82;
    const x = zone.cx + Math.cos(ang) * zone.rx * rad;
    const y = zone.cy + Math.sin(ang) * zone.ry * rad;
    const maxLife = 1650 + Math.random() * 1250; // 1.65s – 2.9s graceful expansion
    this._lakeRipples.push({
      x,
      y,
      age: initialAgeRatio * maxLife,
      maxLife,
      maxRx: 14 + Math.random() * 15,
      hasInnerRing: Math.random() < 0.72,
      hasSplashDrop: Math.random() < 0.38
    });
  }

  _updateLakeRipples(dt, isNight, scrollX, scrollY, camW, camH) {
    if (!this._lakeRippleGfx || this._lakeZones.length === 0) return;

    // Spawn occasional random water ripples across the lake!
    this._nextRippleCooldownMs -= dt;
    if (this._nextRippleCooldownMs <= 0 && this._lakeRipples.length < 7) {
      const z = this._lakeZones[Math.floor(Math.random() * this._lakeZones.length)];
      this._spawnSingleLakeRipple(z, 0);
      this._nextRippleCooldownMs = 650 + Math.random() * 1150;
    }

    const gfx = this._lakeRippleGfx;
    gfx.clear();

    let drawn = 0;
    for (let i = this._lakeRipples.length - 1; i >= 0; i--) {
      const rp = this._lakeRipples[i];
      rp.age += dt;
      if (rp.age >= rp.maxLife) {
        this._lakeRipples.splice(i, 1);
        continue;
      }

      const onScreen = rp.x >= scrollX - 48 && rp.x <= scrollX + camW + 48 &&
        rp.y >= scrollY - 48 && rp.y <= scrollY + camH + 48;
      if (!onScreen) continue;

      const t = rp.age / rp.maxLife; // 0 -> 1
      const easeOut = 1 - Math.pow(1 - t, 1.8);
      // Smooth fade-in (0..0.15) then graceful fade-out (0.15..1.0)
      const alphaEnv = t < 0.15 ? (t / 0.15) : Math.max(0, 1 - (t - 0.15) / 0.85);
      const baseAlpha = (isNight ? 0.32 : 0.62) * alphaEnv;
      if (baseAlpha <= 0.02) continue;

      // Primary expanding concentric water ring (pixel-crisp 1.5px aqua-white ellipse)
      const rx1 = 3 + easeOut * rp.maxRx;
      const ry1 = rx1 * 0.48;
      const ringCol = isNight ? 0xA8DCFF : 0xEBFAFF;
      gfx.lineStyle(1.5, ringCol, baseAlpha);
      gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y), Math.round(rx1 * 2), Math.round(ry1 * 2));

      // Subtle darker water trough shadow just outside the crest for authentic Stardew water depth!
      gfx.lineStyle(1, 0x22689B, baseAlpha * 0.36);
      gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y + 1), Math.round((rx1 + 1.5) * 2), Math.round((ry1 + 0.8) * 2));

      // Delayed secondary trailing inner concentric ripple ring!
      if (rp.hasInnerRing && t > 0.22) {
        const t2 = Math.min(1, (t - 0.22) / 0.78);
        const rx2 = 2 + (1 - Math.pow(1 - t2, 1.7)) * (rp.maxRx * 0.66);
        const ry2 = rx2 * 0.48;
        const a2 = (1 - t2) * (isNight ? 0.26 : 0.50);
        if (a2 > 0.02) {
          gfx.lineStyle(1, 0xFFFFFF, a2);
          gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y), Math.round(rx2 * 2), Math.round(ry2 * 2));
        }
      }

      // Tiny sparkling splash droplet at center during the initial 25% of ripple birth!
      if (rp.hasSplashDrop && t < 0.26) {
        const spAlpha = (1 - t / 0.26) * (isNight ? 0.45 : 0.85);
        const lift = Math.sin((t / 0.26) * Math.PI) * 4;
        gfx.fillStyle(0xFFFFFF, spAlpha);
        gfx.fillRect(Math.round(rp.x - 1), Math.round(rp.y - 1 - lift), 2, 2);
      }
      drawn++;
    }
    gfx.setVisible(drawn > 0);
  }

  /**
   * v20.0 Horizontal Rocky Campus River Life ("Sungai Berbatu Universitas Barox"):
   *  - Gentle horizontal drifting water shimmer glints
   *  - Natural concentric random river ripples (skipping directly under solid bridge decks)
   *  - Animated White Swans (`critter_angsa`) & Mallard Ducks (`critter_itik`) that glide
   *    back and forth along the river, pass cleanly UNDER the 3 bridges (depth -135 < -120),
   *    occasionally pause & bob calmly at one spot emitting soft rings, then continue swimming!
   */
  _spawnRiverLife(layout, ts) {
    const zones = layout.riverZones || [];
    this._riverZones = [];
    this._riverRipples = [];
    this._riverGlints = [];
    this._waterfowl = [];
    if (zones.length === 0) return;

    this._riverRippleGfx = this.scene.add.graphics();
    this._riverRippleGfx.setDepth(-142);
    this._nextRiverRippleMs = 300;

    for (const z of zones) {
      const rz = {
        x0: z.x0 * ts,
        x1: z.x1 * ts,
        y0: z.y0 * ts,
        y1: z.y1 * ts,
        bridges: (z.bridges || []).map(bx => bx * ts)
      };
      this._riverZones.push(rz);

      // 1. Seed subtle horizontal flowing water glints
      const glintCount = 34;
      const spanX = rz.x1 - rz.x0;
      const spanY = rz.y1 - rz.y0;
      for (let i = 0; i < glintCount; i++) {
        const gx = rz.x0 + ((i + 0.5) / glintCount) * spanX + (Math.random() - 0.5) * 28;
        const gy = rz.y0 + 12 + ((i * 37) % Math.max(20, Math.floor(spanY - 24)));
        const gw = 8 + (i % 3) * 5;
        const rect = this.scene.add.rectangle(gx, gy, gw, 2, 0xE6FAFF, 0.45);
        rect.setDepth(-145);
        this._riverGlints.push({
          obj: rect,
          rz,
          x: gx,
          y: gy,
          driftSpeed: 10 + (i % 4) * 3.5,
          phase: i * 1.17
        });
      }

      // 2. Seed initial gentle natural river ripples
      for (let r = 0; r < 5; r++) {
        this._spawnSingleRiverRipple(rz, null, null, r * 0.2);
      }

      // 3. Spawn Elegant White Swans (`critter_angsa`) & Cute Mallard Ducks (`critter_itik`)!
      const swanCount = z.swans ?? 4;
      const duckCount = z.ducks ?? 5;
      const spawnBird = (species, key, idx, total) => {
        if (!this.scene.textures.exists(key)) return;
        const frac = (idx + 0.5) / Math.max(1, total);
        let bx = rz.x0 + 48 + frac * (spanX - 96);
        // Avoid spawning directly hidden underneath a bridge
        for (const brX of rz.bridges) {
          if (Math.abs(bx - brX) < 110) bx += 135;
        }
        bx = Math.max(rz.x0 + 36, Math.min(rz.x1 - 36, bx));
        const by = rz.y0 + 22 + ((idx * 29 + (species === 'swan' ? 11 : 47)) % Math.max(20, Math.floor(spanY - 40)));

        const sp = this.scene.add.sprite(bx, by, key, 0);
        sp.setOrigin(0.5, 0.72);
        sp.setDepth(-135); // Above ripples (-142) & BELOW bridges (-120) so they glide right under bridges!

        const dirRight = (idx % 2) === 0;
        const startRest = (idx % 3) === 1;
        const targetX = this._pickRiverWaypointX(rz, bx, dirRight);
        const targetY = rz.y0 + 20 + Math.random() * Math.max(18, spanY - 40);

        this._waterfowl.push({
          species,
          sprite: sp,
          rz,
          x: bx,
          y: by,
          tx: targetX,
          ty: targetY,
          speed: species === 'swan' ? (18 + Math.random() * 6) : (22 + Math.random() * 8),
          facingRight: dirRight,
          state: startRest ? 'rest' : 'swim',
          stateTimer: startRest ? (2800 + Math.random() * 3500) : (4800 + Math.random() * 5200),
          animTimer: Math.random() * 350,
          animStep: 0,
          rippleTimer: 550 + Math.random() * 800,
          bobPhase: Math.random() * Math.PI * 2
        });
      };

      for (let i = 0; i < swanCount; i++) spawnBird('swan', 'critter_angsa', i, swanCount);
      for (let i = 0; i < duckCount; i++) spawnBird('duck', 'critter_itik', i, duckCount);
    }
  }

  _pickRiverWaypointX(rz, curX, preferRight) {
    const travel = 190 + Math.random() * 440;
    let nextX = preferRight ? curX + travel : curX - travel;
    if (nextX > rz.x1 - 48) nextX = Math.max(rz.x0 + 48, curX - travel);
    if (nextX < rz.x0 + 48) nextX = Math.min(rz.x1 - 48, curX + travel);
    // Avoid picking a resting destination hidden strictly underneath a bridge!
    for (const brX of rz.bridges) {
      if (Math.abs(nextX - brX) < 105) {
        nextX = nextX < brX ? Math.max(rz.x0 + 48, brX - 120) : Math.min(rz.x1 - 48, brX + 120);
      }
    }
    return nextX;
  }

  _spawnSingleRiverRipple(rz, forceX = null, forceY = null, initialAgeRatio = 0, wakeSmall = false) {
    if (!rz) return;
    let x = forceX;
    let y = forceY;
    if (x == null || y == null) {
      for (let tries = 0; tries < 6; tries++) {
        x = rz.x0 + 24 + Math.random() * Math.max(32, rz.x1 - rz.x0 - 48);
        y = rz.y0 + 10 + Math.random() * Math.max(16, rz.y1 - rz.y0 - 20);
        const underBridge = rz.bridges.some(bx => Math.abs(x - bx) < 92);
        if (!underBridge) break;
      }
    }
    const maxLife = wakeSmall ? (1350 + Math.random() * 650) : (1700 + Math.random() * 1300);
    this._riverRipples.push({
      x,
      y,
      age: initialAgeRatio * maxLife,
      maxLife,
      maxRx: wakeSmall ? (12 + Math.random() * 8) : (15 + Math.random() * 14),
      driftX: 4.5, // Slight natural downstream drift!
      hasInnerRing: !wakeSmall && Math.random() < 0.7,
      hasSplashDrop: !wakeSmall && Math.random() < 0.32
    });
  }

  _updateRiverLife(dt, dtSec, elapsedMs, isNight, scrollX, scrollY, camW, camH) {
    if (this._riverZones.length === 0) return;
    const sec = (elapsedMs || performance.now()) * 0.001;

    // 1. Update drifting river flow shimmer glints (gentle west -> east current)
    for (const g of this._riverGlints) {
      g.x += g.driftSpeed * dtSec;
      if (g.x > g.rz.x1 - 12) g.x = g.rz.x0 + 12;
      const underBridge = g.rz.bridges.some(bx => Math.abs(g.x - bx) < 88);
      const onScreen = !underBridge &&
        g.x >= scrollX - 32 && g.x <= scrollX + camW + 32 &&
        g.y >= scrollY - 32 && g.y <= scrollY + camH + 32;
      g.obj.setVisible(onScreen);
      if (onScreen) {
        const pulse = 0.45 + 0.55 * Math.sin(sec * 1.9 + g.phase);
        g.obj.setPosition(g.x, g.y + Math.sin(sec * 1.3 + g.phase) * 1.2);
        g.obj.setAlpha((isNight ? 0.16 : 0.44) * pulse);
      }
    }

    // 2. Update Swimming White Swans & Mallard Ducks (glide, pause calmly at one spot, resume!)
    for (const b of this._waterfowl) {
      b.stateTimer -= dt;
      b.rippleTimer -= dt;

      if (b.state === 'swim') {
        const dx = b.tx - b.x;
        const dy = b.ty - b.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 6 || b.stateTimer <= 0) {
          // Pause peacefully at a scenic spot (never directly under a bridge!)
          const underBridge = b.rz.bridges.some(bx => Math.abs(b.x - bx) < 105);
          if (!underBridge && Math.random() < 0.78) {
            b.state = 'rest';
            b.stateTimer = 3200 + Math.random() * 4300; // 3.2s - 7.5s serene floating pause!
            b.animTimer = 0;
            b.sprite.setFrame(2); // calm resting float frame
          } else {
            // Continue gliding to a new waypoint
            const goRight = Math.random() < 0.65 ? b.facingRight : !b.facingRight;
            b.tx = this._pickRiverWaypointX(b.rz, b.x, goRight);
            b.ty = b.rz.y0 + 20 + Math.random() * Math.max(18, b.rz.y1 - b.rz.y0 - 40);
            b.stateTimer = 5000 + Math.random() * 5500;
          }
        } else {
          const step = b.speed * dtSec;
          b.x += (dx / dist) * step;
          b.y += (dy / dist) * step;
          if (Math.abs(dx) > 1.2) {
            b.facingRight = dx > 0;
            b.sprite.setFlipX(!b.facingRight);
          }

          // Smooth gentle 2-frame swimming paddle (frames 0 <-> 1)
          b.animTimer += dt;
          if (b.animTimer >= 310) {
            b.animTimer = 0;
            b.animStep = (b.animStep + 1) % 2;
            b.sprite.setFrame(b.animStep);
          }

          // Gentle trailing wake ripple behind swimming bird
          if (b.rippleTimer <= 0 && this._riverRipples.length < 18) {
            const wakeX = b.x + (b.facingRight ? -10 : 10);
            this._spawnSingleRiverRipple(b.rz, wakeX, b.y + 4, 0, true);
            b.rippleTimer = 680 + Math.random() * 520;
          }
        }
      } else {
        // Serene floating rest in place — gently alternates calm float (frame 2) & graceful neck dip/quack (frame 3)
        b.animTimer += dt;
        if (b.animTimer >= 1250) {
          b.animTimer = 0;
          b.animStep = (b.animStep + 1) % 3;
          b.sprite.setFrame(b.animStep === 1 ? 3 : 2);
        }
        // Soft water ring around resting swan/duck
        if (b.rippleTimer <= 0 && this._riverRipples.length < 18) {
          this._spawnSingleRiverRipple(b.rz, b.x, b.y + 5, 0, true);
          b.rippleTimer = 1550 + Math.random() * 1100;
        }
        if (b.stateTimer <= 0) {
          const goRight = Math.random() < 0.55 ? b.facingRight : !b.facingRight;
          b.tx = this._pickRiverWaypointX(b.rz, b.x, goRight);
          b.ty = b.rz.y0 + 20 + Math.random() * Math.max(18, b.rz.y1 - b.rz.y0 - 40);
          b.state = 'swim';
          b.stateTimer = 5200 + Math.random() * 5400;
          b.animTimer = 0;
          b.sprite.setFrame(0);
        }
      }

      const bobY = Math.sin(sec * 2.4 + b.bobPhase) * 1.4;
      const drawX = b.x;
      const drawY = b.y + bobY;
      const onScreen = drawX >= scrollX - 64 && drawX <= scrollX + camW + 64 &&
        drawY >= scrollY - 64 && drawY <= scrollY + camH + 64;
      b.sprite.setVisible(onScreen);
      if (onScreen) {
        b.sprite.setPosition(drawX, drawY);
      }
    }

    // 3. Spawn & render natural random concentric river ripples!
    this._nextRiverRippleMs -= dt;
    if (this._nextRiverRippleMs <= 0 && this._riverRipples.length < 16) {
      const rz = this._riverZones[Math.floor(Math.random() * this._riverZones.length)];
      this._spawnSingleRiverRipple(rz, null, null, 0, false);
      this._nextRiverRippleMs = 420 + Math.random() * 780;
    }

    const gfx = this._riverRippleGfx;
    if (!gfx) return;
    gfx.clear();
    let drawn = 0;
    for (let i = this._riverRipples.length - 1; i >= 0; i--) {
      const rp = this._riverRipples[i];
      rp.age += dt;
      rp.x += (rp.driftX || 0) * dtSec;
      if (rp.age >= rp.maxLife) {
        this._riverRipples.splice(i, 1);
        continue;
      }
      const onScreen = rp.x >= scrollX - 48 && rp.x <= scrollX + camW + 48 &&
        rp.y >= scrollY - 48 && rp.y <= scrollY + camH + 48;
      if (!onScreen) continue;

      const t = rp.age / rp.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 1.8);
      const alphaEnv = t < 0.14 ? (t / 0.14) : Math.max(0, 1 - (t - 0.14) / 0.86);
      const baseAlpha = (isNight ? 0.30 : 0.62) * alphaEnv;
      if (baseAlpha <= 0.02) continue;

      const rx1 = 3 + easeOut * rp.maxRx;
      const ry1 = rx1 * 0.44;
      gfx.lineStyle(1.5, isNight ? 0xA8DCFF : 0xEEFBFF, baseAlpha);
      gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y), Math.round(rx1 * 2), Math.round(ry1 * 2));

      gfx.lineStyle(1, 0x1E6A96, baseAlpha * 0.35);
      gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y + 1), Math.round((rx1 + 1.5) * 2), Math.round((ry1 + 0.8) * 2));

      if (rp.hasInnerRing && t > 0.22) {
        const t2 = Math.min(1, (t - 0.22) / 0.78);
        const rx2 = 2 + (1 - Math.pow(1 - t2, 1.7)) * (rp.maxRx * 0.64);
        const ry2 = rx2 * 0.44;
        const a2 = (1 - t2) * (isNight ? 0.24 : 0.48);
        if (a2 > 0.02) {
          gfx.lineStyle(1, 0xFFFFFF, a2);
          gfx.strokeEllipse(Math.round(rp.x), Math.round(rp.y), Math.round(rx2 * 2), Math.round(ry2 * 2));
        }
      }
      if (rp.hasSplashDrop && t < 0.24) {
        const spAlpha = (1 - t / 0.24) * (isNight ? 0.42 : 0.82);
        const lift = Math.sin((t / 0.24) * Math.PI) * 3.5;
        gfx.fillStyle(0xFFFFFF, spAlpha);
        gfx.fillRect(Math.round(rp.x - 1), Math.round(rp.y - 1 - lift), 2, 2);
      }
      drawn++;
    }
    gfx.setVisible(drawn > 0);
  }

  _spawnIceCreamVendor(layout, ts) {
    const ptsRaw = layout.iceCreamVendorPath;
    if (!Array.isArray(ptsRaw) || ptsRaw.length < 2) return;
    if (!this.scene.textures.exists('npc_penjual_eskrim')) return;

    const pts = ptsRaw.map(p => ({ x: p.x * ts, y: p.y * ts }));
    const start = pts[0];
    const shadow = this.scene.add.ellipse(start.x, start.y - 2, 34, 10, 0x1A1410, 0.34);
    shadow.setDepth(start.y - 2);
    const sprite = this.scene.add.sprite(start.x, start.y, 'npc_penjual_eskrim', 0);
    sprite.setOrigin(0.5, 1.0);
    sprite.setDepth(start.y);
    sprite.setVisible(false);
    shadow.setVisible(false);

    this._iceCreamVendor = {
      sprite,
      shadow,
      points: pts,
      targetIdx: 1,
      dir: 1,
      speed: 34,
      state: 'walk',
      stateTimer: 5500,
      animTimer: 0,
      animStep: 0,
      facingRight: true,
      lastSlotKey: '',
      activeInSlot: false
    };
  }

  /**
   * v18.0 Spawn decorative sidewalk passersby who stroll continuously past buildings
   * from one edge/door to the other without stopping permanently, cycling outfits naturally!
   */
  _spawnPassersby(layout, ts) {
    const routes = layout.id === 'kota_pusat'
      ? KOTA_PUSAT_PASSERBY_ROUTES
      : (layout.id === 'distrik_kampus'
        ? DISTRIK_KAMPUS_PASSERBY_ROUTES
        : (layout.id === 'town_hub' ? TOWN_HUB_PASSERBY_ROUTES : []));
    if (routes.length === 0) return;

    const availableKeys = PASSERBY_CITIZEN_POOL.filter(k => this.scene.textures.exists(k));
    if (availableKeys.length === 0) return;

    for (let i = 0; i < routes.length; i++) {
      const rPts = routes[i].points.map(([tx, ty]) => ({ x: tx * ts, y: ty * ts }));
      const baseKey = availableKeys[(i * 3 + Math.floor(Math.random() * availableKeys.length)) % availableKeys.length];
      const actKey = this.scene.textures.exists(`${baseKey}_act`) ? `${baseKey}_act` : null;

      // Distribute initial progress along route so passersby are immediately visible strolling naturally!
      const startSeg = i % Math.max(1, rPts.length - 1);
      const frac = 0.2 + ((i * 0.27) % 0.6);
      const p0 = rPts[startSeg];
      const p1 = rPts[startSeg + 1] || p0;
      const sx = p0.x + (p1.x - p0.x) * frac;
      const sy = p0.y + (p1.y - p0.y) * frac;

      const shadow = this.scene.add.ellipse(sx, sy + 2, 22, 9, 0x160E0A, 0.36);
      shadow.setDepth(sy + 11);

      const sprite = this.scene.add.sprite(sx, sy + 3, actKey || baseKey, actKey ? 4 : 0);
      sprite.setOrigin(0.5, 1.0);
      sprite.setDepth(sy + 12);

      this._passersby.push({
        sprite,
        shadow,
        baseKey,
        actKey,
        availableKeys,
        points: rPts,
        targetIdx: startSeg + 1,
        reverse: false,
        speed: 40 + (i % 3) * 6 + Math.random() * 6,
        animTimer: Math.random() * 160,
        animStep: 0,
        facingLeft: false,
        cooldownMs: 0
      });
    }
  }

  _updatePassersby(dt, dtSec, hours, scrollX, scrollY, camW, camH) {
    if (this._passersby.length === 0) return;
    // Fewer passersby late at night (23:00–05:00) for realistic town atmosphere
    const isLateNight = hours >= 23.0 || hours < 5.0;

    for (let i = 0; i < this._passersby.length; i++) {
      const pb = this._passersby[i];
      if (!pb.sprite || pb.sprite.destroyed) continue;

      if (isLateNight && i >= 2) {
        pb.sprite.setVisible(false);
        pb.shadow.setVisible(false);
        continue;
      }

      if (pb.cooldownMs > 0) {
        pb.cooldownMs -= dt;
        pb.sprite.setVisible(false);
        pb.shadow.setVisible(false);
        continue;
      }

      const target = pb.points[pb.targetIdx];
      if (!target) continue;

      const dx = target.x - pb.sprite.x;
      const dy = target.y - (pb.sprite.y - 3);
      const dist = Math.hypot(dx, dy);
      const step = pb.speed * dtSec;

      if (dist <= Math.max(4, step * 1.15)) {
        pb.sprite.x = target.x;
        pb.sprite.y = target.y + 3;
        pb.targetIdx += pb.reverse ? -1 : 1;

        // Reached end of sidewalk route (map edge / alley / door): cycle to a fresh citizen & walk back!
        if (pb.targetIdx >= pb.points.length || pb.targetIdx < 0) {
          pb.reverse = !pb.reverse;
          pb.targetIdx = pb.reverse ? (pb.points.length - 2) : 1;
          const startPt = pb.reverse ? pb.points[pb.points.length - 1] : pb.points[0];
          pb.sprite.setPosition(startPt.x, startPt.y + 3);
          const nextKey = pb.availableKeys[Math.floor(Math.random() * pb.availableKeys.length)];
          pb.baseKey = nextKey;
          pb.actKey = this.scene.textures.exists(`${nextKey}_act`) ? `${nextKey}_act` : null;
          pb.sprite.setTexture(pb.baseKey, 0);
          pb.cooldownMs = 1800 + Math.random() * 3400; // brief natural gap before next passerby enters
          pb.sprite.setVisible(false);
          pb.shadow.setVisible(false);
          continue;
        }
      } else {
        pb.sprite.x += (dx / dist) * step;
        pb.sprite.y += (dy / dist) * step;

        // v18.1 True 4-Direction Walking Animation (Side-Right [4,5,6,5], Side-Left flipX, Up [2,3], Down [0,idle,1,idle])!
        pb.animTimer += dt;
        if (pb.animTimer >= 145) {
          pb.animTimer = 0;
          pb.animStep = (pb.animStep + 1) % 4;
        }
        if (pb.actKey) {
          const isHoriz = Math.abs(dx) >= Math.abs(dy);
          if (isHoriz) {
            const sideFrames = [4, 5, 6, 5];
            const fr = sideFrames[pb.animStep];
            if (pb.sprite.texture?.key !== pb.actKey || Number(pb.sprite.frame?.name) !== fr) {
              pb.sprite.setTexture(pb.actKey, fr);
            }
            pb.facingLeft = dx < 0;
            pb.sprite.setFlipX(pb.facingLeft);
          } else if (dy < 0) {
            const upFrames = [2, 3, 2, 3];
            const fr = upFrames[pb.animStep];
            if (pb.sprite.texture?.key !== pb.actKey || Number(pb.sprite.frame?.name) !== fr) {
              pb.sprite.setTexture(pb.actKey, fr);
            }
            pb.sprite.setFlipX(false);
          } else {
            pb.sprite.setFlipX(false);
            if (pb.animStep === 0 || pb.animStep === 2) {
              const fr = pb.animStep === 0 ? 0 : 1;
              if (pb.sprite.texture?.key !== pb.actKey || Number(pb.sprite.frame?.name) !== fr) {
                pb.sprite.setTexture(pb.actKey, fr);
              }
            } else if (pb.sprite.texture?.key !== pb.baseKey || Number(pb.sprite.frame?.name) !== 0) {
              pb.sprite.setTexture(pb.baseKey, 0);
            }
          }
        }
      }

      // Smooth fade at route endpoints so passersby never pop into/out of existence!
      const startPt = pb.points[0];
      const endPt = pb.points[pb.points.length - 1];
      const edgeDist = Math.min(
        Math.hypot(pb.sprite.x - startPt.x, (pb.sprite.y - 3) - startPt.y),
        Math.hypot(pb.sprite.x - endPt.x, (pb.sprite.y - 3) - endPt.y)
      );
      const fadeAlpha = edgeDist < 36 ? Math.max(0.1, edgeDist / 36) : 1.0;

      const sx = pb.sprite.x;
      const sy = pb.sprite.y - 3;
      const onScreen = sx >= scrollX - 64 && sx <= scrollX + camW + 64 &&
        sy >= scrollY - 64 && sy <= scrollY + camH + 64;
      pb.sprite.setVisible(onScreen);
      pb.shadow.setVisible(onScreen);
      if (onScreen) {
        pb.sprite.setAlpha(fadeAlpha);
        pb.sprite.setDepth(sy + 12);
        pb.shadow.setPosition(sx, sy + 2);
        pb.shadow.setDepth(sy + 11);
        pb.shadow.setAlpha(0.36 * fadeAlpha);
      }
    }
  }

  _updateLakeGlints(elapsedMs, isNight, scrollX, scrollY, camW, camH) {
    if (this._waterGlints.length === 0) return;
    const sec = elapsedMs * 0.001;
    for (const g of this._waterGlints) {
      const onScreen = g.baseX >= scrollX - 32 && g.baseX <= scrollX + camW + 32 &&
        g.baseY >= scrollY - 32 && g.baseY <= scrollY + camH + 32;
      g.obj.setVisible(onScreen);
      if (!onScreen) continue;
      const pulse = 0.5 + 0.5 * Math.sin(sec * g.speed + g.phase);
      g.obj.x = g.baseX + Math.sin(sec * 0.9 + g.phase) * 3;
      g.obj.setAlpha((isNight ? 0.16 : 0.42) * pulse);
    }
  }

  _updateIceCreamVendor(dt, dtSec, hours, meta, scrollX, scrollY, camW, camH) {
    const v = this._iceCreamVendor;
    if (!v || !v.sprite || v.sprite.destroyed) return;

    // Appears randomly once in a while ("sekali-kali dan random") during sunny/cloudy park hours (08:30–17:30)
    const clock = meta?.clock || {};
    const weatherId = meta?.weatherId || 'cerah';
    const isRainy = weatherId === 'hujan' || weatherId === 'badai' || weatherId === 'gerimis';
    const inParkHours = hours >= 8.5 && hours <= 17.5 && !isRainy;
    const slotBucket = Math.floor((clock.timeOfDay ?? (hours * 60)) / 90);
    const slotKey = `${clock.year || 1}-${clock.month || 1}-${clock.day || 1}-${slotBucket}`;

    if (slotKey !== v.lastSlotKey) {
      v.lastSlotKey = slotKey;
      // Deterministic-per-time-window random roll (~55% chance per 90-min daytime window)
      const hVal = Math.abs(Math.imul((clock.day || 1) * 73 + (clock.month || 1) * 31 + slotBucket * 19, 2654435761)) % 100;
      v.activeInSlot = inParkHours && hVal < 55;
      if (v.activeInSlot) {
        const startIdx = hVal % v.points.length;
        v.sprite.setPosition(v.points[startIdx].x, v.points[startIdx].y);
        v.targetIdx = (startIdx + 1) % v.points.length;
        v.dir = 1;
        v.state = 'walk';
        v.stateTimer = 4500 + (hVal % 4) * 1200;
      }
    }

    if (!inParkHours || !v.activeInSlot) {
      v.sprite.setVisible(false);
      v.shadow.setVisible(false);
      return;
    }

    v.stateTimer -= dt;
    if (v.state === 'walk') {
      const target = v.points[v.targetIdx];
      const dx = target.x - v.sprite.x;
      const dy = target.y - v.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 4) {
        // Ping-pong smoothly along the lakeside stone walkway
        let nextIdx = v.targetIdx + v.dir;
        if (nextIdx >= v.points.length || nextIdx < 0) {
          v.dir *= -1;
          nextIdx = v.targetIdx + v.dir;
        }
        v.targetIdx = nextIdx;
        if (v.stateTimer <= 0 || Math.random() < 0.35) {
          v.state = 'pause';
          v.stateTimer = 2600 + Math.random() * 2600;
          v.animTimer = 0;
          v.sprite.setFlipX(false);
          v.sprite.setFrame(5); // cheerful front-facing wave beside his ice-cream cart!
        }
      } else {
        const step = v.speed * dtSec;
        v.sprite.x += (dx / dist) * step;
        v.sprite.y += (dy / dist) * step;
        if (Math.abs(dx) > 1.5) v.facingRight = dx > 0;
        v.sprite.setFlipX(!v.facingRight);

        // 3-frame cart-pushing walk cycle (frames 2 -> 3 -> 4 -> 3)
        v.animTimer += dt;
        if (v.animTimer >= 165) {
          v.animTimer = 0;
          v.animStep = (v.animStep + 1) % 4;
          const walkFrames = [2, 3, 4, 3];
          v.sprite.setFrame(walkFrames[v.animStep]);
        }
      }
    } else {
      // Gentle cheerful pause: waves to park visitors (frame 5) or blinks happily (frame 0/1)
      v.animTimer += dt;
      if (v.animTimer >= 950) {
        v.animTimer = 0;
        v.animStep = (v.animStep + 1) % 3;
        v.sprite.setFrame(v.animStep === 0 ? 5 : (v.animStep === 1 ? 0 : 1));
      }
      if (v.stateTimer <= 0) {
        v.state = 'walk';
        v.stateTimer = 4500 + Math.random() * 4500;
        v.animTimer = 0;
      }
    }

    const vx = v.sprite.x;
    const vy = v.sprite.y;
    const onScreen = vx >= scrollX - 80 && vx <= scrollX + camW + 80 &&
      vy >= scrollY - 80 && vy <= scrollY + camH + 80;
    v.sprite.setVisible(onScreen);
    v.shadow.setVisible(onScreen);
    if (onScreen) {
      v.sprite.setDepth(vy);
      v.shadow.setPosition(vx, vy - 2);
      v.shadow.setDepth(vy - 2);
    }
  }

  update(timeOfDay, delta = 16, elapsedMs = 0, meta = null) {
    if (!this._isExterior) return;
    const dt = Math.min(Math.max(delta || 16, 0), 80);
    const dtSec = dt / 1000;
    const hours = (((timeOfDay ?? 480) / 60) % 24 + 24) % 24;

    const cam = this.scene.cameras.main;
    const wv = cam?.worldView;
    const scrollX = wv ? wv.left : (cam?.scrollX || 0);
    const scrollY = wv ? wv.top : (cam?.scrollY || 0);
    const camW = wv ? wv.width : (cam?.width || 1280);
    const camH = wv ? wv.height : (cam?.height || 720);
    const pl = this.scene._player?.sprite;
    const plX = pl ? pl.x : -9999;
    const plY = pl ? pl.y : -9999;

    // 1. Update floating tiny cat affection hearts
    for (let i = this._hearts.length - 1; i >= 0; i--) {
      const h = this._hearts[i];
      h.life -= dt;
      if (h.life <= 0) {
        if (h.obj && !h.obj.destroyed) h.obj.destroy();
        this._hearts.splice(i, 1);
      } else {
        h.obj.y += h.vy * dtSec;
        h.obj.setAlpha(Math.min(1, (h.life / h.maxLife) * 1.4));
      }
    }

    // 2. Update Kampung Cats (stroll, pause & sit/nap naturally; cozy sleepy naps more likely at night!)
    const isNight = hours >= 19.5 || hours < 5.5;
    for (const c of this._cats) {
      c.stateTimer -= dt;
      if (c.heartCooldown > 0) c.heartCooldown -= dt;

      if (c.state === 'walk') {
        const target = c.points[c.targetIdx];
        const dx = target.x - c.sprite.x;
        const dy = target.y - c.sprite.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 6) {
          // Arrived at waypoint: 55% chance to pause & sit briefly, else continue smoothly!
          if (Math.random() < 0.55) {
            c.state = (isNight && Math.random() < 0.65) || Math.random() < 0.22 ? 'nap' : 'sit';
            c.stateTimer = c.state === 'nap'
              ? (4800 + Math.random() * 4200)
              : (2400 + Math.random() * 3200);
            c.sprite.setFrame(c.state === 'nap' ? 5 : 4);
          }
          // Pick next waypoint (occasionally reverse direction along sidewalk)
          if (Math.random() < 0.18) c.dir *= -1;
          c.targetIdx = (c.targetIdx + c.dir + c.points.length) % c.points.length;
        } else {
          const step = c.speed * dtSec;
          c.sprite.x += (dx / dist) * step;
          c.sprite.y += (dy / dist) * step;
          if (Math.abs(dx) > 1.5) {
            c.facingRight = dx > 0;
            c.sprite.setFlipX(!c.facingRight);
          }

          // Smooth 4-beat alternating quadruped walk cycle (0:ContactA -> 1:PassA -> 2:ContactB -> 3:PassB)
          c.animTimer += dt;
          if (c.animTimer >= 155) {
            c.animTimer = 0;
            c.animStep = (c.animStep + 1) % 4;
            c.sprite.setFrame(c.animStep);
          }

          // Random brief mid-stroll pause so cats feel organic, not robotic
          if (c.stateTimer <= 0) {
            c.state = 'sit';
            c.stateTimer = 2200 + Math.random() * 2800;
            c.sprite.setFrame(4);
          }
        }
      } else {
        // Sitting (frame 4) or napping calmly (frame 5)
        c.sprite.setFrame(c.state === 'nap' ? 5 : 4);
        if (c.stateTimer <= 0) {
          c.state = 'walk';
          c.stateTimer = 5000 + Math.random() * 5500;
          c.animStep = 0;
          c.sprite.setFrame(0);
        }
      }

      // Sync depth & grounding shadow (only render visible cats cleanly)
      const onScreen = c.sprite.x >= scrollX - 64 && c.sprite.x <= scrollX + camW + 64 &&
        c.sprite.y >= scrollY - 64 && c.sprite.y <= scrollY + camH + 64;
      c.sprite.setVisible(onScreen);
      c.shadow.setVisible(onScreen);
      if (onScreen) {
        const y = c.sprite.y;
        c.sprite.setDepth(y);
        c.shadow.setPosition(c.sprite.x, y - 2);
        c.shadow.setDepth(y - 2);

        // Playful tiny heart when player walks close to a cat
        if (c.heartCooldown <= 0 && Math.hypot(plX - c.sprite.x, plY - y) < 42) {
          c.heartCooldown = 14000;
          this._spawnTinyHeart(c.sprite.x, y);
        }
      }
    }

    // 3. Update Butterflies (active during morning–late afternoon 05:45–17:50; rest at night!)
    let butterflyAlpha = 0;
    if (hours >= 6.0 && hours <= 17.15) {
      butterflyAlpha = 1;
    } else if (hours > 5.5 && hours < 6.0) {
      butterflyAlpha = (hours - 5.5) / 0.5;
    } else if (hours > 17.15 && hours < 17.85) {
      butterflyAlpha = Math.max(0, 1 - (hours - 17.15) / 0.7);
    }

    const sec = (elapsedMs || performance.now()) / 1000;
    for (const b of this._butterflies) {
      if (butterflyAlpha <= 0.02) {
        b.sprite.setVisible(false);
        b.shadow.setVisible(false);
        continue;
      }

      if (b.state === 'perch') {
        b.stateTimer -= dt;
        // Slow gentle wing breathing while perched on flower/tree
        b.flapTimer += dt;
        if (b.flapTimer >= 520) {
          b.flapTimer = 0;
          b.flapStep = (b.flapStep + 1) % 4;
          const fOff = b.flapStep === 0 ? 0 : (b.flapStep === 2 ? 2 : 1);
          b.sprite.setFrame(b.baseFrame + fOff);
        }
        // Flutter off playfully if player gets very close OR perch timer expires
        const playerNear = Math.hypot(plX - b.x, plY - (b.y + 12)) < 50;
        if (b.stateTimer <= 0 || playerNear) {
          const next = this._pickNearbyPerch(b.perches, { x: b.x, y: b.y });
          b.tx = next.x + (Math.random() - 0.5) * 16;
          b.ty = next.y + (Math.random() - 0.5) * 14;
          b.state = 'fly';
          b.flapTimer = 0;
        }
      } else {
        const dx = b.tx - b.x;
        const dy = b.ty - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          b.state = 'perch';
          b.stateTimer = 2500 + Math.random() * 4200;
          b.sprite.setFrame(b.baseFrame);
        } else {
          const step = b.speed * dtSec;
          b.x += (dx / dist) * step;
          b.y += (dy / dist) * step;
          b.sprite.setFlipX(dx < 0);

          // Crisp fluttering 3-frame wingbeat (open -> mid -> closed -> mid)
          b.flapTimer += dt;
          if (b.flapTimer >= 85) {
            b.flapTimer = 0;
            b.flapStep = (b.flapStep + 1) % 4;
            const fOff = b.flapStep === 0 ? 0 : (b.flapStep === 2 ? 2 : 1);
            b.sprite.setFrame(b.baseFrame + fOff);
          }
        }
      }

      const bobX = b.state === 'fly' ? Math.sin(sec * 3.4 + b.phase) * 4.5 : 0;
      const bobY = b.state === 'fly' ? Math.cos(sec * 5.2 + b.phase) * 3.8 : Math.sin(sec * 1.8 + b.phase) * 0.6;
      const drawX = b.x + bobX;
      const drawY = b.y + bobY;

      const onScreen = drawX >= scrollX - 48 && drawX <= scrollX + camW + 48 &&
        drawY >= scrollY - 48 && drawY <= scrollY + camH + 48;
      b.sprite.setVisible(onScreen);
      b.shadow.setVisible(onScreen);
      if (onScreen) {
        b.sprite.setPosition(drawX, drawY);
        b.sprite.setAlpha(butterflyAlpha);
        b.shadow.setPosition(drawX, drawY + (b.state === 'fly' ? 18 : 10));
        b.shadow.setAlpha(butterflyAlpha * 0.24);
      }
    }

    // 4. Update Organic Lake Water Shimmer Glints, Random Water Ripples, River Swans/Ducks & Ripples, Ice-Cream Vendor & Sidewalk Passersby!
    this._updateLakeGlints(elapsedMs, isNight, scrollX, scrollY, camW, camH);
    this._updateLakeRipples(dt, isNight, scrollX, scrollY, camW, camH);
    this._updateRiverLife(dt, dtSec, elapsedMs, isNight, scrollX, scrollY, camW, camH);
    this._updateIceCreamVendor(dt, dtSec, hours, meta, scrollX, scrollY, camW, camH);
    this._updatePassersby(dt, dtSec, hours, scrollX, scrollY, camW, camH);
    this._updateTraffic(dtSec, scrollX, scrollY, camW, camH);
  }

  _clear() {
    if (this._lakeRippleGfx && !this._lakeRippleGfx.destroyed) {
      this._lakeRippleGfx.destroy();
    }
    this._lakeRippleGfx = null;
    this._lakeRipples = [];
    this._lakeZones = [];
    if (this._riverRippleGfx && !this._riverRippleGfx.destroyed) {
      this._riverRippleGfx.destroy();
    }
    this._riverRippleGfx = null;
    this._riverRipples = [];
    this._riverZones = [];
    for (const rg of this._riverGlints || []) {
      if (rg.obj && !rg.obj.destroyed) rg.obj.destroy();
    }
    this._riverGlints = [];
    for (const wf of this._waterfowl || []) {
      if (wf.sprite && !wf.sprite.destroyed) wf.sprite.destroy();
    }
    this._waterfowl = [];
    for (const pb of this._passersby || []) {
      if (pb.sprite && !pb.sprite.destroyed) pb.sprite.destroy();
      if (pb.shadow && !pb.shadow.destroyed) pb.shadow.destroy();
    }
    this._passersby = [];
    for (const c of this._cats) {
      if (c.sprite && !c.sprite.destroyed) c.sprite.destroy();
      if (c.shadow && !c.shadow.destroyed) c.shadow.destroy();
    }
    this._cats = [];

    for (const b of this._butterflies) {
      if (b.sprite && !b.sprite.destroyed) b.sprite.destroy();
      if (b.shadow && !b.shadow.destroyed) b.shadow.destroy();
    }
    this._butterflies = [];

    for (const h of this._hearts) {
      if (h.obj && !h.obj.destroyed) h.obj.destroy();
    }
    this._hearts = [];

    for (const g of this._waterGlints) {
      if (g.obj && !g.obj.destroyed) g.obj.destroy();
    }
    this._waterGlints = [];

    if (this._iceCreamVendor) {
      if (this._iceCreamVendor.sprite && !this._iceCreamVendor.sprite.destroyed) this._iceCreamVendor.sprite.destroy();
      if (this._iceCreamVendor.shadow && !this._iceCreamVendor.shadow.destroyed) this._iceCreamVendor.shadow.destroy();
      this._iceCreamVendor = null;
    }
    for (const car of this._traffic || []) {
      if (car.sprite && !car.sprite.destroyed) car.sprite.destroy();
    }
    this._traffic = [];
  }

  destroy() {
    this._clear();
  }
}

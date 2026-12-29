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
  // Oren: Central Park Plaza around Taman Air Mancur, Kopi Kota & Bakery
  {
    key: 'critter_cat_oren',
    speed: 28,
    points: [
      [35.5, 25.0], [35.5, 27.8], [32.6, 29.5], [32.6, 33.8],
      [38.4, 33.8], [38.4, 29.5], [35.5, 27.8]
    ]
  },
  // Calico: North Elevated Promenade Terrace (Universitas -> Hotel -> Grand Plaza -> Bioskop -> Kantor)
  {
    key: 'critter_cat_calico',
    speed: 30,
    points: [
      [8.2, 16.0], [19.5, 16.0], [32.0, 16.0], [44.2, 16.0],
      [54.8, 16.0], [42.0, 16.4], [18.0, 16.4]
    ]
  }
];

export class AmbientLifeSystem {
  constructor(scene) {
    this.scene = scene;
    this._cats = [];
    this._butterflies = [];
    this._hearts = [];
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
  }

  _spawnCats(layout, ts) {
    const routes = layout.id === 'kota_pusat'
      ? KOTA_PUSAT_CAT_ROUTES
      : (layout.id === 'town_hub' ? TOWN_HUB_CAT_ROUTES : []);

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
      if (aid === 'prop_pot_bunga' || aid === 'prop_bunga_taman' || aid === 'prop_flowerpot') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts + 10, kind: 'flower' });
      } else if (aid === 'prop_tree_bunga') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts - 28, kind: 'blossom_tree' });
      } else if (aid === 'prop_tree_large' || aid === 'prop_tree_small') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts - 34, kind: 'tree' });
      } else if (aid === 'prop_rumput_semak' || aid === 'prop_semak_lampu') {
        perches.push({ x: p.x * ts + 16, y: p.y * ts + 12, kind: 'bush' });
      }
    }
    if (perches.length === 0) return;

    const count = layout.id === 'kota_pusat' ? 7 : 12;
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

  update(timeOfDay, delta = 16, elapsedMs = 0) {
    if (!this._isExterior) return;
    const dt = Math.min(Math.max(delta || 16, 0), 80);
    const dtSec = dt / 1000;
    const hours = (((timeOfDay ?? 480) / 60) % 24 + 24) % 24;

    const cam = this.scene.cameras.main;
    const scrollX = cam?.scrollX || 0;
    const scrollY = cam?.scrollY || 0;
    const camW = cam?.width || 960;
    const camH = cam?.height || 540;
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
  }

  _clear() {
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
  }

  destroy() {
    this._clear();
  }
}

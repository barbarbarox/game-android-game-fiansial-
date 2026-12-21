/**
 * player.js — Player controller for Life Journey.
 * WASD/arrow key movement, 4-direction animation using character spritesheet,
 * Tahap A walking bounce animation, collision, and gasoline drain.
 */

import { changeEnergy } from '../domain/energy.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';

export class PlayerController {
  constructor(scene, x, y, config) {
    this.scene = scene;
    this.config = config || {};
    this.speed = 3 * (config?.tileSize || 32); // 96 px/s smooth walking

    this._store = scene.game.registry.get('store');
    const state = this._store ? this._store.getState() : null;
    const rawGender = state?.character?.gender || state?.gender || 'm';
    const gender = (rawGender === 'f' || rawGender === 'female') ? 'f' : 'm';
    const playerName = state?.character?.name || state?.playerName || 'Pemain';
    this.textureKey = gender === 'f' ? 'char_player_f_casual' : 'char_player_m_casual';

    // Shadow at feet
    this.shadow = scene.add.ellipse(x, y, 22, 10, 0x121A2E, 0.4);
    this.shadow.setOrigin(0.5, 0.5);

    // Sprite (using real spritesheet if loaded, otherwise fallback to other gender or rectangle)
    if (!scene.textures.exists(this.textureKey) && scene.textures.exists('char_player_m_casual')) {
      this.textureKey = 'char_player_m_casual';
    }
    if (scene.textures.exists(this.textureKey)) {
      this.sprite = scene.add.sprite(x, y, this.textureKey, 0);
      this.sprite.setOrigin(0.5, 1.0); // anchor at feet
      this.sprite.setVisible(true);
      this.sprite.setAlpha(1);
      this.sprite.setDepth(y);
      this.hasTexture = true;
    } else {
      this.sprite = scene.add.rectangle(x, y, 24, 48, 0x34456B);
      this.sprite.setOrigin(0.5, 1.0);
      this.sprite.setDepth(y);
      this.hasTexture = false;
    }

    // Player indicator label above sprite (floating name tag with arrow)
    const indicatorBg = scene.add.rectangle(x, y - 60, 70, 20, 0xD9A441, 0.9);
    indicatorBg.setOrigin(0.5, 1.0);
    indicatorBg.setStrokeStyle(1, 0x121A2E, 1);

    this._indicatorBg = indicatorBg;
    this._indicatorText = scene.add.text(x, y - 61, playerName, {
      font: 'bold 10px sans-serif',
      fill: '#121A2E',
      resolution: 2,
    }).setOrigin(0.5, 1.0);

    // Small downward arrow triangle below the label
    this._indicatorArrow = scene.add.triangle(
      x, y - 42,
      -6, 0, 6, 0, 0, 7,
      0xD9A441, 0.9
    ).setOrigin(0.5, 0.5);

    // Adjust indicator width cleanly using setSize so Phaser stroke aligns with fill
    const tagW = Math.max(54, Math.ceil(this._indicatorText.width) + 16);
    indicatorBg.setSize(tagW, 19);
    indicatorBg.setDisplaySize(tagW, 19);
    indicatorBg.setOrigin(0.5, 1.0);

    // Set initial depths for indicator
    indicatorBg.setDepth(5000);
    this._indicatorText.setDepth(5001);
    this._indicatorArrow.setDepth(5000);
    this._updateIndicator();

    // Input keys
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    // State
    this.vx = 0;
    this.vy = 0;
    this.facing = 'down';
    this.moving = false;
    this.walkTimer = 0;
    this.idleTimer = 0;
    this._nextBlinkAt = 2600 + Math.random() * 2400;
    this._blinkUntil = 0;
    this._riderBounceTimer = 0;
    this.isMounted = false;
    this.isMounting = false;
    this._motorFuelAccumulatorMs = 0;
    this._bikeUnderlay = null;

    // Click-to-Move Pathfinding state (Gate H5)
    this._path = [];
    this._targetInteractable = null;
    this._isClickMoving = false;
    this._markerGfx = null;
    this._markerTimer = null;

    window.addEventListener('keydown', (e) => {
      const k = e.key?.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'escape'].includes(k)) {
        if (this._isClickMoving) {
          this.clearPath();
        }
      }
    });

    const dayDurSec = this.config.dayDurationSeconds || 12;
    this.gasolineDrainRate = (this.config.gasolineDrainPerDay || 5) / (dayDurSec * 1000);
  }

  setPath(path, targetInteractable = null) {
    if (!path || path.length === 0) return;
    this._path = [...path];
    this._targetInteractable = targetInteractable;
    this._isClickMoving = true;

    // Show visual pulsating marker at final destination point
    const dest = path[path.length - 1];
    this._createDestinationMarker(dest.x, dest.y);
  }

  clearPath() {
    this._path = [];
    this._targetInteractable = null;
    this._isClickMoving = false;
    this.vx = 0;
    this.vy = 0;
    this.moving = false;
    this._removeDestinationMarker();
  }

  _createDestinationMarker(x, y) {
    this._removeDestinationMarker();
    if (!this.scene || !this.scene.add) return;

    const gfx = this.scene.add.graphics();
    gfx.setDepth(100);
    this._markerGfx = gfx;

    let radius = 6;
    let alpha = 0.9;
    let growing = true;

    this._markerTimer = this.scene.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        if (!this._markerGfx) return;
        this._markerGfx.clear();

        // Inner glowing dot
        this._markerGfx.fillStyle(0xD9A441, alpha);
        this._markerGfx.fillCircle(x, y, 3);

        // Outer expanding ring
        this._markerGfx.lineStyle(2, 0xD9A441, alpha * 0.8);
        this._markerGfx.strokeCircle(x, y, radius);

        if (growing) {
          radius += 0.8;
          alpha -= 0.05;
          if (radius >= 14) growing = false;
        } else {
          radius -= 0.8;
          alpha += 0.05;
          if (radius <= 6) growing = true;
        }
      }
    });
  }

  _removeDestinationMarker() {
    if (this._markerTimer) {
      this._markerTimer.remove();
      this._markerTimer = null;
    }
    if (this._markerGfx) {
      this._markerGfx.destroy();
      this._markerGfx = null;
    }
  }

  mount(callback) {
    if (this.isMounting || this.isMounted) return;
    this.isMounting = true;
    this.vx = 0;
    this.vy = 0;
    this.moving = false;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const duration = this.config.vehicle?.mountAnimationMs || 350;

    if (reducedMotion) {
      this.isMounted = true;
      this.isMounting = false;
      this._updateVehicleAppearance(true);
      if (this._store) {
        this._store.setState({ vehicle: { mounted: true } });
      }
      emit(DOMAIN_EVENTS.VEHICLE_MOUNTED, {});
      if (callback) callback();
      return;
    }

    const startY = this.sprite.y;
    this.scene.tweens.add({
      targets: this.sprite,
      y: startY - 6,
      duration: duration / 2,
      ease: 'Cubic.easeOut',
      yoyo: true,
      onYoyo: () => {
        this.isMounted = true;
        this._updateVehicleAppearance(true);
      },
      onComplete: () => {
        this.sprite.y = startY;
        this.isMounting = false;
        this._spawnDustParticles(this.sprite.x, this.sprite.y);
        if (this._store) {
          this._store.setState({ vehicle: { mounted: true } });
        }
        emit(DOMAIN_EVENTS.VEHICLE_MOUNTED, {});
        if (callback) callback();
      }
    });
  }

  dismount(reason = null, callback) {
    if (!this.isMounted && !this.isMounting) return;
    this.isMounted = false;
    this.isMounting = false;
    this._updateVehicleAppearance(false);

    if (this._store) {
      this._store.setState({ vehicle: { mounted: false } });
    }

    if (reason && this.scene?.showPromptFeedback) {
      this.scene.showPromptFeedback(reason, 3000);
    }
    if (callback) callback();
  }

  _updateVehicleAppearance(mounted) {
    const gender = this._store?.getState()?.character?.gender || 'm';
    const riderKey = gender === 'f' ? 'char_rider_f' : 'char_rider_m';

    if (mounted) {
      if (this.scene.textures.exists(riderKey)) {
        this.sprite.setTexture(riderKey);
        if (this._bikeUnderlay) this._bikeUnderlay.setVisible(false);
      } else {
        if (!this._bikeUnderlay && this.scene.textures.exists('prop_motor_parkir')) {
          this._bikeUnderlay = this.scene.add.sprite(this.sprite.x, this.sprite.y + 2, 'prop_motor_parkir');
          this._bikeUnderlay.setOrigin(0.5, 1.0);
          this._bikeUnderlay.setScale(0.85);
        }
        if (this._bikeUnderlay) {
          this._bikeUnderlay.setVisible(true);
          this._bikeUnderlay.setDepth(this.sprite.depth - 1);
        }
      }
    } else {
      if (this.scene.textures.exists(this.textureKey)) {
        this.sprite.setTexture(this.textureKey);
      }
      if (this._bikeUnderlay) {
        this._bikeUnderlay.setVisible(false);
      }
    }
  }

  _spawnDustParticles(x, y) {
    const colors = [0xF7EEDA, 0xB8A88A, 0x8A715D];
    for (let i = 0; i < 5; i++) {
      const col = colors[i % colors.length];
      const p = this.scene.add.rectangle(x + (Math.random() - 0.5) * 16, y - 2 + (Math.random() - 0.5) * 4, 3, 3, col);
      p.setDepth(this.sprite.depth - 2);
      this.scene.tweens.add({
        targets: p,
        y: p.y - (4 + Math.random() * 6),
        alpha: 0,
        duration: 300 + Math.random() * 200,
        ease: 'Linear',
        onComplete: () => p.destroy()
      });
    }
  }

  measureSpeed() {
    let effSpeed = this.speed;
    const st = this._store ? this._store.getState() : null;
    if (st?.energy) {
      if (st.energy.current === 0) {
        effSpeed *= (this.config.energy?.exhaustedSpeedMultiplier ?? 0.7);
      } else if (st.energy.current <= 10) {
        effSpeed *= (this.config.energy?.veryLowSpeedMultiplier ?? 0.85);
      }
    }
    if (this.isMounted) {
      effSpeed *= (this.config.vehicle?.speedMultiplier ?? 1.8);
    }
    return effSpeed;
  }

  update(delta, colliders) {
    this._handleInput(delta, colliders);
    this._drainGasoline(delta);
    this._drainWalkEnergy(delta);
    this._animate(delta);
  }

  _drainWalkEnergy(delta) {
    if (!this.moving || this.isMounted || !this._store) return;
    this._walkTimeAccumulator = (this._walkTimeAccumulator || 0) + (delta / 1000);
    // 0.03% per moving second (Rule 83 §1)
    if (this._walkTimeAccumulator >= 1.0) {
      const seconds = Math.floor(this._walkTimeAccumulator);
      this._walkTimeAccumulator -= seconds;
      const drain = seconds * 0.03;
      this._energySubFraction = (this._energySubFraction || 0) + drain;
      if (this._energySubFraction >= 1.0) {
        const intDrain = Math.floor(this._energySubFraction);
        this._energySubFraction -= intDrain;
        const st = this._store.getState();
        if (st.energy && st.energy.current > 0) {
          const res = changeEnergy(st.energy, -intDrain);
          this._store.setState({ energy: res.state });
          emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state.current);
          if (res.showWarn50) {
            this.scene?._showEnergy50Toast?.();
          }
          if (res.nowExhausted) {
            this.scene?._triggerExhaustionSequence?.();
          }
        }
      }
    }
  }

  _handleInput(delta, colliders) {
    if (this.isMounting) {
      this.vx = 0;
      this.vy = 0;
      this.moving = false;
      return;
    }

    const up = this.cursors.up.isDown || this.wasd.up.isDown;
    const down = this.cursors.down.isDown || this.wasd.down.isDown;
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;
    const joy = window.__LJ_MOBILE_INPUT__;
    const hasJoy = Boolean(joy && joy.active && (Math.abs(joy.dx) > 0.05 || Math.abs(joy.dy) > 0.05));
    const hasManual = up || down || left || right || hasJoy;

    let effSpeed = this.speed;
    const st = this._store ? this._store.getState() : null;
    if (st?.energy) {
      if (st.energy.current === 0) {
        effSpeed *= (this.config.energy?.exhaustedSpeedMultiplier ?? 0.7);
      } else if (st.energy.current <= 10) {
        effSpeed *= (this.config.energy?.veryLowSpeedMultiplier ?? 0.85);
      }
    }
    if (this.isMounted) {
      effSpeed *= (this.config.vehicle?.speedMultiplier ?? 1.8);
    }

    const dt = delta / 1000;

    // 1. Manual keyboard input cancels click-to-move immediately
    if (hasManual) {
      if (this._isClickMoving) {
        this.clearPath();
      }

      this.vx = 0;
      this.vy = 0;
      if (hasJoy && !(up || down || left || right)) {
        this.vx = joy.dx * effSpeed;
        this.vy = joy.dy * effSpeed;
        if (Math.abs(joy.dx) >= Math.abs(joy.dy)) {
          this.facing = joy.dx >= 0 ? 'right' : 'left';
        } else {
          this.facing = joy.dy >= 0 ? 'down' : 'up';
        }
      } else {
        if (left) { this.vx = -effSpeed; this.facing = 'left'; }
        if (right) { this.vx = effSpeed; this.facing = 'right'; }
        if (up) { this.vy = -effSpeed; this.facing = 'up'; }
        if (down) { this.vy = effSpeed; this.facing = 'down'; }

        if (this.vx !== 0 && this.vy !== 0) {
          const factor = 1 / Math.SQRT2;
          this.vx *= factor;
          this.vy *= factor;
        }
      }

      this.moving = this.vx !== 0 || this.vy !== 0;
      if (!this.moving) return;

      const nx = this.sprite.x + this.vx * dt;
      const ny = this.sprite.y + this.vy * dt;

      // Feet collision box (Rule 73 §5: 16x10 px normal, 24x12 px mounted)
      const hw = this.isMounted ? 12 : 8;
      const hh = this.isMounted ? 6 : 5;

      const canX = !this._collidesAt(nx, this.sprite.y, hw, hh, colliders);
      const canY = !this._collidesAt(this.sprite.x, ny, hw, hh, colliders);

      if (canX) {
        this.sprite.x = nx;
        this.shadow.x = nx;
      }
      if (canY) {
        this.sprite.y = ny;
        this.shadow.y = ny;
      }

      // Depth sort: lower Y = in front
      this.sprite.setDepth(this.sprite.y);
      this.shadow.setDepth(this.sprite.y - 1);
      this._updateIndicator();
      return;
    }

    // 2. Click-to-Move Path Following (Gate H5)
    if (this._isClickMoving && this._path.length > 0) {
      const wp = this._path[0];
      const dx = wp.x - this.sprite.x;
      const dy = wp.y - this.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= Math.max(4, effSpeed * dt * 1.1)) {
        this.sprite.x = wp.x;
        this.sprite.y = wp.y;
        this.shadow.x = wp.x;
        this.shadow.y = wp.y;
        this._path.shift();

        if (this._path.length === 0) {
          const target = this._targetInteractable;
          this.clearPath();
          if (target && this.scene && this.scene._onArrivalAtTarget) {
            this.scene._onArrivalAtTarget(target);
          }
          return;
        }
      } else {
        this.vx = (dx / dist) * effSpeed;
        this.vy = (dy / dist) * effSpeed;
        this.moving = true;

        if (Math.abs(dx) > Math.abs(dy)) {
          this.facing = dx > 0 ? 'right' : 'left';
        } else {
          this.facing = dy > 0 ? 'down' : 'up';
        }

        const nx = this.sprite.x + this.vx * dt;
        const ny = this.sprite.y + this.vy * dt;

        this.sprite.x = nx;
        this.sprite.y = ny;
        this.shadow.x = nx;
        this.shadow.y = ny;

        this.sprite.setDepth(this.sprite.y);
        this.shadow.setDepth(this.sprite.y - 1);
        this._updateIndicator();
        return;
      }
    }

    this.vx = 0;
    this.vy = 0;
    this.moving = false;
  }

  _updateIndicator() {
    if (!this._indicatorBg) return;
    const sx = this.sprite.x;
    const sy = this.sprite.y;
    // Position label ~70px above feet, in world space
    const labelY = sy - 70;
    this._indicatorBg.setPosition(sx, labelY);
    this._indicatorText.setPosition(sx, labelY - 1);
    this._indicatorArrow.setPosition(sx, labelY + 8);
  }

  _collidesAt(x, y, hw, hh, colliders) {
    const left = x - hw;
    const right = x + hw;
    const top = y - hh;
    const bottom = y + hh;

    if (!colliders) return false;
    for (const c of colliders) {
      if (right > c.x && left < c.x + c.w &&
        bottom > c.y && top < c.y + c.h) {
        return true;
      }
    }
    return false;
  }

  _drainGasoline(delta) {
    if (!this._store) return;
    // Only motor riding drains gasoline (Rule 75 §1: 2% per 5s of moving)
    if (!this.isMounted || !this.moving) return;

    this._motorFuelAccumulatorMs += delta;
    if (this._motorFuelAccumulatorMs >= 5000) {
      const ticks = Math.floor(this._motorFuelAccumulatorMs / 5000);
      this._motorFuelAccumulatorMs %= 5000;
      const state = this._store.getState();
      const gasoline = state.gasoline ?? 100;
      const newGas = Math.max(0, gasoline - (ticks * 2));
      this._store.setState({ gasoline: newGas });
      if (newGas <= 0) {
        this.dismount('Bensin habis! Dorong atau isi bensin di SPBU.');
      }
    }
  }

  _animate(delta) {
    if (!this.hasTexture) return;
    const safeDelta = Math.min(Math.max(delta || 0, 0), 100);

    if (this.isMounted) {
      // v8.6 Crisp 2x Pixel Scooter Sheet (3 cols x 2 rows = 6 frames: row 0 normal, row 1 engine bounce)
      const tex = this.scene.textures.get(this.sprite.texture.key);
      const riderFrames = tex ? Math.max(1, tex.frameTotal - 1) : 3;
      let dirCol = 0;
      let flipX = false;
      if (this.facing === 'down') { dirCol = 0; flipX = false; }
      else if (this.facing === 'up') { dirCol = 1; flipX = false; }
      else if (this.facing === 'left') { dirCol = 2; flipX = false; }
      else if (this.facing === 'right') { dirCol = 2; flipX = true; }

      this._riderBounceTimer += safeDelta;
      const pulseMs = this.moving ? 110 : 280;
      const bounceRow = (riderFrames >= 6 && (Math.floor(this._riderBounceTimer / pulseMs) % 2 === 1)) ? 3 : 0;

      this.sprite.setFrame(dirCol + bounceRow);
      this.sprite.setFlipX(flipX);
      this.walkTimer = 0;
      this.idleTimer = 0;
      this._blinkUntil = 0;
      this._nextBlinkAt = 2400 + Math.random() * 2400;
      this.sprite.setDisplayOrigin(24, 64);
      if (this.shadow) this.shadow.setScale(1.15, 1.0);
      if (this._bikeUnderlay) {
        this._bikeUnderlay.setPosition(this.sprite.x, this.sprite.y + 2);
        this._bikeUnderlay.setDepth(this.sprite.depth - 1);
        this._bikeUnderlay.setFlipX(flipX);
      }
      return;
    }

    const tex = this.scene.textures.get(this.textureKey);
    const totalFrames = tex ? Math.max(1, tex.frameTotal - 1) : 3;

    // v8.6 Stardew x Citampi 5x3 Animated Sheet (15 frames, 48x64 each):
    //   Row 0 (Down):  0=Idle, 1=Inhale, 2=Blink,    3=WalkLeft, 4=WalkRight
    //   Row 1 (Up):    5=Idle, 6=Inhale, 7=HairSway, 8=WalkLeft, 9=WalkRight
    //   Row 2 (Left): 10=Idle,11=Inhale,12=Blink,   13=StrideA, 14=StrideB (flipX for Right)
    if (totalFrames >= 15) {
      let rowBase = 0;
      let flipX = false;
      if (this.facing === 'down') { rowBase = 0; flipX = false; }
      else if (this.facing === 'up') { rowBase = 5; flipX = false; }
      else if (this.facing === 'left') { rowBase = 10; flipX = false; }
      else if (this.facing === 'right') { rowBase = 10; flipX = true; }

      this.sprite.setFlipX(flipX);
      this.sprite.setDisplayOrigin(24, 64);

      if (this.moving) {
        // Smooth 4-beat stride: WalkLeft -> Idle -> WalkRight -> Idle (~6.7 beats/sec)
        this.walkTimer += safeDelta;
        this.idleTimer = 0;
        // CRITICAL: Reset blink window on move so stopping never gets stuck with eyes shut!
        this._blinkUntil = 0;
        this._nextBlinkAt = 2600 + Math.random() * 2400;
        const cycleIdx = Math.floor(this.walkTimer / 150) % 4;
        const walkOffsets = [3, 0, 4, 0];
        this.sprite.setFrame(rowBase + walkOffsets[cycleIdx]);
        if (this.shadow) {
          const isStride = cycleIdx === 0 || cycleIdx === 2;
          this.shadow.setScale(isStride ? 1.05 : 0.96, 1.0);
        }
      } else {
        // Organic Idle Breathing + Natural Eye Blink (feet stay firmly planted!)
        this.walkTimer = 0;
        this.idleTimer += safeDelta;

        const maxBlinkMs = this.facing === 'up' ? 320 : 145;
        // Safety invariant: blink window can NEVER exceed maxBlinkMs ahead of idleTimer
        if (this._blinkUntil > this.idleTimer + maxBlinkMs) {
          this._blinkUntil = 0;
        }
        if (this._nextBlinkAt < this.idleTimer - 500 || this._nextBlinkAt > this.idleTimer + 7000) {
          this._nextBlinkAt = this.idleTimer + 2600 + Math.random() * 2400;
        }

        if (this.idleTimer >= this._nextBlinkAt) {
          this._blinkUntil = this.idleTimer + maxBlinkMs;
          this._nextBlinkAt = this.idleTimer + 3200 + Math.random() * 2600;
        }

        let idleOffset = 0;
        if (this.idleTimer < this._blinkUntil) {
          idleOffset = 2; // Brief Blink (145ms) or subtle hair sway (Up)
        } else {
          // Gentle ~1.9s breathing rhythm (0=Neutral, 1=Inhale chest/head rise)
          const breathPhase = (this.idleTimer % 1900) / 1900;
          idleOffset = (breathPhase >= 0.48 && breathPhase < 0.92) ? 1 : 0;
        }

        this.sprite.setFrame(rowBase + idleOffset);
        if (this.shadow) {
          this.shadow.setScale(idleOffset === 1 ? 0.94 : 1.0, 1.0);
        }
      }
      return;
    }

    // Legacy 3x3 (9-frame) fallback
    const hasWalkCycle = totalFrames >= 9;
    let baseIdle = 0;
    let flipX = false;

    if (hasWalkCycle) {
      if (this.facing === 'down') { baseIdle = 0; flipX = false; }
      else if (this.facing === 'up') { baseIdle = 3; flipX = false; }
      else if (this.facing === 'left') { baseIdle = 6; flipX = false; }
      else if (this.facing === 'right') { baseIdle = 6; flipX = true; }

      this.sprite.setFlipX(flipX);

      if (this.moving) {
        this.walkTimer += delta;
        const cycleIdx = Math.floor(this.walkTimer / 155) % 4;
        const stepOffsets = [1, 0, 2, 0];
        this.sprite.setFrame(baseIdle + stepOffsets[cycleIdx]);
        const lift = (cycleIdx === 0 || cycleIdx === 2) ? 1 : 0;
        this.sprite.setDisplayOrigin(24, 64 + lift);
      } else {
        this.walkTimer = 0;
        this.sprite.setFrame(baseIdle);
        this.sprite.setDisplayOrigin(24, 64);
      }
    } else {
      if (this.facing === 'down') { this.sprite.setFrame(0); this.sprite.setFlipX(false); }
      else if (this.facing === 'up') { this.sprite.setFrame(1); this.sprite.setFlipX(false); }
      else if (this.facing === 'left') { this.sprite.setFrame(2); this.sprite.setFlipX(false); }
      else if (this.facing === 'right') { this.sprite.setFrame(2); this.sprite.setFlipX(true); }
      this.sprite.setDisplayOrigin(16, 64);
    }
  }

  syncVisuals() {
    if (!this.sprite) return;
    if (this.shadow) {
      this.shadow.setPosition(this.sprite.x, this.sprite.y);
      this.shadow.setDepth(this.sprite.y - 1);
    }
    this.sprite.setDepth(this.sprite.y);
    this._updateIndicator();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}

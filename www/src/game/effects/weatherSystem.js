/**
 * weatherSystem.js — Lightweight 60-FPS Mobile-Optimized Pixel Weather Overlay (Life Journey v15.0).
 * Renders overcast skies, angled pixel rain streaks, and ground puddle splash ripples
 * strictly on exterior maps during cloudy/rainy days.
 * Zero-work fast-path when indoors or sunny (0 GPU / 0 CPU cost!).
 */

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this._gfx = scene.add.graphics();
    this._gfx.setScrollFactor(0).setDepth(4520).setVisible(false);
    this._drops = [];
    this._ripples = [];
    this._lastDrawMs = -9999;
    this._activeWeatherId = 'cerah';
    this._initPool();
  }

  _initPool() {
    const viewW = this.scene.cameras.main.width || 960;
    const viewH = this.scene.cameras.main.height || 540;
    this._poolW = viewW;
    this._poolH = viewH;
    this._drops = Array.from({ length: 84 }, (_, i) => ({
      x: ((i * 137) % viewW),
      y: ((i * 89) % viewH),
      len: 10 + (i % 7) * 2,
      speed: 260 + (i % 5) * 45
    }));
    this._ripples = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 191 + 40) % Math.max(100, viewW - 80)) + 40,
      y: ((i * 113 + 90) % Math.max(100, viewH - 130)) + 90,
      life: (i % 10) / 10
    }));
  }

  /**
   * Update weather visual overlay.
   * @param {object} weather - from getWeatherForDate()
   * @param {boolean} isExterior
   * @param {number} deltaMs
   * @param {number} timeMs
   */
  update(weather, isExterior, deltaMs, timeMs = 0) {
    const wId = weather?.id || 'cerah';
    if (!isExterior || wId === 'cerah') {
      if (this._gfx.visible) {
        this._gfx.clear();
        this._gfx.setVisible(false);
      }
      this._activeWeatherId = wId;
      return;
    }

    // Throttle graphics redraw to ~30 Hz for buttery mobile battery & FPS
    if (timeMs - this._lastDrawMs < 33 && this._activeWeatherId === wId) {
      return;
    }
    const stepSec = Math.min(0.08, Math.max(0.016, (timeMs - this._lastDrawMs) / 1000 || (deltaMs / 1000)));
    this._lastDrawMs = timeMs;
    this._activeWeatherId = wId;

    const cam = this.scene.cameras.main;
    const viewW = cam.width || 960;
    const viewH = cam.height || 540;
    const zoom = cam.zoom || 1;
    if (Math.abs(viewW - (this._poolW || 960)) >= 24) {
      this._initPool();
    }

    // Keep full-screen weather overlay mapped 1:1 to screen pixels under any camera zoom!
    this._gfx.setPosition(viewW / 2 - (viewW / 2) / zoom, viewH / 2 - (viewH / 2) / zoom);
    this._gfx.setScale(1 / zoom);
    this._gfx.setVisible(true);
    this._gfx.clear();

    // 1. Soft atmospheric overcast / rain tint
    const tintAlpha = weather.overcastAlpha || 0.08;
    const tintColor = weather.isRainy ? 0x263E5E : 0x546E8F;
    this._gfx.fillStyle(tintColor, tintAlpha);
    this._gfx.fillRect(0, 0, viewW, viewH);

    if (!weather.isRainy) return;

    // 2. Angled pixel rain streaks (gerimis = 36 drops, hujan_deras = 72 drops)
    const intensity = weather.rainIntensity || 0.5;
    const dropCount = Math.round(this._drops.length * intensity);
    const windDx = intensity > 0.7 ? -68 : -32;

    this._gfx.lineStyle(intensity > 0.7 ? 2 : 1.5, 0xCFE8FF, intensity > 0.7 ? 0.52 : 0.38);
    this._gfx.beginPath();
    for (let i = 0; i < dropCount; i++) {
      const d = this._drops[i];
      d.y += d.speed * (0.8 + intensity * 0.45) * stepSec;
      d.x += windDx * stepSec;
      if (d.y > viewH + 16) {
        d.y = -12 - (i % 20);
        d.x = ((d.x + 173) % (viewW + 80));
      }
      if (d.x < -20) d.x += viewW + 40;
      const sx = Math.round(d.x);
      const sy = Math.round(d.y);
      const ex = sx + Math.round(windDx * 0.045);
      const ey = sy + d.len;
      this._gfx.moveTo(sx, sy);
      this._gfx.lineTo(ex, ey);
    }
    this._gfx.strokePath();

    // 3. Subtle ground raindrop splash ripples & wet pavement shimmer bands
    const shimmerAlpha = intensity > 0.7 ? 0.09 : 0.05;
    this._gfx.fillStyle(0xBFDFFF, shimmerAlpha);
    const shift = Math.sin(timeMs / 900) * 18;
    for (let b = 0; b < 3; b++) {
      const bandY = Math.round(viewH * (0.28 + b * 0.24));
      this._gfx.fillRect(Math.round(shift + b * 90), bandY, Math.round(viewW * 0.55), 5);
    }

    const rippleCount = intensity > 0.7 ? 14 : 7;
    for (let i = 0; i < rippleCount; i++) {
      const rp = this._ripples[i];
      rp.life += stepSec * 1.45;
      if (rp.life >= 1) {
        rp.life = 0;
        rp.x = 30 + (((i * 211 + Math.round(timeMs)) % Math.max(80, viewW - 60)));
        rp.y = 80 + (((i * 139 + Math.round(timeMs * 0.7)) % Math.max(80, viewH - 120)));
      }
      const rx = 2 + rp.life * 8;
      const ry = 1 + rp.life * 3.5;
      const alpha = (1 - rp.life) * 0.35;
      this._gfx.lineStyle(1, 0xDDF0FF, alpha);
      this._gfx.strokeEllipse(rp.x, rp.y, rx * 2, ry * 2);
    }
  }

  destroy() {
    if (this._gfx) {
      try { this._gfx.destroy(); } catch (_) {}
      this._gfx = null;
    }
  }
}

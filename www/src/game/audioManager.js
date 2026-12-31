/**
 * audioManager.js — Location-Aware BGM & Android-Safe Web Audio SFX Manager (Life Journey v8.8).
 *
 * Mobile Performance Upgrades:
 *  - Uses Web Audio API (AudioContext + decoded AudioBuffer cache) for ALL 10 short SFX so
 *    Android WebView NEVER exhausts its hardware MediaPlayer pool or stalls the main thread!
 *  - Properly tracks & cancels overlapping BGM fade timers and releases old HTMLAudioElement
 *    slots cleanly (`pause(); removeAttribute('src'); load();`) on rapid map transitions.
 */

import { emit, DOMAIN_EVENTS } from '../domain/events.js';

const STORAGE_KEY = 'lj_audio_prefs_v1';

class AudioManager {
  constructor() {
    this.config = null;
    this._initPromise = null;
    this.prefs = this._loadPrefs();
    this._currentTrackId = null;
    this._pendingTrackId = null;
    this._currentAudio = null;
    this._missingFiles = new Set();
    this._lastSfxTime = new Map();
    this._fadeTimers = new WeakMap();
    this._unlocked = false;

    // Web Audio SFX buffer pool (zero MediaPlayer leaks on Android!)
    this._sfxCtx = null;
    this._sfxBuffers = new Map();
    this._sfxLoading = new Set();
    this._fallbackSfxAudio = null;

    // v27.0 Procedural Zero-Asset Ambient Soundscape (rain + river babble)
    this._rainNode = null;
    this._rainGain = null;
    this._rainFilter = null;
    this._waterNode = null;
    this._waterGain = null;

    this._bindUnlockGesture();
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bgmEnabled: parsed.bgmEnabled !== false,
          sfxEnabled: parsed.sfxEnabled !== false,
          bgmVolume: typeof parsed.bgmVolume === 'number' ? Math.max(0, Math.min(1, parsed.bgmVolume)) : 0.45,
          sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.65
        };
      }
    } catch (_) {}
    return { bgmEnabled: true, sfxEnabled: true, bgmVolume: 0.45, sfxVolume: 0.65 };
  }

  _savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
    } catch (_) {}
    emit(DOMAIN_EVENTS.AUDIO_SETTING_CHANGED, { ...this.prefs });
  }

  _ensureSfxContext() {
    if (this._sfxCtx) {
      if (this._sfxCtx.state === 'suspended') {
        this._sfxCtx.resume().catch(() => {});
      }
      return this._sfxCtx;
    }
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return null;
    try {
      this._sfxCtx = new Ctx();
      return this._sfxCtx;
    } catch (_) {
      return null;
    }
  }

  _bindUnlockGesture() {
    const unlock = () => {
      this._unlocked = true;
      this._ensureSfxContext();
      if (this._currentAudio && this.prefs.bgmEnabled && this._currentAudio.paused) {
        const trackDef = this.config?.tracks?.[this._currentTrackId];
        const targetVol = this.prefs.bgmVolume * (trackDef?.volume ?? 1);
        this._currentAudio.play().then(() => {
          this._fadeIn(this._currentAudio, targetVol, 500);
        }).catch(() => {});
      } else if (!this._currentAudio && this._pendingTrackId && this.config) {
        const tid = this._pendingTrackId;
        this._pendingTrackId = null;
        this._currentTrackId = null;
        this.playTrack(tid);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }
  }

  async init() {
    if (this.config) return this.config;
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      try {
        const res = await fetch('data/audio.config.json?v=88');
        if (res.ok) {
          this.config = await res.json();
        }
      } catch (_) {
        this.config = { crossfadeMs: 800, hasAudioFiles: false, tracks: {}, sfx: {} };
      }
      if (!this.config) {
        this.config = { crossfadeMs: 800, hasAudioFiles: false, tracks: {}, sfx: {} };
      }
      if (this._pendingTrackId) {
        const tid = this._pendingTrackId;
        this._pendingTrackId = null;
        this._currentTrackId = null;
        this.playTrack(tid);
      }
      return this.config;
    })();
    return this._initPromise;
  }

  getPrefs() {
    return { ...this.prefs };
  }

  getCurrentTrackLabel() {
    const id = this._currentTrackId || this._pendingTrackId;
    if (!id) return 'Tidak ada';
    return this.config?.tracks?.[id]?.label || id;
  }

  setBgmEnabled(enabled) {
    this.prefs.bgmEnabled = Boolean(enabled);
    this._savePrefs();
    if (!this.prefs.bgmEnabled) {
      this._fadeOutAndStop(this._currentAudio, 250);
      this._currentAudio = null;
    } else if (this._currentTrackId) {
      const id = this._currentTrackId;
      this._currentTrackId = null;
      this.playTrack(id);
    }
  }

  setSfxEnabled(enabled) {
    this.prefs.sfxEnabled = Boolean(enabled);
    this._savePrefs();
  }

  setBgmVolume(vol) {
    this.prefs.bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._savePrefs();
    if (this._currentAudio && !this._currentAudio.paused) {
      const trackDef = this.config?.tracks?.[this._currentTrackId];
      this._currentAudio.volume = this.prefs.bgmVolume * (trackDef?.volume ?? 1);
    }
  }

  setSfxVolume(vol) {
    this.prefs.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._savePrefs();
  }

  playForLocation(mapId, timePhase = 'siang') {
    const isNight = timePhase === 'malam';
    if (!this.config) {
      const fallbackKey = (mapId === 'town_hub' || mapId === 'kota_pusat' || mapId === 'distrik_kampus')
        ? `${mapId}_${isNight ? 'night' : 'day'}`
        : mapId;
      this._pendingTrackId = fallbackKey;
      this.init();
      return;
    }
    const mapKey = isNight && this.config?.tracks?.[`${mapId}_night`]
      ? `${mapId}_night`
      : (this.config?.tracks?.[`${mapId}_day`] ? `${mapId}_day` : mapId);
    this.playTrack(mapKey);
  }

  playTrack(trackId) {
    if (!trackId) return;
    if (!this.config) {
      this._pendingTrackId = trackId;
      this.init();
      return;
    }
    if (trackId === this._currentTrackId && this._currentAudio) return;
    this._currentTrackId = trackId;

    if (!this.prefs.bgmEnabled) return;
    if (this.config.hasAudioFiles === false) {
      this._fadeOutAndStop(this._currentAudio, 300);
      this._currentAudio = null;
      return;
    }
    const trackDef = this.config?.tracks?.[trackId];
    if (!trackDef?.file || this._missingFiles.has(trackDef.file)) {
      this._fadeOutAndStop(this._currentAudio, 300);
      this._currentAudio = null;
      return;
    }

    const nextAudio = new Audio(trackDef.file);
    nextAudio.loop = trackDef.loop !== false;
    nextAudio.preload = 'auto';
    nextAudio.volume = 0;

    nextAudio.addEventListener('error', () => {
      this._missingFiles.add(trackDef.file);
      if (this._currentAudio === nextAudio) this._currentAudio = null;
    }, { once: true });

    const prevAudio = this._currentAudio;
    this._currentAudio = nextAudio;
    const crossfadeMs = this.config?.crossfadeMs ?? 600;

    if (prevAudio) {
      this._fadeOutAndStop(prevAudio, Math.min(crossfadeMs, 450));
    }

    const targetVol = this.prefs.bgmVolume * (trackDef.volume ?? 1);
    nextAudio.play().then(() => {
      this._fadeIn(nextAudio, targetVol, crossfadeMs);
    }).catch(() => {});
  }

  playSfx(sfxId) {
    if (!this.prefs.sfxEnabled) return;
    if (!this.config || this.config.hasAudioFiles === false) return;
    const sfxDef = this.config?.sfx?.[sfxId];
    if (!sfxDef?.file || this._missingFiles.has(sfxDef.file)) return;

    const now = Date.now();
    const prev = this._lastSfxTime.get(sfxId) || 0;
    if (now - prev < 95) return;
    this._lastSfxTime.set(sfxId, now);

    const vol = Math.max(0, Math.min(1, this.prefs.sfxVolume * (sfxDef.volume ?? 1)));
    const ctx = this._ensureSfxContext();

    if (ctx) {
      const cached = this._sfxBuffers.get(sfxDef.file);
      if (cached) {
        this._playBuffer(ctx, cached, vol);
        return;
      }
      if (!this._sfxLoading.has(sfxDef.file)) {
        this._sfxLoading.add(sfxDef.file);
        fetch(sfxDef.file)
          .then((r) => {
            if (!r.ok) throw new Error('missing');
            return r.arrayBuffer();
          })
          .then((ab) => ctx.decodeAudioData(ab))
          .then((buf) => {
            this._sfxBuffers.set(sfxDef.file, buf);
            this._sfxLoading.delete(sfxDef.file);
            this._playBuffer(ctx, buf, vol);
          })
          .catch(() => {
            this._sfxLoading.delete(sfxDef.file);
            this._missingFiles.add(sfxDef.file);
          });
      }
      return;
    }

    // Fallback: single reused Audio element (never leaks MediaPlayer slots!)
    try {
      if (!this._fallbackSfxAudio) this._fallbackSfxAudio = new Audio();
      this._fallbackSfxAudio.pause();
      this._fallbackSfxAudio.src = sfxDef.file;
      this._fallbackSfxAudio.volume = vol;
      this._fallbackSfxAudio.currentTime = 0;
      this._fallbackSfxAudio.play().catch(() => {});
    } catch (_) {}
  }

  _playBuffer(ctx, buffer, vol) {
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
    } catch (_) {}
  }

  _ensureAmbientNodes() {
    if (this._rainNode && this._waterNode) return true;
    const ctx = this._ensureSfxContext();
    if (!ctx) return false;
    try {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 3.0;
      }

      if (!this._rainNode) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1100;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this._rainNode = src;
        this._rainFilter = filter;
        this._rainGain = gain;
      }

      if (!this._waterNode) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 1.4;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this._waterNode = src;
        this._waterGain = gain;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Update procedural ambient soundscape smoothly (rain fades in/out & muffles indoors;
   * river/lake babble gently swells near Kampung river, Danau Harmoni, or Sungai Universitas Barox).
   */
  updateAmbientSoundscape({ isExterior = false, weatherId = 'cerah', nearWater = false } = {}) {
    if (!this._unlocked || !this.prefs.sfxEnabled) {
      if (this._rainGain && this._sfxCtx) this._rainGain.gain.setTargetAtTime(0, this._sfxCtx.currentTime, 0.25);
      if (this._waterGain && this._sfxCtx) this._waterGain.gain.setTargetAtTime(0, this._sfxCtx.currentTime, 0.25);
      return;
    }
    const isRain = weatherId === 'gerimis' || weatherId === 'hujan_deras';
    if (!isRain && !nearWater && !this._rainNode) return;
    if (!this._ensureAmbientNodes() || !this._sfxCtx) return;

    const now = this._sfxCtx.currentTime;
    const volScale = Math.max(0.05, Math.min(1, this.prefs.sfxVolume));
    const rainBase = weatherId === 'hujan_deras' ? 0.14 : (weatherId === 'gerimis' ? 0.065 : 0);
    const rainTarget = rainBase * (isExterior ? 1.0 : 0.24) * volScale;
    const rainCutoff = isExterior ? (weatherId === 'hujan_deras' ? 1450 : 1050) : 420;
    this._rainFilter.frequency.setTargetAtTime(rainCutoff, now, 0.3);
    this._rainGain.gain.setTargetAtTime(rainTarget, now, 0.35);

    const waterTarget = (isExterior && nearWater ? 0.055 : 0) * volScale;
    this._waterGain.gain.setTargetAtTime(waterTarget, now, 0.4);
  }

  stopAll() {
    this._fadeOutAndStop(this._currentAudio, 250);
    this._currentAudio = null;
    this._currentTrackId = null;
    this._pendingTrackId = null;
    if (this._rainGain && this._sfxCtx) {
      try { this._rainGain.gain.setTargetAtTime(0, this._sfxCtx.currentTime, 0.15); } catch (_) {}
    }
    if (this._waterGain && this._sfxCtx) {
      try { this._waterGain.gain.setTargetAtTime(0, this._sfxCtx.currentTime, 0.15); } catch (_) {}
    }
  }

  _cancelFade(audio) {
    if (!audio) return;
    const t = this._fadeTimers.get(audio);
    if (t) {
      clearInterval(t);
      this._fadeTimers.delete(audio);
    }
  }

  _releaseAudio(audio) {
    if (!audio) return;
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load(); // Explicitly releases Android hardware MediaPlayer decoder!
    } catch (_) {}
  }

  _fadeIn(audio, targetVol, durationMs) {
    if (!audio) return;
    this._cancelFade(audio);
    const steps = 12;
    const interval = Math.max(20, Math.round(durationMs / steps));
    let step = 0;
    const timer = setInterval(() => {
      step++;
      if (!audio || audio !== this._currentAudio || !this.prefs.bgmEnabled) {
        this._cancelFade(audio);
        return;
      }
      const ratio = Math.min(1, step / steps);
      try {
        audio.volume = Math.max(0, Math.min(1, targetVol * ratio));
      } catch (_) {}
      if (step >= steps) this._cancelFade(audio);
    }, interval);
    this._fadeTimers.set(audio, timer);
  }

  _fadeOutAndStop(audio, durationMs) {
    if (!audio) return;
    this._cancelFade(audio);
    const startVol = audio.volume || 0;
    if (startVol <= 0.01) {
      this._releaseAudio(audio);
      return;
    }
    const steps = 10;
    const interval = Math.max(20, Math.round(durationMs / steps));
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const ratio = Math.max(0, 1 - step / steps);
      try {
        audio.volume = Math.max(0, Math.min(1, startVol * ratio));
      } catch (_) {}
      if (step >= steps) {
        this._cancelFade(audio);
        this._releaseAudio(audio);
      }
    }, interval);
    this._fadeTimers.set(audio, timer);
  }
}

export const audioManager = new AudioManager();

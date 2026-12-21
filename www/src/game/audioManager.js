/**
 * audioManager.js — Location-Aware BGM & Tactile SFX Manager (Life Journey v8.5).
 *
 * Features:
 *  - Seamless 800ms crossfade between 19 per-location, day/night, and story BGM tracks.
 *  - Handles async config init cleanly (never drops early `playTrack('main_menu')` calls).
 *  - Smoothly unlocks and fades in BGM upon first user pointerdown/keydown gesture.
 *  - Throttled tactile SFX playback with independent BGM/SFX volume controls persisted in localStorage.
 *  - Graceful silent fallback if any audio file is missing.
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
    this._unlocked = false;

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

  _bindUnlockGesture() {
    const unlock = () => {
      this._unlocked = true;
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
        const res = await fetch('data/audio.config.json?v=86');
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

  /**
   * Resolve and play BGM for a given mapId and time phase ('pagi'|'siang'|'sore'|'malam').
   */
  playForLocation(mapId, timePhase = 'siang') {
    const isNight = timePhase === 'malam';
    if (!this.config) {
      // Queue resolved track key cleanly even before config finishes loading
      const fallbackKey = (mapId === 'town_hub' || mapId === 'kota_pusat')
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
      this._fadeOutAndStop(this._currentAudio, 400);
      this._currentAudio = null;
      return;
    }
    const trackDef = this.config?.tracks?.[trackId];
    if (!trackDef?.file || this._missingFiles.has(trackDef.file)) {
      this._fadeOutAndStop(this._currentAudio, 400);
      this._currentAudio = null;
      return;
    }

    const nextAudio = new Audio(trackDef.file);
    nextAudio.loop = trackDef.loop !== false;
    nextAudio.volume = 0;

    nextAudio.addEventListener('error', () => {
      this._missingFiles.add(trackDef.file);
      if (this._currentAudio === nextAudio) this._currentAudio = null;
    }, { once: true });

    const prevAudio = this._currentAudio;
    this._currentAudio = nextAudio;
    const crossfadeMs = this.config?.crossfadeMs ?? 800;

    if (prevAudio) {
      this._fadeOutAndStop(prevAudio, crossfadeMs);
    }

    const targetVol = this.prefs.bgmVolume * (trackDef.volume ?? 1);
    nextAudio.play().then(() => {
      this._fadeIn(nextAudio, targetVol, crossfadeMs);
    }).catch(() => {
      // Waiting for first browser user gesture — `_bindUnlockGesture` will start & fade in automatically
    });
  }

  playSfx(sfxId) {
    if (!this.prefs.sfxEnabled) return;
    if (!this.config || this.config.hasAudioFiles === false) return;
    const sfxDef = this.config?.sfx?.[sfxId];
    if (!sfxDef?.file || this._missingFiles.has(sfxDef.file)) return;

    // Gentle 85ms per-SFX throttle so rapid state events never double-fire harshly
    const now = Date.now();
    const prev = this._lastSfxTime.get(sfxId) || 0;
    if (now - prev < 85) return;
    this._lastSfxTime.set(sfxId, now);

    const audio = new Audio(sfxDef.file);
    audio.volume = Math.max(0, Math.min(1, this.prefs.sfxVolume * (sfxDef.volume ?? 1)));
    audio.addEventListener('error', () => this._missingFiles.add(sfxDef.file), { once: true });
    audio.play().catch(() => {});
  }

  stopAll() {
    this._fadeOutAndStop(this._currentAudio, 300);
    this._currentAudio = null;
    this._currentTrackId = null;
    this._pendingTrackId = null;
  }

  _fadeIn(audio, targetVol, durationMs) {
    if (!audio) return;
    const steps = 16;
    const interval = Math.max(16, Math.round(durationMs / steps));
    let step = 0;
    const timer = setInterval(() => {
      step++;
      if (audio !== this._currentAudio || !this.prefs.bgmEnabled) {
        clearInterval(timer);
        return;
      }
      audio.volume = Math.min(targetVol, (step / steps) * targetVol);
      if (step >= steps) clearInterval(timer);
    }, interval);
  }

  _fadeOutAndStop(audio, durationMs) {
    if (!audio) return;
    const startVol = audio.volume;
    const steps = 12;
    const interval = Math.max(16, Math.round(durationMs / steps));
    let step = 0;
    const timer = setInterval(() => {
      step++;
      audio.volume = Math.max(0, startVol * (1 - step / steps));
      if (step >= steps) {
        clearInterval(timer);
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch (_) {}
      }
    }, interval);
  }
}

export const audioManager = new AudioManager();

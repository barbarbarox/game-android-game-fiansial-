/**
 * tutorial.js — Guided Tutorial and Story System (Rule 82).
 * Manages the mandatory first-time guided tutorial "Hari Pertama Bulan Baru" (T01–T20).
 */

import { DOMAIN_EVENTS, subscribe, emit } from './events.js';
import {
  addEntry, createAllowanceEntry, createSavingsDepositEntry, getCash, getSavings
} from './ledger.js';
import { applyStatGain, getEffectiveMaxEnergy } from './characterStats.js';
import { markChapterSeen } from './story.js';

export const TUTORIAL_MAP_GRAPH = {
  home: { town_hub: { x: 5, y: 18 } },
  town_hub: {
    home: { x: 6.4, y: 25.4 },
    masjid: { x: 14.6, y: 25.4 },
    school: { x: 7.8, y: 10.6 },
    minimarket: { x: 30.8, y: 10.6 },
    toko_kosmetik: { x: 38.0, y: 10.6 },
    spbu: { x: 53.0, y: 23.0 },
    gym: { x: 45.6, y: 37.8 },
    game_center: { x: 54.4, y: 37.8 },
    kota_pusat: { x: 55.0, y: 13.0 }
  },
  kota_pusat: {
    town_hub: { x: 4.2, y: 12.8 },
    kampus: { x: 8, y: 9.4 },
    kantor: { x: 40, y: 9.4 },
    hunian_kos: { x: 8, y: 26.2 },
    apartemen: { x: 40, y: 26.2 }
  },
  school: { town_hub: { x: 16, y: 19 } },
  minimarket: { town_hub: { x: 12, y: 16 } },
  toko_kosmetik: { town_hub: { x: 10, y: 14 } },
  spbu: { town_hub: { x: 11, y: 16 } },
  game_center: { town_hub: { x: 10, y: 14 } },
  masjid: { town_hub: { x: 10, y: 14 } },
  gym: { town_hub: { x: 10, y: 14 } },
  kampus: { kota_pusat: { x: 10, y: 14 } },
  kantor: { kota_pusat: { x: 10, y: 14 } },
  hunian_kos: { kota_pusat: { x: 8, y: 12 } },
  apartemen: { kota_pusat: { x: 10, y: 14 } }
};

export const TARGET_COORDINATES = {
  home: {
    npc_ibu: { x: 20, y: 13.5, label: 'Ibu' },
    meja_makan: { x: 18.5, y: 15.4, label: 'Meja Makan' },
    celengan_ayam: { x: 6.8, y: 2.5, label: 'Celengan Ayam' },
    kasur_single: { x: 4.5, y: 3, label: 'Kasur Tidur' }
  },
  school: {
    meja_siswa_kursi: { x: 6.5, y: 4.2, label: 'Meja Kelas' },
    npc_penjual_kantin: { x: 22, y: 4, label: 'Kantin Sekolah' },
    meja_baca: { x: 5, y: 17, label: 'Meja Perpustakaan' },
    npc_budi: { x: 13.0, y: 5.5, label: 'Budi' }
  },
  minimarket: {
    npc_kasir_minimarket: { x: 5, y: 12, label: 'Kasir Mini Mart' }
  },
  toko_kosmetik: {
    npc_penjaga_kosmetik: { x: 14, y: 9, label: 'Mbak Maya (Kosmetik)' }
  },
  spbu: {
    npc_petugas_spbu: { x: 7, y: 5, label: 'Bang Dodi (SPBU)' }
  },
  game_center: {
    arcade_a: { x: 2.4, y: 4.7, label: 'Mesin Arcade' }
  }
};

/**
 * Create initial tutorial state.
 * @param {object|null} saved
 * @param {boolean} isNewGame
 * @returns {object}
 */
export function createTutorialState(saved = null, isNewGame = false) {
  if (saved && typeof saved === 'object') {
    return {
      active: Boolean(saved.active),
      stepIndex: saved.stepIndex || 0,
      completedSteps: Array.isArray(saved.completedSteps) ? saved.completedSteps : [],
      completed: Boolean(saved.completed),
      pausedClock: saved.pausedClock !== false,
      stepStartTime: saved.stepStartTime || Date.now(),
      stepProgress: saved.stepProgress || {}
    };
  }

  // New Game defaults: tutorial active
  return {
    active: isNewGame,
    stepIndex: 0,
    completedSteps: [],
    completed: !isNewGame,
    pausedClock: isNewGame,
    stepStartTime: Date.now(),
    stepProgress: {}
  };
}

/**
 * Build a complete ready-to-play state patch when the user skips the entire tutorial.
 * Automatically grants starter monthly allowance (if not yet taken), sets up a balanced
 * starter budget, deposits Rp150.000 to Celengan Ayam savings, adds first-class & saving
 * stat gains, marks onboarding missions complete, tops up fuel/energy, and unlocks free-play clock.
 * Pure domain function (no DOM/Phaser).
 * @param {object} state
 * @returns {object} partial state patch ready for store.setState()
 */
export function buildSkipTutorialPatch(state) {
  const clk = state?.clock || { day: 1, month: 1, timeOfDay: 480, gameMinutes: 480 };
  const flags = { ...(state?.flags || {}) };
  let ledger = state?.ledger;

  // 1. Grant monthly allowance Rp1.000.000 if not yet received
  if (!flags.received_allowance_month1 && ledger) {
    const alw = createAllowanceEntry(clk.day || 1, clk.month || 1, clk.timeOfDay ?? 480);
    const r = addEntry(ledger, alw);
    if (!r.error) {
      ledger = r.ledger;
      flags.received_allowance_month1 = true;
    }
  }

  // 2. Deposit Rp150.000 starter savings into Celengan Ayam if savings still Rp0
  if (ledger && getSavings(ledger) === 0 && getCash(ledger) >= 150000) {
    const dep = createSavingsDepositEntry(clk.day || 1, clk.month || 1, 150000, clk.timeOfDay ?? 480, 'Tabungan awal (Siap Main)');
    const r2 = addEntry(ledger, dep);
    if (!r2.error) ledger = r2.ledger;
  }

  // 3. Ensure balanced starter monthly budget exists
  const existingBudget = state?.budget || {};
  const hasBudget = Object.values(existingBudget).some(v => Number(v) > 0);
  const budget = hasBudget ? existingBudget : {
    makan: 300000,
    transport: 150000,
    pendidikan: 150000,
    hiburan: 100000,
    tabungan: 300000
  };

  // 4. Grant onboarding SMA class + saving stats once
  let stats = state?.stats;
  if (!flags.tutorial_skip_bonus_applied && stats) {
    const sRes = applyStatGain(stats, { kecerdasan: 6, komunikasi: 3, kerjaTim: 3, finansial: 3 }, null, 0);
    stats = sRes.stats;
    flags.tutorial_skip_bonus_applied = true;
  }

  // 5. Mark onboarding missions M1, M2, M4 complete
  const doneIds = new Set(['M1', 'M2', 'M4']);
  const missions = (state?.missions || []).map(m =>
    doneIds.has(m.id) ? { ...m, completed: true } : m
  );

  // 6. Top up energy & gasoline cleanly
  const maxE = getEffectiveMaxEnergy(stats, state?.housing?.currentHousingId || state?.housing?.currentId || 'rumah_ortu');
  const energy = {
    ...(state?.energy || {}),
    current: maxE,
    max: maxE,
    warn50Triggered: false,
    warn25Triggered: false
  };
  const gasoline = Math.max(85, Number(state?.gasoline ?? 60));

  // 7. Complete tutorial state & unpause clock
  const tutorial = {
    active: false,
    stepIndex: 20,
    completedSteps: Array.from({ length: 20 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`),
    completed: true,
    pausedClock: false,
    stepStartTime: Date.now(),
    stepProgress: {}
  };

  // 8. Unlock prolog gallery cleanly & record first school attendance
  const story = markChapterSeen(state?.story, 'ch0_prolog');
  const school = {
    ...(state?.school || {}),
    attendanceCount: Math.max(1, state?.school?.attendanceCount || 0)
  };

  return {
    ledger,
    flags,
    budget,
    stats,
    missions,
    energy,
    gasoline,
    tutorial,
    story,
    school,
    clock: { ...clk, paused: false }
  };
}

export class TutorialManager {
  /**
   * @param {object} store
   * @param {object} tutorialData
   * @param {object} [options]
   */
  constructor(store, tutorialData, options = {}) {
    this.store = store;
    this.data = tutorialData || { steps: [] };
    this.steps = this.data.steps || [];
    this.options = options;
    this.unsubscribers = [];
    this._moveStartPos = null;
    this._accumulatedTiles = 0;
  }

  /**
   * Initialize tutorial listeners and state.
   */
  init() {
    const state = this.store.getState();
    let tutState = state.tutorial;

    if (!tutState) {
      tutState = createTutorialState(null, true);
      this.store.setState({ tutorial: tutState });
    }

    if (!tutState.active || tutState.completed) {
      return;
    }

    this._setupListeners();
    this._syncCurrentStep();
  }

  destroy() {
    for (const unsub of this.unsubscribers) {
      if (typeof unsub === 'function') unsub();
    }
    this.unsubscribers = [];
  }

  /**
   * Get current tutorial step definition.
   */
  getCurrentStep() {
    const tutState = this.store.getState()?.tutorial;
    if (!tutState || !tutState.active || tutState.completed) return null;
    return this.steps[tutState.stepIndex] || null;
  }

  /**
   * Check if tutorial is currently active.
   */
  isActive() {
    const tut = this.store.getState()?.tutorial;
    return Boolean(tut && tut.active && !tut.completed);
  }

  /**
   * Check if clock should be paused.
   */
  isClockPaused() {
    const tut = this.store.getState()?.tutorial;
    return Boolean(tut && tut.active && !tut.completed && tut.pausedClock);
  }

  /**
   * Check if player can enter target building (Rule 82 §4.6 Soft-Lock).
   * @param {string} currentMap
   * @param {string} targetMap
   * @returns {{ allowed: boolean, reason?: string }}
   */
  canEnterBuilding(currentMap, targetMap) {
    const step = this.getCurrentStep();
    if (!step) return { allowed: true };

    // Always allow returning to town_hub or home
    if (targetMap === 'town_hub') return { allowed: true };

    const act = step.act;
    const targetMapRequired = step.target?.map || (step.complete?.map);

    // If step explicitly targets this map or current act matches
    if (targetMapRequired === targetMap) {
      return { allowed: true };
    }

    if (act === 'rumah' && targetMap === 'home') return { allowed: true };
    if (act === 'sekolah' && targetMap === 'school') return { allowed: true };
    if (act === 'kota') {
      // In town act, allow target building
      if (step.id === 'T14' && targetMap === 'minimarket') return { allowed: true };
      if (step.id === 'T15' && targetMap === 'toko_kosmetik') return { allowed: true };
      if (step.id === 'T17' && targetMap === 'spbu') return { allowed: true };
      if (step.id === 'T18' && targetMap === 'game_center') return { allowed: true };
    }
    if (act === 'penutup' && targetMap === 'home') return { allowed: true };

    return {
      allowed: false,
      reason: `Selesaikan misi: "${step.title}" terlebih dahulu!`
    };
  }

  /**
   * Get destination coordinates in world for guidance arrow.
   * @param {string} currentMapId
   * @returns {{ mapId: string, x: number, y: number, label: string }|null}
   */
  getTargetInfo(currentMapId) {
    const step = this.getCurrentStep();
    if (!step) return null;

    const target = step.target || {};
    if (target.type === 'none' || target.type === 'hud') {
      return null;
    }

    const targetMap = target.map || currentMapId;

    // 1. If target is on the current map
    if (targetMap === currentMapId) {
      const coords = TARGET_COORDINATES[currentMapId]?.[target.ref];
      if (coords) {
        return {
          mapId: currentMapId,
          x: coords.x,
          y: coords.y,
          label: coords.label || step.title
        };
      }
    }

    // 2. If target is on another map, point to the exit/door leading there
    const doors = TUTORIAL_MAP_GRAPH[currentMapId];
    if (doors) {
      // Direct door to target map
      if (doors[targetMap]) {
        return {
          mapId: currentMapId,
          x: doors[targetMap].x,
          y: doors[targetMap].y,
          label: `Menuju ${targetMap}`
        };
      }
      // If we are indoors, door to town_hub
      if (doors.town_hub) {
        return {
          mapId: currentMapId,
          x: doors.town_hub.x,
          y: doors.town_hub.y,
          label: 'Keluar ke Kota'
        };
      }
    }

    return null;
  }

  /**
   * Complete current step and advance to next.
   */
  advanceStep(reason = 'completed') {
    const state = this.store.getState();
    const tut = state.tutorial;
    if (!tut || !tut.active || tut.completed) return;

    const currentStep = this.steps[tut.stepIndex];
    if (!currentStep) return;

    const nextIndex = tut.stepIndex + 1;
    const isFinished = nextIndex >= this.steps.length;

    const completedSteps = [...tut.completedSteps, currentStep.id];
    const newTutState = {
      ...tut,
      stepIndex: nextIndex,
      completedSteps,
      completed: isFinished,
      active: !isFinished,
      pausedClock: !isFinished,
      stepStartTime: Date.now(),
      stepProgress: {}
    };

    this.store.setState({ tutorial: newTutState });

    // Emit event
    if (isFinished) {
      emit(DOMAIN_EVENTS.TUTORIAL_COMPLETED, { completedSteps });
      this._showTutorialFinishedModal();
    } else {
      emit(DOMAIN_EVENTS.TUTORIAL_STEP_CHANGED, {
        stepIndex: nextIndex,
        step: this.steps[nextIndex],
        prevStep: currentStep
      });
      this._syncCurrentStep();
    }
  }

  /**
   * Skip current step (anti-macet button).
   */
  skipCurrentStep() {
    this.advanceStep('skipped');
  }

  // ── Internal Listeners ────────────────────────────────────────────────────

  _setupListeners() {
    this.unsubscribers.push(
      subscribe(DOMAIN_EVENTS.PLAYER_MOVED, (payload) => this._onPlayerMoved(payload)),
      subscribe(DOMAIN_EVENTS.DIALOGUE_OPENED, (payload) => this._onDialogueOpened(payload)),
      subscribe(DOMAIN_EVENTS.ALLOWANCE_GRANTED, (payload) => this._onAllowanceGranted(payload)),
      subscribe(DOMAIN_EVENTS.ACTIVITY_COMPLETED, (payload) => this._onActivityCompleted(payload)),
      subscribe(DOMAIN_EVENTS.BUDGET_SET, (payload) => this._onBudgetSet(payload)),
      subscribe(DOMAIN_EVENTS.SAVINGS_DEPOSITED, (payload) => this._onSavingsDeposited(payload)),
      subscribe(DOMAIN_EVENTS.MAP_CHANGED, (payload) => this._onMapChanged(payload)),
      subscribe(DOMAIN_EVENTS.PURCHASE_COMPLETED, (payload) => this._onPurchaseCompleted(payload)),
      subscribe(DOMAIN_EVENTS.ITEM_USED, (payload) => this._onItemUsed(payload)),
      subscribe(DOMAIN_EVENTS.VEHICLE_MOUNTED, (payload) => this._onVehicleMounted(payload)),
      subscribe(DOMAIN_EVENTS.REFUELED, (payload) => this._onRefueled(payload)),
      subscribe(DOMAIN_EVENTS.BACKPACK_OPENED, (payload) => this._onBackpackOpened(payload))
    );
  }

  _syncCurrentStep() {
    const step = this.getCurrentStep();
    if (!step) return;

    this._moveStartPos = null;
    this._accumulatedTiles = 0;

    // Check T19 auto-complete if energy already >= 50%
    if (step.id === 'T19') {
      const energy = this.store.getState()?.energy;
      const curEnergy = typeof energy === 'object' ? energy.current : Number(energy || 100);
      if (curEnergy >= 50) {
        setTimeout(() => this.advanceStep('energy_sufficient'), 500);
      }
    }
  }

  _onPlayerMoved(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T01') return;

    const { x, y } = payload || {};
    if (x === undefined || y === undefined) return;

    if (!this._moveStartPos) {
      this._moveStartPos = { x, y };
      return;
    }

    const dx = Math.abs(x - this._moveStartPos.x) / 32;
    const dy = Math.abs(y - this._moveStartPos.y) / 32;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist >= (step.complete?.minDistanceTiles || 3)) {
      this.advanceStep();
    }
  }

  _onDialogueOpened(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T02') return;

    if (payload?.npcId === 'npc_ibu' || payload?.dialogueId?.includes('ibu')) {
      this.advanceStep();
    }
  }

  _onAllowanceGranted(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T03') return;
    this.advanceStep();
  }

  _onActivityCompleted(payload) {
    const step = this.getCurrentStep();
    if (!step) return;

    const actId = payload?.activityId;

    if (step.id === 'T04' && (actId === 'makan_rumah' || actId === 'sarapan_rumah' || actId === 'makan')) {
      this.advanceStep();
    } else if (step.id === 'T09' && (actId === 'pelajaran_sekolah' || actId === 'ikut_pelajaran_sesi1')) {
      this.advanceStep();
    } else if (step.id === 'T12' && (actId === 'pelajaran_sekolah' || actId === 'ikut_pelajaran_sesi2')) {
      this.advanceStep();
    } else if (step.id === 'T13' && (actId === 'baca_perpustakaan' || actId === 'baca_buku' || actId === 'baca_perpus')) {
      this.advanceStep();
    } else if (step.id === 'T18' && (actId === 'main_game' || actId === 'game_arcade')) {
      this.advanceStep();
    } else if (step.id === 'T20' && (actId === 'tidur' || actId === 'sleep')) {
      this.advanceStep();
    }
  }

  _onBudgetSet(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T05') return;
    this.advanceStep();
  }

  _onSavingsDeposited(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T06') return;
    const min = step.complete?.minAmount || 100000;
    if ((payload?.amount || 100000) >= min) {
      this.advanceStep();
    }
  }

  _onMapChanged(payload) {
    const step = this.getCurrentStep();
    if (!step) return;

    const map = payload?.mapId;
    if (step.id === 'T07' && map === 'town_hub') {
      this.advanceStep();
    } else if (step.id === 'T08' && map === 'school') {
      this.advanceStep();
    }
  }

  _onPurchaseCompleted(payload) {
    const step = this.getCurrentStep();
    if (!step) return;

    const shop = payload?.shopId;

    if (step.id === 'T10' && (shop?.includes('kantin'))) {
      this.advanceStep();
    } else if (step.id === 'T14' && (shop?.includes('minimarket'))) {
      const tut = this.store.getState()?.tutorial || {};
      const prog = tut.stepProgress || {};
      prog.purchased = true;
      this.store.setState({ tutorial: { ...tut, stepProgress: prog } });
      if (prog.backpackOpened) this.advanceStep();
    } else if (step.id === 'T15' && (shop?.includes('kosmetik'))) {
      this.advanceStep();
    }
  }

  _onBackpackOpened() {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T14') return;

    const tut = this.store.getState()?.tutorial || {};
    const prog = tut.stepProgress || {};
    prog.backpackOpened = true;
    this.store.setState({ tutorial: { ...tut, stepProgress: prog } });
    if (prog.purchased) this.advanceStep();
  }

  _onItemUsed(payload) {
    const step = this.getCurrentStep();
    if (!step) return;

    if (step.id === 'T11' || step.id === 'T19') {
      this.advanceStep();
    }
  }

  _onVehicleMounted() {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T16') return;
    this.advanceStep();
  }

  _onRefueled(payload) {
    const step = this.getCurrentStep();
    if (!step || step.id !== 'T17') return;
    this.advanceStep();
  }

  /**
   * Skip the ENTIRE tutorial immediately and transition player into a clean,
   * ready-to-play state (allowance received, budget set, Rp150k saved, starter stats).
   */
  skipAll(silent = false) {
    const cur = this.store.getState();
    const patch = buildSkipTutorialPatch(cur);
    this.store.setState(patch);
    this.destroy();

    if (patch.ledger) {
      emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(patch.ledger) });
      emit(DOMAIN_EVENTS.SAVINGS_CHANGED, { savings: getSavings(patch.ledger) });
    }
    if (patch.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, patch.stats);
    if (patch.missions) emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: patch.missions });
    if (patch.energy) emit(DOMAIN_EVENTS.ENERGY_CHANGED, patch.energy);
    emit(DOMAIN_EVENTS.FUEL_CHANGED, { gasoline: patch.gasoline });
    emit(DOMAIN_EVENTS.TUTORIAL_COMPLETED, { skipped: true });

    if (!silent) {
      this._showTutorialFinishedModal(true);
    }
  }

  _showTutorialFinishedModal(wasSkipped = false) {
    const uiContainer = document.getElementById('ui-container') || document.body;
    const modal = document.createElement('div');
    modal.className = 'lj-modal-backdrop tutorial-finish-modal';

    const dialog = document.createElement('div');
    dialog.className = 'lj-modal-dialog';
    dialog.style.cssText = 'max-width:440px;text-align:center;background:linear-gradient(180deg,#FFFDF6 0%,#F7ECDA 100%);border:3px solid #7A4B26;border-radius:16px;padding:22px;color:#3D2616;box-shadow:0 6px 0 #4D2D15,0 14px 36px rgba(0,0,0,0.4);';

    const h2 = document.createElement('h2');
    h2.style.cssText = 'color:#4D2D15;font-size:18px;font-weight:900;margin-bottom:10px;';
    h2.textContent = wasSkipped ? 'Mode Bermain Bebas Siap!' : 'Tutorial Hari Pertama Selesai!';

    const p1 = document.createElement('p');
    p1.style.cssText = 'font-size:13px;line-height:1.5;color:#52341C;margin-bottom:10px;';
    p1.textContent = wasSkipped
      ? 'Tutorial dilewati sepenuhnya! Karaktermu sudah disiapkan: Uang Saku Rp1.000.000 diterima, Tabungan Celengan Rp150.000 terisi, Anggaran bulan ini aktif, Bensin 85%, Energi 100%, dan Stat awal sudah bertambah.'
      : 'Hebat! Kamu telah mempelajari semua dasar kehidupan finansial: menerima uang saku, menyusun anggaran, menabung, mengelola energi, belanja bijak, dan bermotor.';

    const p2 = document.createElement('p');
    p2.style.cssText = 'font-size:12px;color:#7A5638;margin-bottom:16px;';
    p2.textContent = 'Semua lokasi di Kawasan Awal maupun Bus Trans-Harmoni ke Pusat Kota kini bebas kamu jelajahi!';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-finish-tutorial';
    btn.className = 'btn btn-primary';
    btn.style.cssText = 'padding:10px 24px;font-weight:800;';
    btn.textContent = 'Mulai Bermain Bebas';
    btn.addEventListener('click', () => modal.remove());

    dialog.append(h2, p1, p2, btn);
    modal.appendChild(dialog);
    uiContainer.appendChild(modal);
  }
}


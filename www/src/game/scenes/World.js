/**
 * World.js — Main gameplay world scene for Life Journey.
 *
 * ARCHITECTURE (v2):
 * World.js only bootstraps the Phaser scene (player, camera, HUD, lighting).
 * ALL map rendering (ground, walls, buildings, furniture, NPCs) is exclusively
 * handled by MapManager.  World.js keeps NO parallel drawing code for maps.
 * This prevents the interior-over-exterior bleed that occurred before.
 */

import { PlayerController } from '../player.js';
import { NPCManager } from '../npc.js';
import { createHUD } from '../../ui/hud.js';
import { createShopModal, closeShopModal } from '../../ui/shopPanel.js';
import { openSmartphoneMenu, closeSmartphoneMenu, isSmartphoneOpen } from '../../ui/smartphoneMenu.js';
import { openBusStopModal, closeBusStopModal } from '../../ui/busStopModal.js';
import { createMasjidModal, closeMasjidModal } from '../../ui/masjidPanel.js';
import { createWardrobeModal, closeWardrobeModal } from '../../ui/wardrobeModal.js';
import { createAcademicsModal, closeAcademicsModal } from '../../ui/academicsModal.js';
import { openServiceModal, closeServiceModal } from '../../ui/equipmentShopModal.js';
import { openMiniGame, closeMiniGameModal } from '../../ui/miniGames.js';
import { openEndgameModal, closeEndgameModal } from '../../ui/endgameModal.js';
import { recordAcademicActivity, canAttendSeminar, recordSeminarAttended } from '../../domain/academics.js';
import { getEquipmentStatMultipliers } from '../../domain/equipment.js';
import { settleMonthlyBank, repayLoan } from '../../domain/bank.js';
import { getSalaryMultiplierForRank } from '../../domain/promotion.js';
import { normalizeOwnership, payKprInstallment } from '../../domain/homeOwnership.js';
import { syncEndgameMissions } from '../../domain/endgameMissions.js';
import { createDecisionModal, closeDecisionModal, isDecisionModalOpen } from '../../ui/decisionDialog.js';
import { showActivityMomentModal, closeActivityMomentModal, isActivityMomentOpen } from '../../ui/activityMomentModal.js';
import { showMonthlyReportModal, closeMonthlyReportModal } from '../../ui/monthlyReportModal.js';
import { showEndingModal, closeEndingModal } from '../../ui/endingModal.js';
import { showGraduationSummaryModal, closeGraduationSummaryModal } from '../../ui/graduationSummaryModal.js';
import { playStoryChapter, isStoryCutsceneOpen } from '../../ui/storyCutscene.js';
import { LightingSystem } from '../effects/lightingSystem.js';
import { WeatherSystem } from '../effects/weatherSystem.js';
import { AmbientLifeSystem } from '../effects/ambientLifeSystem.js';
import { audioManager } from '../audioManager.js';
import { createProceduralTiles } from '../../assets-gen/groundTiles.js';
import { saveGame } from '../../state/persistence.js';
import {
  addEntry, createAllowanceEntry, createSavingsDepositEntry, createSavingsWithdrawEntry,
  createExpenseEntry, createIncomeEntry, createRezekiEntry, createSalaryEntry, createRentEntry, createTuitionEntry,
  createInvestmentReturnEntry, getCash, getSavings, getInvestmentBalance
} from '../../domain/ledger.js';
import { settleMonthlyInvestments, getTotalPortfolioValue } from '../../domain/investment.js';
import { getWeatherForDate, getWeatherActivityBonus } from '../../domain/weather.js';
import { createEventEngine, pickEvent, consumeEvent, serializeEngine, deserializeEngine } from '../../domain/eventEngine.js';
import { advanceTime, isLocationOpen, formatClock, getTimeUntilWakeup, getTimeOfDay, getAbsoluteDayKey, DEFAULT_OPENING_HOURS } from '../../domain/clock.js';
import { ACTIVITY_STAT_GAINS, applyStatGain, formatStatGainTokens, getEffectiveMaxEnergy } from '../../domain/characterStats.js';
import { claimPendingRezeki, consumeWorkBonus } from '../../domain/blessing.js';
import { checkGraduationEligibility, graduateToPostSMA, buildGraduationClock, normalizeLifeStage } from '../../domain/lifeStage.js';
import { getHousingInfo, normalizeHousing } from '../../domain/housing.js';
import { getJobById, getCollegeTierById, normalizeCareer, computeMonthlyBaseSalary } from '../../domain/career.js';
import { hasSeenChapter, getChapterMeta, getHeartEventChapterForNpc } from '../../domain/story.js';
import { checkEndingEligibility, evaluateLifeEnding } from '../../domain/ending.js';
import { evaluateBudgetAdherence } from '../../domain/evaluation.js';
import { pickActivityMoment } from '../../domain/activityMoments.js';
import {
  NPC_REGISTRY, addAffinityPoints, getNpcAffinity, getMilestoneRewardForStage,
  getHousingDiscountRate, getWorkPayBonusRate, getHomeMealBonusEnergy,
  getGymEnergyDiscount, getCollegeBonusIntel
} from '../../domain/affinity.js';
import { applyMapWardrobeContext } from '../../domain/wardrobe.js';
import { MapManager } from '../mapManager.js';
import { showTimeSkip } from '../../ui/timeSkip.js';
import { startDialogue, chooseOption, getDialogueState, closeDialogue, showQuickDialogue } from '../../ui/dialogueBox.js';
import { buildStrangerBenchDialogue, buildKnownNpcBenchDialogue } from '../../domain/livingWorldDialogues.js';
import { MissionFxManager } from '../effects/missionFx.js';
import { createHotbar } from '../../ui/hotbar.js';
import { changeEnergy, calculateActivityDrain, canPerformActivity, DEFAULT_ENERGY_CONFIG } from '../../domain/energy.js';
import { useItem, createInventory, addItem as domainAddItem } from '../../domain/inventory.js';
import { ITEMS_MAP } from '../../domain/itemsCatalog.js';
import { canMountVehicle, refuelPercent } from '../../domain/vehicle.js';
import { canOrderOjek, createOjekExpense, pickOjekDriver, OJEK_RIDE_MINUTES } from '../../domain/ojekOnline.js';
import { NavigationGrid } from '../navigationGrid.js';
import { findBestInteractionTarget } from '../interactionTarget.js';
import { emit, subscribe, DOMAIN_EVENTS } from '../../domain/events.js';
import { TutorialManager, createTutorialState } from '../../domain/tutorial.js';
import { GuidanceArrowManager } from '../effects/guidanceArrow.js';
import { TutorialBanner } from '../../ui/tutorialBanner.js';

export class World extends Phaser.Scene {
  constructor() {
    super({ key: 'World' });
    this._player = null;
    this._npcManager = null;
    this._interactables = [];
    this._hudElement = null;
    this._tileSize = 32;
    this._promptText = null;
    this._currentInteractable = null;
    this._tutorialManager = null;
    this._guidanceArrow = null;
    this._tutorialBanner = null;
    this._clockTimerMs = 0;
    this._mapManager = null;
    this._missionFx = null;
    this._feedbackUntil = 0;
    this._hotbar = null;
    this._passiveMinuteAccumulator = 0;
    this._parkedMotorProp = null;
    this.keyV = null;
    this.keyEsc = null;
    this._navGrid = null;
    this._initData = null;
    this._unsubscribers = [];
  }

  init(data) {
    this._initData = data || {};
  }

  create() {
    if (typeof window.__LJ_HIDE_LOADER__ === 'function') {
      window.__LJ_HIDE_LOADER__();
    }
    const config = this.cache.json.get('phase1config') || {};
    const store = this.game.registry.get('store');

    this._tileSize = config?.tileSize || 32;

    // Generate procedural tile textures once
    createProceduralTiles(this, this._tileSize);

    // Initial camera size (will be updated when map loads)
    this.cameras.main.setBounds(0, 0, 1280, 768);

    // 1. Spawn Player at a temporary position (MapManager will reposition on load)
    const tmpX = 6 * this._tileSize;
    const tmpY = 10 * this._tileSize;
    this._player = new PlayerController(this, tmpX, tmpY, config);
    this.cameras.main.roundPixels = false;
    this.cameras.main.startFollow(this._player.sprite, false, 0.22, 0.22);

    // v18.0 Exact half-world-pixel (= 1.0 canvas pixel at integer zoom 2.0) camera snap in postupdate:
    // Guarantees EVERY world texel maps to an exact 2x2 canvas block with ZERO walking vibration/glitch!
    this._onPostUpdateSnap = () => {
      const cam = this.cameras?.main;
      if (!cam) return;
      const z = cam.zoom || 2;
      cam.scrollX = Math.round(cam.scrollX * z) / z;
      cam.scrollY = Math.round(cam.scrollY * z) / z;
    };
    this.events.on('postupdate', this._onPostUpdateSnap);
    this.events.once('shutdown', () => {
      if (this._onPostUpdateSnap) this.events.off('postupdate', this._onPostUpdateSnap);
    });

    // 2. NPC Manager (empty until map loads)
    this._npcManager = new NPCManager(this, []);

    // 3. Interaction prompt text (fixed to camera, centered even on ultrawide Android screens)
    this._promptText = this.add.text(0, 0, '', {
      font: 'bold 13px sans-serif',
      fill: '#D9A441',
      stroke: '#121A2E',
      strokeThickness: 3,
      backgroundColor: '#1F2A44',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5, 1.0).setDepth(2000).setScrollFactor(0).setVisible(false);

    this._onWorldResize = () => this._positionPromptText();
    this.scale.on('resize', this._onWorldResize);

    // 4. Keyboard input
    this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyV = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.V);
    this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.keyTab = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    this.keyC = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.keyM = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);

    // 5. v7 Dynamic Day-Sunset-Night Lighting, Streetlamp Illumination & Night Fireflies
    this._lightingSystem = new LightingSystem(this);
    // 5a. v15.0 Dynamic Tropical Weather System (Overcast, Rain Streaks & Puddle Ripples)
    this._weatherSystem = new WeatherSystem(this);
    // 5b. v12.9 Living World Ambient Critters (strolling cats & fluttering butterflies)
    this._ambientLife = new AmbientLifeSystem(this);
    const initialTime = store?.getState()?.clock?.timeOfDay ?? (8 * 60);
    this._updateAmbientLight(initialTime);

    // 6. Initialize MapManager — this is the ONLY thing that draws maps
    const mapsIndex = this.cache.json.get('mapsIndex') || {
      maps: [
        { id: 'town_hub', file: 'data/maps/town_hub.layout.json' },
        { id: 'kota_pusat', file: 'data/maps/kota_pusat.layout.json' },
        { id: 'distrik_kampus', file: 'data/maps/distrik_kampus.layout.json' },
        { id: 'home', file: 'data/maps/home.layout.json' },
        { id: 'school', file: 'data/maps/school.layout.json' },
        { id: 'minimarket', file: 'data/maps/minimarket.layout.json' },
        { id: 'toko_kosmetik', file: 'data/maps/toko_kosmetik.layout.json' },
        { id: 'spbu', file: 'data/maps/spbu.layout.json' },
        { id: 'game_center', file: 'data/maps/game_center.layout.json' },
        { id: 'gym', file: 'data/maps/gym.layout.json' },
        { id: 'masjid', file: 'data/maps/masjid.layout.json' },
        { id: 'kampus', file: 'data/maps/kampus.layout.json' },
        { id: 'kantor', file: 'data/maps/kantor.layout.json' },
        { id: 'hunian_kos', file: 'data/maps/hunian_kos.layout.json' },
        { id: 'apartemen', file: 'data/maps/apartemen.layout.json' }
      ]
    };
    this._mapManager = new MapManager(this, mapsIndex);
    this._missionFx = new MissionFxManager(this);

    // Load initial map: query param / init data first, then saved map, then 'home'
    const savedMap = store?.getState()?.currentMap;
    const savedPos = store?.getState()?.playerPos;
    const startMap = this._initData?.mapId || savedMap || 'home';
    const startSpawn = this._initData?.spawnTarget || ((savedMap && savedPos) ? 'saved' : 'default');
    this._mapManager.loadMap(startMap, startSpawn);

    // 7. Mount DOM HUD (v8.0 Minimalist HUD + All-In-One HarmoniOS Smartphone Suite)
    const uiContainer = document.getElementById('ui-container') || document.body;
    if (store) {
      this._openSmartphone = (initialApp = 'home') => {
        openSmartphoneMenu(uiContainer, store, {
          initialApp,
          onExitToMainMenu: () => this._exitToMainMenu(),
          onSkipAllTutorial: () => {
            if (this._tutorialManager) {
              this._tutorialManager.skipAll(false);
            }
          },
          onOrderOjek: (dest, driver) => this._handleOjekOrder(dest, driver),
          onPlayStoryChapter: (chapterId, replayMode = false) => this._playChapterById(chapterId, replayMode),
          onTriggerEnding: () => this._triggerEndingSequence(),
          onFeedback: (m, d) => this.showPromptFeedback(m, d || 3200)
        });
      };

      this._hudElement = createHUD(
        uiContainer,
        store,
        (app) => this._openSmartphone(typeof app === 'string' && app ? app : 'home'),
        () => this._toggleVehicle()
      );

      // Listen for panel open events from dialogues (opens inside Smartphone frame!)
      this._onOpenPanelEvent = (e) => {
        const p = e.detail?.panel;
        if (p === 'masjid') {
          createMasjidModal(uiContainer, store, (m) => this.showPromptFeedback(m, 4000));
        } else if (p === 'budget') {
          this._openSmartphone('anggaran');
        } else if (p === 'status' || p === 'profil') {
          this._openSmartphone('profil');
        } else if (p === 'relasi') {
          this._openSmartphone('kontak');
        } else if (p === 'karier') {
          this._openSmartphone('karier');
        } else if (p === 'peta') {
          this._openSmartphone('peta');
        } else if (p === 'misi') {
          this._openSmartphone('misi');
        } else if (p === 'panduan') {
          this._openSmartphone('panduan');
        } else if (['academics', 'ukm', 'exam', 'skripsi', 'wisuda'].includes(p)) {
          const uiHost = document.getElementById('ui-container') || document.body;
          const tab = p === 'academics' ? 'overview' : p;
          createAcademicsModal(uiHost, store, {
            initialTab: tab,
            onFeedback: (msg, dur) => this.showPromptFeedback(msg, dur)
          });
        } else if (['equipment', 'bengkel', 'klinik', 'warung', 'umkm_booth', 'bank_kota'].includes(p)) {
          const uiHost = document.getElementById('ui-container') || document.body;
          openServiceModal(p, store, {
            container: uiHost,
            onFeedback: (msg, dur) => this.showPromptFeedback(msg, dur)
          });
        } else if (['promosi', 'rumah', 'festival'].includes(p)) {
          const uiHost = document.getElementById('ui-container') || document.body;
          openEndgameModal(store, { container: uiHost, initialTab: p });
        }
      };
      document.addEventListener('lj:openPanel', this._onOpenPanelEvent);

      // v9.5 Financial Dilemma Event Engine (E01-E11)
      const eventsData = this.cache.json.get('eventsData') || { version: 1, events: [] };
      const initEvState = store.getState();
      if (initEvState?.eventEngine && typeof initEvState.eventEngine.rngState === 'number') {
        this._eventEngine = deserializeEngine(eventsData, initEvState.eventEngine);
      } else {
        this._eventEngine = createEventEngine(eventsData, initEvState?.seed || ((Date.now() & 0x7fffffff) || 1));
      }

      // v7 Multi-Stat Gains & v8.5 Tactile SFX on Activity / Cash / Stats / Savings / Budget!
      this._unsubscribers = [
        subscribe(DOMAIN_EVENTS.ACTIVITY_COMPLETED, (payload) => {
          if (payload?.activityId) {
            this._grantActivityStats(payload.activityId);
            if (payload.activityId !== 'tidur' && payload.activityId !== 'makan_rumah') {
              setTimeout(() => {
                const openedMoment = this._maybeShowActivityMoment(payload.activityId);
                if (!openedMoment) {
                  this._maybeTriggerFinancialEvent('activity', 0.28);
                }
              }, 680);
            }
          }
        }),
        subscribe(DOMAIN_EVENTS.SAVINGS_DEPOSITED, () => {
          this._grantActivityStats('setor_tabungan');
          audioManager.playSfx('coin');
          const cur = store.getState();
          if (cur) {
            const curSav = getSavings(cur.ledger);
            let missions = cur.missions || [];
            let mChanged = false;
            if (curSav >= 100000 && missions.some(m => m.id === 'M4' && !m.completed)) {
              missions = missions.map(m => m.id === 'M4' ? { ...m, completed: true } : m);
              mChanged = true;
            }
            if (curSav >= 2000000 && missions.some(m => m.id === 'M12' && !m.completed)) {
              missions = missions.map(m => m.id === 'M12' ? { ...m, completed: true } : m);
              mChanged = true;
            }
            if (mChanged) {
              store.setState({ missions });
              emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions });
            }
          }
        }),
        subscribe(DOMAIN_EVENTS.REFUELED, () => {
          const cur = store.getState();
          if (cur) {
            const m3 = (cur.missions || []).find(m => m.id === 'M3');
            if (m3 && !m3.completed) {
              const missions = cur.missions.map(m => m.id === 'M3' ? { ...m, completed: true } : m);
              store.setState({ missions });
              emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions });
            }
          }
        }),
        subscribe(DOMAIN_EVENTS.BLESSING_ACTIVATED, () => {
          const cur = store.getState();
          if (cur) {
            const m5 = (cur.missions || []).find(m => m.id === 'M5');
            if (m5 && !m5.completed) {
              const missions = cur.missions.map(m => m.id === 'M5' ? { ...m, completed: true } : m);
              store.setState({ missions });
              emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions });
            }
          }
        }),
        subscribe(DOMAIN_EVENTS.BUDGET_SET, () => {
          const cur = store.getState();
          const clk = cur?.clock || { year: 1, month: 1 };
          const monthKey = `${clk.year || 1}-${clk.month || 1}`;
          if (cur && cur.flags?.lastBudgetRewardMonth !== monthKey) {
            store.setState({ flags: { ...(cur.flags || {}), lastBudgetRewardMonth: monthKey } });
            this._grantActivityStats('susun_anggaran');
          }
          audioManager.playSfx('success');
        }),
        subscribe(DOMAIN_EVENTS.CASH_CHANGED, () => {
          audioManager.playSfx('coin');
        }),
        subscribe(DOMAIN_EVENTS.STATS_CHANGED, () => {
          audioManager.playSfx('stat_up');
        }),
        subscribe(DOMAIN_EVENTS.LIFE_STAGE_CHANGED, () => {
          audioManager.playSfx('success');
        }),
        subscribe(DOMAIN_EVENTS.AFFINITY_CHANGED, (payload) => {
          if (payload?.stageUp && payload?.newStage >= 5 && payload?.npcId) {
            this._handleAffinityMilestone(payload.npcId, payload.newStage);
          }
        })
      ];

      // Trigger Chapter 0 Prolog Cutscene 16:9 automatically for new games!
      if (this._initData?.playProlog && !hasSeenChapter(store.getState()?.story, 'ch0_prolog')) {
        const ch0 = getChapterMeta('ch0_prolog');
        if (ch0) {
          setTimeout(() => {
            playStoryChapter(ch0.file, store, () => {
              const clk = store.getState()?.clock || {};
              audioManager.playForLocation(this._mapManager?.currentMapId || 'home', getTimeOfDay(clk));
            });
          }, 350);
        }
      }

      // 8. Mount DOM Hotbar (Rule 74 §3 — dirty-checked so 1s clock ticks NEVER rebuild Hotbar DOM!)
      this._hotbar = createHotbar(uiContainer, store, (slotIndex) => this._useHotbarItem(slotIndex));
      if (this._hotbar) {
        const initSt = store.getState();
        let prevInvRef = initSt?.inventory;
        let prevEnergyVal = initSt?.energy?.current;
        this._hotbar.update(initSt, ITEMS_MAP);
        this._unsubscribers.push(store.subscribe((st) => {
          if (this._hotbar && st) {
            const invChanged = st.inventory !== prevInvRef;
            const enChanged = st.energy?.current !== prevEnergyVal;
            if (invChanged || enChanged) {
              prevInvRef = st.inventory;
              prevEnergyVal = st.energy?.current;
              this._hotbar.update(st, ITEMS_MAP);
            }
          }
        }));
      }

      // Debounced auto-save (prevents 1-second localStorage flash-I/O stalls on Android!)
      // Saves immediately when map/ledger/story/inventory changes, debounces clock-only ticks to 4.5s.
      let prevMissions = store.getState()?.missions || [];
      let prevSaveMap = store.getState()?.currentMap;
      let prevSaveLedger = store.getState()?.ledger;
      let prevSaveStory = store.getState()?.story;
      let saveDebounceTimer = null;
      this._flushPendingSave = () => {
        if (saveDebounceTimer) {
          clearTimeout(saveDebounceTimer);
          saveDebounceTimer = null;
        }
        const latest = store.getState();
        if (latest) saveGame(latest);
      };
      this._onVisibilitySave = () => {
        if (document.visibilityState === 'hidden') this._flushPendingSave();
      };
      document.addEventListener('visibilitychange', this._onVisibilitySave);
      window.addEventListener('pagehide', this._flushPendingSave);

      this._unsubscribers.push(store.subscribe((st) => {
        if (st) {
          const majorChange = (st.currentMap !== prevSaveMap) ||
            (st.ledger !== prevSaveLedger) ||
            (st.story !== prevSaveStory);
          if (majorChange) {
            prevSaveMap = st.currentMap;
            prevSaveLedger = st.ledger;
            prevSaveStory = st.story;
            if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
            saveGame(st);
          } else if (!saveDebounceTimer) {
            saveDebounceTimer = setTimeout(() => {
              saveDebounceTimer = null;
              const cur = store.getState();
              if (cur) saveGame(cur);
            }, 4500);
          }

          if (st.missions && this._missionFx) {
            for (const m of st.missions) {
              if (m.completed) {
                const prev = prevMissions.find(pm => pm.id === m.id);
                if (!prev || !prev.completed) {
                  this._missionFx.trigger(m.id, m.title);
                }
              }
            }
            prevMissions = st.missions;
          }
        }
      }));

      // 10. Tutorial System (Rule 82)
      const tutData = this.cache.json.get('tutorialPhase1') || {};
      this._tutorialManager = new TutorialManager(store, tutData);
      this._tutorialManager.init();
      this._guidanceArrow = new GuidanceArrowManager(this, this._tutorialManager);
      this._tutorialBanner = new TutorialBanner(store, this._tutorialManager);

      // Trigger mission complete FX on tutorial step change
      this._unsubscribers.push(subscribe(DOMAIN_EVENTS.TUTORIAL_STEP_CHANGED, (payload) => {
        if (payload?.prevStep && this._missionFx) {
          this._missionFx.trigger(payload.prevStep.id, payload.prevStep.title);
        }
      }));
    }

    // 9. Click-to-Move Pathfinding & Interaction (Gate H5)
    this._initNavGrid();
    this.input.on('pointerdown', (pointer) => {
      if (pointer.button !== 0) return;
      this._handleClickToMove(pointer);
    });

    // Debug hook
    this._setupDebug(config);
  }

  update(time, delta) {
    if (this._isExhaustionSequenceRunning) return;

    // Clamp huge delta spikes after tab/app resume so movement/clock never jumps wildly
    const safeDelta = Math.min(Math.max(delta || 0, 0), 100);

    // Update dynamic night lighting, streetlamps & fireflies (daytime fast-path = 0 GPU cost!)
    const store = this.game.registry.get('store');
    const stNow = store?.getState?.();
    const timeOfDay = stNow?.clock?.timeOfDay ?? 480;
    if (this._lightingSystem) {
      this._lightingSystem.update(timeOfDay, safeDelta, time);
    }
    const curWeather = getWeatherForDate(stNow?.clock || {}, stNow?.seed || 77);
    const isExtNow = this._mapManager?.currentLayout?.type === 'exterior'
      || this._mapManager?.currentMapId === 'town_hub'
      || this._mapManager?.currentMapId === 'kota_pusat'
      || this._mapManager?.currentMapId === 'distrik_kampus';
    if (this._weatherSystem) {
      this._weatherSystem.update(curWeather, isExtNow, safeDelta, time);
    }
    if (this._ambientLife) {
      const weatherId = curWeather?.id || 'cerah';
      this._ambientLife.update(timeOfDay, safeDelta, time, { clock: stNow?.clock || {}, weatherId });
    }
    // v27.0 Procedural Ambient Soundscape (rain patter & river/lake babble, throttled ~4Hz!)
    if (time - (this._lastAmbAudioMs || 0) >= 250) {
      this._lastAmbAudioMs = time;
      const mId = this._mapManager?.currentMapId || '';
      const px = this._player?.x || 0;
      const py = this._player?.y || 0;
      const nearWater = (mId === 'distrik_kampus' && py >= 1050 && py <= 1520)
        || (mId === 'kota_pusat' && px <= 920 && py >= 1200)
        || (mId === 'town_hub' && px >= 1250 && py >= 500 && py <= 950);
      audioManager.updateAmbientSoundscape({ isExterior: isExtNow, weatherId: curWeather?.id || 'cerah', nearWater });
    }
    // v27.0 Gentle outdoor rain fatigue if player walks without Payung Lipat equipment
    if (isExtNow && curWeather?.isRainy && this._player?.moving && !getEquipmentStatMultipliers(stNow?.equipment).rainProtected) {
      this._rainDrainAccMs = (this._rainDrainAccMs || 0) + safeDelta;
      if (this._rainDrainAccMs >= 55000) {
        this._rainDrainAccMs = 0;
        const curE = stNow?.energy || { current: 100, max: 100 };
        const eRes = changeEnergy(curE, -1);
        store?.setState({ energy: eRes.state });
        emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
      }
    }

    // Cached/lightweight overlay check (avoids 240 DOM tree querySelector scans per second!)
    const storyOpen = isStoryCutsceneOpen();
    const phoneOpen = isSmartphoneOpen();
    if (!this._dialogueEl || !this._dialogueEl.isConnected) {
      this._dialogueEl = document.getElementById('dialogue-overlay');
    }
    const dialogueOpen = Boolean(this._dialogueEl && this._dialogueEl.classList.contains('visible'));
    if (time - (this._lastModalCheckMs || 0) >= 80) {
      this._lastModalCheckMs = time;
      this._modalOpenCached = Boolean(document.querySelector('.lj-modal-backdrop'));
    }
    const modalOpen = Boolean(this._modalOpenCached);
    const uiBlocking = storyOpen || phoneOpen || dialogueOpen || modalOpen;

    if (this._player) {
      if (!storyOpen && !dialogueOpen) {
        if (this.keyM && Phaser.Input.Keyboard.JustDown(this.keyM)) {
          if (phoneOpen) closeSmartphoneMenu();
          else if (!modalOpen && this._openSmartphone) this._openSmartphone('home');
        }
        if (this.keyC && Phaser.Input.Keyboard.JustDown(this.keyC)) {
          if (phoneOpen) closeSmartphoneMenu();
          else if (this._openSmartphone) this._openSmartphone('profil');
        }
        if (this.keyR && Phaser.Input.Keyboard.JustDown(this.keyR)) {
          if (phoneOpen) closeSmartphoneMenu();
          else if (this._openSmartphone) this._openSmartphone('kontak');
        }
      }

      if (uiBlocking) {
        this._player.vx = 0;
        this._player.vy = 0;
        this._player.moving = false;
        this._player._animate(safeDelta);
        return;
      }

      if (this.keyV && Phaser.Input.Keyboard.JustDown(this.keyV)) {
        this._toggleVehicle();
      }
      if (this.keyEsc && Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
        this._player.clearPath();
      }
      const colliders = this._mapManager ? this._mapManager.getColliderRects() : [];
      this._player.update(safeDelta, colliders);
      if (this._mapManager?.updateOcclusionFade && this._player.sprite) {
        this._mapManager.updateOcclusionFade(this._player.sprite.x, this._player.sprite.y, safeDelta);
      }
      if (this._player.moving && this._player.sprite && (time - (this._lastMoveEmitMs || 0) >= 100)) {
        this._lastMoveEmitMs = time;
        emit(DOMAIN_EVENTS.PLAYER_MOVED, { x: this._player.sprite.x, y: this._player.sprite.y });
      }
      // Check interactables every frame if pressing E/Space, otherwise throttle proximity scan to ~12 Hz!
      const interactKeyPressed = (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) ||
        (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace));
      if (interactKeyPressed) {
        this._triggerCurrentInteraction();
      } else if (time - (this._lastInteractScanMs || 0) >= 85) {
        this._lastInteractScanMs = time;
        this._checkInteractables();
      }
      if (this._npcManager) {
        this._npcManager.update(time, this._player, safeDelta, curWeather);
      }
      if (this._guidanceArrow && (time - (this._lastGuidanceMs || 0) >= 120)) {
        this._lastGuidanceMs = time;
        this._guidanceArrow.update(this._mapManager?.currentMapId || 'home');
      }
      this._updateGameClock(safeDelta);
    }
  }

  _updateGameClock(delta) {
    // v7.5: Waktu berjalan real-time di luar ruangan bangunan (peta kota / exterior),
    // sedangkan di dalam ruangan (interior) jam santai berhenti dan hanya maju saat beraktivitas.
    const isExterior = this._mapManager?.currentLayout?.type === 'exterior'
      || this._mapManager?.currentMapId === 'town_hub';

    if (!isExterior || this._tutorialManager?.isClockPaused()) {
      this._clockTimerMs = 0;
      return;
    }

    this._clockTimerMs += delta;

    // 1000ms real time = 1 menit game (1 real second = 1 game min)
    if (this._clockTimerMs >= 1000) {
      const minutesToAdvance = Math.floor(this._clockTimerMs / 1000);
      this._clockTimerMs %= 1000;

      const store = this.game.registry.get('store');
      if (!store) return;
      const state = store.getState();
      if (!state || !state.clock) return;

      const { clock: newClock, events } = advanceTime(state.clock, minutesToAdvance, 'tick');
      this._updateEnergyDrain(minutesToAdvance, 'tick');

      store.setState({
        clock: newClock
      });

      if (events && events.length > 0) {
        this._handleClockEvents(events);
      }

      this._updateAmbientLight(newClock.timeOfDay);
      this._mapManager?.syncNPCsForTime?.();
    }
  }

  /**
   * Process clock lifecycle events: monthly rent, monthly college tuition (UKT),
   * Mission M6 (end-of-month positive cash), and yearly age increment!
   */
  _handleClockEvents(events = []) {
    if (!Array.isArray(events) || events.length === 0) return;
    const store = this.game.registry.get('store');
    if (!store) return;

    for (const ev of events) {
      if (!ev) continue;

      if (ev.type === 'dayChanged') {
        const cur = store.getState();
        if (cur) {
          const clk = cur.clock || { day: 1, month: 1, totalDays: 1, timeOfDay: 360 };
          const totalDaysNow = clk.totalDays ?? ((clk.month - 1) * 30 + clk.day);
          const flags = { ...(cur.flags || {}) };
          let ledger = cur.ledger;
          let changed = false;

          // Resolve pending friend loan (E10) when due
          if (flags.pendingLoan && totalDaysNow >= (flags.pendingLoan.dueTotalDay || 0)) {
            const loan = flags.pendingLoan;
            delete flags.pendingLoan;
            changed = true;
            if (Math.random() <= (loan.returnChance ?? 0.7)) {
              const inc = createIncomeEntry(clk.day, clk.month, loan.amount, 'Pengembalian pinjaman teman', clk.timeOfDay || 360);
              const lRes = addEntry(ledger, inc);
              if (!lRes.error) {
                ledger = lRes.ledger;
                this.showPromptFeedback(`Temanmu menepati janji & mengembalikan Rp${loan.amount.toLocaleString('id-ID')}!`, 4500);
              }
            } else {
              this.showPromptFeedback(`Sayang sekali, temanmu belum bisa mengembalikan pinjaman Rp${loan.amount.toLocaleString('id-ID')}.`, 4500);
            }
          }

          // Resolve pending delayed class fee (E03 iuran_pending) when due!
          const absNow = getAbsoluteDayKey(clk);
          if (flags.iuran_pending && absNow >= (flags.iuranPendingDueDay || 0)) {
            flags.iuran_pending = false;
            delete flags.iuranPendingDueDay;
            changed = true;
            setTimeout(() => {
              const uiC = document.getElementById('ui-container') || document.body;
              if (isStoryCutsceneOpen() || isDecisionModalOpen() || isActivityMomentOpen()) return;
              const dueEvent = {
                id: 'E03_DUE',
                name: 'tagihan_iuran_kelas',
                learningTag: 'komitmen pembayaran',
                text: 'Sudah seminggu sejak kamu minta tunda iuran kelas Rp25.000. Bendahara kelas menagih dengan sopan hari ini.',
                choices: [
                  {
                    id: 'bayar_lunas',
                    text: 'Bayar lunas Rp25.000 sekarang',
                    effects: [{ type: 'ledger', amount: -25000, categoryId: 'sekolah', description: 'Pelunasan iuran kelas tertunda' }],
                    metrics: ['disiplin'],
                    feedback: 'Lega! Janji terbayar lunas dan teman-teman tetap percaya padamu.'
                  },
                  {
                    id: 'mangkir',
                    text: 'Beralasan lagi & tidak bayar',
                    effects: [{ type: 'penalty_reputation', amount: -10 }],
                    feedback: 'Bendahara hanya mengangguk pelan. Budi & Rani terlihat kecewa karena kamu mengingkari janji.'
                  }
                ]
              };
              createDecisionModal(uiC, dueEvent, store.getState(), (ch) => this._resolveFinancialEventChoice(dueEvent, ch));
            }, 900);
          }

          if (changed) {
            store.setState({ ledger, flags });
            if (ledger !== cur.ledger) {
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(ledger) });
            }
          }

          // Trigger a daily real-life financial dilemma (E01-E11) with gentle delay
          setTimeout(() => this._maybeTriggerFinancialEvent('dayChanged', 0.65), 1400);
        }
      }

      if (ev.type === 'monthChanged') {
        const cur = store.getState();
        if (!cur) continue;
        let ledger = cur.ledger;
        const clk = cur.clock || { day: 1, month: ev.newMonth || 2, timeOfDay: 360 };
        const updates = {};
        const notices = [];

        // 1. Complete Mission M6 ("Pertahankan Kas > Rp0 Sampai Akhir Bulan")
        if (getCash(ledger) > 0) {
          const m6 = (cur.missions || []).find(m => m.id === 'M6');
          if (m6 && !m6.completed) {
            updates.missions = (cur.missions || []).map(m => m.id === 'M6' ? { ...m, completed: true } : m);
            updates.month1NoBroke = true;
            notices.push('Misi M6 Selesai (Kas positif di akhir bulan)!');
          }
        }

        // Helper: pay mandatory Post-SMA monthly bill from Cash, falling back to Savings auto-withdraw if needed
        const payMonthlyBill = (amount, makeEntryFn, label) => {
          if (amount <= 0) return { paid: true };
          let cash = getCash(ledger);
          if (cash < amount) {
            const shortfall = amount - cash;
            const sav = getSavings(ledger);
            if (sav >= shortfall) {
              const wdRes = addEntry(ledger, createSavingsWithdrawEntry(clk.day, ev.newMonth, shortfall, clk.timeOfDay || 360));
              if (!wdRes.error) {
                ledger = wdRes.ledger;
                notices.push(`Tarik Tabungan Rp${shortfall.toLocaleString('id-ID')} untuk ${label}`);
              }
            }
          }
          if (getCash(ledger) >= amount) {
            const billRes = addEntry(ledger, makeEntryFn());
            if (!billRes.error) {
              ledger = billRes.ledger;
              notices.push(`${label} -Rp${amount.toLocaleString('id-ID')}`);
              return { paid: true };
            }
          }
          notices.push(`Tunggakan ${label} Rp${amount.toLocaleString('id-ID')} (Kas & Tabungan kurang!)`);
          return { paid: false };
        };

        const ls = normalizeLifeStage(cur.lifeStage, clk);
        // 1a-bank. v25.0 Monthly Bank Kota Deposit Interest & Loan Installments
        const bankRes = settleMonthlyBank(cur.bank, ev.newMonth, clk.year || 1);
        if (bankRes.settled) {
          let nextBank = bankRes.bank;
          if (bankRes.totalInterestEarned > 0) {
            notices.push(`Bunga Deposito Bank Kota +Rp${bankRes.totalInterestEarned.toLocaleString('id-ID')}`);
          }
          for (const due of bankRes.dueInstallments) {
            const pRes = payMonthlyBill(
              due.amount,
              () => createExpenseEntry(clk.day, ev.newMonth, 'lainLain', due.amount, `Cicilan ${due.label}`, 360),
              `Cicilan ${due.label}`
            );
            if (pRes.paid) {
              nextBank = repayLoan(nextBank, due.loanId, due.amount).bank;
            } else {
              nextBank = { ...nextBank, creditScore: Math.max(20, (nextBank.creditScore || 100) - 5) };
            }
          }
          updates.bank = nextBank;
        }
        // 1a. v15.0 Monthly Investment Compounding & Market Settlement (runs for both SMA & Post-SMA!)
        if (getTotalPortfolioValue(cur.investment) > 0) {
          const invRes = settleMonthlyInvestments(cur.investment, ev.newMonth, clk.year || 1, cur.seed || 42);
          if (invRes.settled) {
            updates.investment = invRes.investment;
            if (invRes.totalDelta !== 0) {
              const curInvBal = getInvestmentBalance(ledger);
              const safeDelta = invRes.totalDelta < 0
                ? -Math.min(curInvBal, Math.abs(invRes.totalDelta))
                : invRes.totalDelta;
              if (safeDelta !== 0) {
                const desc = safeDelta > 0
                  ? `Imbal hasil bulanan investasi (${invRes.marketMood})`
                  : `Koreksi pasar investasi (${invRes.marketMood})`;
                const retEntry = createInvestmentReturnEntry(clk.day, ev.newMonth, safeDelta, desc, 360);
                const rAdd = addEntry(ledger, retEntry);
                if (!rAdd.error) ledger = rAdd.ledger;
              }
              const sign = invRes.totalDelta >= 0 ? '+' : '-';
              notices.push(`Investasi ${sign}Rp${Math.abs(invRes.totalDelta).toLocaleString('id-ID')} (${invRes.marketMood})`);
            }
          }
        }

        if (ls.stage === 'post_sma') {
          // 1b. Hybrid Monthly Base Salary for Full-Time Job (v14.0)
          let cState = normalizeCareer(cur.career);
          const salRes = computeMonthlyBaseSalary(cState);
          if (salRes.amount > 0) {
            const salEntry = createSalaryEntry(clk.day, ev.newMonth, salRes.amount, salRes.message, 360, false);
            const sRes = addEntry(ledger, salEntry);
            if (!sRes.error) {
              ledger = sRes.ledger;
              notices.push(salRes.message);
            }
          } else if (salRes.tier === 'warning' && salRes.message) {
            notices.push(salRes.message);
          }

          // 2. Post-SMA Monthly Housing Rent (with Bu Ratna ♥5/♥7 Friendship Discount!)
          const hState = normalizeHousing(cur.housing);
          const hInfo = getHousingInfo(hState);
          if (hInfo.monthlyRent > 0 && hState.lastRentPaidMonth !== ev.newMonth) {
            const rentDisc = getHousingDiscountRate(cur.affinity);
            const finalRent = rentDisc > 0
              ? Math.round((hInfo.monthlyRent * (1 - rentDisc)) / 5000) * 5000
              : hInfo.monthlyRent;
            const rentLabel = rentDisc > 0
              ? `Sewa ${hInfo.name} (Diskon Bu Ratna ${Math.round(rentDisc * 100)}%)`
              : `Sewa ${hInfo.name}`;
            const res = payMonthlyBill(
              finalRent,
              () => createRentEntry(clk.day, ev.newMonth, finalRent, rentLabel, clk.timeOfDay || 360),
              rentLabel
            );
            updates.housing = {
              ...hState,
              lastRentPaidMonth: res.paid ? ev.newMonth : hState.lastRentPaidMonth,
              rentOverdue: !res.paid
            };
            if (res.paid) {
              const baseMissions = updates.missions || cur.missions || [];
              if (baseMissions.some(m => m.id === 'M11' && !m.completed)) {
                updates.missions = baseMissions.map(m => m.id === 'M11' ? { ...m, completed: true } : m);
              }
            }
          }

          // 3. Post-SMA Monthly College Tuition (UKT/SPP) + reset monthly attendance counters
          let tuitionOverdue = cState.tuitionOverdue;
          let lastTuitionPaidMonth = cState.lastTuitionPaidMonth;
          if (cState.collegeTierId && cState.lastTuitionPaidMonth !== ev.newMonth) {
            const tier = getCollegeTierById(cState.collegeTierId);
            if (tier && tier.monthlyTuition > 0) {
              const res = payMonthlyBill(
                tier.monthlyTuition,
                () => createTuitionEntry(clk.day, ev.newMonth, tier.monthlyTuition, tier.name, clk.timeOfDay || 360),
                `UKT ${tier.name}`
              );
              lastTuitionPaidMonth = res.paid ? ev.newMonth : cState.lastTuitionPaidMonth;
              tuitionOverdue = !res.paid;
            }
          }
          updates.career = {
            ...cState,
            lastTuitionPaidMonth,
            tuitionOverdue,
            shiftsThisMonth: 0,
            classesThisMonth: 0
          };

          // 4. v26.0 Monthly KPR Dream Home Installment (when owned via KPR)
          const ownState = normalizeOwnership(cur.ownership);
          if (ownState.owned && ownState.kprRemaining > 0) {
            const kprAmt = Math.min(ownState.kprRemaining, ownState.kprMonthlyPayment || 500000);
            const kRes = payMonthlyBill(
              kprAmt,
              () => createRentEntry(clk.day, ev.newMonth, kprAmt, 'Cicilan KPR Rumah Impian', clk.timeOfDay || 360),
              'Cicilan KPR Rumah Impian'
            );
            if (kRes.paid) {
              updates.ownership = payKprInstallment(ownState, kprAmt).ownership;
            }
          }

          // 5. v26.0 Sync long-term missions M14–M20 automatically
          const mRes = syncEndgameMissions({ ...cur, ...updates, ledger });
          updates.missions = mRes.missions;
        }

        if (ledger !== cur.ledger) {
          updates.ledger = ledger;
        }
        if (Object.keys(updates).length > 0) {
          store.setState(updates);
          if (updates.ledger) {
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(updates.ledger) });
            emit(DOMAIN_EVENTS.SAVINGS_CHANGED, { savings: getSavings(updates.ledger) });
          }
          if (updates.missions) {
            emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: updates.missions });
          }
        }
        if (notices.length > 0) {
          this.showPromptFeedback(`Bulan ${ev.newMonth}: ${notices.join(' · ')}`, 5200);
        } else {
          this.showPromptFeedback(`Selamat datang di Bulan ${ev.newMonth}! Jangan lupa cek anggaran & uang saku.`, 4200);
        }

        // v9.5 Automatically present the Monthly Financial Evaluation Report Card!
        const completedMonth = ev.oldMonth || Math.max(1, (ev.newMonth || 2) - 1);
        const uiContainer = document.getElementById('ui-container') || document.body;
        const reportNotices = [...notices];
        setTimeout(() => {
          if (isStoryCutsceneOpen() || document.querySelector('#dialogue-overlay.visible')) return;
          showMonthlyReportModal(uiContainer, store.getState(), completedMonth, {
            notices: reportNotices,
            onClose: () => {
              // v10.0 Auto-prompt Bab 5 & Epilogue when Post-SMA enters Month 3+ for the first time!
              const latest = store.getState();
              if ((ev.newMonth || 1) >= 3 && latest?.lifeStage?.stage === 'post_sma' &&
                !hasSeenChapter(latest.story, 'ch5_puncak_kemandirian')) {
                setTimeout(() => this._triggerEndingSequence(), 450);
              }
            }
          });
        }, 600);
      }

      if (ev.type === 'yearChanged') {
        const cur = store.getState();
        if (!cur) continue;
        const ls = normalizeLifeStage(cur.lifeStage, cur.clock);
        const nextLS = { ...ls, age: Math.max(ls.age + 1, 17 + ((ev.newYear || 1) - 1)) };
        store.setState({ lifeStage: nextLS });
        emit(DOMAIN_EVENTS.LIFE_STAGE_CHANGED, nextLS);
        this.showPromptFeedback(`Selamat Ulang Tahun! Usiamu kini ${nextLS.age} tahun!`, 4500);
      }
    }
  }

  _updateAmbientLight(timeOfDay) {
    const resolvedTime = typeof timeOfDay === 'number'
      ? timeOfDay
      : (this.game.registry.get('store')?.getState()?.clock?.timeOfDay ?? 480);
    if (this._lightingSystem) {
      this._lightingSystem.update(resolvedTime, 16);
    }
    // Dynamic Day <-> Night BGM crossfade while walking outdoors (town_hub, kota_pusat & distrik_kampus)
    const mapId = this._mapManager?.currentMapId;
    if ((mapId === 'town_hub' || mapId === 'kota_pusat' || mapId === 'distrik_kampus') && !isStoryCutsceneOpen()) {
      const phase = getTimeOfDay({ timeOfDay: resolvedTime });
      const nightKey = phase === 'malam' ? 'malam' : 'siang';
      if (this._lastBgmPhase !== `${mapId}:${nightKey}`) {
        this._lastBgmPhase = `${mapId}:${nightKey}`;
        audioManager.playForLocation(mapId, phase);
      }
    }
  }

  /**
   * Called by MapManager right after a map loads:
   *  1. Claims pending Masjid Rezeki Blessing when player returns Home!
   *  2. Triggers Story Chapters (Bab 1 at School, Bab 2 at Masjid) on first visit!
   */
  _onMapLoaded(mapId) {
    const store = this.game.registry.get('store');
    if (!store) return;
    const st = store.getState();

    // 1. Masjid Rezeki Blessing -> Parents give extra money upon returning Home!
    if (mapId === 'home' && st.blessing?.pendingRezeki) {
      const claim = claimPendingRezeki(st.blessing);
      if (claim.triggered && claim.amount > 0) {
        const clk = st.clock || { day: 1, month: 1, timeOfDay: 480 };
        const entry = createRezekiEntry(clk.day, clk.month, claim.amount, 'Rezeki tambahan dari Ayah & Ibu (Doa Masjid)', clk.timeOfDay);
        const res = addEntry(st.ledger, entry);
        if (!res.error) {
          store.setState({ ledger: res.ledger, blessing: claim.blessing });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(res.ledger) });
          emit(DOMAIN_EVENTS.BLESSING_TRIGGERED, { type: 'rezeki', amount: claim.amount });
          this.showPromptFeedback(`🤲 ${claim.message}`, 5000);
          this._spawnFloatingBadge(`+Rp${claim.amount.toLocaleString('id-ID')} Rezeki!`, '#FFD700');
        }
      }
    }

    // 1b. Complete Post-SMA Mission M8 upon arriving at Pusat Kota OR Universitas Barox!
    if ((mapId === 'kota_pusat' || mapId === 'distrik_kampus') && st.lifeStage?.stage === 'post_sma') {
      const m8 = (st.missions || []).find(m => m.id === 'M8');
      if (m8 && !m8.completed) {
        const nextMissions = st.missions.map(m => m.id === 'M8' ? { ...m, completed: true } : m);
        store.setState({ missions: nextMissions });
        emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextMissions });
      }
    }

    // 1c. v23.0 Contextual Auto-Outfit & Daily Outfit Stat Bonus
    const latestForOutfit = store.getState();
    const wRes = applyMapWardrobeContext(
      latestForOutfit.wardrobe,
      mapId,
      latestForOutfit.clock || {},
      latestForOutfit.lifeStage
    );
    if (this._player?.applyOutfit) {
      this._player.applyOutfit(wRes.wardrobe.currentOutfit);
    }
    const outfitUpdates = { wardrobe: wRes.wardrobe };
    if (wRes.bonusGranted && Object.keys(wRes.statGains).length > 0) {
      const statRes = applyStatGain(latestForOutfit.stats, wRes.statGains, null, 0);
      outfitUpdates.stats = statRes.stats;
    }
    if (wRes.changed || wRes.bonusGranted) {
      store.setState(outfitUpdates);
      if (outfitUpdates.stats) {
        emit(DOMAIN_EVENTS.STATS_CHANGED, outfitUpdates.stats);
      }
      if (wRes.message) {
        this.showPromptFeedback(wRes.message, 3400);
        if (wRes.bonusGranted) {
          this._spawnFloatingBadge(wRes.message, '#93C5FD');
        }
      }
    }

    // 2. Story Cutscene Auto-Triggers (v10.0 Main Arc + Building Intros for BOTH Male & Female!)
    const gender = (st.character?.gender === 'f' || st.gender === 'f') ? 'f' : 'm';
    const tutDone = !st.tutorial?.active || Boolean(st.tutorial?.completed);
    const clk = st.clock || { day: 1, month: 1, totalDays: 0 };
    const totalDays = Math.max(clk.totalDays ?? 0, ((clk.month || 1) - 1) * 30 + ((clk.day || 1) - 1));
    const isPostSma = st.lifeStage?.stage === 'post_sma';

    let nextChapterId = null;

    // Priority A: Bab 4 (Post-SMA first arrival inside any Pusat Kota building)
    if (isPostSma && ['hunian_kos', 'apartemen', 'kampus', 'kantor'].includes(mapId) &&
      !hasSeenChapter(st.story, 'ch4_langkah_mandiri')) {
      nextChapterId = 'ch4_langkah_mandiri';
    }
    // Priority B: Bab 1.5 (FOMO Dilemma at School or Pixel Arena on Day 6+)
    else if (tutDone && !isPostSma && totalDays >= 5 && ['school', 'game_center'].includes(mapId) &&
      hasSeenChapter(st.story, 'ch1_sekolah') && !hasSeenChapter(st.story, 'ch1b_ujian_fomo')) {
      nextChapterId = 'ch1b_ujian_fomo';
    }
    // Priority C: Bab 2.5 (Emotional Emergency Fund Crisis at Home on Day 12+ or Month 2+)
    else if (tutDone && mapId === 'home' && totalDays >= 11 &&
      !hasSeenChapter(st.story, 'ch2b_dana_darurat')) {
      nextChapterId = 'ch2b_dana_darurat';
    }
    // Priority D: First-visit Building Intro Chapters
    else {
      const BUILDING_INTRO_STORY = {
        school: { id: 'ch1_sekolah', genders: ['m', 'f'] },
        masjid: { id: 'ch2_masjid', genders: ['m', 'f'] },
        minimarket: { id: 'ch_intro_minimarket', genders: ['m', 'f'] },
        spbu: { id: 'ch_intro_spbu', genders: ['m', 'f'] },
        toko_kosmetik: { id: 'ch_intro_kosmetik', genders: ['m', 'f'] },
        gym: { id: 'ch_intro_gym', genders: ['m', 'f'] },
        game_center: { id: 'ch_intro_arcade', genders: ['m', 'f'] },
        distrik_kampus: { id: 'ch_intro_kampus', genders: ['m', 'f'] }
      };
      const introEntry = BUILDING_INTRO_STORY[mapId];
      const introChapterId = (introEntry && introEntry.genders.includes(gender)) ? introEntry.id : null;
      if (introChapterId && !hasSeenChapter(st.story, introChapterId)) {
        nextChapterId = introChapterId;
      }
    }

    if (nextChapterId) {
      const ch = getChapterMeta(nextChapterId);
      if (ch) {
        setTimeout(() => {
          if (this._mapManager?.currentMapId !== mapId) return;
          if (isStoryCutsceneOpen() || document.querySelector('#dialogue-overlay.visible')) return;
          playStoryChapter(ch.file, store, (rewards) => {
            const activeMapId = this._mapManager?.currentMapId || mapId;
            audioManager.playForLocation(activeMapId, getTimeOfDay(store.getState()?.clock || {}));
            this._mapManager?.syncNPCsForTime?.();
            saveGame(store.getState());
            if (Array.isArray(rewards) && rewards.length > 0) {
              this.showPromptFeedback(`Bab selesai! ${rewards.join(' · ')}`, 4400);
            }
          });
        }, 350);
      }
    }
  }

  /**
   * v10.0 Play any story / Heart Event chapter by ID cleanly (from Smartphone Kontak or triggers).
   */
  _playChapterById(chapterId, replayMode = false) {
    const store = this.game.registry.get('store');
    const ch = getChapterMeta(chapterId);
    if (!store || !ch) return false;
    closeSmartphoneMenu();
    return playStoryChapter(ch.file, store, (rewards) => {
      const activeMapId = this._mapManager?.currentMapId || store.getState()?.currentMap || 'home';
      audioManager.playForLocation(activeMapId, getTimeOfDay(store.getState()?.clock || {}));
      saveGame(store.getState());
      if (Array.isArray(rewards) && rewards.length > 0) {
        this.showPromptFeedback(`Cerita selesai! ${rewards.join(' · ')}`, 4400);
      }
    }, { replayMode });
  }

  /**
   * v23.0 Stage 5 / 7 / 10 Affinity Milestone Handler — unlocks dedicated Heart Events (ALL 15 NPCs),
   * Friendship Perks, and permanent Stage 7 & Stage 10 stat milestone rewards!
   */
  _handleAffinityMilestone(npcId, newStage = 5) {
    const store = this.game.registry.get('store');
    if (!store) return;
    const st = store.getState();
    const npcName = NPC_REGISTRY[npcId]?.name || 'Teman';

    // Stage 7 & Stage 10 Permanent Milestone Stat Rewards
    if (newStage === 7 || newStage === 10) {
      const reward = getMilestoneRewardForStage(npcId, newStage);
      const flagKey = `affinity_milestone_${npcId}_s${newStage}`;
      if (reward && !st.flags?.[flagKey]) {
        const updates = {
          flags: { ...(st.flags || {}), [flagKey]: true }
        };
        if (reward.statGains && Object.keys(reward.statGains).length > 0) {
          const statRes = applyStatGain(st.stats, reward.statGains, null, 0);
          updates.stats = statRes.stats;
        }
        store.setState(updates);
        if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
        saveGame(store.getState());
        this.showPromptFeedback(`♥ Tahap ${newStage} (${npcName}) — ${reward.title}! ${reward.desc}`, 5600);
        this._spawnFloatingBadge(`♥${newStage} ${reward.title}!`, '#FFD700');
        audioManager.playSfx('success');
      }
      return;
    }

    // Stage 5 Heart Event + Permanent Friendship Perk Unlock
    const heartCh = getHeartEventChapterForNpc(npcId);
    const perk5 = getMilestoneRewardForStage(npcId, 5);
    if (heartCh && !hasSeenChapter(st.story, heartCh.id)) {
      const perkNote = perk5 ? ` · Perk Aktif: ${perk5.title}!` : '';
      this.showPromptFeedback(`Side-Story Tahap 5 "${heartCh.title}" TERBUKA! Cek aplikasi Relasi di HP${perkNote}`, 5600);
      this._spawnFloatingBadge(`♥5 Side-Story ${npcName}!`, '#F472B6');
      audioManager.playSfx('success');
      return;
    }

    const flagKey = `heart5_bonus_${npcId}`;
    if (!st.flags?.[flagKey]) {
      const statRes = applyStatGain(st.stats, { komunikasi: 3, finansial: 2 }, null, 0);
      store.setState({
        stats: statRes.stats,
        flags: { ...(st.flags || {}), [flagKey]: true }
      });
      emit(DOMAIN_EVENTS.STATS_CHANGED, statRes.stats);
      saveGame(store.getState());
      this.showPromptFeedback(`Keakraban Tahap 5 dengan ${npcName}! Bonus +3 Komunikasi & +2 Finansial!`, 4800);
      audioManager.playSfx('success');
    }
  }

  /**
   * v10.0 Climax & 3 Life Endings Sequence:
   * Plays Bab 5 -> evaluates Life Ending (I/II/III) -> plays Ending 16:9 Cutscene -> opens Citampi Epilogue Modal!
   */
  _triggerEndingSequence() {
    const store = this.game.registry.get('store');
    if (!store) return false;
    closeSmartphoneMenu();
    closeMonthlyReportModal();

    const uiContainer = document.getElementById('ui-container') || document.body;
    const runEndingAndModal = () => {
      const curState = store.getState();
      const evalRes = evaluateLifeEnding(curState);
      const endingMeta = getChapterMeta(evalRes.ending.chapterId);
      const showFinalCard = () => {
        const activeMapId = this._mapManager?.currentMapId || 'kota_pusat';
        audioManager.playForLocation(activeMapId, getTimeOfDay(store.getState()?.clock || {}));
        const latestSt = store.getState();
        if (latestSt?.missions?.some(m => m.id === 'M13' && !m.completed)) {
          const nextM = latestSt.missions.map(m => m.id === 'M13' ? { ...m, completed: true } : m);
          store.setState({ missions: nextM });
          emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextM });
        }
        saveGame(store.getState());
        showEndingModal(uiContainer, store.getState(), {
          onContinueEndless: () => {
            this.showPromptFeedback('Kehidupan Pasca-SMA terus berlanjut! Bebas bergonta-ganti pekerjaan, naikkan stat & jalin relasi dengan seluruh warga.', 5000);
          },
          onOpenMonthlyReport: () => {
            const latest = store.getState();
            showMonthlyReportModal(uiContainer, latest, latest?.clock?.month || 1);
          }
        });
      };

      if (endingMeta) {
        playStoryChapter(endingMeta.file, store, showFinalCard);
      } else {
        showFinalCard();
      }
    };

    const ch5 = getChapterMeta('ch5_puncak_kemandirian');
    if (ch5 && !hasSeenChapter(store.getState()?.story, 'ch5_puncak_kemandirian')) {
      playStoryChapter(ch5.file, store, () => {
        setTimeout(runEndingAndModal, 250);
      });
    } else {
      runEndingAndModal();
    }
    return true;
  }

  /**
   * Grant multi-stat gains for an activity, automatically applying Masjid 2x Boost
   * (consuming 1 of 3 charges) & Housing bonus multiplier, and spawning floating feedback!
   */
  _grantActivityStats(activityId, customGains = null) {
    const baseGains = customGains || ACTIVITY_STAT_GAINS[activityId];
    if (!baseGains) return;
    const store = this.game.registry.get('store');
    if (!store) return;
    const st = store.getState();
    const housing = getHousingInfo(st.housing);
    const effectiveHousingStatBonus = st.housing?.rentOverdue ? 0 : (housing.statBonusRate || 0);
    // v15.0 Rainy-day cozy indoor study/prayer bonus (+1)
    const curWeather = getWeatherForDate(st.clock || {}, st.seed || 77);
    const weatherBonus = getWeatherActivityBonus(curWeather.id, activityId);
    const mergedGains = { ...baseGains };
    if (weatherBonus.extraGains) {
      for (const [k, v] of Object.entries(weatherBonus.extraGains)) {
        mergedGains[k] = (mergedGains[k] || 0) + v;
      }
    }
    // v23.0 Permanent Friendship Perks (Stage 5+) on matching activities
    if (['kuliah_kelas', 'kuliah_sesi'].includes(activityId)) {
      const nadiaBonus = getCollegeBonusIntel(st.affinity);
      if (nadiaBonus > 0) mergedGains.kecerdasan = (mergedGains.kecerdasan || 0) + nadiaBonus;
    }
    if (['praktikum_lab', 'riset_perpus'].includes(activityId)
      && getNpcAffinity(st.affinity, 'npc_prof_darmawan').stage >= 5) {
      mergedGains.kecerdasan = (mergedGains.kecerdasan || 0) + 1;
    }
    if (['ikut_pelajaran', 'pelajaran_sekolah', 'baca_perpustakaan', 'baca_buku', 'baca_perpus'].includes(activityId)
      && getNpcAffinity(st.affinity, 'npc_rani').stage >= 5) {
      mergedGains.kecerdasan = (mergedGains.kecerdasan || 0) + 1;
    }
    if (['main_game', 'gym_kardio', 'gym_beban', 'gym_coach'].includes(activityId)
      && getNpcAffinity(st.affinity, 'npc_budi').stage >= 5) {
      mergedGains.kerjaTim = (mergedGains.kerjaTim || 0) + 1;
    }
    if (activityId === 'perawatan_kosmetik' && getNpcAffinity(st.affinity, 'npc_mbak_maya').stage >= 5) {
      mergedGains.penampilan = (mergedGains.penampilan || 0) + 1;
    }
    // v25.0 Permanent Equipment Multipliers (Laptop Pelajar -> +20% Kecerdasan, Buku Ekonomi -> +25% Finansial)
    const eqMult = getEquipmentStatMultipliers(st.equipment);
    if (mergedGains.kecerdasan && eqMult.kecerdasan > 1) {
      mergedGains.kecerdasan = Math.ceil(mergedGains.kecerdasan * eqMult.kecerdasan - 1e-9);
    }
    if (mergedGains.finansial && eqMult.finansial > 1) {
      mergedGains.finansial = Math.ceil(mergedGains.finansial * eqMult.finansial - 1e-9);
    }
    // Only skill-training activities consume Masjid 2x boost charges
    const useMasjidCharge = !['setor_tabungan', 'susun_anggaran', 'mandi', 'ganti_baju'].includes(activityId);
    const res = applyStatGain(st.stats, mergedGains, useMasjidCharge ? st.blessing : null, effectiveHousingStatBonus);

    const updates = { stats: res.stats };
    if (useMasjidCharge && res.blessingState) {
      updates.blessing = res.blessingState;
    }

    // Update effective max energy if Kekuatan increased (freeze housing bonus while rentOverdue!)
    const effectiveHousingId = st.housing?.rentOverdue ? 'rumah_ortu' : housing.id;
    const newMaxE = getEffectiveMaxEnergy(res.stats, effectiveHousingId);
    if (st.energy && st.energy.max !== newMaxE) {
      updates.energy = { ...st.energy, max: newMaxE };
    }

    // Complete Mission M5 ("Latih Kemampuan di Sekolah / Gym / Masjid")
    if (['ikut_pelajaran', 'pelajaran_sekolah', 'baca_perpustakaan', 'baca_buku', 'baca_perpus', 'gym_kardio', 'gym_beban', 'gym_coach', 'perawatan_kosmetik', 'main_game', 'doa_ketenangan', 'doa_masjid', 'kuliah_kelas', 'praktikum_lab', 'riset_perpus'].includes(activityId)) {
      const m5 = (st.missions || []).find(m => m.id === 'M5');
      if (m5 && !m5.completed) {
        updates.missions = (st.missions || []).map(m => m.id === 'M5' ? { ...m, completed: true } : m);
      }
    }

    store.setState(updates);
    emit(DOMAIN_EVENTS.STATS_CHANGED, res.stats);
    if (updates.missions) {
      emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: updates.missions });
    }

    const tokens = formatStatGainTokens(res.appliedGains);
    if (tokens.length > 0) {
      const prefix = res.boostedByMasjid ? '⚡ 2× Berkah Masjid! ' : '';
      const msg = `${prefix}${tokens.join(' · ')}`;
      this.showPromptFeedback(msg, 3600);
      this._spawnFloatingBadge(msg, res.boostedByMasjid ? '#FFD700' : '#85E37D');
    }
  }

  _spawnFloatingBadge(text, color = '#85E37D') {
    if (!this._player?.sprite) return;
    const fx = this.add.text(this._player.sprite.x, this._player.sprite.y - 44, text, {
      fontFamily: 'sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color,
      stroke: '#0A0F1A',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(9999);

    this.tweens.add({
      targets: fx,
      y: fx.y - 26,
      alpha: 0,
      duration: 1500,
      ease: 'Power1',
      onComplete: () => fx.destroy()
    });
  }

  _positionPromptText() {
    if (!this._promptText) return;
    const cam = this.cameras.main;
    const z = cam.zoom || 1;
    const camW = cam.width || 1280;
    const camH = cam.height || 720;
    const bottomMargin = Math.round(camH * (86 / 540));
    const targetScreenY = camH - bottomMargin;
    const localY = camH / 2 + (targetScreenY - camH / 2) / z;
    this._promptText.setPosition(camW / 2, localY).setScale(1 / z);
  }

  showPromptFeedback(text, durationMs = 2500) {
    if (this._promptText) {
      this._promptText.setText(text);
      this._positionPromptText();
      this._promptText.setVisible(true);
      this._feedbackUntil = Date.now() + durationMs;
      setTimeout(() => {
        if (Date.now() >= this._feedbackUntil && this._promptText) {
          this._promptText.setVisible(false);
        }
      }, durationMs);
    }
  }

  _useHotbarItem(slotIndex) {
    if (document.querySelector('#dialogue-overlay.visible')) return;

    const store = this.game.registry.get('store');
    if (!store) return;
    const state = store.getState();
    const inventory = state.inventory || createInventory(5);
    const energyState = state.energy || { current: 100, max: 100 };

    const res = useItem(inventory, slotIndex, ITEMS_MAP, energyState);
    if (!res.ok) {
      if (res.reason) {
        this.showPromptFeedback(res.reason, 2000);
      }
      return;
    }

    const nextEnergy = changeEnergy(energyState, res.item.energy);
    store.setState({
      inventory: res.inventory,
      energy: nextEnergy.state
    });
    emit(DOMAIN_EVENTS.ENERGY_CHANGED, nextEnergy.state);
    emit(DOMAIN_EVENTS.ITEM_USED, { item: res.item });

    const minutes = res.item.consumeMinutes || 3;
    if (window.__LJ__?.advanceTime) {
      window.__LJ__.advanceTime(minutes, `consume_${res.item.id}`);
    }

    if (this._player?.sprite) {
      const fx = this.add.text(this._player.sprite.x, this._player.sprite.y - 28, `+${res.item.energy} Energi`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#85E37D',
        stroke: '#0A0F1A',
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(9999);

      this.tweens.add({
        targets: fx,
        y: fx.y - 20,
        alpha: 0,
        duration: 900,
        ease: 'Power1',
        onComplete: () => fx.destroy()
      });
    }

    this.showPromptFeedback(`Mengonsumsi ${res.item.label} (+${res.item.energy} Energi)`);
  }

  _showEnergy50Toast() {
    this.showPromptFeedback('Energi kamu di bawah 50%, silakan makan untuk menambahnya.', 3500);
    const track = document.querySelector('.hm-energy-track');
    if (track) {
      track.classList.add('pulse-warn');
      setTimeout(() => track.classList.remove('pulse-warn'), 1500);
    }

    const toast = document.createElement('div');
    toast.className = 'energy-warn-toast';
    toast.style.position = 'fixed';
    toast.style.top = '72px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.backgroundColor = '#D9A441';
    toast.style.color = '#0A0F1A';
    toast.style.padding = '8px 18px';
    toast.style.borderRadius = '6px';
    toast.style.fontFamily = 'monospace';
    toast.style.fontWeight = 'bold';
    toast.style.fontSize = '13px';
    toast.style.zIndex = '9999';
    toast.style.boxShadow = '0 4px 16px rgba(0,0,0,0.6)';
    toast.style.border = '1px solid #FFE7A0';
    toast.textContent = 'Energi kamu di bawah 50%, silakan makan untuk menambahnya.';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 0.4s ease';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 400);
    }, 3200);
  }

  _triggerExhaustionSequence() {
    if (this._isExhaustionSequenceRunning) return;
    this._isExhaustionSequenceRunning = true;

    const store = this.game.registry.get('store');
    const state = store ? store.getState() : {};
    const clock = state.clock || {};

    // 1. If mounted on motor, auto-dismount and park motor in town_hub
    if (this._player?.isMounted) {
      this._player.dismount();
      if (store) {
        store.setState({
          vehicle: {
            mounted: false,
            parked: { mapId: 'town_hub', x: 19 * 32, y: 15 * 32 }
          }
        });
      }
      this._removeParkedMotor();
    }

    // 2. Dreamy exhaustion sleep overlay with Player M/F sleeping sprite
    const isFemale = state.character?.gender === 'f' || state.gender === 'f';
    const overlay = document.createElement('div');
    overlay.className = 'exhaustion-blackout-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle at 50% 40%,rgba(22,30,68,0.96),rgba(8,10,24,0.99));z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#F7EEDA;font-family:monospace;opacity:0;transition:opacity 0.55s ease;';
    const sleepImg = document.createElement('img');
    sleepImg.src = isFemale ? 'assets/animations/anim_sleep_f.png' : 'assets/animations/anim_sleep_m.png';
    sleepImg.alt = 'Tertidur karena kelelahan';
    sleepImg.className = 'ts-sleep-sprite ts-sleep-sprite-breathe';
    const msgEl = document.createElement('div');
    msgEl.style.cssText = 'font-size:18px;font-weight:bold;color:#FFE8A3;text-align:center;padding:0 20px;';
    msgEl.textContent = 'Kamu kelelahan dan langsung tertidur pulas… Zzz…';
    overlay.append(sleepImg, msgEl);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
    });

    setTimeout(async () => {
      // 3. Advance time to next day 10:00 (minute 600)
      const curState = store.getState();
      const curClock = curState.clock || {};
      const currentMinuteOfDay = curClock.timeOfDay ?? (curClock.gameMinutes ? curClock.gameMinutes % 1440 : 360);
      const minutesToMidnight = 1440 - currentMinuteOfDay;
      const minutesTo10AM = minutesToMidnight + 600; // 10:00 = 600 mins

      if (window.__LJ__?.advanceTime) {
        window.__LJ__.advanceTime(minutesTo10AM, 'exhaustion_wake');
      }
      this._clockTimerMs = 0;

      // 4. Record attendanceMissed++ (only while in SMA) & reset energy to 50% of max
      const postState = store.getState();
      const isPostSma = postState.lifeStage?.stage === 'post_sma';
      const updatedSchool = isPostSma
        ? (postState.school || {})
        : {
          ...(postState.school || {}),
          attendanceMissed: (postState.school?.attendanceMissed || 0) + 1
        };
      const maxE = postState.energy?.max || 100;
      const wakeEnergy = Math.round(maxE * 0.5);
      const nextEnergyState = {
        current: wakeEnergy,
        max: maxE,
        exhaustionCount: (postState.energy?.exhaustionCount || 0) + 1,
        warn50Triggered: false,
        warn25Triggered: false
      };

      store.setState({
        school: updatedSchool,
        energy: nextEnergyState
      });

      emit(DOMAIN_EVENTS.ENERGY_CHANGED, nextEnergyState);

      // 5. Wake up at active housing (Kos / Apartemen if Post-SMA, else Rumah Orang Tua)
      const activeHousing = getHousingInfo(postState.housing);
      const wakeMap = (isPostSma && activeHousing?.mapId && activeHousing.mapId !== 'home')
        ? activeHousing.mapId
        : 'home';
      await this._mapManager.loadMap(wakeMap, 'default');
      if (this._player && wakeMap === 'home') {
        this._player.sprite.x = 5 * 32;
        this._player.sprite.y = 5 * 32;
        this._player.facing = 'down';
      }

      // 6. Fade out exhaustion sleep overlay & check Ibu monthly allowance reminder
      setTimeout(() => {
        overlay.style.opacity = '0';
        setTimeout(() => {
          overlay.remove();
          this._isExhaustionSequenceRunning = false;
          this.showPromptFeedback('Kamu bangun kesiangan karena kelelahan.', 3500);
          setTimeout(() => this._maybeTriggerAllowanceWakeupReminder(), 900);
        }, 600);
      }, 1500);
    }, 1600);
  }

  _updateEnergyDrain(minutes, reason) {
    const store = this.game.registry.get('store');
    if (!store) return;
    const state = store.getState();
    const energyState = state.energy || { current: 100, max: 100, exhaustionCount: 0 };

    // Recovery reasons
    if (reason === 'sleep' || reason === 'tidur_malam' || reason === 'tidur') {
      const rec = Math.round((DEFAULT_ENERGY_CONFIG.sleepRecoveryPerHour * minutes) / 60);
      const res = changeEnergy(energyState, Math.max(rec, 50));
      store.setState({ energy: res.state });
      emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state);
      return;
    }

    if (reason === 'makan_rumah' || reason === 'sarapan_rumah') {
      const homeMealEnergy = 40 + getHomeMealBonusEnergy(state.affinity);
      const res = changeEnergy(energyState, homeMealEnergy);
      store.setState({ energy: res.state });
      emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state);
      return;
    }

    if (reason === 'istirahat') {
      const rec = Math.round((DEFAULT_ENERGY_CONFIG.restRecoveryPerHour * minutes) / 60);
      const res = changeEnergy(energyState, rec);
      store.setState({ energy: res.state });
      emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state);
      return;
    }

    if (reason === 'exhaustion_wake') {
      return;
    }

    // Activity drain (Rule 83 + v23.0 Coach Tegar ♥5 Gym Efficiency Perk + v25.0 Sepatu Lari Equipment!)
    let drain = calculateActivityDrain(reason, minutes);
    if (drain > 0 && ['gym_kardio', 'gym_beban', 'gym_coach'].includes(reason)) {
      const gymDisc = getGymEnergyDiscount(state.affinity);
      if (gymDisc > 0) drain = Math.max(1, Math.round(drain * (1 - gymDisc)));
      const eqMult = getEquipmentStatMultipliers(state.equipment);
      if (eqMult.gymEnergyMult < 1) drain = Math.max(1, Math.round(drain * eqMult.gymEnergyMult));
    }
    if (drain > 0) {
      const res = changeEnergy(energyState, -drain);
      store.setState({ energy: res.state });
      emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state);

      if (res.nowExhausted) {
        this._triggerExhaustionSequence();
        return;
      }

      if (res.showWarn50) {
        this._showEnergy50Toast();
      } else if (res.showWarn25) {
        this.showPromptFeedback('Energi kamu hampir habis!', 2500);
      }
      return;
    }

    // Normal tick passive drain (1.5 per game hour -> 1 per 40 game minutes)
    if (reason === 'tick') {
      this._passiveMinuteAccumulator = (this._passiveMinuteAccumulator || 0) + minutes;
      if (this._passiveMinuteAccumulator >= 40) {
        const pDrain = Math.floor(this._passiveMinuteAccumulator / 40);
        this._passiveMinuteAccumulator %= 40;
        const res = changeEnergy(energyState, -pDrain);
        store.setState({ energy: res.state });
        emit(DOMAIN_EVENTS.ENERGY_CHANGED, res.state);

        if (res.nowExhausted) {
          this._triggerExhaustionSequence();
          return;
        }

        if (res.showWarn50) {
          this._showEnergy50Toast();
        } else if (res.showWarn25) {
          this.showPromptFeedback('Energi kamu hampir habis!', 2500);
        }
      }
    }
  }

  _handleOjekOrder(dest, driver) {
    if (this._mapManager?.isTransitioning) return;
    const store = this.game.registry.get('store');
    if (!store || !dest) return;

    const state = store.getState();
    const check = canOrderOjek(state, dest.id);
    if (!check.ok) {
      this.showPromptFeedback(check.reason || 'Tidak bisa memesan Ojek Online saat ini.', 3200);
      return;
    }

    const drv = driver || pickOjekDriver(state.clock, dest.id);
    const expense = createOjekExpense(state.clock, dest.name);
    const ledgerRes = addEntry(state.ledger, expense);
    if (!ledgerRes.ok || ledgerRes.error) {
      this.showPromptFeedback(ledgerRes.error || 'Saldo Kas tidak cukup untuk Ojek Online.', 3200);
      return;
    }

    // Deduct flat Rp7.000 fare immediately and update ledger
    store.setState({ ledger: ledgerRes.ledger });
    emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(ledgerRes.ledger) });
    saveGame(store.getState());
    audioManager.playSfx('ojek_go');

    closeSmartphoneMenu();

    // Dismount personal motor cleanly if currently riding
    if (this._player?.isMounted) {
      this._player.dismount();
      store.setState({
        vehicle: {
          ...(store.getState().vehicle || {}),
          mounted: false
        }
      });
      this._removeParkedMotor();
    }

    const currentMapId = this._mapManager?.currentMapId || state.currentMap || 'home';
    const targetMapId = dest.areaId;
    const dropOff = dest.dropOff;

    showTimeSkip({
      title: `Ojek Online ke ${dest.name}`,
      minutes: OJEK_RIDE_MINUTES,
      costText: `Rp${check.fare.toLocaleString('id-ID')} · ${drv.name} (${drv.plate})`,
      onComplete: () => {
        if (window.__LJ__) {
          window.__LJ__.advanceTime(OJEK_RIDE_MINUTES, 'ojek_online');
        }
        if (currentMapId === targetMapId && this._player) {
          // Same exterior map: smoothly reposition right in front of the ordered building
          const ts = this._tileSize || 32;
          const px = (dropOff[0] + 0.5) * ts;
          const py = (dropOff[1] + 0.5) * ts;
          this._player.clearPath();
          this._player.sprite.setPosition(px, py);
          if (this._player.ensureSafePosition && this._mapManager) {
            this._player.ensureSafePosition(this._mapManager.getColliderRects());
          }
          if (this._player.syncVisuals) this._player.syncVisuals();
          store.setState({ playerPos: { x: this._player.sprite.x, y: this._player.sprite.y } });
          saveGame(store.getState());
          this.showPromptFeedback(`Tiba di depan ${dest.name} bersama ${drv.name}!`, 3500);
        } else if (this._mapManager) {
          // Ordered from INDOOR room -> exit straight to exterior front door of destination!
          this._mapManager.transitionTo(targetMapId, dropOff);
          setTimeout(() => {
            this.showPromptFeedback(`Tiba di depan ${dest.name} bersama ${drv.name}!`, 3500);
          }, 420);
        }
      }
    });
  }

  _toggleVehicle() {
    if (document.querySelector('#dialogue-overlay.visible')) return;
    if (this._mapManager?.isTransitioning) return;
    if (!this._player) return;

    const store = this.game.registry.get('store');
    const state = store?.getState() || {};
    const config = this.cache.json.get('phase1config') || {};

    if (this._player.isMounted) {
      this._player.dismount(null, () => {
        const currentMap = this._mapManager?.currentMapId || 'town_hub';
        if (currentMap === 'town_hub' || currentMap === 'kota_pusat' || currentMap === 'distrik_kampus') {
          const spawnX = this._player.x + (this._player.facing === 'left' ? 24 : -24);
          this._spawnParkedMotor(spawnX, this._player.y, currentMap);
        } else {
          this._removeParkedMotor();
          if (store) {
            store.setState({ vehicle: { mounted: false, parked: null } });
          }
        }
        this.showPromptFeedback('Turun dari motor');
      });
    } else {
      const check = canMountVehicle(state, this._mapManager?.currentMapId || 'home', config.vehicle);
      if (!check.canMount) {
        this.showPromptFeedback(check.reason, 3000);
        return;
      }

      this._player.mount(() => {
        this._removeParkedMotor();
        if (store) {
          store.setState({ vehicle: { mounted: true, parked: null } });
        }
        this.showPromptFeedback('Menaiki motor [Kecepatan 1.8x]');
      });
    }
  }

  _syncParkedMotor() {
    this._removeParkedMotor();
    const store = this.game.registry.get('store');
    const parked = store?.getState()?.vehicle?.parked;
    const currentMapId = this._mapManager?.currentMapId;
    if (parked && parked.mapId === currentMapId && this.textures.exists('prop_motor_parkir')) {
      this._parkedMotorProp = this.add.sprite(parked.x, parked.y, 'prop_motor_parkir');
      this._parkedMotorProp.setOrigin(0.5, 1.0);
      this._parkedMotorProp.setDepth(parked.y);
    }
  }

  _spawnParkedMotor(x, y, mapId = null) {
    this._removeParkedMotor();
    const targetMap = mapId || this._mapManager?.currentMapId || 'town_hub';
    const store = this.game.registry.get('store');
    if (store) {
      store.setState({
        vehicle: {
          mounted: false,
          parked: { mapId: targetMap, x: Math.round(x), y: Math.round(y) }
        }
      });
    }
    if (this._mapManager?.currentMapId === targetMap && this.textures.exists('prop_motor_parkir')) {
      this._parkedMotorProp = this.add.sprite(x, y, 'prop_motor_parkir');
      this._parkedMotorProp.setOrigin(0.5, 1.0);
      this._parkedMotorProp.setDepth(y);
    }
  }

  _removeParkedMotor() {
    if (this._parkedMotorProp) {
      try { this._parkedMotorProp.destroy(); } catch (_) { }
      this._parkedMotorProp = null;
    }
  }

  _triggerCurrentInteraction() {
    if (this._player?.isSitting) {
      this._player.standUp(this._mapManager?.getColliderRects?.());
      return;
    }
    this._checkInteractables(true);
    const best = this._currentCandidateMeta;
    if (!best) return;
    if (best.entityType === 'npc') {
      const npc = best.target;
      if (this._npcManager?.openDialogById?.(npc?.id)) {
        return;
      }
      if (npc?.dialogId) {
        startDialogue(npc.dialogId, npc.id);
      }
    } else if (best.target) {
      this._openInteraction(best.target);
    }
  }

  _checkInteractables(force = false) {
    if (!force && this._feedbackUntil && Date.now() < this._feedbackUntil) {
      return;
    }

    if (this._player?.isSitting) {
      this._currentInteractable = null;
      this._currentCandidateMeta = null;
      this._positionPromptText();
      this._promptText.setText('E / Gerak · Berdiri');
      this._promptText.setVisible(true);
      return;
    }

    const px = this._player.x;
    const py = this._player.y;
    const facing = this._player.facing || 'down';

    const npcs = this._npcManager?.getLiveInteractiveNPCs?.() || this._mapManager?.getActiveNPCDefs?.() || [];
    const store = this.game.registry.get('store');
    const tutorial = store?.getState()?.tutorial;
    const activeTargetId = tutorial?.active ? tutorial.targetId : null;

    const best = findBestInteractionTarget(
      { x: px, y: py, facing },
      this._interactables || [],
      npcs || [],
      activeTargetId
    );

    if (best) {
      this._currentInteractable = best.target;
      this._currentCandidateMeta = best;

      // Position prompt cleanly at bottom-center of screen regardless of camera zoom
      this._positionPromptText();
      this._promptText.setText(best.prompt || 'Tekan [E]');
      this._promptText.setVisible(true);
    } else {
      this._currentInteractable = null;
      this._currentCandidateMeta = null;
      this._promptText.setVisible(false);
    }
  }

  _openInteraction(int) {
    const uiContainer = document.getElementById('ui-container') || document.body;
    const store = this.game.registry.get('store');
    const config = this.cache.json.get('phase1config') || {};

    // 0. Outdoor Bench Sitting (v18.0: town_hub & kota_pusat ONLY!)
    if (int.type === 'bench' && int.benchRef && this._player) {
      const bench = int.benchRef;
      const occupants = this._npcManager?.getBenchOccupants?.(bench.id) || [];
      const takenSlots = new Set(occupants.map(o => o.seatedSlotIdx));
      let freeSlotIdx = -1;
      if (occupants.length === 0) {
        // Pick seat closest to player when bench is empty
        const d0 = Math.hypot(bench.slots[0].x - this._player.x, bench.slots[0].y - this._player.y);
        const d1 = bench.slots[1] ? Math.hypot(bench.slots[1].x - this._player.x, bench.slots[1].y - this._player.y) : Infinity;
        freeSlotIdx = d1 < d0 ? 1 : 0;
      } else {
        for (let s = 0; s < bench.slots.length; s++) {
          if (!takenSlots.has(s)) { freeSlotIdx = s; break; }
        }
      }
      if (freeSlotIdx === -1) {
        this.showPromptFeedback('Bangku ini sudah penuh diduduki warga.', 2200);
        return;
      }

      const doSit = () => {
        if (this._player.isMounted) {
          this._player.dismount();
          this._spawnParkedMotor(this._player.x, this._player.y + 10);
        }
        this._player.sitOnBench(bench, freeSlotIdx);
      };

      if (occupants.length === 0) {
        doSit();
      } else {
        const occ = occupants[0];
        this._benchDlgSeed = (this._benchDlgSeed || 0) + 1;
        if (occ.decorative) {
          // Unknown / decorative citizen -> clean PORTRAITLESS dialogue box only, then sit!
          const dlg = buildStrangerBenchDialogue(occ.def, this._benchDlgSeed);
          showQuickDialogue({ ...dlg, onClose: doSit });
        } else {
          // Known canonical NPC -> warm anime-portrait dialogue, then sit beside them!
          const dlg = buildKnownNpcBenchDialogue(occ.def?.id, occ.def?.name, this._benchDlgSeed);
          showQuickDialogue({ ...dlg, onClose: doSit });
        }
      }
      return;
    }

    // 1. Door / Exit transition
    if (int.type === 'door' || int.type === 'exit') {
      if (int.targetMap && this._mapManager) {
        // Post-SMA gated locations show their exact graduation message first
        if (!int.postSmaOnly && this._tutorialManager) {
          const check = this._tutorialManager.canEnterBuilding(this._mapManager.currentMapId, int.targetMap);
          if (!check.allowed) {
            this.showPromptFeedback(check.reason, 3000);
            return;
          }
        }
        // Auto-dismount and park motor outside when entering building (Rule 75 §1 & §6)
        if (this._player?.isMounted) {
          this._player.dismount('Motor diparkir di depan pintu');
          const parkX = Math.round(this._player.x);
          const parkY = Math.round(this._player.y);
          const fromMap = this._mapManager?.currentMapId || 'town_hub';
          if (store) {
            store.setState({
              vehicle: {
                mounted: false,
                parked: { mapId: fromMap, x: parkX, y: parkY }
              }
            });
          }
          this._removeParkedMotor();
        }
        this._mapManager.transitionTo(int.targetMap, int.targetSpawn, int.openingHoursId);
        return;
      }
    }

    // 2. Sleep in bed (v14.0 Overdue rent reduces sleep recovery to 85% & pauses Apartemen morning bonus!)
    if (int.action === 'sleep' || int.activityId === 'tidur_malam' || int.activityId === 'tidur') {
      const st = store?.getState() || {};
      const clock = st.clock || {};
      const housing = getHousingInfo(st.housing);
      const isRentOverdue = Boolean(st.housing?.rentOverdue);
      const recoveryPct = isRentOverdue ? 85 : (housing.sleepRecoveryPercent || 100);
      const maxE = getEffectiveMaxEnergy(st.stats, isRentOverdue ? 'rumah_ortu' : housing.id);
      const wakeE = Math.round(maxE * (recoveryPct / 100));
      const diff = getTimeUntilWakeup(clock);
      const playerGender = (st.character?.gender === 'f' || st.gender === 'f') ? 'f' : 'm';
      showTimeSkip({
        title: `Tidur di ${housing.name}`,
        minutes: diff,
        mode: 'sleep',
        gender: playerGender,
        displayDurationMs: 3400,
        costText: isRentOverdue ? 'Tunggakan Sewa · Energi 85%' : `Energi Pulih ${recoveryPct}%`,
        onComplete: () => {
          if (window.__LJ__) window.__LJ__.advanceTime(diff, 'sleep');
          if (store) {
            const cur = store.getState();
            const updates = {
              energy: { current: wakeE, max: maxE, exhaustionCount: cur?.energy?.exhaustionCount || 0, warn50Triggered: false, warn25Triggered: false }
            };
            if (!isRentOverdue && housing.morningAppearanceBonus > 0) {
              const sRes = applyStatGain(cur.stats, { penampilan: housing.morningAppearanceBonus }, null, 0);
              updates.stats = sRes.stats;
            }
            store.setState(updates);
            emit(DOMAIN_EVENTS.ENERGY_CHANGED, updates.energy);
          }
          emit(DOMAIN_EVENTS.ACTIVITY_COMPLETED, { activityId: 'tidur', action: 'sleep' });
          if (isRentOverdue) {
            this.showPromptFeedback('Tidur kurang nyenyak karena tunggakan sewa. Lunasi di Menu HP -> Karier & Kos!', 4500);
          }
          setTimeout(() => this._maybeTriggerAllowanceWakeupReminder(), 420);
        }
      });
      return;
    }

    // 2d. Halte Bus Trans-Harmoni (Antar Kampung Halaman <-> Pusat Kota <-> Universitas Barox)
    if (int.type === 'bus_stop') {
      const origin = int.originArea || this._mapManager?.currentMapId || 'town_hub';
      openBusStopModal(
        uiContainer,
        store,
        origin,
        (targetMap, targetSpawn) => {
          if (this._player?.isMounted) {
            this._player.dismount();
          }
          this._mapManager.transitionTo(targetMap, targetSpawn || 'from_bus');
        },
        (msg, dur) => this.showPromptFeedback(msg, dur || 3200)
      );
      return;
    }

    // 2d-1. Exterior Info Plaque / Building Preview Sign (v20.0 Campus District)
    if (int.type === 'info_sign') {
      audioManager.playSfx('ui_click');
      this.showPromptFeedback(int.message || int.label || 'Papan Informasi Kampus', 4200);
      return;
    }

    // 2d-2. Masjid Kampung Prayer & Blessing Modal
    if (int.type === 'masjid_prayer' || int.action === 'open_masjid_prayer') {
      createMasjidModal(uiContainer, store, (m) => this.showPromptFeedback(m, 4000));
      return;
    }

    // 2e. Kotak Amal / Sedekah at Masjid
    if (int.type === 'charity' || int.action === 'donate_charity') {
      const st = store?.getState();
      if (!st || getCash(st.ledger) < 10000) {
        this.showPromptFeedback('Uang kas kamu belum cukup untuk sedekah Rp10.000.', 2800);
        return;
      }
      const clk = st.clock || { day: 1, month: 1, timeOfDay: 480 };
      const entry = createExpenseEntry(clk.day, clk.month, 'lainLain', 10000, 'Sedekah di Masjid Kampung', clk.timeOfDay);
      const res = addEntry(st.ledger, entry);
      if (!res.error) {
        store.setState({ ledger: res.ledger });
        emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(res.ledger) });
        this._grantActivityStats('doa_ketenangan', { finansial: 2 });
        this.showPromptFeedback('Alhamdulillah, bersedekah Rp10.000! (+2 💰 Finansial)', 3500);
      }
      return;
    }

    // 2f. SMA Graduation Exam -> Story Cutscene Bab 3 -> Post-SMA Life Stage!
    if (int.type === 'graduation_exam' || int.action === 'open_graduation') {
      const st = store?.getState();
      const check = checkGraduationEligibility(st);
      if (check.alreadyGraduated) {
        if (this._openSmartphone) this._openSmartphone('karier');
        return;
      }
      if (!check.eligible) {
        this.showPromptFeedback(check.reason, 4000);
        return;
      }
      const nextClock = buildGraduationClock(st.clock);
      const nextLS = graduateToPostSMA(st.lifeStage, st.stats, nextClock);
      const baseMissions = (st.missions || []).map(m => m.id === 'M7' ? { ...m, completed: true } : m);
      const existingIds = new Set(baseMissions.map(m => m.id));
      const postSmaMissions = [
        { id: 'M8', title: 'Naik Bus ke Pusat Kota & Kunjungi Kawasan Baru', completed: false },
        { id: 'M9', title: 'Pilih Jalur Kuliah/Kerja & Sewa Hunian Mandiri', completed: false },
        { id: 'M10', title: 'Selesaikan 6 Shift Kerja atau 6 Sesi Kuliah', completed: false },
        { id: 'M11', title: 'Lunasi Tagihan Bulan Pertama Tanpa Tunggakan', completed: false },
        { id: 'M12', title: 'Bangun Dana Darurat Minimal Rp2.000.000', completed: getSavings(st.ledger) >= 2000000 },
        { id: 'M13', title: 'Buka Bab 5 & Tonggak Kemandirian Masa Depan', completed: false }
      ].filter(m => !existingIds.has(m.id));
      const nextMissions = [...baseMissions, ...postSmaMissions];

      store.setState({ lifeStage: nextLS, clock: nextClock, missions: nextMissions });
      emit(DOMAIN_EVENTS.LIFE_STAGE_CHANGED, nextLS);
      emit(DOMAIN_EVENTS.TIME_CHANGED, { clock: nextClock });
      emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextMissions });
      this._mapManager?.syncNPCsForTime?.();

      const ch3 = getChapterMeta('ch3_kelulusan');
      if (ch3) {
        playStoryChapter(ch3.file, store, () => {
          showGraduationSummaryModal(uiContainer, store.getState(), () => {
            if (this._openSmartphone) this._openSmartphone('karier');
            this.showPromptFeedback('Selamat Lulus SMA (1 Juli Tahun 2)! Naik Bus ke Pusat Kota — Universitas, Kantor, Kos & Apartemen kini TERBUKA!', 5200);
          });
        });
      } else {
        showGraduationSummaryModal(uiContainer, store.getState(), () => {
          if (this._openSmartphone) this._openSmartphone('karier');
        });
      }
      return;
    }

    // 2f-wardrobe. v23.0 Lemari Pakaian & Kostum Modal (Rumah / Kos / Apartemen)
    if (int.type === 'wardrobe' || int.action === 'open_wardrobe') {
      const uiHost = document.getElementById('ui-container') || document.body;
      createWardrobeModal(uiHost, store, {
        onEquip: (outfit) => {
          if (this._player?.applyOutfit) {
            this._player.applyOutfit(outfit.id);
          }
          this.showPromptFeedback(`Kostum diganti: ${outfit.name}!`, 2800);
        }
      });
      return;
    }

    // 2f-fase4. v25.0 Bengkel Motor, Klinik Kampung, Warung Yanti, Equipment, UMKM Taman Danau & Bank Kota!
    if (['open_bengkel', 'open_klinik', 'open_warung', 'open_equipment', 'open_umkm_booth', 'open_bank_kota'].includes(int.action)) {
      const modeMap = {
        open_bengkel: 'bengkel',
        open_klinik: 'klinik',
        open_warung: 'warung',
        open_equipment: 'equipment',
        open_umkm_booth: 'umkm_booth',
        open_bank_kota: 'bank_kota'
      };
      openServiceModal(modeMap[int.action], store, {
        container: uiContainer,
        boothId: int.boothId || 'kopi',
        onFeedback: (msg, dur) => this.showPromptFeedback(msg, dur)
      });
      return;
    }

    // 2f-academics. v24.0 Universitas Barox Academics, UKM, Exam, Skripsi, Seminar & Wisuda Portals!
    if (['open_academic_modal', 'open_ukm_panel', 'open_exam_panel', 'work_skripsi', 'trigger_wisuda'].includes(int.action)) {
      const uiHost = document.getElementById('ui-container') || document.body;
      const tabMap = {
        open_academic_modal: 'overview',
        open_ukm_panel: 'ukm',
        open_exam_panel: 'exam',
        work_skripsi: 'skripsi',
        trigger_wisuda: 'wisuda'
      };
      createAcademicsModal(uiHost, store, {
        initialTab: tabMap[int.action] || 'overview',
        onFeedback: (msg, dur) => this.showPromptFeedback(msg, dur)
      });
      return;
    }

    if (int.action === 'attend_seminar') {
      const st = store?.getState() || {};
      const semCheck = canAttendSeminar(st.academics, st.clock || {});
      if (!semCheck.ok) {
        this.showPromptFeedback(semCheck.reason, 3600);
        return;
      }
      showTimeSkip({
        title: 'Seminar Tamu & Kuliah Umum Auditorium',
        minutes: 90,
        mode: 'study',
        displayDurationMs: 1800,
        onComplete: () => {
          if (window.__LJ__) window.__LJ__.advanceTime(90, 'kuliah_kelas');
          const latest = store.getState();
          const rec = recordSeminarAttended(latest.academics, latest.clock || {}, latest.stats);
          store.setState({ academics: rec.academics });
          this._grantActivityStats('kuliah_kelas', { kecerdasan: 4, komunikasi: 4, finansial: 2 });
          this.showPromptFeedback(`Seminar selesai! +${rec.sksGained} SKS ditambahkan ke Semester ${rec.academics.semester}.`, 4000);
          audioManager.playSfx('success');
        }
      });
      return;
    }

    if (int.action === 'work_asisten_lab') {
      const st = store?.getState() || {};
      const pay = 65000;
      const eCheck = canPerformActivity(st.energy, 'kerja_sambilan', 120);
      if (!eCheck.canPerform) {
        this.showPromptFeedback(eCheck.reason, 3500);
        return;
      }
      showTimeSkip({
        title: 'Kerja Asisten Lab Fakultas Sains',
        minutes: 120,
        costText: `+Rp${pay.toLocaleString('id-ID')}`,
        onComplete: () => {
          if (window.__LJ__) window.__LJ__.advanceTime(120, 'kerja_sambilan');
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, timeOfDay: 720 };
          const salEntry = createSalaryEntry(clk.day, clk.month, pay, 'Honor Asisten Lab Universitas Barox', clk.timeOfDay, true);
          const lRes = addEntry(cur.ledger, salEntry);
          if (!lRes.error) {
            store.setState({ ledger: lRes.ledger });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
            this._spawnFloatingBadge(`+Rp${pay.toLocaleString('id-ID')} Asisten Lab!`, '#FFD700');
          }
          this._grantActivityStats('sambilan_asisten', { kecerdasan: 4, komunikasi: 2, kerjaTim: 2 });
        }
      });
      return;
    }

    // 2g. Post-SMA Housing & Career Portal (inside Smartphone!)
    if (int.type === 'housing_manage' || int.type === 'career_manage' ||
      int.action === 'open_housing_panel' || int.action === 'open_career_panel') {
      if (this._openSmartphone) this._openSmartphone('karier');
      return;
    }

    // 2h. Post-SMA Work Shift (Full-Time or Part-Time -> hybrid shift pay + Post-SMA Masjid +20% bonus + monthly shift tracker!)
    if (int.type === 'work_shift' || int.action === 'run_work_shift') {
      const st = store?.getState();
      const jobId = st?.career?.jobId || st?.career?.partTimeJobId;
      const job = getJobById(jobId);
      if (!job) {
        this.showPromptFeedback('Pilih pekerjaan atau kerja sambilan dulu di aplikasi Karier & Kos di HP!', 3500);
        if (this._openSmartphone) this._openSmartphone('karier');
        return;
      }
      const isPartTime = !st.career?.jobId && Boolean(st.career?.partTimeJobId);
      const actType = isPartTime ? 'kerja_sambilan' : 'kerja_penuh';
      const eCheck = canPerformActivity(st.energy, actType, job.shiftMinutes);
      if (!eCheck.canPerform) {
        this.showPromptFeedback(eCheck.reason, 3500);
        return;
      }
      showTimeSkip({
        title: `Shift Kerja: ${job.title}`,
        minutes: job.shiftMinutes,
        costText: `+Rp${job.shiftPay.toLocaleString('id-ID')}`,
        onComplete: () => {
          if (window.__LJ__) window.__LJ__.advanceTime(job.shiftMinutes, actType);
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, timeOfDay: 720 };
          const bonusRes = consumeWorkBonus(cur.blessing, job.shiftPay);
          const hendraRate = !isPartTime ? getWorkPayBonusRate(cur.affinity) : 0;
          const hendraBonus = hendraRate > 0 ? Math.round(job.shiftPay * hendraRate) : 0;
          const eqMult = getEquipmentStatMultipliers(cur.equipment);
          const laptopBonus = (job.id.includes('analis') && eqMult.remoteShiftBonus > 0) ? eqMult.remoteShiftBonus : 0;
          const finishShift = (mgRes = null) => {
            const latest = store.getState();
            const clkNow = latest.clock || clk;
            const mgTip = mgRes?.bonusCash || 0;
            const rankMult = isPartTime ? 1.0 : getSalaryMultiplierForRank(latest.career?.rankLevel || 0);
            const rankedShiftPay = Math.round(job.shiftPay * rankMult);
            const totalPay = rankedShiftPay + (bonusRes.bonusAmount || 0) + hendraBonus + laptopBonus + mgTip;
            const payTags = [];
            if (rankMult > 1) payTags.push(`Pangkat ${latest.career?.rankLabel || ''} ×${rankMult.toFixed(2)}`);
            if (bonusRes.applied) payTags.push('+20% Berkah Kerja');
            if (hendraBonus > 0) payTags.push(`+${Math.round(hendraRate * 100)}% HR Pak Hendra`);
            if (laptopBonus > 0) payTags.push('Laptop Pro');
            if (mgTip > 0) payTags.push(`Tip Kasir +Rp${mgTip.toLocaleString('id-ID')}`);
            const payDesc = payTags.length > 0
              ? `Gaji Shift: ${job.title} (${payTags.join(', ')})`
              : `Gaji Shift: ${job.title}`;
            const salEntry = createSalaryEntry(clkNow.day, clkNow.month, totalPay, payDesc, clkNow.timeOfDay, isPartTime);
            const lRes = addEntry(latest.ledger, salEntry);
            if (!lRes.error) {
              const nextShifts = (latest.career?.shiftsCompleted || 0) + 1;
              const nextShiftsMonth = (latest.career?.shiftsThisMonth || 0) + 1;
              const nextCareer = { ...latest.career, shiftsCompleted: nextShifts, shiftsThisMonth: nextShiftsMonth };
              const totalUnits = nextShifts + (latest.career?.classesAttended || 0);
              let nextMissions = latest.missions;
              if (totalUnits >= 6 && latest.missions?.some(m => m.id === 'M10' && !m.completed)) {
                nextMissions = latest.missions.map(m => m.id === 'M10' ? { ...m, completed: true } : m);
              }
              store.setState({
                ledger: lRes.ledger,
                career: nextCareer,
                blessing: bonusRes.blessing,
                missions: nextMissions
              });
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
              if (nextMissions !== latest.missions) emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextMissions });
              this._spawnFloatingBadge(`+Rp${totalPay.toLocaleString('id-ID')} Gaji!`, '#FFD700');
            }
            const combinedGains = { ...(job.statGains || {}) };
            for (const [k, v] of Object.entries(mgRes?.bonusStats || {})) {
              combinedGains[k] = (combinedGains[k] || 0) + v;
            }
            this._grantActivityStats(job.id, combinedGains);
            setTimeout(() => this._maybeShowActivityMoment(actType), 650);
          };
          openMiniGame('kasir', {
            container: uiContainer,
            subtitle: `Bonus shift ${job.title} — atau tekan Selesaikan Cepat!`,
            onFinish: finishShift
          });
        }
      });
      return;
    }

    // 2b. Makan di rumah / Masak di Apartemen (v14.0: 3 realistic meal windows, max 1x per slot/day!)
    if (int.activityId === 'makan_rumah' || int.action === 'eat_home') {
      const st = store?.getState() || {};
      const clk = st.clock || { day: 1, month: 1, year: 1, timeOfDay: 420 };
      const min = (clk.timeOfDay ?? 420) % 1440;
      let mealSlot = null;
      let mealName = '';
      if (min >= 330 && min <= 570) { mealSlot = 'sarapan'; mealName = 'Sarapan'; }
      else if (min >= 690 && min <= 870) { mealSlot = 'siang'; mealName = 'Makan Siang'; }
      else if (min >= 1050 && min <= 1260) { mealSlot = 'malam'; mealName = 'Makan Malam'; }

      if (!mealSlot) {
        this.showPromptFeedback('Dapur siap di jam makan: Sarapan (05:30–09:30), Siang (11:30–14:30), Malam (17:30–21:00).', 3800);
        return;
      }
      const absKey = getAbsoluteDayKey(clk);
      const prevMeals = st.flags?.mealsTaken?.dayKey === absKey ? (st.flags.mealsTaken.slots || []) : [];
      if (prevMeals.includes(mealSlot)) {
        this.showPromptFeedback(`Kamu sudah ${mealName.toLowerCase()} hari ini — perut masih kenyang!`, 3200);
        return;
      }

      const inApt = this._mapManager?.currentMapId === 'apartemen';
      showTimeSkip({
        title: inApt ? `${mealName} di Dapur Apartemen` : `${mealName} di Dapur Ibu`,
        minutes: 20,
        costText: '+40 Energi (Gratis)',
        onComplete: () => {
          const latest = store?.getState() || {};
          const curSlots = latest.flags?.mealsTaken?.dayKey === absKey ? (latest.flags.mealsTaken.slots || []) : [];
          store?.setState({
            flags: {
              ...(latest.flags || {}),
              mealsTaken: { dayKey: absKey, slots: [...new Set([...curSlots, mealSlot])] }
            }
          });
          if (window.__LJ__) window.__LJ__.advanceTime(20, 'makan_rumah');
          this.showPromptFeedback(inApt
            ? `${mealName} di dapur apartemen yang nyaman (+40 Energi)`
            : `${mealName} masakan Ibu yang hangat (+40 Energi)`);
          emit(DOMAIN_EVENTS.ACTIVITY_COMPLETED, { activityId: 'makan_rumah', action: 'eat_home' });
        }
      });
      return;
    }

    // 2c. Celengan Ayam (Rule 82 T06)
    if (int.activityId === 'celengan_ayam' || int.action === 'deposit_savings') {
      const state = store?.getState();
      const currentCash = getCash(state?.ledger);
      if (currentCash < 100000) {
        this.showPromptFeedback('Uang kas kamu kurang dari Rp100.000 untuk ditabung.');
        return;
      }
      const clock = state?.clock || {};
      const depositEntry = createSavingsDepositEntry(clock.day || 1, clock.month || 1, 100000, clock.timeOfDay || 480);
      const res = addEntry(state.ledger, depositEntry);
      if (res.error) {
        this.showPromptFeedback(res.error);
        return;
      }
      const newSav = getSavings(res.ledger);
      const nextMissions = newSav >= 100000
        ? (state.missions || []).map(m => m.id === 'M4' ? { ...m, completed: true } : m)
        : state.missions;
      store.setState({ ledger: res.ledger, savingsEver: true, missions: nextMissions });
      emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(res.ledger) });
      emit(DOMAIN_EVENTS.SAVINGS_CHANGED, { savings: newSav });
      emit(DOMAIN_EVENTS.SAVINGS_DEPOSITED, { amount: 100000 });
      if (nextMissions !== state.missions) {
        emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextMissions });
      }
      this.showPromptFeedback('Menyisihkan Rp100.000 ke Celengan Ayam!');
      return;
    }

    // 3. Other activities (study, watch tv, etc.)
    if (int.type === 'activity') {
      // v13.0 Weekend school holiday guard for classroom study
      if (int.activityId === 'pelajaran_sekolah' || int.activityId === 'ikut_pelajaran') {
        const schoolStatus = isLocationOpen('school', store?.getState()?.clock || {});
        if (!schoolStatus.open) {
          this.showPromptFeedback(`[LIBUR] ${schoolStatus.reason}`, 3500);
          return;
        }
      }

      // v14.0 Overdue UKT tuition guard for college classes
      if (int.activityId === 'kuliah_kelas' || int.activityId === 'kuliah_sesi') {
        const curSt = store?.getState();
        if (curSt?.career?.tuitionOverdue) {
          this.showPromptFeedback('UKT kuliahmu masih menunggak! Lunasi dulu di aplikasi Karier & Kos di Menu HP [M].', 4200);
          return;
        }
      }

      // Look up duration from activities catalog
      const activitiesCatalog = this.cache.json.get('activitiesData')?.activities || [];
      const actEntry = activitiesCatalog.find(a => a.id === int.activityId);
      let actMinutes;
      if (actEntry) {
        if (typeof actEntry.duration === 'number') {
          actMinutes = actEntry.duration;
        } else if (Array.isArray(actEntry.durationOptions)) {
          // Default to minimum duration
          actMinutes = actEntry.durationOptions[0];
        } else if (actEntry.duration === 'until_1430') {
          // School lesson: advance to 14:30
          const clock = store?.getState()?.clock || {};
          const currentMin = (clock.gameMinutes ?? (clock.timeOfDay ?? 360)) % 1440;
          actMinutes = Math.max(1, 870 - currentMin); // 14:30 = 870 mins
        } else {
          actMinutes = 30; // safe fallback
        }
      } else {
        // Fallback: hardcoded for known types
        if (int.activityId === 'pelajaran_sekolah') {
          const tutStep = this._tutorialManager?.getCurrentStep();
          if (tutStep?.id === 'T09') {
            actMinutes = 180; // Sesi 1: 07:00 -> 10:00
          } else if (tutStep?.id === 'T12') {
            actMinutes = 240; // Sesi 2: 10:30 -> 14:30
          } else {
            actMinutes = 120;
          }
        } else {
          actMinutes = int.activityId === 'main_game' ? 60 : (int.activityId === 'baca_buku' ? 60 : 30);
        }
      }

      // Check energy (Rule 74 §1: disable heavy activities if exhausted or insufficient)
      const st = store?.getState();
      const check = canPerformActivity(st?.energy, int.activityId, actMinutes);
      if (!check.canPerform) {
        this.showPromptFeedback(check.reason, 3500);
        return;
      }

      // v7/v9.3 Paid activity cost check (Gym, Perawatan Kosmetik, Arcade, Mesin Capit, etc.)
      const computedHourly = (typeof actEntry?.costPerHour === 'number' && actEntry.costPerHour > 0)
        ? Math.round((actEntry.costPerHour * actMinutes) / 60)
        : 0;
      const actCost = (typeof int.cost === 'number' && int.cost > 0)
        ? int.cost
        : ((typeof actEntry?.cost === 'number' && actEntry.cost > 0) ? actEntry.cost : computedHourly);
      if (typeof actCost === 'number' && actCost > 0) {
        if (getCash(st?.ledger) < actCost) {
          this.showPromptFeedback(`Kas belum cukup! Butuh Rp${actCost.toLocaleString('id-ID')}.`, 3200);
          return;
        }
      }

      const isStudyActivity = [
        'pelajaran_sekolah', 'ikut_pelajaran', 'belajar_mandiri',
        'baca_buku', 'baca_perpus', 'baca_perpustakaan', 'kuliah_kelas', 'kuliah_sesi'
      ].includes(int.activityId);

      showTimeSkip({
        title: int.prompt.replace(/^Tekan \[E\]\s*/, ''),
        minutes: actMinutes,
        mode: isStudyActivity ? 'study' : 'default',
        displayDurationMs: isStudyActivity ? 2800 : 1000,
        costText: actCost > 0 ? `-Rp${actCost.toLocaleString('id-ID')}` : undefined,
        onComplete: () => {
          if (typeof actCost === 'number' && actCost > 0 && store) {
            const cur = store.getState();
            const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
            const expEntry = createExpenseEntry(
              clk.day, clk.month,
              int.categoryId || actEntry?.category || 'lainLain',
              actCost,
              int.prompt.replace(/^Tekan \[E\]\s*/, '').slice(0, 48),
              clk.timeOfDay
            );
            const lRes = addEntry(cur.ledger, expEntry);
            if (!lRes.error) {
              store.setState({ ledger: lRes.ledger });
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
            }
          }
          // Record school / college attendance & fun Claw Machine prize roll
          if (store && (int.activityId === 'pelajaran_sekolah' || int.activityId === 'ikut_pelajaran')) {
            const cur = store.getState();
            store.setState({
              school: {
                ...(cur.school || {}),
                attendanceCount: (cur.school?.attendanceCount || 0) + 1
              }
            });
          }
          if (store && ['kuliah_kelas', 'kuliah_sesi', 'praktikum_lab', 'riset_perpus'].includes(int.activityId)) {
            const cur = store.getState();
            const isClass = int.activityId === 'kuliah_kelas' || int.activityId === 'kuliah_sesi';
            const nextCls = (cur.career?.classesAttended || 0) + (isClass ? 1 : 0);
            const nextClsMonth = (cur.career?.classesThisMonth || 0) + (isClass ? 1 : 0);
            const sksRes = recordAcademicActivity(cur.academics, int.activityId, cur.stats);
            const totalUnits = nextCls + (cur.career?.shiftsCompleted || 0);
            let nextMissions = cur.missions;
            if (totalUnits >= 6 && cur.missions?.some(m => m.id === 'M10' && !m.completed)) {
              nextMissions = cur.missions.map(m => m.id === 'M10' ? { ...m, completed: true } : m);
            }
            store.setState({
              career: { ...(cur.career || {}), classesAttended: nextCls, classesThisMonth: nextClsMonth },
              academics: sksRes.academics,
              missions: nextMissions
            });
            if (sksRes.sksGained > 0) {
              const readyHint = sksRes.uasJustReady
                ? ' · UAS siap di Fakultas!'
                : (sksRes.utsJustReady ? ' · UTS siap di Fakultas!' : '');
              this._spawnFloatingBadge(`+${sksRes.sksGained} SKS (${sksRes.academics.sksCurrentSemester}/18)${readyHint}`, '#93C5FD');
            }
            if (nextMissions !== cur.missions) emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextMissions });
          }
          if (store && int.activityId === 'claw_machine') {
            if (Math.random() < 0.45) {
              const prizes = ['coklat_batang', 'keripik', 'jus_kotak'];
              const prizeId = prizes[Math.floor(Math.random() * prizes.length)];
              const cur = store.getState();
              const addRes = domainAddItem(cur.inventory || createInventory(5), prizeId, 1);
              if (addRes.ok) {
                store.setState({ inventory: addRes.inventory });
                const label = ITEMS_MAP[prizeId]?.label || prizeId;
                this.showPromptFeedback(`Yeay! Capit berhasil dapat hadiah ${label} masuk tas!`, 3800);
                audioManager.playSfx('success');
              }
            } else {
              this.showPromptFeedback('Yah, capitnya meleset tipis! Lumayan seru buat hiburan.', 3200);
            }
          }
          if (window.__LJ__) window.__LJ__.advanceTime(actMinutes, int.activityId);
          emit(DOMAIN_EVENTS.ACTIVITY_COMPLETED, { activityId: int.activityId, action: int.action });

          // v25.0 Optional Interactive Mini-Games (always skippable with Selesaikan Cepat!)
          const mgMode = ['gym_kardio', 'gym_beban', 'gym_coach'].includes(int.activityId) ? 'stamina'
            : (int.activityId === 'main_game' ? 'reflex'
              : (['pelajaran_sekolah', 'ikut_pelajaran', 'praktikum_lab', 'kuliah_kelas', 'kuliah_sesi'].includes(int.activityId) ? 'kuis' : null));
          if (mgMode && store) {
            setTimeout(() => {
              openMiniGame(mgMode, {
                container: uiContainer,
                onFinish: (mgRes) => {
                  if (!mgRes || mgRes.skipped) return;
                  const latest = store.getState();
                  if (mgRes.bonusCash > 0) {
                    const clkNow = latest.clock || { day: 1, month: 1, timeOfDay: 720 };
                    const inc = addEntry(latest.ledger, createIncomeEntry(clkNow.day, clkNow.month, mgRes.bonusCash, `Hadiah Mini-Game ${mgMode}`, clkNow.timeOfDay));
                    if (!inc.error) {
                      store.setState({ ledger: inc.ledger });
                      emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(inc.ledger) });
                    }
                  }
                  if (mgRes.energyRefundRate > 0 && latest.energy) {
                    const refund = Math.max(2, Math.round(calculateActivityDrain(int.activityId, actMinutes) * mgRes.energyRefundRate));
                    const eRes = changeEnergy(latest.energy, refund);
                    store.setState({ energy: eRes.state });
                    emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
                  }
                  if (mgRes.bonusStats && Object.keys(mgRes.bonusStats).length > 0) {
                    this._grantActivityStats(int.activityId, mgRes.bonusStats);
                  }
                }
              });
            }, 350);
          }
        }
      });
      return;
    }

    // 4. Shop / Vendor / Savings Modal (Rule 79)
    if (int.action === 'savings' || int.type === 'savings') {
      createShopModal(uiContainer, store, 'rumah');
      return;
    }

    if (int.action === 'refuel' || int.activityId === 'isi_bensin') {
      createShopModal(uiContainer, store, 'spbu');
      return;
    }

    const shopId = int.shopId || (int.type === 'shop' ? int.panel || int.id : null) || int.locationId;
    if (shopId) {
      if (int.openingHoursId || DEFAULT_OPENING_HOURS[shopId]) {
        const checkId = int.openingHoursId || shopId;
        const clock = store?.getState()?.clock || {};
        const status = isLocationOpen(checkId, clock);
        if (!status.open) {
          if (this._promptText) {
            this._promptText.setText(`[TUTUP] ${status.reason}`);
            this._promptText.setVisible(true);
            setTimeout(() => {
              if (this._promptText) this._promptText.setVisible(false);
            }, 2500);
          }
          return;
        }
      }
      const canonicalShopId = shopId === 'kantin' ? 'kantin_sekolah'
        : (shopId === 'gamecenter' ? 'game_center_kafe'
          : (shopId === 'kosmetik' ? 'toko_kosmetik' : shopId));
      createShopModal(uiContainer, store, canonicalShopId, { categoryFilter: int.categoryFilter || null });
      return;
    }
  }

  _maybeTriggerAllowanceWakeupReminder() {
    const store = this.game.registry.get('store');
    if (!store) return;
    const st = store.getState();
    if (!st || !st.ledger) return;
    // Never remind Post-SMA players about SMA monthly allowance!
    if (st.lifeStage?.stage === 'post_sma') return;
    // Only remind at Home (where Ibu lives and monthly allowance can be claimed)
    const activeMap = this._mapManager?.currentMapId || st.currentMap || 'home';
    if (activeMap !== 'home') return;
    if (isStoryCutsceneOpen() || document.querySelector('.dialogue-overlay.visible')) return;

    const clock = st.clock || {};
    const curMonth = clock.month || 1;
    const curDay = clock.day || 1;
    const alreadyClaimed = Boolean(
      st.ledger.entries?.some(e => (e.kind === 'allowance' || e.type === 'allowance') && (e.month || 1) === curMonth)
    );
    if (alreadyClaimed) return;

    const reminderKey = `${curMonth}-${curDay}`;
    if (st.flags?.lastAllowanceReminderDay === reminderKey) return;

    store.setState({
      flags: { ...(st.flags || {}), lastAllowanceReminderDay: reminderKey }
    });
    startDialogue('dia_ibu_home', 'npc_ibu', null, { startNodeOverride: 'allowance_reminder_wakeup' });
  }

  /**
   * v9.5 Trigger a random Financial Dilemma Event (E01–E11) from events.phase1.json.
   * Respects tutorial lock, open overlays, and max 1 event/day pacing (unless forced via debug).
   */
  _maybeTriggerFinancialEvent(source = 'dayChanged', chance = 0.55, force = false) {
    if (!this._eventEngine) return null;
    const store = this.game.registry.get('store');
    if (!store) return null;
    const st = store.getState();
    if (!st || !st.ledger) return null;

    // Never interrupt tutorial, cutscenes, dialogues, phone, or another modal
    if (!force && st.tutorial?.active && !st.tutorial?.completed) return null;
    if (isStoryCutsceneOpen() || isSmartphoneOpen() || isDecisionModalOpen()) return null;
    if (document.querySelector('#dialogue-overlay.visible') || document.querySelector('.lj-modal-backdrop')) return null;

    const clk = st.clock || { day: 1, month: 1, timeOfDay: 480 };
    const dayKey = `${clk.month || 1}-${clk.day || 1}`;
    if (!force && st.flags?.lastEventKey === dayKey) return null;

    const gas = st.gasoline ?? 100;
    const effectiveChance = (gas <= 20) ? Math.max(chance, 0.9) : chance;
    if (!force && Math.random() > effectiveChance) return null;

    // Normalize day cycle [1..30] so repeatable dilemmas stay active across Month 2+ & Post-SMA
    const cycleDay = (((clk.day || 1) - 1) % 30) + 1;
    const picked = pickEvent(
      this._eventEngine,
      { cash: getCash(st.ledger), gasoline: gas },
      cycleDay,
      1
    );
    if (!picked) return null;

    if (!picked.repeatable) {
      this._eventEngine = consumeEvent(this._eventEngine, picked.id);
    }

    const flags = { ...(st.flags || {}), lastEventKey: dayKey };
    store.setState({
      flags,
      eventEngine: serializeEngine(this._eventEngine)
    });

    const uiContainer = document.getElementById('ui-container') || document.body;
    createDecisionModal(uiContainer, picked, store.getState(), (choice) => {
      return this._resolveFinancialEventChoice(picked, choice);
    });
    return picked;
  }

  _resolveFinancialEventChoice(eventData, choice) {
    const store = this.game.registry.get('store');
    if (!store || !choice) return { summary: '' };
    const st = store.getState();
    const clk = st.clock || { day: 1, month: 1, totalDays: 1, timeOfDay: 480 };
    let ledger = st.ledger;
    let gasoline = st.gasoline ?? 100;
    const flags = { ...(st.flags || {}) };
    const summaryParts = [];

    const effects = Array.isArray(choice.effects) ? choice.effects : [];
    for (const eff of effects) {
      if (!eff || typeof eff !== 'object') continue;
      if (eff.type === 'income' && eff.amount > 0) {
        const res = addEntry(ledger, createIncomeEntry(clk.day, clk.month, eff.amount, eff.description || 'Pemasukan tambahan', clk.timeOfDay));
        if (!res.error) {
          ledger = res.ledger;
          summaryParts.push(`+Rp${eff.amount.toLocaleString('id-ID')} Kas`);
        }
      } else if (eff.type === 'savings_withdraw' && eff.amount > 0) {
        const res = addEntry(ledger, createSavingsWithdrawEntry(clk.day, clk.month, eff.amount, clk.timeOfDay));
        if (!res.error) {
          ledger = res.ledger;
          summaryParts.push(`Tarik Tabungan Rp${eff.amount.toLocaleString('id-ID')}`);
        }
      } else if (eff.type === 'ledger' && eff.amount < 0) {
        const amt = Math.abs(eff.amount);
        const res = addEntry(ledger, createExpenseEntry(clk.day, clk.month, eff.categoryId || 'lainLain', amt, eff.description || 'Pengeluaran', clk.timeOfDay));
        if (!res.error) {
          ledger = res.ledger;
          summaryParts.push(`-Rp${amt.toLocaleString('id-ID')}`);
        }
      } else if (eff.type === 'savings_deposit' && eff.amount > 0) {
        const res = addEntry(ledger, createSavingsDepositEntry(clk.day, clk.month, eff.amount, clk.timeOfDay, 'Tabungan dari keputusan finansial'));
        if (!res.error) {
          ledger = res.ledger;
          summaryParts.push(`+Rp${eff.amount.toLocaleString('id-ID')} Tabungan`);
        }
      } else if (eff.type === 'gasoline' && eff.amount > 0) {
        const refRes = refuelPercent({ gasoline }, eff.amount, 500);
        gasoline = refRes?.newGasoline ?? Math.min(100, gasoline + eff.amount);
        summaryParts.push(`Bensin ${gasoline}%`);
      } else if (eff.type === 'flag' && eff.key) {
        flags[eff.key] = eff.value ?? true;
        if (eff.key === 'iuran_pending' && eff.value) {
          flags.iuranPendingDueDay = getAbsoluteDayKey(clk) + (eff.dueDay || 7);
        }
      } else if (eff.type === 'penalty_reputation') {
        const drop = eff.amount ?? -10;
        let aff = st.affinity;
        const rBudi = addAffinityPoints(aff, 'npc_budi', drop, clk, 'story');
        aff = rBudi.affinity;
        const rRani = addAffinityPoints(aff, 'npc_rani', drop, clk, 'story');
        aff = rRani.affinity;
        const sDrop = applyStatGain(st.stats, { finansial: -2 }, null, 0);
        store.setState({ affinity: aff, stats: sDrop.stats });
        summaryParts.push(`${drop} Keakraban Teman · -2 Finansial`);
      } else if (eff.type === 'loan_out' && eff.amount > 0) {
        const res = addEntry(ledger, createExpenseEntry(clk.day, clk.month, 'lainLain', eff.amount, 'Meminjamkan uang ke teman', clk.timeOfDay));
        if (!res.error) {
          ledger = res.ledger;
          const totalDaysNow = clk.totalDays ?? ((clk.month - 1) * 30 + clk.day);
          flags.pendingLoan = {
            amount: eff.amount,
            returnChance: eff.returnChance ?? 0.7,
            dueTotalDay: totalDaysNow + (eff.returnDays || 7)
          };
          summaryParts.push(`Pinjamkan Rp${eff.amount.toLocaleString('id-ID')}`);
        }
      }
    }

    // Reward Finansial literacy stat (+2 for disciplined/saving choices, +1 otherwise)
    const isWise = (Array.isArray(choice.metrics) && choice.metrics.includes('disiplin')) ||
      effects.some(e => e?.type === 'savings_deposit') ||
      effects.length === 0;
    const finGain = isWise ? 2 : 1;
    const statRes = applyStatGain(st.stats, { finansial: finGain }, null, 0);
    summaryParts.push(`+${finGain} Finansial`);

    const updates = {
      ledger,
      gasoline,
      flags,
      stats: statRes.stats,
      eventsResolved: (st.eventsResolved || 0) + 1,
      eventEngine: serializeEngine(this._eventEngine)
    };
    if (effects.some(e => e?.type === 'savings_deposit')) {
      updates.savingsEver = true;
    }

    store.setState(updates);
    if (ledger !== st.ledger) {
      emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(ledger) });
      emit(DOMAIN_EVENTS.SAVINGS_CHANGED, { savings: getSavings(ledger) });
    }
    emit(DOMAIN_EVENTS.STATS_CHANGED, statRes.stats);
    saveGame(store.getState());
    return { summary: summaryParts.join(' · ') };
  }

  /**
   * v14.0 Alert player gently when spending exceeds a planned monthly budget category.
   */
  _checkBudgetOverrunAlert(categoryId) {
    const store = this.game.registry.get('store');
    if (!store) return;
    const st = store.getState();
    if (!st?.budget || !st?.ledger) return;
    const clk = st.clock || { month: 1, year: 1 };
    const adh = evaluateBudgetAdherence(st.ledger, clk.month || 1, st.budget);
    if (!adh.hasBudget || adh.overBudgetCategories.length === 0) return;

    const warned = st.flags?.budgetOverrunWarned || {};
    const mKey = `${clk.year || 1}-${clk.month || 1}`;
    for (const overKey of adh.overBudgetCategories) {
      const k = `${mKey}:${overKey}`;
      if (!warned[k]) {
        store.setState({
          flags: { ...(st.flags || {}), budgetOverrunWarned: { ...warned, [k]: true } }
        });
        this.showPromptFeedback(`Perhatian: Pos anggaran "${overKey}" bulan ini sudah melewati batas rencanamu!`, 4200);
        break;
      }
    }
  }

  /**
   * v14.0 Trigger a quick 2-choice interactive Activity Micro-Moment after study/work/gym/arcade.
   * Respects tutorial lock, open modals, and max 2 micro-moments per in-game day!
   */
  _maybeShowActivityMoment(activityId, chance = 0.45) {
    const store = this.game.registry.get('store');
    if (!store) return false;
    const st = store.getState();
    if (!st || (st.tutorial?.active && !st.tutorial?.completed)) return false;
    if (isStoryCutsceneOpen() || isSmartphoneOpen() || isDecisionModalOpen() || isActivityMomentOpen()) return false;
    if (document.querySelector('#dialogue-overlay.visible') || document.querySelector('.lj-modal-backdrop')) return false;

    const absDay = getAbsoluteDayKey(st.clock || {});
    const dayMeta = st.flags?.activityMomentsToday?.dayKey === absDay
      ? st.flags.activityMomentsToday
      : { dayKey: absDay, count: 0 };
    if (dayMeta.count >= 2) return false;
    if (Math.random() > chance) return false;

    const seenIds = Array.isArray(st.flags?.seenActivityMoments) ? st.flags.seenActivityMoments : [];
    const moment = pickActivityMoment(activityId, seenIds);
    if (!moment) return false;

    const nextSeen = [...seenIds.slice(-11), moment.id];
    store.setState({
      flags: {
        ...(st.flags || {}),
        activityMomentsToday: { dayKey: absDay, count: dayMeta.count + 1 },
        seenActivityMoments: nextSeen
      }
    });

    const uiContainer = document.getElementById('ui-container') || document.body;
    showActivityMomentModal(uiContainer, moment, store.getState(), (choice) => {
      const cur = store.getState();
      const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
      const updates = {};
      const parts = [];

      if (choice.cashDelta && choice.cashDelta < 0) {
        const amt = Math.abs(choice.cashDelta);
        const lRes = addEntry(cur.ledger, createExpenseEntry(clk.day, clk.month, choice.categoryId || 'lainLain', amt, choice.description || moment.title, clk.timeOfDay));
        if (!lRes.error) {
          updates.ledger = lRes.ledger;
          parts.push(`-Rp${amt.toLocaleString('id-ID')}`);
        }
      } else if (choice.cashDelta && choice.cashDelta > 0) {
        const lRes = addEntry(cur.ledger, createIncomeEntry(clk.day, clk.month, choice.cashDelta, choice.description || moment.title, clk.timeOfDay));
        if (!lRes.error) {
          updates.ledger = lRes.ledger;
          parts.push(`+Rp${choice.cashDelta.toLocaleString('id-ID')}`);
        }
      }

      if (choice.energyDelta) {
        const eRes = changeEnergy(cur.energy || { current: 100, max: 100 }, choice.energyDelta);
        updates.energy = eRes.state;
        parts.push(`${choice.energyDelta > 0 ? '+' : ''}${choice.energyDelta} Energi`);
      }

      if (choice.stats) {
        const sRes = applyStatGain(cur.stats, choice.stats, null, 0);
        updates.stats = sRes.stats;
        const toks = formatStatGainTokens(sRes.appliedGains);
        if (toks.length) parts.push(...toks);
      }

      if (choice.affinity?.npcId && choice.affinity?.points) {
        const aRes = addAffinityPoints(cur.affinity, choice.affinity.npcId, choice.affinity.points, clk, 'activity');
        updates.affinity = aRes.affinity;
        parts.push(`+${choice.affinity.points} Keakraban`);
      }

      if (Object.keys(updates).length > 0) {
        store.setState(updates);
        if (updates.ledger) emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(updates.ledger) });
        if (updates.energy) emit(DOMAIN_EVENTS.ENERGY_CHANGED, updates.energy);
        if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
        saveGame(store.getState());
      }
      return { summary: parts.join(' · ') };
    });
    return true;
  }

  _exitToMainMenu() {
    const store = this.game.registry.get('store');
    if (store && this._player?.sprite) {
      const st = store.getState();
      saveGame({
        ...st,
        playerPos: { x: Math.round(this._player.sprite.x), y: Math.round(this._player.sprite.y) }
      });
    }
    if (this._hudElement) {
      if (typeof this._hudElement.destroy === 'function') {
        this._hudElement.destroy();
      } else {
        this._hudElement.remove();
      }
      this._hudElement = null;
    }
    if (this._hotbar) {
      this._hotbar.destroy();
      this._hotbar = null;
    }
    const uiContainer = document.getElementById('ui-container');
    if (uiContainer) {
      uiContainer.replaceChildren();
    }
    if (this._onOpenPanelEvent) {
      document.removeEventListener('lj:openPanel', this._onOpenPanelEvent);
      this._onOpenPanelEvent = null;
    }
    if (this._onWorldResize) {
      this.scale.off('resize', this._onWorldResize);
      this._onWorldResize = null;
    }
    if (this._lightingSystem) {
      this._lightingSystem.destroy();
      this._lightingSystem = null;
    }
    if (this._weatherSystem) {
      this._weatherSystem.destroy();
      this._weatherSystem = null;
    }
    if (this._ambientLife) {
      this._ambientLife.destroy();
      this._ambientLife = null;
    }
    if (this._tutorialManager) {
      this._tutorialManager.destroy();
      this._tutorialManager = null;
    }
    if (this._tutorialBanner && typeof this._tutorialBanner.destroy === 'function') {
      this._tutorialBanner.destroy();
      this._tutorialBanner = null;
    }
    if (this._guidanceArrow && typeof this._guidanceArrow.destroy === 'function') {
      this._guidanceArrow.destroy();
      this._guidanceArrow = null;
    }
    for (const unsub of (this._unsubscribers || [])) {
      if (typeof unsub === 'function') {
        try { unsub(); } catch (_) { }
      }
    }
    this._unsubscribers = [];
    closeDecisionModal();
    closeActivityMomentModal();
    closeMonthlyReportModal();
    closeEndingModal();
    closeGraduationSummaryModal();
    closeBusStopModal();
    closeSmartphoneMenu();
    closeMasjidModal();
    closeWardrobeModal();
    closeAcademicsModal();
    closeServiceModal();
    closeMiniGameModal();
    closeEndgameModal();
    this.scene.stop('World');
    this.scene.start('MainMenu');
  }

  _setupDebug(config) {
    window.__LJ__ = {
      scene: this,
      getStore: () => this.game.registry.get('store'),
      getState: () => this.game.registry.get('store')?.getState(),
      getLedger: () => this.game.registry.get('store')?.getState()?.ledger,
      getCash: () => getCash(this.game.registry.get('store')?.getState()?.ledger),
      grantAllowance: () => {
        const s = this.game.registry.get('store');
        if (!s) return null;
        const st = s.getState();
        const clock = st.clock || {};
        const entry = createAllowanceEntry(clock.day || 1, clock.month || 1, clock.timeOfDay || 360);
        const res = addEntry(st.ledger, entry);
        if (!res.error) {
          const missions = (st.missions || []).map(m => m.id === 'M1' ? { ...m, completed: true } : m);
          s.setState({ ledger: res.ledger, missions });
          emit(DOMAIN_EVENTS.ALLOWANCE_GRANTED, { amount: 1000000 });
          emit(DOMAIN_EVENTS.CASH_CHANGED, getCash(res.ledger));
          return res.ledger;
        }
        return null;
      },
      chooseOption: (i) => chooseOption(i),
      getPlayer: () => this._player,
      getMapManager: () => this._mapManager,
      teleportTo: (tx, ty) => {
        if (this._player) {
          this._player.sprite.x = tx * this._tileSize;
          this._player.sprite.y = ty * this._tileSize;
          if (this._player.syncVisuals) this._player.syncVisuals();
        }
      },
      teleportToMap: (mapId, spawn) => {
        if (this._mapManager) {
          this._mapManager.loadMap(mapId, spawn || 'default');
        }
      },
      listInteractables: () => this._interactables,
      interact: (id) => {
        const item = this._interactables?.find(i => i.id === id);
        if (item) this._openInteraction(item);
      },
      advanceTime: (minutes, reason = 'debug') => {
        const store = this.game.registry.get('store');
        if (!store) return null;
        const state = store.getState();
        if (!state || !state.clock) return null;

        const { clock: newClock, events } = advanceTime(state.clock, minutes, reason);
        store.setState({ clock: newClock });
        this._updateEnergyDrain(minutes, reason);
        if (events && events.length > 0) {
          this._handleClockEvents(events);
        }
        this._updateAmbientLight(newClock.timeOfDay);
        this._mapManager?.syncNPCsForTime?.();
        return { clock: newClock, events };
      },
      getTime: () => {
        const store = this.game.registry.get('store');
        return formatClock(store?.getState()?.clock || {});
      },
      isLocationOpen: (locId) => {
        const store = this.game.registry.get('store');
        return isLocationOpen(locId, store?.getState()?.clock || {});
      },
      getEnergy: () => this.game.registry.get('store')?.getState()?.energy,
      setEnergy: (val) => {
        const s = this.game.registry.get('store');
        if (s) {
          const cur = s.getState()?.energy?.current ?? 100;
          const nextState = changeEnergy(s.getState()?.energy || { current: 100, max: 100 }, val - cur).state;
          s.setState({ energy: nextState });
          emit(DOMAIN_EVENTS.ENERGY_CHANGED, nextState);
        }
      },
      getInventory: () => this.game.registry.get('store')?.getState()?.inventory,
      addItem: (itemId, count = 1) => {
        const s = this.game.registry.get('store');
        if (!s) return null;
        const inv = s.getState()?.inventory || createInventory(5);
        const res = domainAddItem(inv, itemId, count);
        if (res.ok) {
          s.setState({ inventory: res.inventory });
        }
        return res;
      },
      useHotbarItem: (idx) => this._useHotbarItem(idx),
      openShop: (locId) => {
        const uiContainer = document.getElementById('ui-container') || document.body;
        return createShopModal(uiContainer, this.game.registry.get('store'), locId);
      },
      closeShop: () => closeShopModal(),
      toggleVehicle: () => this._toggleVehicle(),
      isMounted: () => Boolean(this._player?.isMounted),
      measureSpeed: () => this._player ? this._player.measureSpeed() : 0,
      getGasoline: () => this.game.registry.get('store')?.getState()?.gasoline,
      setGasoline: (val) => this.game.registry.get('store')?.setState({ gasoline: Math.max(0, Math.min(100, val)) }),
      getParkedMotor: () => this.game.registry.get('store')?.getState()?.vehicle?.parked,
      simulateMovingFuel: (deltaMs) => {
        if (this._player) {
          this._player.isMounted = true;
          this._player.moving = true;
          this._player._drainGasoline(deltaMs);
        }
      },
      startDialogue: (id, npcId, onClose) => startDialogue(id, npcId, onClose),
      choose: (i) => chooseOption(i),
      getDialogueState: () => getDialogueState(),
      closeDialogue: () => closeDialogue(),
      completeMission: (id, title) => this._missionFx ? this._missionFx.trigger(id, title) : false,
      listNPCs: (mapId) => this._mapManager ? this._mapManager.listNPCs(mapId) : [],
      collisionProbe: (mapId) => this._mapManager ? this._mapManager.runCollisionProbe(mapId) : { allPassed: false },
      getNavGrid: () => this._navGrid,
      // v7 Debug & QA Helpers
      setTimeOfDay: (minutes) => {
        const s = this.game.registry.get('store');
        if (!s) return;
        const cur = s.getState();
        const clk = { ...(cur.clock || {}), timeOfDay: minutes % 1440, gameMinutes: Math.floor((cur.clock?.gameMinutes || 0) / 1440) * 1440 + (minutes % 1440) };
        s.setState({ clock: clk });
        this._updateAmbientLight(clk.timeOfDay);
        this._mapManager?.syncNPCsForTime?.();
        emit(DOMAIN_EVENTS.TIME_CHANGED, { clock: clk });
      },
      playStory: (chapterId) => {
        const ch = getChapterMeta(chapterId);
        if (ch) return playStoryChapter(ch.file, this.game.registry.get('store'));
        return false;
      },
      openStatus: (tab = 'profil') => this._openSmartphone?.(tab),
      openMasjid: () => createMasjidModal(document.getElementById('ui-container') || document.body, this.game.registry.get('store'), (m) => this.showPromptFeedback(m, 3500)),
      triggerEvent: () => this._maybeTriggerFinancialEvent('debug', 1.0, true),
      openMonthlyReport: (monthNum) => showMonthlyReportModal(document.getElementById('ui-container') || document.body, this.game.registry.get('store')?.getState(), monthNum),
      triggerEnding: () => this._triggerEndingSequence(),
      graduateNow: () => {
        const s = this.game.registry.get('store');
        if (!s) return null;
        const st = s.getState();
        const nextLS = graduateToPostSMA(st.lifeStage, st.stats, st.clock);
        s.setState({ lifeStage: nextLS });
        emit(DOMAIN_EVENTS.LIFE_STAGE_CHANGED, nextLS);
        return nextLS;
      }
    };
    console.info('[Debug] window.__LJ__ aktif dengan time system, map & dialogue controls');
  }

  _initNavGrid() {
    if (!this._mapManager) return;
    const colliders = this._mapManager.getColliderRects();
    const layout = this._mapManager.currentLayout;
    const ts = this._tileSize || 32;
    const mapW = (layout?.world?.widthTiles || layout?.width || 30) * ts;
    const mapH = (layout?.world?.heightTiles || layout?.height || 24) * ts;
    this._navGrid = new NavigationGrid(mapW, mapH, colliders, 16);
  }

  _handleClickToMove(pointer) {
    if (!this._player || !this._navGrid) return;

    // Ignore clicks on DOM UI overlays!
    const clientX = pointer.event.clientX;
    const clientY = pointer.event.clientY;
    const domEl = document.elementFromPoint(clientX, clientY);
    if (domEl) {
      if (domEl.closest('#ui-container > *') ||
        domEl.closest('.lj-panel') ||
        domEl.closest('.lj-modal-backdrop') ||
        domEl.closest('.hud-container') ||
        domEl.closest('.hud-hotbar-container') ||
        domEl.closest('.dialogue-panel') ||
        domEl.closest('.dialogue-overlay') ||
        domEl.closest('.lj-story-overlay') ||
        domEl.closest('.time-skip-backdrop') ||
        domEl.closest('.shop-modal-panel') ||
        domEl.closest('.backpack-modal-panel') ||
        domEl.closest('.item-action-popup')) {
        return; // Clicked on UI, do not move player!
      }
    }

    // If player is currently seated on an outdoor bench, stand up cleanly before click-to-move!
    if (this._player.isSitting) {
      this._player.standUp(this._mapManager?.getColliderRects?.());
    }

    // Convert screen coordinates to world coordinates taking camera zoom & scroll into account
    const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    // Check if target is an interactable or NPC
    const targetObj = this._findClickableAt(wp.x, wp.y);

    let destX = wp.x;
    let destY = wp.y;

    if (targetObj) {
      if (targetObj.targetX !== undefined && targetObj.targetY !== undefined) {
        destX = targetObj.targetX;
        destY = targetObj.targetY;
      }
    }

    const path = this._navGrid.findPath(this._player.sprite.x, this._player.sprite.y, destX, destY);
    if (path && path.length > 0) {
      this._player.setPath(path, targetObj);
    }
  }

  _findClickableAt(wx, wy) {
    const ts = this._tileSize || 32;

    // 1. Check NPCs (skip non-interactive decorative citizens)
    if (this._npcManager && this._npcManager.npcs) {
      for (const npc of this._npcManager.npcs) {
        if (npc.decorative) continue;
        const dist = Math.hypot(wx - npc.x, wy - npc.y);
        if (dist < 32) {
          return {
            type: 'npc',
            npc: npc,
            targetX: npc.x,
            targetY: npc.y
          };
        }
      }
    }

    // 2. Check interactables (bed, counter, door, etc.)
    for (const int of (this._interactables || [])) {
      const rx0 = (int.x || 0) * ts;
      const ry0 = (int.y || 0) * ts;
      const rx1 = rx0 + (int.w || 1) * ts;
      const ry1 = ry0 + (int.h || 1) * ts;

      if (wx >= rx0 - 16 && wx <= rx1 + 16 && wy >= ry0 - 16 && wy <= ry1 + 16) {
        const closestX = Math.max(rx0, Math.min(wx, rx1));
        const closestY = Math.max(ry0, Math.min(wy, ry1));
        return {
          type: 'interactable',
          interactable: int,
          targetX: closestX,
          targetY: closestY
        };
      }
    }

    return null;
  }

  _onArrivalAtTarget(target) {
    if (!target) return;

    if (target.type === 'npc' && target.npc) {
      const uiContainer = document.getElementById('ui-container') || document.body;
      if (this._npcManager) {
        this._npcManager.openDialog(target.npc, uiContainer);
      }
      return;
    }

    if (target.type === 'interactable' && target.interactable) {
      this._openInteraction(target.interactable);
      return;
    }
  }
}

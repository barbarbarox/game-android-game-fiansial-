/**
 * smartphoneMenu.js — HarmoniOS All-In-One Pastel Smartphone UI (Life Journey v8.0).
 *
 * Every single menu app renders 100% INSIDE the Uiverse.io-inspired pastel cream-pink
 * smartphone chassis (never clipped, unified light-pastel mobile theme, zero pure emojis!):
 *   1. Beranda (App Launcher Grid)
 *   2. Info Karakter (Profil, Umur, Tahap, 6 Kemampuan & Berkah Masjid)
 *   3. Kontak (15 NPC, Keakraban, Hadiah Favorit & Lokasi Real-Time)
 *   4. Peta Dunia (Harmoni Maps — Peta Interaktif Kawasan Awal & Pusat Kota + Info Gedung)
 *   5. Tabungan (Buku Kas, Saldo Kas/Tabungan, Rapor Bulanan & Riwayat Transaksi)
 *   6. Anggaran (Perencana Pos Bulanan Interaktif + Realisasi Aktual vs Anggaran)
 *   7. Karier & Kos (Jalur Kuliah/Kerja Pasca-SMA & Sewa Kos vs Apartemen)
 *   8. Pengaturan (Simpan, Ekspor/Impor Kode Save Offline, Audio, Lewati Tutorial & Reset)
 *
 * Anti-XSS: DOM creation + textContent only.
 */

import { AccountId } from '../domain/accounts.js';
import {
  getCash, getSavings, getInvestmentBalance, getNetWorth, getTotalExpense, addEntry,
  createRentEntry, createTuitionEntry, createExpenseEntry,
  createInvestmentBuyEntry, createInvestmentSellEntry
} from '../domain/ledger.js';
import {
  INVESTMENT_INSTRUMENTS, normalizeInvestment, getTotalPortfolioValue,
  getUnrealizedGain, buyInvestment, sellInvestment
} from '../domain/investment.js';
import { getWeatherForDate, getTomorrowForecast } from '../domain/weather.js';
import { STAT_DEFINITIONS, normalizeStats, applyStatGain, getStatRank, getAverageStat, getEffectiveMaxEnergy } from '../domain/characterStats.js';
import { NPC_REGISTRY, normalizeAffinity, getAffinityStageInfo, XP_PER_STAGE } from '../domain/affinity.js';
import { formatNpcWhereabouts, getNPCsAtMap } from '../domain/npcSchedule.js';
import { getDayOfWeek, getMonthName, formatCalendarDate, isLocationOpen } from '../domain/clock.js';
import { normalizeBlessing } from '../domain/blessing.js';
import { normalizeLifeStage, getLifeStageLabel } from '../domain/lifeStage.js';
import { getHousingInfo, getPostSmaHousingOptions, normalizeHousing } from '../domain/housing.js';
import { COLLEGE_TIERS, FULL_TIME_JOBS, PART_TIME_JOBS, REQUIRED_MONTHLY_SHIFTS, normalizeCareer, meetsRequirements, getBestCollegeTier, getCollegeTierById, getJobById } from '../domain/career.js';
import { WORLD_AREAS, resolveAreaForMap } from '../domain/worldAtlas.js';
import { getOjekAreaContext, canOrderOjek, pickOjekDriver, OJEK_FLAT_FARE, OJEK_RIDE_MINUTES } from '../domain/ojekOnline.js';
import { buildPhoneCallDialogue, canCallNpc, isPhoneSleepHour } from '../domain/phoneCallDialogues.js';
import { STORY_CHAPTERS, getHeartEventChapterForNpc, hasSeenChapter } from '../domain/story.js';
import { checkEndingEligibility, evaluateLifeEnding } from '../domain/ending.js';
import { ITEMS_MAP } from '../domain/itemsCatalog.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { saveGame, resetSave, exportSaveCode, importSaveCode } from '../state/persistence.js';
import { showMonthlyReportModal } from './monthlyReportModal.js';
import { showQuickDialogue, showPlayerMonologue } from './dialogueBox.js';
import { audioManager } from '../game/audioManager.js';
import { createSvgIcon } from './icons.js';

let activePhoneBackdrop = null;
let activeEscHandler = null;
let activeRingTimer = null;

export function isSmartphoneOpen() {
  return activePhoneBackdrop !== null;
}

export function closeSmartphoneMenu() {
  if (activeRingTimer) {
    clearTimeout(activeRingTimer);
    activeRingTimer = null;
  }
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
  if (activePhoneBackdrop) {
    activePhoneBackdrop.remove();
    activePhoneBackdrop = null;
  }
}

const DAY_SHORT = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];
const rp = (n) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

const VALID_PHONE_APPS = new Set([
  'home', 'telepon', 'profil', 'kontak', 'misi', 'panduan',
  'peta', 'ojek', 'tabungan', 'anggaran', 'karier', 'setelan'
]);

/**
 * Open HarmoniOS Smartphone right on Home or directly inside any app!
 * @param {HTMLElement} container
 * @param {object} store
 * @param {object} [options] - { initialApp?: string, onExitToMainMenu?: fn, onSkipAllTutorial?: fn, onFeedback?: fn }
 */
export function openSmartphoneMenu(container, store, options = {}) {
  const rawInitial = typeof options.initialApp === 'string' ? options.initialApp : 'home';
  const initialApp = VALID_PHONE_APPS.has(rawInitial) ? rawInitial : 'home';
  if (isSmartphoneOpen()) {
    closeSmartphoneMenu();
    if (initialApp === 'home') return;
  }
  audioManager.playSfx('phone_open');

  let currentApp = initialApp;
  let phoneToastTimer = null;

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-phone-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Menu Smartphone HarmoniOS');
  activePhoneBackdrop = backdrop;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeSmartphoneMenu();
  });

  // Uiverse.io inspired pastel smartphone chassis (sized cleanly to fit 960x540 with zero clipping)
  const phoneCard = document.createElement('div');
  phoneCard.className = 'lj-phone-card';

  const phone = document.createElement('div');
  phone.className = 'lj-phone';

  const frontCam = document.createElement('div');
  frontCam.className = 'lj-phone-front-cam';

  const sideButtons = document.createElement('div');
  sideButtons.className = 'lj-phone-side-buttons';
  const sideTop = document.createElement('button');
  sideTop.type = 'button';
  sideTop.className = 'lj-phone-side-btn top';
  sideTop.title = 'Kunci / Tutup HP';
  sideTop.addEventListener('click', closeSmartphoneMenu);
  const sideBottom = document.createElement('div');
  sideBottom.className = 'lj-phone-side-btn bottom';
  sideButtons.appendChild(sideTop);
  sideButtons.appendChild(sideBottom);

  const screen = document.createElement('div');
  screen.className = 'lj-phone-screen';
  requestAnimationFrame(() => screen.classList.add('is-awake'));

  // 1. Fixed Top Status Bar
  const statusBar = document.createElement('div');
  statusBar.className = 'lj-phone-statusbar';
  const sbTime = document.createElement('span');
  sbTime.className = 'lj-phone-sb-time';
  const sbDay = document.createElement('span');
  sbDay.className = 'lj-phone-sb-day';
  const sbBat = document.createElement('span');
  sbBat.className = 'lj-phone-sb-bat';
  statusBar.appendChild(sbTime);
  statusBar.appendChild(sbDay);
  statusBar.appendChild(sbBat);
  screen.appendChild(statusBar);

  // 2. Dynamic App Header Bar (visible when inside an app)
  const appHeader = document.createElement('div');
  appHeader.className = 'lj-phone-app-header hidden';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'lj-phone-back-btn';
  backBtn.appendChild(createSvgIcon('back', 14));
  backBtn.appendChild(Object.assign(document.createElement('span'), { textContent: 'Beranda' }));
  backBtn.addEventListener('click', () => navigateTo('home', true));
  const appTitleEl = document.createElement('strong');
  appTitleEl.className = 'lj-phone-app-title';
  appHeader.appendChild(backBtn);
  appHeader.appendChild(appTitleEl);
  screen.appendChild(appHeader);

  // 3. Inline Pastel Toast inside phone
  const toastEl = document.createElement('div');
  toastEl.className = 'lj-phone-toast hidden';
  screen.appendChild(toastEl);

  function showPhoneToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(phoneToastTimer);
    phoneToastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
    if (options.onFeedback) options.onFeedback(msg, 3000);
  }

  // 4. Main Scrollable Viewport Body (strictly contained inside phone screen!)
  const bodyEl = document.createElement('div');
  bodyEl.className = 'lj-phone-body';
  screen.appendChild(bodyEl);

  // 5. Fixed Bottom Home Indicator Bar
  const homeBarWrap = document.createElement('button');
  homeBarWrap.type = 'button';
  homeBarWrap.className = 'lj-phone-home-wrap';
  const homeHint = document.createElement('span');
  homeHint.className = 'lj-phone-home-hint';
  const homePill = document.createElement('span');
  homePill.className = 'lj-phone-home-pill';
  homeBarWrap.appendChild(homeHint);
  homeBarWrap.appendChild(homePill);
  homeBarWrap.addEventListener('click', () => {
    if (currentApp !== 'home') navigateTo('home');
    else closeSmartphoneMenu();
  });
  screen.appendChild(homeBarWrap);

  phone.appendChild(frontCam);
  phone.appendChild(sideButtons);
  phone.appendChild(screen);
  phoneCard.appendChild(phone);
  backdrop.appendChild(phoneCard);
  container.appendChild(backdrop);

  function updateStatusBar() {
    const state = store?.getState?.() || {};
    const clock = state.clock || {};
    const day = clock.day || 1;
    const month = clock.month || 1;
    const year = clock.year || 1;
    const totalMin = (clock.gameMinutes !== undefined) ? (clock.gameMinutes % 1440) : (clock.timeOfDay ?? 480);
    const hh = String(Math.floor(totalMin / 60) % 24).padStart(2, '0');
    const mm = String(Math.floor(totalMin % 60)).padStart(2, '0');
    const dow = getDayOfWeek({ day, month, year });
    const dayCode = DAY_SHORT[dow - 1] || 'SEN';
    const monShort = getMonthName(month).slice(0, 3);
    const energyPct = Math.max(0, Math.min(100, Math.round(((state.energy?.current ?? 100) / (state.energy?.max ?? 100)) * 100)));

    const chargerBroken = Boolean(state.flags?.charger_broken);
    sbTime.textContent = `${hh}:${mm}`;
    sbDay.textContent = `${dayCode} · ${day} ${monShort} Th${year}`;
    sbBat.textContent = chargerBroken ? 'LOW!' : `EN ${energyPct}%`;
    sbBat.classList.toggle('low', chargerBroken);
  }

  const APP_TITLES = {
    telepon: 'Telepon',
    profil: 'Info Karakter',
    kontak: 'Kontak & Keakraban',
    misi: 'Misi & Target Hidup',
    panduan: 'Panduan Bermain',
    peta: 'Peta Dunia',
    ojek: 'Ojek Online',
    tabungan: 'Dompet & Tabungan',
    anggaran: 'Anggaran Bulanan',
    karier: 'Karier & Hunian',
    setelan: 'Pengaturan Game'
  };

  function navigateTo(appId, playClick = false) {
    if (activeRingTimer) {
      clearTimeout(activeRingTimer);
      activeRingTimer = null;
    }
    const safeAppId = (typeof appId === 'string' && VALID_PHONE_APPS.has(appId)) ? appId : 'home';
    const curState = store?.getState?.() || {};
    if (curState.flags?.charger_broken && (safeAppId === 'peta' || safeAppId === 'ojek')) {
      showPhoneToast('Baterai kritis karena charger rusak! Servis charger (Rp30.000) di Beranda HP dulu.');
      return;
    }
    if (playClick) audioManager.playSfx('ui_click');
    currentApp = safeAppId;

    // v19.0 Auto-rotate Smartphone horizontally into sleek Landscape when viewing Peta Dunia!
    phoneCard.classList.toggle('is-landscape', safeAppId === 'peta');

    updateStatusBar();
    bodyEl.scrollTop = 0;
    bodyEl.replaceChildren();

    if (safeAppId === 'home') {
      appHeader.classList.add('hidden');
      homeHint.textContent = 'Tutup HP [M / Esc]';
      renderHome();
    } else {
      appHeader.classList.remove('hidden');
      appTitleEl.textContent = APP_TITLES[safeAppId] || 'Aplikasi';
      homeHint.textContent = safeAppId === 'peta' ? 'Putar Balik ke Beranda' : 'Kembali ke Beranda';
      if (safeAppId === 'telepon') renderTelepon();
      else if (safeAppId === 'profil') renderProfil();
      else if (safeAppId === 'kontak') renderKontak();
      else if (safeAppId === 'misi') renderMisi();
      else if (safeAppId === 'panduan') renderPanduan();
      else if (safeAppId === 'peta') renderPeta();
      else if (safeAppId === 'ojek') renderOjek();
      else if (safeAppId === 'tabungan') renderTabungan();
      else if (safeAppId === 'anggaran') renderAnggaran();
      else if (safeAppId === 'karier') renderKarier();
      else if (safeAppId === 'setelan') renderSetelan();
    }
  }

  // ── APP 0: BERANDA (HOME LAUNCHER) ──────────────────────────────────────
  function renderHome() {
    const state = store?.getState?.() || {};
    const cash = getCash(state.ledger);
    const savings = getSavings(state.ledger);
    const charName = state.character?.name || state.playerName || 'Pemain';
    const ls = normalizeLifeStage(state.lifeStage);
    const stageShort = ls.stage === 'post_sma'
      ? (ls.pathway === 'kuliah' ? 'Mahasiswa' : (ls.pathway === 'kerja' ? 'Pekerja' : 'Pasca-SMA'))
      : 'Kelas 12 SMA';

    // Compact Identity & Balance Card
    const widget = document.createElement('div');
    widget.className = 'lj-phone-widget';

    const wTop = document.createElement('div');
    wTop.className = 'lj-phone-w-top';
    const wName = document.createElement('strong');
    wName.className = 'lj-phone-w-name';
    wName.textContent = charName;
    const wStage = document.createElement('span');
    wStage.className = 'lj-phone-w-stage';
    wStage.textContent = `${ls.age} Thn · ${stageShort}`;
    wTop.appendChild(wName);
    wTop.appendChild(wStage);

    const wFin = document.createElement('div');
    wFin.className = 'lj-phone-w-fin';
    [
      ['Kas', rp(cash)],
      ['Tabungan', rp(savings)]
    ].forEach(([lbl, val]) => {
      const pill = document.createElement('div');
      pill.className = 'lj-phone-w-pill';
      pill.appendChild(Object.assign(document.createElement('span'), { textContent: lbl }));
      pill.appendChild(Object.assign(document.createElement('strong'), { textContent: val }));
      wFin.appendChild(pill);
    });
    widget.appendChild(wTop);
    widget.appendChild(wFin);

    // v15.0 Live Weather & Tomorrow Forecast Strip inside Home Widget
    const todayW = getWeatherForDate(state.clock || {}, state.seed || 77);
    const tmrW = getTomorrowForecast(state.clock || {}, state.seed || 77);
    const wRow = document.createElement('div');
    wRow.className = `ph-weather-strip ${todayW.isRainy ? 'rainy' : ''}`;
    wRow.append(
      createSvgIcon(todayW.icon || 'sun', 13),
      Object.assign(document.createElement('span'), {
        textContent: `Cuaca: ${todayW.label} · Besok: ${tmrW.shortLabel}`
      })
    );
    widget.appendChild(wRow);
    bodyEl.appendChild(widget);

    // E11 Charger Broken Consequence Banner (1-tap repair right inside phone!)
    if (state.flags?.charger_broken) {
      const alertCard = document.createElement('div');
      alertCard.className = 'lj-phone-alert-card';
      const aTop = document.createElement('div');
      aTop.style.cssText = 'display:flex;align-items:center;gap:5px;font-weight:900;';
      aTop.append(createSvgIcon('warning', 13), Object.assign(document.createElement('span'), { textContent: 'Charger HP Rusak · Baterai Kritis' }));
      const aDesc = document.createElement('span');
      aDesc.textContent = 'Peta Dunia & Ojek Online nonaktif sementara sampai charger diperbaiki.';
      const fixBtn = document.createElement('button');
      fixBtn.type = 'button';
      fixBtn.className = 'ph-btn-sm amber';
      fixBtn.textContent = 'Servis Charger (Rp30.000)';
      fixBtn.addEventListener('click', () => {
        const cur = store.getState();
        if (getCash(cur.ledger) < 30000) {
          showPhoneToast('Kas belum cukup! Butuh Rp30.000 untuk servis charger.');
          return;
        }
        const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
        const exp = createExpenseEntry(clk.day, clk.month, 'lainLain', 30000, 'Servis charger HP', clk.timeOfDay);
        const lRes = addEntry(cur.ledger, exp);
        if (!lRes.error) {
          store.setState({
            ledger: lRes.ledger,
            flags: { ...(cur.flags || {}), charger_broken: false }
          });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
          saveGame(store.getState());
          showPhoneToast('Charger HP selesai diservis! Semua aplikasi aktif kembali.');
          navigateTo('home');
        }
      });
      alertCard.append(aTop, aDesc, fixBtn);
      bodyEl.appendChild(alertCard);
    }

    // 11-App Pastel Squircle Launcher Grid (v19.0 includes Telepon, Misi, Panduan & Landscape Peta Dunia!)
    const activeMissionCount = (state.missions || []).filter(m => !m.completed).length;
    const appGrid = document.createElement('div');
    appGrid.className = 'lj-phone-app-grid';

    const apps = [
      { id: 'telepon', label: 'Telepon', icon: 'phoneCall', theme: 'app-call' },
      { id: 'profil', label: 'Profil', icon: 'profile', theme: 'app-sky' },
      { id: 'kontak', label: 'Kontak', icon: 'contacts', theme: 'app-rose' },
      { id: 'peta', label: 'Peta Dunia', icon: 'map', theme: 'app-teal' },
      { id: 'ojek', label: 'Ojek Online', icon: 'ojek', theme: 'app-ojek' },
      { id: 'misi', label: 'Misi', icon: 'mission', theme: 'app-emerald', badge: activeMissionCount > 0 ? String(activeMissionCount) : '' },
      { id: 'tabungan', label: 'Tabungan', icon: 'wallet', theme: 'app-mint' },
      { id: 'anggaran', label: 'Anggaran', icon: 'budget', theme: 'app-amber' },
      { id: 'karier', label: 'Karier & Kos', icon: 'career', theme: 'app-violet' },
      { id: 'panduan', label: 'Panduan', icon: 'guide', theme: 'app-indigo' },
      { id: 'setelan', label: 'Setelan', icon: 'settings', theme: 'app-slate' },
    ];

    apps.forEach(app => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'lj-phone-app-tile';
      tile.setAttribute('data-app', app.id);

      const iconBox = document.createElement('span');
      iconBox.className = `lj-phone-app-icon ${app.theme}`;
      iconBox.appendChild(createSvgIcon(app.icon, 20));

      const label = document.createElement('span');
      label.className = 'lj-phone-app-label';
      label.textContent = app.label;

      tile.appendChild(iconBox);
      tile.appendChild(label);
      if (app.badge) {
        const bdg = document.createElement('span');
        bdg.className = 'lj-phone-app-badge';
        bdg.textContent = app.badge;
        tile.appendChild(bdg);
      }
      tile.addEventListener('click', () => navigateTo(app.id, true));
      appGrid.appendChild(tile);
    });
    bodyEl.appendChild(appGrid);

    // Quick Skip Tutorial shortcut pill right on Home if tutorial still active
    const tut = state.tutorial;
    if (tut && tut.active && !tut.completed && typeof options.onSkipAllTutorial === 'function') {
      const quickSkip = document.createElement('button');
      quickSkip.type = 'button';
      quickSkip.className = 'lj-phone-quick-skip';
      quickSkip.appendChild(createSvgIcon('fastForward', 13));
      quickSkip.appendChild(Object.assign(document.createElement('span'), { textContent: 'Lewati Semua Tutorial (Siap Main)' }));
      quickSkip.addEventListener('click', () => {
        closeSmartphoneMenu();
        options.onSkipAllTutorial();
      });
      bodyEl.appendChild(quickSkip);
    }
  }

  // ── APP 0b: TELEPON (HUBUNGI NPC & TANYA KEBERADAAN REAL-TIME, v19.0) ───
  function renderTelepon() {
    const state = store?.getState?.() || {};
    const clock = state.clock || { day: 1, month: 1, year: 1, timeOfDay: 480 };
    const isSleepHour = isPhoneSleepHour(clock);

    const banner = document.createElement('div');
    banner.className = `ph-info-banner ${isSleepHour ? 'warn' : 'ok'}`;
    banner.textContent = isSleepHour
      ? 'Sudah lewat pukul 22:00 (jam tidur). Telepon kemungkinan besar tidak diangkat.'
      : 'Pilih warga untuk ditelepon dan tanyakan posisi keberadaan mereka sekarang.';
    bodyEl.appendChild(banner);

    const list = document.createElement('div');
    list.className = 'ph-stack';

    const npcEntries = Object.values(NPC_REGISTRY);
    npcEntries.forEach(meta => {
      const chk = canCallNpc(meta.id, state);
      const row = document.createElement('div');
      row.className = `ph-card ph-dial-row ${chk.locked ? 'locked' : ''}`;

      const av = document.createElement('img');
      av.className = 'ph-dial-avatar';
      av.src = meta.portrait || '';
      av.alt = meta.name;

      const info = document.createElement('div');
      info.className = 'ph-dial-info';
      const nm = document.createElement('strong');
      nm.textContent = meta.name;
      const rl = document.createElement('span');
      rl.textContent = chk.locked ? 'Belum kenalan (ke SMA dulu)' : (meta.role || 'Warga');
      info.append(nm, rl);

      const callBtn = document.createElement('button');
      callBtn.type = 'button';
      callBtn.className = `ph-dial-btn ${chk.locked ? 'disabled' : ''}`;
      callBtn.disabled = Boolean(chk.locked);
      callBtn.title = chk.locked ? chk.reason : `Telepon ${meta.name}`;
      callBtn.appendChild(createSvgIcon(chk.locked ? 'lock' : 'phoneCall', 14));

      if (!chk.locked) {
        callBtn.addEventListener('click', () => startOutgoingCall(meta));
      }

      row.append(av, info, callBtn);
      list.appendChild(row);
    });

    bodyEl.appendChild(list);

    function startOutgoingCall(meta) {
      audioManager.playSfx('phone_open');
      bodyEl.scrollTop = 0;
      bodyEl.replaceChildren();

      const stage = document.createElement('div');
      stage.className = 'ph-calling-stage';

      const ringWrap = document.createElement('div');
      ringWrap.className = 'ph-call-ring-wrap';
      const wave1 = document.createElement('span');
      wave1.className = 'ph-call-pulse p1';
      const wave2 = document.createElement('span');
      wave2.className = 'ph-call-pulse p2';
      const av = document.createElement('img');
      av.className = 'ph-call-avatar-lg';
      av.src = meta.portrait || '';
      av.alt = meta.name;
      ringWrap.append(wave1, wave2, av);

      const title = document.createElement('strong');
      title.className = 'ph-call-name';
      title.textContent = meta.name;

      const status = document.createElement('div');
      status.className = 'ph-call-status';
      status.textContent = 'Memanggil... Tut... tut...';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'ph-call-hangup';
      cancelBtn.append(createSvgIcon('close', 16), Object.assign(document.createElement('span'), { textContent: 'Tutup' }));
      cancelBtn.addEventListener('click', () => {
        if (activeRingTimer) {
          clearTimeout(activeRingTimer);
          activeRingTimer = null;
        }
        navigateTo('telepon', true);
      });

      stage.append(ringWrap, title, status, cancelBtn);
      bodyEl.appendChild(stage);

      activeRingTimer = setTimeout(() => {
        activeRingTimer = null;
        const latestState = store?.getState?.() || state;
        const callPayload = buildPhoneCallDialogue(meta.id, latestState, {
          currentMapId: latestState.currentMap || 'home'
        });

        if (!callPayload.answered) {
          status.textContent = 'Tidak diangkat...';
          activeRingTimer = setTimeout(() => {
            activeRingTimer = null;
            closeSmartphoneMenu();
            showPlayerMonologue([callPayload.lines[0].text], { expression: 'thinking' });
          }, 420);
        } else {
          status.textContent = 'Tersambung!';
          activeRingTimer = setTimeout(() => {
            activeRingTimer = null;
            closeSmartphoneMenu();
            showQuickDialogue(callPayload);
          }, 260);
        }
      }, 950);
    }
  }

  // ── APP 1: INFO KARAKTER, 6 KEMAMPUAN & GALERI KENANGAN (v15.0) ─────────
  function renderProfil(activeSubTab = 'status') {
    const state = store?.getState?.() || {};
    const char = state.character || {};
    const isFemale = char.gender === 'f' || state.gender === 'f';
    const gender = isFemale ? 'f' : 'm';
    const ls = normalizeLifeStage(state.lifeStage);
    const stats = normalizeStats(state.stats);
    const housing = getHousingInfo(state.housing);
    const bless = normalizeBlessing(state.blessing);
    const maxE = getEffectiveMaxEnergy(stats, state.housing?.rentOverdue ? 'rumah_ortu' : housing.id);

    const seg = document.createElement('div');
    seg.className = 'ph-seg-tabs';
    [
      ['status', 'Status & Stat'],
      ['kenangan', 'Galeri Kenangan']
    ].forEach(([tid, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ph-seg-btn ${activeSubTab === tid ? 'active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        audioManager.playSfx('ui_click');
        bodyEl.replaceChildren();
        renderProfil(tid);
      });
      seg.appendChild(btn);
    });
    bodyEl.appendChild(seg);

    if (activeSubTab === 'kenangan') {
      const unlockedSet = new Set(state.story?.unlockedGallery || state.story?.seenChapters || []);
      const intro = document.createElement('div');
      intro.className = 'ph-info-banner';
      intro.textContent = `Kenangan Terbuka: ${unlockedSet.size} / ${STORY_CHAPTERS.length} Bab Cerita 16:9. Ketuk "Putar Ulang" untuk menonton lagi kapan saja!`;
      bodyEl.appendChild(intro);

      const gList = document.createElement('div');
      gList.className = 'ph-stack';
      STORY_CHAPTERS.forEach(ch => {
        const isUnlocked = unlockedSet.has(ch.id);
        const card = document.createElement('div');
        card.className = `ph-card ph-gallery-card ${isUnlocked ? '' : 'locked'}`;

        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'ph-gallery-thumb';
        if (isUnlocked && ch.thumbnail) {
          const img = document.createElement('img');
          img.src = ch.thumbnail.replace(/{gender}/g, gender);
          img.alt = ch.title;
          thumbWrap.appendChild(img);
        } else {
          thumbWrap.appendChild(createSvgIcon('lock', 18));
        }

        const meta = document.createElement('div');
        meta.className = 'ph-gallery-meta';
        meta.append(
          Object.assign(document.createElement('span'), { className: 'ph-sub-hint', textContent: ch.number }),
          Object.assign(document.createElement('strong'), { style: 'font-size:11px;', textContent: isUnlocked ? ch.title : 'Belum Terbuka' }),
          Object.assign(document.createElement('span'), { className: 'ph-sub-hint', textContent: isUnlocked ? (ch.subtitle || '') : 'Lanjutkan cerita & keakraban untuk membuka.' })
        );

        if (isUnlocked && typeof options.onPlayStoryChapter === 'function') {
          const playBtn = document.createElement('button');
          playBtn.type = 'button';
          playBtn.className = 'ph-btn-sm primary';
          playBtn.style.marginTop = '4px';
          playBtn.textContent = 'Putar Ulang Bab';
          playBtn.addEventListener('click', () => options.onPlayStoryChapter(ch.id, true));
          meta.appendChild(playBtn);
        }

        card.append(thumbWrap, meta);
        gList.appendChild(card);
      });
      bodyEl.appendChild(gList);
      return;
    }

    // Hero Profile Card
    const card = document.createElement('div');
    card.className = 'ph-card ph-profile-hero';
    const avatar = document.createElement('img');
    avatar.className = 'ph-avatar-lg';
    avatar.src = isFemale ? 'assets/portraits/portrait_player_f.webp' : 'assets/portraits/portrait_player_m.webp';
    avatar.alt = char.name || 'Pemain';

    const info = document.createElement('div');
    info.className = 'ph-profile-info';
    const nm = document.createElement('strong');
    nm.textContent = char.name || state.playerName || 'Pemain';
    const stg = document.createElement('div');
    stg.className = 'ph-pill-sky';
    stg.textContent = `${ls.age} Tahun · ${getLifeStageLabel(ls)}`;
    const meta1 = document.createElement('div');
    meta1.className = 'ph-meta-line';
    meta1.textContent = `Hunian: ${housing.name}`;
    const meta2 = document.createElement('div');
    meta2.className = 'ph-meta-line';
    meta2.textContent = `Rata-rata Stat: ${getAverageStat(stats)}/100 · Maks Energi: ${maxE}`;
    info.append(nm, stg, meta1, meta2);
    card.append(avatar, info);
    bodyEl.appendChild(card);

    // Active Masjid Blessing card
    if (bless.statBoostCharges > 0 || bless.workBonusCharges > 0 || bless.pendingRezeki) {
      const bCard = document.createElement('div');
      bCard.className = 'ph-card ph-buff-card';
      const bIcon = createSvgIcon('sparkle', 15);
      const bTxt = document.createElement('span');
      const parts = [];
      if (bless.statBoostCharges > 0) parts.push(`Berkah Ilmu 2× Stat (${bless.statBoostCharges}/3 sisa)`);
      if (bless.workBonusCharges > 0) parts.push(`Berkah Kerja +20% (${bless.workBonusCharges} shift sisa)`);
      if (bless.pendingRezeki) parts.push('Doa Rezeki Aktif — pulang ke rumah untuk klaim');
      bTxt.textContent = parts.join(' · ');
      bCard.append(bIcon, bTxt);
      bodyEl.appendChild(bCard);
    }

    // 6 Skill Bars
    const secTitle = document.createElement('div');
    secTitle.className = 'ph-section-title';
    secTitle.textContent = 'Kemampuan & Bakat';
    bodyEl.appendChild(secTitle);

    const list = document.createElement('div');
    list.className = 'ph-stack';
    STAT_DEFINITIONS.forEach(def => {
      const val = stats[def.id] || 0;
      const rankObj = getStatRank(val);
      const rankLabel = typeof rankObj === 'string' ? rankObj : (rankObj?.label || 'Pemula');
      const row = document.createElement('div');
      row.className = 'ph-card ph-stat-row';

      const top = document.createElement('div');
      top.className = 'ph-row-between';
      const lbl = document.createElement('strong');
      lbl.textContent = def.label;
      const score = document.createElement('span');
      score.className = 'ph-stat-score';
      score.textContent = `${val}/100 · ${rankLabel}`;
      top.append(lbl, score);

      const track = document.createElement('div');
      track.className = 'ph-bar-track';
      const fill = document.createElement('div');
      fill.className = 'ph-bar-fill';
      fill.style.width = `${Math.min(100, val)}%`;
      fill.style.background = def.color || '#4f8ef7';
      track.appendChild(fill);

      const hint = document.createElement('div');
      hint.className = 'ph-sub-hint';
      hint.textContent = def.howToTrain || def.description || '';

      row.append(top, track, hint);
      list.appendChild(row);
    });
    bodyEl.appendChild(list);
  }

  // ── APP 2: KONTAK & KEAKRABAN NPC ──────────────────────────────────────
  function renderKontak() {
    const state = store?.getState?.() || {};
    const aff = normalizeAffinity(state.affinity);
    const clock = state.clock || { day: 1, timeOfDay: 480 };

    const intro = document.createElement('div');
    intro.className = 'ph-info-banner';
    intro.textContent = 'Ngobrol rutin atau beri item favorit saat berdialog untuk menaikkan tahap keakraban.';
    bodyEl.appendChild(intro);

    const list = document.createElement('div');
    list.className = 'ph-stack';

    Object.values(NPC_REGISTRY).forEach(npc => {
      const data = aff[npc.id] || { stage: 3, xp: 30 };
      const stInfo = getAffinityStageInfo(data.stage);
      const favNames = (npc.favorites || npc.favoriteItems || [])
        .slice(0, 3)
        .map(id => ITEMS_MAP[id]?.label || ITEMS_MAP[id]?.name || id.replace(/_/g, ' '))
        .join(', ');
      const whereabouts = formatNpcWhereabouts(npc.id, clock, {
        seenChapters: state.story?.seenChapters || [],
        lifeStage: state.lifeStage?.stage || 'sma'
      });

      const card = document.createElement('div');
      card.className = 'ph-card ph-contact-card';

      const av = document.createElement('img');
      av.className = 'ph-avatar-sm';
      av.src = npc.portrait;
      av.alt = npc.name;

      const right = document.createElement('div');
      right.className = 'ph-contact-body';

      const top = document.createElement('div');
      top.className = 'ph-row-between';
      const nameWrap = document.createElement('div');
      const nm = document.createElement('strong');
      nm.textContent = npc.name;
      const rl = document.createElement('span');
      rl.className = 'ph-contact-role';
      rl.textContent = ` · ${npc.role}`;
      nameWrap.append(nm, rl);

      const pill = document.createElement('span');
      pill.className = 'ph-stage-pill';
      pill.style.background = stInfo.color || '#3b82f6';
      pill.textContent = `T${data.stage}`;
      top.append(nameWrap, pill);

      const track = document.createElement('div');
      track.className = 'ph-bar-track sm';
      const fill = document.createElement('div');
      fill.className = 'ph-bar-fill';
      fill.style.width = `${Math.min(100, Math.round((data.xp / XP_PER_STAGE) * 100))}%`;
      fill.style.background = stInfo.color || '#f47296';
      track.appendChild(fill);

      const favEl = document.createElement('div');
      favEl.className = 'ph-sub-hint';
      favEl.textContent = `XP ${data.xp}/${XP_PER_STAGE} (${stInfo.label}) · Suka: ${favNames || 'Makanan'}`;

      const locEl = document.createElement('div');
      locEl.className = 'ph-loc-line';
      locEl.appendChild(createSvgIcon('mapPin', 11));
      locEl.appendChild(Object.assign(document.createElement('span'), { textContent: whereabouts }));

      right.append(top, track, favEl, locEl);

      // v10.0 Stage 5 Heart Event trigger button / milestone badge!
      const heartCh = getHeartEventChapterForNpc(npc.id);
      if (heartCh) {
        const seenHeart = hasSeenChapter(state.story, heartCh.id);
        if (data.stage >= 5 && typeof options.onPlayStoryChapter === 'function') {
          const hBtn = document.createElement('button');
          hBtn.type = 'button';
          hBtn.className = seenHeart ? 'ph-btn-sm secondary' : 'ph-btn-sm primary';
          hBtn.style.marginTop = '5px';
          hBtn.textContent = seenHeart
            ? `Putar Ulang Side-Story: ${heartCh.title}`
            : `Buka Side-Story Tahap 5: ${heartCh.title}!`;
          hBtn.addEventListener('click', () => options.onPlayStoryChapter(heartCh.id, seenHeart));
          right.appendChild(hBtn);
        } else {
          const lockNote = document.createElement('div');
          lockNote.className = 'ph-sub-hint';
          lockNote.style.color = '#7E5D3B';
          lockNote.textContent = `Side-Story Tahap 5: ${heartCh.title}`;
          right.appendChild(lockNote);
        }
      } else if (data.stage >= 5) {
        const bPill = document.createElement('div');
        bPill.className = 'ph-pill-ok';
        bPill.style.marginTop = '4px';
        bPill.textContent = 'Tahap 5 Tercapai · Bonus Stat Terbuka';
        right.appendChild(bPill);
      }

      card.append(av, right);
      list.appendChild(card);
    });

    bodyEl.appendChild(list);
  }

  // ── APP 2b: MISI & TARGET HIDUP (v14.0 NEW APP) ─────────────────────────
  function renderMisi() {
    const state = store?.getState?.() || {};
    const missions = Array.isArray(state.missions) ? state.missions : [];
    const ls = normalizeLifeStage(state.lifeStage);
    const doneList = missions.filter(m => m.completed);
    const activeList = missions.filter(m => !m.completed);
    const pct = missions.length > 0 ? Math.round((doneList.length / missions.length) * 100) : 0;

    const MISSION_HINTS = {
      M1: { hint: 'Temui Ibu di ruang makan Rumah untuk menerima uang saku awal bulan.', app: null },
      M2: { hint: 'Bagi uang sakumu ke pos kebutuhan & tabungan lalu simpan.', app: 'anggaran', btn: 'Buka Anggaran' },
      M3: { hint: 'Mampir ke SPBU Kampung di selatan-timur dan isi bensin motormu.', app: 'peta', btn: 'Cek Peta' },
      M4: { hint: 'Sisihkan minimal Rp100.000 ke Celengan Ayam di kamarmu.', app: 'tabungan', btn: 'Cek Tabungan' },
      M5: { hint: 'Ikuti pelajaran di Sekolah, berlatih di Gym, atau panjatkan doa di Masjid.', app: 'panduan', btn: 'Lihat Panduan' },
      M6: { hint: 'Jaga saldo kas tetap di atas Rp0 saat berganti bulan pertama.', app: 'tabungan', btn: 'Cek Dompet' },
      M7: { hint: 'Capai Bulan 2 (Agustus) + rata-rata stat ≥ 26 atau ≥ 6× hadir kelas, lalu ambil Ujian Kelulusan di SMA.', app: 'profil', btn: 'Cek Stat' },
      M8: { hint: 'Pergi ke Halte Bus ujung timur Kampung Halaman dan naik bus ke Pusat Kota.', app: 'peta', btn: 'Lihat Peta' },
      M9: { hint: 'Daftar kuliah / lamar kerja dan sewa Kos atau Apartemen di aplikasi Karier & Kos.', app: 'karier', btn: 'Buka Karier & Kos' },
      M10: { hint: 'Kerjakan shift di Kantor atau ikuti sesi kuliah di Kampus sampai total 6×.', app: 'karier', btn: 'Cek Progres' },
      M11: { hint: 'Pastikan kas/tabungan cukup saat tanggal 1 tiba agar sewa hunian lunas otomatis.', app: 'karier', btn: 'Cek Hunian' },
      M12: { hint: 'Kumpulkan saldo tabungan minimal Rp2.000.000 sebagai dana darurat mandiri.', app: 'tabungan', btn: 'Cek Tabungan' },
      M13: { hint: 'Penuhi syarat kemandirian Pasca-SMA lalu buka Bab 5 di aplikasi Karier & Kos.', app: 'karier', btn: 'Cek Tonggak' }
    };

    // Progress Header Hero Card
    const hero = document.createElement('div');
    hero.className = 'ph-card ph-wallet-hero';
    const hTop = document.createElement('div');
    hTop.className = 'ph-row-between';
    hTop.append(
      Object.assign(document.createElement('strong'), { textContent: ls.stage === 'post_sma' ? 'Target Pasca-SMA' : 'Target Kelas 12 SMA' }),
      Object.assign(document.createElement('span'), { className: 'ph-pill-ok', textContent: `${doneList.length}/${missions.length} (${pct}%)` })
    );
    const barTrack = document.createElement('div');
    barTrack.className = 'ph-bar-track';
    barTrack.style.marginTop = '6px';
    const barFill = document.createElement('div');
    barFill.className = 'ph-bar-fill';
    barFill.style.width = `${pct}%`;
    barFill.style.background = 'linear-gradient(90deg, #10b981, #059669)';
    barTrack.appendChild(barFill);

    const sub = document.createElement('div');
    sub.className = 'ph-sub-hint';
    sub.style.marginTop = '5px';
    sub.textContent = activeList.length > 0
      ? `Fokus saat ini: ${activeList[0].title}`
      : 'Semua target utama selesai! Teruskan hidup mandirimu secara bebas.';
    hero.append(hTop, barTrack, sub);
    bodyEl.appendChild(hero);

    // Active Missions
    const actTitle = document.createElement('div');
    actTitle.className = 'ph-section-title';
    actTitle.textContent = `Misi Aktif (${activeList.length})`;
    bodyEl.appendChild(actTitle);

    if (activeList.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ph-card ph-empty-msg';
      empty.textContent = 'Tidak ada misi tertunda. Kamu bebas mengeksplorasi semua karier, hunian & side-story!';
      bodyEl.appendChild(empty);
    } else {
      const stack = document.createElement('div');
      stack.className = 'ph-stack';
      activeList.forEach(m => {
        const meta = MISSION_HINTS[m.id] || { hint: 'Selesaikan target ini untuk melangkah lebih jauh.' };
        const card = document.createElement('div');
        card.className = 'ph-card ph-mission-card';
        const top = document.createElement('div');
        top.className = 'ph-mission-top';
        top.append(
          Object.assign(document.createElement('span'), { className: 'ph-mission-code', textContent: m.id }),
          Object.assign(document.createElement('span'), { className: 'ph-mission-title', textContent: m.title })
        );
        const hint = document.createElement('div');
        hint.className = 'ph-sub-hint';
        hint.textContent = meta.hint;
        card.append(top, hint);
        if (meta.app && meta.btn) {
          const jump = document.createElement('button');
          jump.type = 'button';
          jump.className = 'ph-btn-sm secondary';
          jump.style.marginTop = '2px';
          jump.textContent = meta.btn;
          jump.addEventListener('click', () => navigateTo(meta.app, true));
          card.appendChild(jump);
        }
        stack.appendChild(card);
      });
      bodyEl.appendChild(stack);
    }

    // Completed Missions
    if (doneList.length > 0) {
      const doneTitle = document.createElement('div');
      doneTitle.className = 'ph-section-title';
      doneTitle.textContent = `Misi Selesai (${doneList.length})`;
      bodyEl.appendChild(doneTitle);

      const doneStack = document.createElement('div');
      doneStack.className = 'ph-stack';
      doneList.forEach(m => {
        const card = document.createElement('div');
        card.className = 'ph-card ph-mission-card done';
        const top = document.createElement('div');
        top.className = 'ph-mission-top';
        const chk = document.createElement('span');
        chk.className = 'ph-mission-code';
        chk.appendChild(createSvgIcon('check', 11));
        top.append(
          chk,
          Object.assign(document.createElement('span'), { className: 'ph-mission-title', textContent: `${m.id} · ${m.title}` })
        );
        card.appendChild(top);
        doneStack.appendChild(card);
      });
      bodyEl.appendChild(doneStack);
    }
  }

  // ── APP 2c: PANDUAN BERMAIN (v14.0 NEW APP — MENGGANTIKAN WIKI-SPEAK NPC) ─
  function renderPanduan() {
    let activeTab = 'dasar';

    const GUIDE_TABS = [
      { id: 'dasar', label: 'Dasar' },
      { id: 'stat', label: 'Stat' },
      { id: 'keuangan', label: 'Keuangan' },
      { id: 'karier', label: 'Karier' },
      { id: 'relasi', label: 'Relasi' }
    ];

    const GUIDE_CONTENT = {
      dasar: [
        {
          title: 'Kontrol & Navigasi',
          bullets: [
            'WASD / Tombol Panah / Ketuk Lantai: Berjalan otomatis ke lokasi tujuan.',
            'E / Spasi / Ketuk Objek: Bicara dengan warga, masuk pintu, belajar, tidur & naik bus.',
            'V: Naik atau turun Motor di jalan luar ruangan (lebih cepat, memakai bensin).',
            'M: Buka/Tutup Menu HP · C: Profil · R: Kontak · 1–5: Pakai item hotbar.'
          ]
        },
        {
          title: 'Kalender & Jam Operasional',
          bullets: [
            'Hari berjalan nyata Senin–Minggu dengan bulan Juli–Juni (Tahun 1, Tahun 2, dst.).',
            'SMA Negeri 1 buka Senin–Jumat 07:00–15:30 dan LIBUR setiap Sabtu & Minggu.',
            'Toko, Gym & Pixel Arena buka 07:00–22:00 (Gym buka lebih pagi 06:00).',
            'Waktu berjalan real-time di luar ruangan; di dalam ruangan waktu berhenti kecuali saat beraktivitas.'
          ]
        },
        {
          title: 'Energi, Makan & Istirahat',
          bullets: [
            'Makan gratis di Dapur Rumah/Apartemen tersedia 3 slot harian: Sarapan (05:30–09:30), Siang (11:30–14:30), Malam (17:30–21:00).',
            'Hindari energi menyentuh 0% agar tidak pingsan kelelahan & bangun kesiangan pukul 10:00.',
            'Pukul 22:00–05:00 Ayah & Ibu beristirahat di kamar tidur.'
          ]
        },
        {
          title: 'Cuaca Tropis Dinamis & Akhir Pekan',
          bullets: [
            'Cuaca berubah tiap hari (Cerah, Berawan, Gerimis, Hujan Deras) sesuai musim — cek prakiraan besok di Beranda HP.',
            'Saat hujan, belajar di dalam ruangan atau berdoa di Masjid memberi +1 bonus ketenangan/fokus.',
            'Sabtu & Minggu sekolah libur: manfaatkan untuk Kerja Bantu Akhir Pekan di Mini Mart, SPBU, Toko Cantik, atau bersama Pak Anto (maks 1×/hari)!'
          ]
        }
      ],
      stat: [
        {
          title: '6 Kemampuan Karakter',
          body: 'Kemampuan yang kamu latih sejak SMA langsung menentukan beasiswa kuliah, pilihan pekerjaan & pendapatanmu di fase Pasca-SMA.'
        },
        {
          title: 'Lokasi Latihan Terbaik',
          bullets: [
            'Kecerdasan: Kelas SMA, Perpustakaan Sekolah (gratis), Belajar di Rumah, Kuliah.',
            'Kekuatan: Latihan Kardio / Beban / Sesi Coach di Gym Kampung (menaikkan Maks Energi!).',
            'Komunikasi: Ngobrol harian dengan warga, kelas SMA, mabar di Pixel Arena.',
            'Penampilan: Perawatan di Toko Kosmetik (tester gratis 1×/hari), olahraga rutin.',
            'Kerja Tim: Sesi kelas kelompok, mabar di Pixel Arena, kerja shift.',
            'Finansial: Menabung rutin, menyusun anggaran, bijak dalam dilema finansial & doa ketenangan.'
          ]
        },
        {
          title: 'Berkah Masjid Kampung',
          body: 'Berdoa 1× sehari di Masjid Kampung: pilih Doa Ilmu untuk efek 2× lipat peningkatan stat selama 3 aktivitas latihan berikutnya.'
        }
      ],
      keuangan: [
        {
          title: 'Uang Saku, Anggaran & Rapor',
          bullets: [
            'Masa SMA: Ambil uang saku Rp1.000.000 dari Ibu di Rumah setiap awal bulan (1×/bulan).',
            'Susun pos bulanan di aplikasi Anggaran; kepatuhan anggaranmu dinilai langsung di Rapor Bulanan.',
            'Sisihkan tabungan dulu ke Celengan Ayam di kamar untuk dana darurat & bekal lulus SMA.'
          ]
        },
        {
          title: 'Doa Rezeki & Transportasi',
          bullets: [
            'Doa Rezeki di Masjid bisa dipanjatkan maksimal 1× per 7 hari: Masa SMA mendapat rezeki keluarga Rp30rb–Rp60rb saat pulang; Pasca-SMA mendapat +20% bonus insentif pada 2 shift kerja berikutnya.',
            'Ojek Online (HarJek) bertarif flat Rp7.000 ke bangunan mana pun dalam satu kawasan, bahkan dari dalam ruangan.',
            'Untuk pindah antara Kampung Halaman ↔ Pusat Kota, gunakan Bus di Halte Bus ujung jalan.'
          ]
        },
        {
          title: 'Investasi & Bunga Majemuk',
          bullets: [
            'Buka aplikasi Tabungan -> tab Investasi untuk menempatkan dana dingin ke Deposito (+0,6%/bln tetap), RDPU (+0,7–1,3%/bln), atau Saham Indeks (-4% s.d. +7%/bln).',
            'Imbal hasil dihitung otomatis setiap tanggal 1 bulan baru dan tampil di Rapor Keuangan Bulanan.',
            'Jangan taruh uang sewa atau makan di Saham Indeks karena nilainya bisa terkoreksi sementara!'
          ]
        }
      ],
      karier: [
        {
          title: 'Syarat Kelulusan SMA',
          body: 'Selesaikan bulan pertama hingga masuk Bulan 2 (Agustus) dengan rata-rata stat ≥ 26 atau ≥ 6× hadir kelas (atau capai 15 Agustus). Setelah lulus, kalender melompat ke 1 Juli Tahun 2 (Usia 18 Thn).'
        },
        {
          title: 'Sistem Gaji Hybrid & Hunian',
          bullets: [
            'Kerja Penuh Waktu memberi Gaji Harian tiap selesai shift PLUS Gaji Pokok Bulanan (60%) otomatis setiap tanggal 1 jika kamu menyelesaikan ≥ 6 shift bulan itu (3–5 shift: pro-rata; < 3 shift: peringatan HR).',
            'Pilihan Sewa: Kos Sederhana (Rp500rb/bln), Kos Eksklusif AC (Rp1,1jt/bln, +10% stat & +5 maks energi), dan Apartemen Studio (Rp2,3jt/bln, dapur gratis, +15% stat, +15 maks energi & +1 Penampilan pagi).',
            'Jika sewa atau UKT menunggak, seluruh bonus hunian & akses kelas kuliah tertahan sementara hingga dilunasi di Karier & Kos.',
            'Beasiswa Penuh (UKT Rp0) terbuka bila Kecerdasan ≥ 55 & Finansial ≥ 35 (Parsial 50% di Kecerdasan ≥ 35). Di Pasca-SMA kamu bebas bergonta-ganti pekerjaan kapan saja!'
          ]
        }
      ],
      relasi: [
        {
          title: 'Sistem Keakraban (Tahap 1–10)',
          bullets: [
            'Menyapa warga memberi +3 XP keakraban per hari; tombol Ngobrol di kotak dialog memberi +7 XP & +1 Komunikasi (1×/hari).',
            'Memberi item dari tas lewat tombol Beri Item memberi +15 XP (+30 XP jika item favorit mereka!).',
            'Setiap warga memiliki jadwal harian dinamis — setelah kamu lulus SMA, Budi & Rani juga mulai meniti aktivitas dewasa di Pusat Kota.'
          ]
        },
        {
          title: 'Side-Story & Hadiah Tahap 5',
          body: 'Mencapai Tahap 5 membuka Side-Story eksklusif untuk Ibu, Ayah, Budi, Rani & Bu Sri (putar kapan saja di aplikasi Kontak), serta bonus stat spesial untuk warga lainnya.'
        }
      ]
    };

    const wrap = document.createElement('div');
    wrap.className = 'ph-stack';
    bodyEl.appendChild(wrap);

    function drawGuide() {
      wrap.replaceChildren();
      const tabBar = document.createElement('div');
      tabBar.className = 'ph-guide-tabs';
      GUIDE_TABS.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ph-guide-tab ${t.id === activeTab ? 'active' : ''}`;
        b.textContent = t.label;
        b.addEventListener('click', () => {
          audioManager.playSfx('ui_click');
          activeTab = t.id;
          drawGuide();
        });
        tabBar.appendChild(b);
      });
      wrap.appendChild(tabBar);

      const items = GUIDE_CONTENT[activeTab] || [];
      items.forEach(sec => {
        const card = document.createElement('div');
        card.className = 'ph-card';
        const ttl = document.createElement('div');
        ttl.className = 'ph-guide-item-title';
        ttl.textContent = sec.title;
        card.appendChild(ttl);

        if (sec.body) {
          const p = document.createElement('p');
          p.className = 'ph-guide-item-body';
          p.textContent = sec.body;
          card.appendChild(p);
        }
        if (Array.isArray(sec.bullets)) {
          const ul = document.createElement('ul');
          ul.className = 'ph-guide-bullets';
          sec.bullets.forEach(line => {
            const li = document.createElement('li');
            li.textContent = line;
            ul.appendChild(li);
          });
          card.appendChild(ul);
        }
        wrap.appendChild(card);
      });
    }

    drawGuide();
  }

  // ── APP 3: HARMONI MAPS — FULL REAL ZOOMABLE MAP IN LANDSCAPE PHONE (v19.0) ─
  function renderPeta() {
    const state = store?.getState?.() || {};
    const currentMapId = state.currentMap || 'home';
    const playerArea = resolveAreaForMap(currentMapId);
    const clock = state.clock || { day: 1, timeOfDay: 480 };
    const isPostSma = state.lifeStage?.stage === 'post_sma';

    const MAP_IMAGE_SRC = {
      town_hub: 'assets/maps/worldmap_town_hub.webp',
      kota_pusat: 'assets/maps/worldmap_kota_pusat.webp',
      distrik_kampus: 'assets/maps/worldmap_distrik_kampus.webp'
    };

    let selectedAreaId = playerArea;
    let selectedBldId = null;
    let showPins = true;
    let zoom = 1.0;
    let panX = 0;
    let panY = 0;
    const MIN_ZOOM = 1.0;
    const MAX_ZOOM = 3.5;

    const shell = document.createElement('div');
    shell.className = 'ph-realmap-shell';
    bodyEl.appendChild(shell);

    function getLivePlayerPercent(area) {
      if (selectedAreaId !== playerArea) return null;
      const worldScene = window.__GAME__?.scene?.getScene?.('World');
      const px = worldScene?._player?.x ?? state.playerPos?.x;
      const py = worldScene?._player?.y ?? state.playerPos?.y;
      if (currentMapId === selectedAreaId && typeof px === 'number' && typeof py === 'number') {
        const wPx = area.widthTiles * 32;
        const hPx = area.heightTiles * 32;
        return {
          leftPct: Math.max(2, Math.min(98, (px / wPx) * 100)),
          topPct: Math.max(2, Math.min(98, (py / hPx) * 100)),
          label: 'Posisimu Sekarang'
        };
      }
      // Inside a building in this district -> pin cleanly over that building!
      const indoorBld = area.buildings.find(b => b.id === currentMapId);
      if (indoorBld) {
        return {
          leftPct: (indoorBld.x / area.widthTiles) * 100,
          topPct: (indoorBld.y / area.heightTiles) * 100,
          label: `Kamu di dalam ${indoorBld.name}`
        };
      }
      return null;
    }

    function drawMapApp() {
      shell.replaceChildren();
      const area = WORLD_AREAS[selectedAreaId] || WORLD_AREAS.town_hub;

      // 1. Compact Landscape Top Control Bar (District Toggle + Pin Toggle + Zoom Controls)
      const toolbar = document.createElement('div');
      toolbar.className = 'ph-realmap-toolbar';

      const areaTabs = document.createElement('div');
      areaTabs.className = 'ph-realmap-tabs';
      ['town_hub', 'kota_pusat', 'distrik_kampus'].forEach(aid => {
        const a = WORLD_AREAS[aid];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ph-rm-tab ${aid === selectedAreaId ? 'active' : ''}`;
        btn.textContent = aid === playerArea ? `${a.name} (Anda)` : a.name;
        btn.addEventListener('click', () => {
          audioManager.playSfx('ui_click');
          selectedAreaId = aid;
          selectedBldId = null;
          zoom = 1.0;
          panX = 0;
          panY = 0;
          drawMapApp();
        });
        areaTabs.appendChild(btn);
      });

      const ctrlGroup = document.createElement('div');
      ctrlGroup.className = 'ph-realmap-ctrls';

      const pinToggle = document.createElement('button');
      pinToggle.type = 'button';
      pinToggle.className = `ph-rm-btn ${showPins ? 'active' : ''}`;
      pinToggle.title = 'Tampilkan / Sembunyikan Label Bangunan';
      pinToggle.append(createSvgIcon('mapPin', 12), Object.assign(document.createElement('span'), { textContent: showPins ? 'Label ON' : 'Polos' }));

      const btnZoomOut = document.createElement('button');
      btnZoomOut.type = 'button';
      btnZoomOut.className = 'ph-rm-btn icon';
      btnZoomOut.title = 'Perkecil Peta';
      btnZoomOut.appendChild(createSvgIcon('zoomOut', 13));

      const zoomBadge = document.createElement('span');
      zoomBadge.className = 'ph-rm-zoom-val';
      zoomBadge.textContent = `${Math.round(zoom * 100)}%`;

      const btnZoomIn = document.createElement('button');
      btnZoomIn.type = 'button';
      btnZoomIn.className = 'ph-rm-btn icon';
      btnZoomIn.title = 'Perbesar Peta';
      btnZoomIn.appendChild(createSvgIcon('zoomIn', 13));

      const btnReset = document.createElement('button');
      btnReset.type = 'button';
      btnReset.className = 'ph-rm-btn icon';
      btnReset.title = 'Reset Zoom';
      btnReset.appendChild(createSvgIcon('resetView', 12));

      ctrlGroup.append(pinToggle, btnZoomOut, zoomBadge, btnZoomIn, btnReset);
      toolbar.append(areaTabs, ctrlGroup);
      shell.appendChild(toolbar);

      // 2. Full-Bleed Real Map Interactive Viewport (Pan + Wheel Zoom + 2-Finger Pinch Zoom!)
      const viewport = document.createElement('div');
      viewport.className = 'ph-realmap-viewport';

      const stage = document.createElement('div');
      stage.className = 'ph-realmap-stage';
      stage.style.aspectRatio = `${area.widthTiles} / ${area.heightTiles}`;

      const mapImg = document.createElement('img');
      mapImg.className = 'ph-realmap-img';
      mapImg.src = MAP_IMAGE_SRC[selectedAreaId] || MAP_IMAGE_SRC.town_hub;
      mapImg.alt = `Peta Asli ${area.name}`;
      mapImg.draggable = false;
      stage.appendChild(mapImg);

      // Optional Clean Toggleable Building Pins (NO NPCs, NO Animals!)
      const pinLayer = document.createElement('div');
      pinLayer.className = `ph-realmap-pins ${showPins ? '' : 'hidden'}`;
      area.buildings.forEach(b => {
        const pin = document.createElement('button');
        pin.type = 'button';
        const isSel = b.id === selectedBldId;
        const isHere = b.id === currentMapId;
        pin.className = `ph-realmap-pin ${isSel ? 'selected' : ''} ${isHere ? 'here' : ''}`;
        pin.style.left = `${(b.x / area.widthTiles) * 100}%`;
        pin.style.top = `${(b.y / area.heightTiles) * 100}%`;
        pin.style.setProperty('--pin-col', b.color);
        pin.textContent = b.short;
        pin.title = b.name;
        pin.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        pin.addEventListener('click', (ev) => {
          ev.stopPropagation();
          audioManager.playSfx('ui_click');
          selectedBldId = (selectedBldId === b.id) ? null : b.id;
          renderInfoOverlay();
          pinLayer.querySelectorAll('.ph-realmap-pin').forEach((el, idx) => {
            el.classList.toggle('selected', area.buildings[idx]?.id === selectedBldId);
          });
        });
        pinLayer.appendChild(pin);
      });
      stage.appendChild(pinLayer);

      // Pulsing Live Player Marker Dot (only in player's current district)
      const youPos = getLivePlayerPercent(area);
      if (youPos) {
        const youDot = document.createElement('div');
        youDot.className = 'ph-realmap-you';
        youDot.style.left = `${youPos.leftPct}%`;
        youDot.style.top = `${youPos.topPct}%`;
        youDot.title = youPos.label;
        const tip = document.createElement('span');
        tip.textContent = 'Kamu';
        youDot.appendChild(tip);
        stage.appendChild(youDot);
      }

      viewport.appendChild(stage);

      // Compact Bottom Info Strip (only appears when player clicks a building pin!)
      const infoBar = document.createElement('div');
      infoBar.className = 'ph-realmap-infobar hidden';
      viewport.appendChild(infoBar);

      function renderInfoOverlay() {
        infoBar.replaceChildren();
        if (!selectedBldId) {
          infoBar.classList.add('hidden');
          return;
        }
        const bld = area.buildings.find(b => b.id === selectedBldId);
        if (!bld) {
          infoBar.classList.add('hidden');
          return;
        }
        infoBar.classList.remove('hidden');

        const leftCol = document.createElement('div');
        leftCol.className = 'ph-rm-info-main';
        const row1 = document.createElement('div');
        row1.className = 'ph-rm-info-head';
        const ttl = document.createElement('strong');
        ttl.textContent = bld.name;
        row1.appendChild(ttl);

        if (!bld.decorative && bld.id !== 'halte_awal' && bld.id !== 'halte_kota' && bld.id !== 'halte_kampus' && bld.id !== 'home') {
          const openCheck = isLocationOpen(bld.id, clock);
          const pill = document.createElement('span');
          const isHoliday = !openCheck.open && /libur/i.test(openCheck.reason || '');
          pill.className = `ph-status-pill ${openCheck.open ? 'open' : (isHoliday ? 'holiday' : 'closed')}`;
          pill.textContent = openCheck.open ? 'BUKA' : (isHoliday ? 'LIBUR' : 'TUTUP');
          row1.appendChild(pill);
        }
        const hrs = document.createElement('span');
        hrs.className = 'ph-rm-info-hrs';
        hrs.textContent = bld.postSmaOnly
          ? `${bld.hours} · ${isPostSma ? 'Pasca-SMA Terbuka' : 'Terkunci sampai Lulus SMA'}`
          : bld.hours;
        row1.appendChild(hrs);

        const desc = document.createElement('div');
        desc.className = 'ph-rm-info-desc';
        desc.textContent = bld.desc;
        leftCol.append(row1, desc);

        const actions = document.createElement('div');
        actions.className = 'ph-rm-info-acts';
        if (selectedAreaId === playerArea && typeof options.onOrderOjek === 'function') {
          const chk = canOrderOjek(state, bld.id);
          if (chk.ok) {
            const ojekBtn = document.createElement('button');
            ojekBtn.type = 'button';
            ojekBtn.className = 'ph-btn-sm ojek';
            ojekBtn.append(createSvgIcon('ojek', 12), Object.assign(document.createElement('span'), { textContent: `Ojek ${rp(OJEK_FLAT_FARE)}` }));
            ojekBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const drv = pickOjekDriver(state.clock, chk.destination.id);
              options.onOrderOjek(chk.destination, drv);
            });
            actions.appendChild(ojekBtn);
          }
        }
        const closeInfo = document.createElement('button');
        closeInfo.type = 'button';
        closeInfo.className = 'ph-rm-close-info';
        closeInfo.appendChild(createSvgIcon('close', 12));
        closeInfo.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectedBldId = null;
          renderInfoOverlay();
          pinLayer.querySelectorAll('.ph-realmap-pin').forEach(el => el.classList.remove('selected'));
        });
        actions.appendChild(closeInfo);

        infoBar.append(leftCol, actions);
      }

      // Clamp pan smoothly so map always stays cleanly visible inside viewport
      function applyTransform() {
        const vw = viewport.clientWidth || 720;
        const vh = viewport.clientHeight || 310;
        const sw = stage.offsetWidth || vw;
        const sh = stage.offsetHeight || vh;
        const maxPanX = Math.max(0, (sw * zoom - vw) / 2 + 24);
        const maxPanY = Math.max(0, (sh * zoom - vh) / 2 + 24);
        if (zoom <= 1.01) {
          panX = 0;
          panY = 0;
        } else {
          panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
          panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
        }
        stage.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`;
        zoomBadge.textContent = `${Math.round(zoom * 100)}%`;
        viewport.classList.toggle('can-pan', zoom > 1.02);
      }

      function setZoom(nextZoom) {
        const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
        const ratio = clamped / zoom;
        zoom = clamped;
        panX *= ratio;
        panY *= ratio;
        applyTransform();
      }

      pinToggle.addEventListener('click', () => {
        audioManager.playSfx('ui_click');
        showPins = !showPins;
        pinLayer.classList.toggle('hidden', !showPins);
        pinToggle.classList.toggle('active', showPins);
        pinToggle.replaceChildren(createSvgIcon('mapPin', 12), Object.assign(document.createElement('span'), { textContent: showPins ? 'Label ON' : 'Polos' }));
      });
      btnZoomIn.addEventListener('click', () => setZoom(zoom + 0.5));
      btnZoomOut.addEventListener('click', () => setZoom(zoom - 0.5));
      btnReset.addEventListener('click', () => {
        zoom = 1.0;
        panX = 0;
        panY = 0;
        applyTransform();
      });

      // Mouse Wheel Zoom
      viewport.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        const delta = ev.deltaY < 0 ? 0.35 : -0.35;
        setZoom(zoom + delta);
      }, { passive: false });

      // Pointer Drag Pan + Multi-Touch 2-Finger Pinch Zoom (Web + Android!)
      const activePointers = new Map();
      let lastPanClientX = 0;
      let lastPanClientY = 0;
      let pinchStartDist = 0;
      let pinchStartZoom = 1.0;

      viewport.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.ph-realmap-infobar') || ev.target.closest('.ph-realmap-pin')) return;
        viewport.setPointerCapture(ev.pointerId);
        activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (activePointers.size === 1) {
          lastPanClientX = ev.clientX;
          lastPanClientY = ev.clientY;
        } else if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          pinchStartZoom = zoom;
        }
      });

      viewport.addEventListener('pointermove', (ev) => {
        if (!activePointers.has(ev.pointerId)) return;
        activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (activePointers.size === 1 && zoom > 1.01) {
          const dx = ev.clientX - lastPanClientX;
          const dy = ev.clientY - lastPanClientY;
          lastPanClientX = ev.clientX;
          lastPanClientY = ev.clientY;
          panX += dx;
          panY += dy;
          applyTransform();
        } else if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          setZoom(pinchStartZoom * (dist / pinchStartDist));
        }
      });

      const releasePtr = (ev) => {
        activePointers.delete(ev.pointerId);
        if (activePointers.size === 1) {
          const [rem] = activePointers.values();
          lastPanClientX = rem.x;
          lastPanClientY = rem.y;
        }
      };
      viewport.addEventListener('pointerup', releasePtr);
      viewport.addEventListener('pointercancel', releasePtr);

      // Subtle gesture hint pill at top-right of viewport
      const hintPill = document.createElement('div');
      hintPill.className = 'ph-rm-gesture-hint';
      hintPill.textContent = 'Cubit / Scroll untuk Zoom · Geser Peta · Klik Label';
      viewport.appendChild(hintPill);

      shell.appendChild(viewport);
      renderInfoOverlay();
      requestAnimationFrame(applyTransform);
    }

    drawMapApp();
  }

  // ── APP 3b: HARJEK — OJEK ONLINE (TARIF FLAT DALAM 1 KAWASAN) ──────────
  function renderOjek() {
    const state = store?.getState?.() || {};
    const cash = getCash(state.ledger);
    const ctx = getOjekAreaContext(state.currentMap || 'home');
    const isPostSma = state.lifeStage?.stage === 'post_sma';

    // Emerald Hero Card (Tarif Flat, Titik Jemput & Saldo)
    const hero = document.createElement('div');
    hero.className = 'ph-card ph-ojek-hero';

    const hTop = document.createElement('div');
    hTop.className = 'ph-row-between';
    const brand = document.createElement('div');
    brand.className = 'ph-ojek-brand';
    brand.appendChild(createSvgIcon('ojek', 15));
    brand.appendChild(Object.assign(document.createElement('strong'), { textContent: 'HarJek · Ojek Online' }));
    const areaBadge = document.createElement('span');
    areaBadge.className = 'ph-ojek-area-pill';
    areaBadge.textContent = ctx.areaName;
    hTop.append(brand, areaBadge);

    const pickup = document.createElement('div');
    pickup.className = 'ph-ojek-pickup';
    pickup.appendChild(createSvgIcon('mapPin', 11));
    pickup.appendChild(Object.assign(document.createElement('span'), { textContent: `Jemput: ${ctx.pickupLabel}` }));

    const metaGrid = document.createElement('div');
    metaGrid.className = 'ph-ojek-meta';
    [
      ['Tarif Flat', `${rp(ctx.flatFare)}`],
      ['Estimasi', `${ctx.rideMinutes} Menit · 0 Energi`],
      ['Kas Kamu', rp(cash)]
    ].forEach(([lbl, val]) => {
      const cell = document.createElement('div');
      cell.className = 'ph-ojek-cell';
      cell.appendChild(Object.assign(document.createElement('span'), { textContent: lbl }));
      cell.appendChild(Object.assign(document.createElement('strong'), { textContent: val }));
      metaGrid.appendChild(cell);
    });

    hero.append(hTop, pickup, metaGrid);
    bodyEl.appendChild(hero);

    // Note on scope & cross-district bus
    const tip = document.createElement('div');
    tip.className = 'ph-info-banner ok';
    tip.textContent = 'Ongkos tetap Rp7.000 ke tujuan mana pun dalam kawasan ini — bisa pesan dari dalam ruangan dan langsung diantar ke depan pintu bangunan! Untuk pindah kawasan, pesan ke Halte Bus.';
    bodyEl.appendChild(tip);

    // Destinations list
    const sec = document.createElement('div');
    sec.className = 'ph-section-title';
    sec.textContent = `Pilih Tujuan di ${ctx.areaName} (${ctx.destinations.length})`;
    bodyEl.appendChild(sec);

    const list = document.createElement('div');
    list.className = 'ph-stack';

    ctx.destinations.forEach(dest => {
      const chk = canOrderOjek(state, dest.id);
      const row = document.createElement('div');
      row.className = `ph-card ph-ojek-row ${dest.isCurrentBuilding ? 'is-here' : ''}`;

      const left = document.createElement('div');
      left.className = 'ph-ojek-dest';
      const titleLine = document.createElement('div');
      titleLine.className = 'ph-ojek-dest-title';
      const dot = document.createElement('span');
      dot.className = 'ph-dir-dot';
      dot.style.background = dest.color;
      titleLine.append(dot, Object.assign(document.createElement('strong'), { textContent: dest.name }));

      const sub = document.createElement('span');
      sub.className = 'ph-sub-hint';
      const note = dest.postSmaOnly && !isPostSma ? ' · Lihat depan gedung (Pasca-SMA)' : '';
      sub.textContent = `${dest.category}${note}`;
      left.append(titleLine, sub);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-ojek-dest', dest.id);
      if (dest.isCurrentBuilding) {
        btn.className = 'ph-ojek-btn muted';
        btn.disabled = true;
        btn.textContent = 'Di Sini';
      } else if (!chk.ok) {
        btn.className = 'ph-ojek-btn muted';
        btn.disabled = true;
        btn.textContent = 'Kas Kurang';
      } else {
        btn.className = 'ph-ojek-btn go';
        btn.textContent = 'Pesan · Rp7rb';
        btn.addEventListener('click', () => {
          if (typeof options.onOrderOjek === 'function') {
            const drv = pickOjekDriver(state.clock, dest.id);
            options.onOrderOjek(dest, drv);
          } else {
            showPhoneToast('Layanan Ojek Online belum siap di layar ini.');
          }
        });
      }

      row.append(left, btn);
      list.appendChild(row);
    });

    bodyEl.appendChild(list);
  }

  // ── APP 4: TABUNGAN, BUKU KAS & INVESTASI (v15.0) ───────────────────────
  function renderTabungan(activeSubTab = 'dompet') {
    const state = store?.getState?.() || {};
    const cash = getCash(state.ledger);
    const savings = getSavings(state.ledger);
    const invState = normalizeInvestment(state.investment);
    const invTotal = Math.max(getTotalPortfolioValue(invState), getInvestmentBalance(state.ledger));
    const entries = state.ledger?.entries || [];

    const seg = document.createElement('div');
    seg.className = 'ph-seg-tabs';
    [
      ['dompet', 'Dompet & Kas'],
      ['investasi', 'Investasi']
    ].forEach(([tid, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ph-seg-btn ${activeSubTab === tid ? 'active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        audioManager.playSfx('ui_click');
        bodyEl.replaceChildren();
        renderTabungan(tid);
      });
      seg.appendChild(btn);
    });
    bodyEl.appendChild(seg);

    if (activeSubTab === 'investasi') {
      const totalGain = getUnrealizedGain(invState);
      const gainSign = totalGain >= 0 ? '+' : '-';

      const invHero = document.createElement('div');
      invHero.className = 'ph-card ph-wallet-hero';
      invHero.appendChild(Object.assign(document.createElement('span'), { className: 'ph-wh-sub', textContent: 'Total Portofolio Investasi' }));
      invHero.appendChild(Object.assign(document.createElement('strong'), { className: 'ph-wh-total', textContent: rp(getTotalPortfolioValue(invState)) }));

      const iSplit = document.createElement('div');
      iSplit.className = 'ph-wh-split';
      [
        ['Kas Tersedia', rp(cash)],
        ['Untung / Rugi', `${gainSign}${rp(Math.abs(totalGain))}`],
        ['Imbal Hasil Bln Lalu', `${invState.lastMonthReturn >= 0 ? '+' : '-'}${rp(Math.abs(invState.lastMonthReturn))}`],
        ['Akumulasi Hasil', `${invState.totalEarned >= 0 ? '+' : '-'}${rp(Math.abs(invState.totalEarned))}`]
      ].forEach(([l, v]) => {
        const box = document.createElement('div');
        box.className = 'ph-wh-cell';
        box.appendChild(Object.assign(document.createElement('span'), { textContent: l }));
        box.appendChild(Object.assign(document.createElement('strong'), { textContent: v }));
        iSplit.appendChild(box);
      });
      invHero.appendChild(iSplit);
      bodyEl.appendChild(invHero);

      const news = document.createElement('div');
      news.className = `ph-info-banner ${invState.lastMarketMood === 'koreksi' ? 'warn' : 'ok'}`;
      news.textContent = invState.lastMarketHeadline;
      bodyEl.appendChild(news);

      const stack = document.createElement('div');
      stack.className = 'ph-stack';

      INVESTMENT_INSTRUMENTS.forEach(inst => {
        const h = invState.holdings[inst.id] || { principal: 0, value: 0, monthsHeld: 0 };
        const pnl = h.value - h.principal;
        const card = document.createElement('div');
        card.className = `ph-card ${h.value > 0 ? 'ph-card-active' : ''}`;

        const top = document.createElement('div');
        top.className = 'ph-row-between';
        top.append(
          Object.assign(document.createElement('strong'), { textContent: inst.name }),
          Object.assign(document.createElement('span'), {
            className: 'ph-status-pill',
            style: `background:${inst.riskColor}1f;color:${inst.riskColor};`,
            textContent: inst.riskLabel
          })
        );

        const yLine = document.createElement('div');
        yLine.className = 'ph-meta-line';
        yLine.textContent = `Estimasi: ${inst.yieldLabel} · Saldo: ${rp(h.value)}${h.value > 0 ? ` (${pnl >= 0 ? '+' : '-'}${rp(Math.abs(pnl))})` : ''}`;

        const desc = document.createElement('div');
        desc.className = 'ph-sub-hint';
        desc.textContent = inst.description;

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px;';

        const buyMinBtn = document.createElement('button');
        buyMinBtn.type = 'button';
        buyMinBtn.className = cash >= inst.minBuy ? 'ph-btn-sm primary' : 'ph-btn-sm locked';
        buyMinBtn.disabled = cash < inst.minBuy;
        buyMinBtn.textContent = `+ Beli ${rp(inst.minBuy)}`;
        buyMinBtn.addEventListener('click', () => {
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, year: 1, timeOfDay: 480 };
          if (getCash(cur.ledger) < inst.minBuy) {
            showPhoneToast(`Kas kurang! Butuh ${rp(inst.minBuy)}.`);
            return;
          }
          const bRes = buyInvestment(cur.investment, inst.id, inst.minBuy, clk.month || 1, clk.year || 1);
          if (!bRes.ok) { showPhoneToast(bRes.error); return; }
          const lRes = addEntry(cur.ledger, createInvestmentBuyEntry(clk.day, clk.month, inst.minBuy, inst.name, clk.timeOfDay));
          if (lRes.error) { showPhoneToast(lRes.error); return; }

          const updates = { ledger: lRes.ledger, investment: bRes.investment };
          if (!cur.flags?.first_invest_rewarded) {
            const sRes = applyStatGain(cur.stats, { finansial: 2 }, null, 0);
            updates.stats = sRes.stats;
            updates.flags = { ...(cur.flags || {}), first_invest_rewarded: true };
          }
          store.setState(updates);
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
          if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
          saveGame(store.getState());
          audioManager.playSfx('coin');
          showPhoneToast(`Berhasil beli ${inst.shortName} ${rp(inst.minBuy)}!`);
          bodyEl.replaceChildren();
          renderTabungan('investasi');
        });

        const sellBtn = document.createElement('button');
        sellBtn.type = 'button';
        sellBtn.className = h.value > 0 ? 'ph-btn-sm amber' : 'ph-btn-sm locked';
        sellBtn.disabled = h.value <= 0;
        sellBtn.textContent = h.value > 0 ? 'Cairkan Semua' : 'Belum Ada Saldo';
        sellBtn.addEventListener('click', () => {
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, year: 1, timeOfDay: 480 };
          const sRes = sellInvestment(cur.investment, inst.id, 'all', clk.month || 1, clk.year || 1);
          if (!sRes.ok) { showPhoneToast(sRes.error); return; }
          const availLedgerInv = getInvestmentBalance(cur.ledger);
          const sellLedgerAmt = Math.min(availLedgerInv, sRes.grossRedeemed);
          let nextLedger = cur.ledger;
          if (sellLedgerAmt > 0) {
            const lRes = addEntry(nextLedger, createInvestmentSellEntry(clk.day, clk.month, sellLedgerAmt, inst.name, clk.timeOfDay));
            if (lRes.error) { showPhoneToast(lRes.error); return; }
            nextLedger = lRes.ledger;
          }
          if (sRes.fee > 0 && getCash(nextLedger) >= sRes.fee) {
            const fRes = addEntry(nextLedger, createExpenseEntry(clk.day, clk.month, 'lainLain', sRes.fee, `Biaya penalti cair awal ${inst.shortName}`, clk.timeOfDay));
            if (!fRes.error) nextLedger = fRes.ledger;
          }
          store.setState({ ledger: nextLedger, investment: sRes.investment });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
          saveGame(store.getState());
          audioManager.playSfx('coin');
          showPhoneToast(sRes.fee > 0
            ? `Cair ${rp(sRes.netPayout)} (termasuk biaya cair dini ${rp(sRes.fee)}).`
            : `${inst.shortName} cair ${rp(sRes.netPayout)} ke Kas!`);
          bodyEl.replaceChildren();
          renderTabungan('investasi');
        });

        btnRow.append(buyMinBtn, sellBtn);
        card.append(top, yLine, desc, btnRow);
        stack.appendChild(card);
      });

      bodyEl.appendChild(stack);
      return;
    }

    let totalIn = 0;
    let totalOut = 0;

    function parseLedgerEntry(e) {
      const lines = Array.isArray(e.lines) ? e.lines : [];
      const kasD = lines.filter(l => l.accountId === AccountId.KAS_PRIBADI && l.side === 'D').reduce((s, l) => s + l.amount, 0);
      const kasK = lines.filter(l => l.accountId === AccountId.KAS_PRIBADI && l.side === 'K').reduce((s, l) => s + l.amount, 0);
      const tabD = lines.filter(l => l.accountId === AccountId.TABUNGAN && l.side === 'D').reduce((s, l) => s + l.amount, 0);
      const tabK = lines.filter(l => l.accountId === AccountId.TABUNGAN && l.side === 'K').reduce((s, l) => s + l.amount, 0);
      const invD = lines.filter(l => l.accountId === AccountId.INVESTASI && l.side === 'D').reduce((s, l) => s + l.amount, 0);
      const invK = lines.filter(l => l.accountId === AccountId.INVESTASI && l.side === 'K').reduce((s, l) => s + l.amount, 0);
      const amt = Math.max(kasD, kasK, tabD, tabK, invD, invK, lines[0]?.amount || 0);
      if (e.kind === 'invest_return') return { type: 'inc', sign: '+', amount: invD || amt };
      if (e.kind === 'invest_loss') return { type: 'exp', sign: '-', amount: invK || amt };
      if (invD > 0 && kasK > 0) return { type: 'sav', sign: '→ ', amount: invD };
      if (kasD > 0 && invK > 0) return { type: 'sav', sign: '← ', amount: kasD };
      if (kasD > 0 && tabK === 0) return { type: 'inc', sign: '+', amount: kasD };
      if (tabD > 0 && kasK > 0) return { type: 'sav', sign: '→ ', amount: tabD };
      if (kasD > 0 && tabK > 0) return { type: 'sav', sign: '← ', amount: kasD };
      return { type: 'exp', sign: '-', amount: kasK || amt };
    }

    entries.forEach(e => {
      const info = parseLedgerEntry(e);
      if (info.type === 'inc') totalIn += info.amount;
      else if (info.type === 'exp') totalOut += info.amount;
    });

    const hero = document.createElement('div');
    hero.className = 'ph-card ph-wallet-hero';
    hero.appendChild(Object.assign(document.createElement('span'), { className: 'ph-wh-sub', textContent: 'Total Kekayaan (Kas + Tabungan + Investasi)' }));
    hero.appendChild(Object.assign(document.createElement('strong'), { className: 'ph-wh-total', textContent: rp(getNetWorth(state.ledger)) }));
    const split = document.createElement('div');
    split.className = 'ph-wh-split';
    [
      ['Uang Kas', rp(cash)],
      ['Celengan', rp(savings)],
      ['Investasi', rp(invTotal)],
      ['Pengeluaran', rp(totalOut)]
    ].forEach(([l, v]) => {
      const box = document.createElement('div');
      box.className = 'ph-wh-cell';
      box.appendChild(Object.assign(document.createElement('span'), { textContent: l }));
      box.appendChild(Object.assign(document.createElement('strong'), { textContent: v }));
      split.appendChild(box);
    });
    hero.appendChild(split);
    bodyEl.appendChild(hero);

    // v9.5 Rapor Keuangan Bulanan button (evaluates current month via domain/evaluation.js)
    const reportBtn = document.createElement('button');
    reportBtn.type = 'button';
    reportBtn.className = 'ph-btn-primary';
    reportBtn.textContent = `Lihat Rapor Keuangan Bulan ${state.clock?.month || 1}`;
    reportBtn.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      const curState = store.getState();
      closeSmartphoneMenu();
      showMonthlyReportModal(container, curState, curState?.clock?.month || 1);
    });
    bodyEl.appendChild(reportBtn);

    const sec = document.createElement('div');
    sec.className = 'ph-section-title';
    sec.textContent = `Riwayat Transaksi (${entries.length})`;
    bodyEl.appendChild(sec);

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ph-card ph-empty-msg';
      empty.textContent = 'Belum ada transaksi. Ambil uang saku ke Ibu di rumah untuk memulai!';
      bodyEl.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'ph-stack';
    [...entries].reverse().slice(0, 25).forEach(e => {
      const row = document.createElement('div');
      row.className = 'ph-card ph-tx-row';
      const info = parseLedgerEntry(e);

      const left = document.createElement('div');
      left.className = 'ph-tx-left';
      left.appendChild(Object.assign(document.createElement('strong'), { textContent: e.description || 'Transaksi' }));
      left.appendChild(Object.assign(document.createElement('span'), { textContent: formatCalendarDate(e.day || 1, e.month || 1, e.year || state?.clock?.year || 1) }));

      const amt = document.createElement('strong');
      amt.className = `ph-tx-amt ${info.type}`;
      amt.textContent = `${info.sign}${rp(info.amount)}`;

      row.append(left, amt);
      list.appendChild(row);
    });
    bodyEl.appendChild(list);
  }

  // ── APP 5: ANGGARAN BULANAN INTERAKTIF ─────────────────────────────────
  function renderAnggaran() {
    const state = store?.getState?.() || {};
    const activeJob = state.career?.jobId ? getJobById(state.career.jobId) : null;
    const isPostSma = state.lifeStage?.stage === 'post_sma';
    const TARGET = (isPostSma && activeJob?.monthlySalary)
      ? Math.max(1000000, activeJob.monthlySalary)
      : 1000000;
    const maxSlider = Math.max(600000, Math.round(TARGET * 0.65));
    const saved = state.budget || {};
    const cats = [
      { key: 'makan', label: 'Makan & Jajan', def: saved.makan ?? 300000 },
      { key: 'transport', label: 'Transport & Bensin', def: saved.transport ?? 150000 },
      { key: 'pendidikan', label: 'Pendidikan & Sewa', def: saved.pendidikan ?? 150000 },
      { key: 'hiburan', label: 'Hiburan & Gym', def: saved.hiburan ?? 100000 },
      { key: 'tabungan', label: 'Target Tabungan', def: saved.tabungan ?? 300000 },
    ];
    const draft = {};
    cats.forEach(c => { draft[c.key] = Math.min(maxSlider, Number(c.def) || 0); });

    // v9.5 Compute real actual monthly spending & savings deposits from ledger
    const curMonth = state.clock?.month || 1;
    const ledger = state.ledger;
    const monthSavDeposit = (ledger?.entries || [])
      .filter(e => (e.month || 1) === curMonth)
      .reduce((acc, e) => {
        if (e.kind === 'savings_deposit') {
          const amt = (e.lines || []).find(l => l.accountId === AccountId.TABUNGAN && l.side === 'D')?.amount || 0;
          return acc + amt;
        }
        return acc;
      }, 0);
    const actualByCat = {
      makan: getTotalExpense(ledger, curMonth, 'jajan'),
      transport: getTotalExpense(ledger, curMonth, 'transportasi'),
      pendidikan: getTotalExpense(ledger, curMonth, 'sekolah') +
        getTotalExpense(ledger, curMonth, 'pendidikan') +
        getTotalExpense(ledger, curMonth, 'sewa'),
      hiburan: getTotalExpense(ledger, curMonth, 'hiburan') +
        getTotalExpense(ledger, curMonth, 'gym') +
        getTotalExpense(ledger, curMonth, 'perawatanDiri') +
        getTotalExpense(ledger, curMonth, 'komunikasi') +
        getTotalExpense(ledger, curMonth, 'lainLain'),
      tabungan: monthSavDeposit,
    };

    const sumCard = document.createElement('div');
    sumCard.className = 'ph-card ph-budget-sum';
    const sumTop = document.createElement('div');
    sumTop.className = 'ph-row-between';
    const sumLbl = document.createElement('span');
    sumLbl.textContent = isPostSma ? `Alokasi Bulan ${curMonth}` : `Total Alokasi Bulan ${curMonth}`;
    const sumVal = document.createElement('strong');
    sumTop.append(sumLbl, sumVal);
    const sumRem = document.createElement('div');
    sumRem.className = 'ph-sub-hint';
    sumCard.append(sumTop, sumRem);
    bodyEl.appendChild(sumCard);

    function refreshSummary() {
      const total = Object.values(draft).reduce((a, b) => a + b, 0);
      const diff = TARGET - total;
      sumVal.textContent = `${rp(total)} / ${rp(TARGET)}`;
      sumVal.style.color = diff < 0 ? '#DC2626' : '#059669';
      sumRem.textContent = diff >= 0
        ? `Sisa belum dialokasikan: ${rp(diff)}`
        : `Melebihi pagu sebesar ${rp(Math.abs(diff))}!`;
    }

    const list = document.createElement('div');
    list.className = 'ph-stack';
    cats.forEach(c => {
      const card = document.createElement('div');
      card.className = 'ph-card ph-budget-row';
      const top = document.createElement('div');
      top.className = 'ph-row-between';
      const lbl = document.createElement('strong');
      lbl.textContent = c.label;
      const valSpan = document.createElement('span');
      valSpan.className = 'ph-stat-score';
      valSpan.textContent = rp(draft[c.key]);
      top.append(lbl, valSpan);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = String(maxSlider);
      slider.step = '25000';
      slider.value = String(draft[c.key]);
      slider.className = 'ph-range';

      // Actual vs Budget progress bar
      const actualVal = actualByCat[c.key] || 0;
      const actMeta = document.createElement('div');
      actMeta.className = 'ph-row-between';
      actMeta.style.cssText = 'font-size:10px;color:#6E5A46;margin-top:2px;';
      const actLabel = document.createElement('span');
      const actPctEl = document.createElement('strong');
      actMeta.append(actLabel, actPctEl);

      const track = document.createElement('div');
      track.className = 'ph-bar-track sm';
      const fill = document.createElement('div');
      fill.className = 'ph-bar-fill';
      track.appendChild(fill);

      const updateActualBar = () => {
        const targetVal = draft[c.key] || 0;
        const pct = targetVal > 0 ? Math.round((actualVal / targetVal) * 100) : (actualVal > 0 ? 100 : 0);
        const clamped = Math.min(100, pct);
        fill.style.width = `${clamped}%`;
        if (c.key === 'tabungan') {
          actLabel.textContent = `Tersetor: ${rp(actualVal)}`;
          fill.style.background = pct >= 100 ? '#16A34A' : '#3B82F6';
          actPctEl.style.color = pct >= 100 ? '#15803D' : '#1D4ED8';
          actPctEl.textContent = `${pct}% target`;
        } else {
          actLabel.textContent = `Terpakai: ${rp(actualVal)}`;
          const isOver = targetVal > 0 ? actualVal > targetVal : actualVal > 0;
          fill.style.background = isOver ? '#DC2626' : (pct >= 80 ? '#D97706' : '#22C55E');
          actPctEl.style.color = isOver ? '#B91C1C' : (pct >= 80 ? '#B45309' : '#15803D');
          actPctEl.textContent = isOver ? `${pct}% (Lewat!)` : `${pct}%`;
        }
      };

      slider.addEventListener('input', () => {
        draft[c.key] = Number(slider.value);
        valSpan.textContent = rp(draft[c.key]);
        updateActualBar();
        refreshSummary();
      });

      updateActualBar();
      card.append(top, slider, actMeta, track);
      list.appendChild(card);
    });
    bodyEl.appendChild(list);

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'ph-btn-primary';
    saveBtn.textContent = 'Simpan Rencana Anggaran';
    saveBtn.addEventListener('click', () => {
      const total = Object.values(draft).reduce((a, b) => a + b, 0);
      if (total > TARGET) {
        showPhoneToast(`Total anggaran melebihi ${rp(TARGET)}!`);
        return;
      }
      const cur = store.getState();
      const missions = (cur.missions || []).map(m => m.id === 'M2' ? { ...m, completed: true } : m);
      store.setState({ budget: { ...draft }, missions });
      saveGame(store.getState());
      emit(DOMAIN_EVENTS.BUDGET_SET, { budget: { ...draft } });
      emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions });
      showPhoneToast('Anggaran bulan ini berhasil disimpan!');
    });
    bodyEl.appendChild(saveBtn);
    refreshSummary();
  }

  // ── APP 6: KARIER, KULIAH & HUNIAN PASCA-SMA ───────────────────────────
  function renderKarier() {
    const state = store?.getState?.() || {};
    const ls = normalizeLifeStage(state.lifeStage);
    const stats = normalizeStats(state.stats);
    const housing = normalizeHousing(state.housing);
    const career = normalizeCareer(state.career);
    const isPostSma = ls.stage === 'post_sma';

    const banner = document.createElement('div');
    banner.className = `ph-info-banner ${isPostSma ? 'ok' : 'warn'}`;
    banner.textContent = isPostSma
      ? `Kehidupan Pasca-SMA Aktif (${ls.age} Thn · Shift Total: ${career.shiftsCompleted || 0}). Bebas ganti pekerjaan, kuliah, sewa hunian & terus latih stat!`
      : 'Saat ini kamu masih SMA (17 Thn) di Kampung Halaman. Naik Bus ke Pusat Kota untuk melihat gedungnya, lalu lulus di SMA untuk membuka kehidupan Pasca-SMA!';
    bodyEl.appendChild(banner);

    // Hybrid Monthly Base Salary Progress Card (when employed full-time in Post-SMA)
    if (isPostSma && career.jobId) {
      const curJob = getJobById(career.jobId);
      const sm = career.shiftsThisMonth || 0;
      const pctShift = Math.min(100, Math.round((sm / REQUIRED_MONTHLY_SHIFTS) * 100));
      const baseEst = curJob ? Math.round((curJob.monthlySalary || 0) * 0.6) : 0;
      const salCard = document.createElement('div');
      salCard.className = 'ph-card';
      const sTop = document.createElement('div');
      sTop.className = 'ph-row-between';
      sTop.append(
        Object.assign(document.createElement('strong'), { textContent: `Kehadiran Gaji Pokok (${curJob?.title || 'Kerja'})` }),
        Object.assign(document.createElement('span'), { className: 'ph-stat-score', textContent: `${sm}/${REQUIRED_MONTHLY_SHIFTS} shift` })
      );
      const sTrack = document.createElement('div');
      sTrack.className = 'ph-bar-track sm';
      sTrack.style.marginTop = '4px';
      const sFill = document.createElement('div');
      sFill.className = 'ph-bar-fill';
      sFill.style.width = `${pctShift}%`;
      sFill.style.background = sm >= REQUIRED_MONTHLY_SHIFTS ? '#16a34a' : '#f59e0b';
      sTrack.appendChild(sFill);
      const sHint = document.createElement('div');
      sHint.className = 'ph-sub-hint';
      sHint.style.marginTop = '4px';
      sHint.textContent = sm >= REQUIRED_MONTHLY_SHIFTS
        ? `Target tercapai! Gaji Pokok ${rp(baseEst)} cair otomatis tanggal 1 bulan depan.`
        : `Selesaikan ${REQUIRED_MONTHLY_SHIFTS - sm} shift lagi bulan ini untuk Gaji Pokok penuh ${rp(baseEst)} tgl 1.`;
      salCard.append(sTop, sTrack, sHint);
      bodyEl.appendChild(salCard);
    }

    // Helper: mark Post-SMA Mission M9 done whenever housing + job/college are both set!
    const syncM9 = (nextHousingId, nextCareer) => {
      const latest = store.getState();
      if (nextHousingId !== 'rumah_ortu' && (nextCareer?.jobId || nextCareer?.collegeTierId)) {
        if (latest?.missions?.some(m => m.id === 'M9' && !m.completed)) {
          const nextM = latest.missions.map(m => m.id === 'M9' ? { ...m, completed: true } : m);
          store.setState({ missions: nextM });
          emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: nextM });
        }
      }
    };

    // 1. Hunian Sewa (Rumah Ortu vs Kos vs Apartemen)
    const hTitle = document.createElement('div');
    hTitle.className = 'ph-section-title';
    hTitle.textContent = 'Tempat Tinggal & Sewa';
    bodyEl.appendChild(hTitle);

    const hStack = document.createElement('div');
    hStack.className = 'ph-stack';
    const allHousing = [getHousingInfo('rumah_ortu'), ...getPostSmaHousingOptions()];
    allHousing.forEach(opt => {
      const isCur = housing.currentHousingId === opt.id;
      const card = document.createElement('div');
      card.className = `ph-card ${isCur ? 'ph-card-active' : ''}`;

      const top = document.createElement('div');
      top.className = 'ph-row-between';
      top.appendChild(Object.assign(document.createElement('strong'), { textContent: opt.name }));
      top.appendChild(Object.assign(document.createElement('span'), {
        className: 'ph-stat-score',
        textContent: opt.monthlyRent > 0 ? `${rp(opt.monthlyRent)}/bln` : 'Gratis'
      }));

      const desc = document.createElement('div');
      desc.className = 'ph-sub-hint';
      desc.textContent = opt.description;
      card.append(top, desc);

      if (!isCur && opt.id !== 'rumah_ortu') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isPostSma ? 'ph-btn-sm primary' : 'ph-btn-sm locked';
        btn.disabled = !isPostSma;
        btn.textContent = isPostSma ? `Sewa (${rp(opt.monthlyRent)})` : 'Terkunci (Lulus SMA)';
        if (isPostSma) {
          btn.addEventListener('click', () => {
            const cur = store.getState();
            if (getCash(cur.ledger) < opt.monthlyRent) {
              showPhoneToast(`Kas kurang! Butuh ${rp(opt.monthlyRent)}.`);
              return;
            }
            const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
            const rEntry = createRentEntry(clk.day, clk.month, opt.monthlyRent, `Sewa ${opt.name}`, clk.timeOfDay);
            const lRes = addEntry(cur.ledger, rEntry);
            if (!lRes.error) {
              store.setState({
                ledger: lRes.ledger,
                housing: { ...housing, currentHousingId: opt.id, lastRentPaidMonth: clk.month, rentOverdue: false }
              });
              syncM9(opt.id, career);
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
              showPhoneToast(`Resmi pindah ke ${opt.name}!`);
              navigateTo('karier');
            }
          });
        }
        card.appendChild(btn);
      } else if (isCur) {
        const badge = document.createElement('div');
        badge.className = housing.rentOverdue ? 'ph-pill-sky' : 'ph-pill-ok';
        badge.textContent = housing.rentOverdue ? 'Tunggakan Sewa Bulan Ini!' : 'Hunian Aktif Saat Ini';
        card.appendChild(badge);
        if (housing.rentOverdue && opt.monthlyRent > 0) {
          const payBtn = document.createElement('button');
          payBtn.type = 'button';
          payBtn.className = 'ph-btn-sm amber';
          payBtn.textContent = `Lunasi Sewa (${rp(opt.monthlyRent)})`;
          payBtn.addEventListener('click', () => {
            const cur = store.getState();
            if (getCash(cur.ledger) < opt.monthlyRent) {
              showPhoneToast(`Kas kurang! Butuh ${rp(opt.monthlyRent)}.`);
              return;
            }
            const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
            const rEntry = createRentEntry(clk.day, clk.month, opt.monthlyRent, `Pelunasan Sewa ${opt.name}`, clk.timeOfDay);
            const lRes = addEntry(cur.ledger, rEntry);
            if (!lRes.error) {
              store.setState({
                ledger: lRes.ledger,
                housing: { ...housing, lastRentPaidMonth: clk.month, rentOverdue: false }
              });
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
              showPhoneToast(`Sewa ${opt.name} bulan ini lunas!`);
              navigateTo('karier');
            }
          });
          card.appendChild(payBtn);
        }
      }
      hStack.appendChild(card);
    });
    bodyEl.appendChild(hStack);

    // 2. Jalur Kuliah & Beasiswa
    const cTitle = document.createElement('div');
    cTitle.className = 'ph-section-title';
    cTitle.textContent = 'Universitas Harmoni (Beasiswa)';
    bodyEl.appendChild(cTitle);

    const bestTier = getBestCollegeTier(stats);
    const curCollegeTier = career.collegeTierId ? getCollegeTierById(career.collegeTierId) : null;
    const canUpgradeBeasiswa = Boolean(curCollegeTier && bestTier.monthlyTuition < curCollegeTier.monthlyTuition);
    const cCard = document.createElement('div');
    cCard.className = 'ph-card';
    cCard.appendChild(Object.assign(document.createElement('strong'), {
      textContent: curCollegeTier
        ? `Status Kuliah: ${curCollegeTier.name}${canUpgradeBeasiswa ? ` (Bisa Upgrade ke ${bestTier.name}!)` : ''}`
        : `Rekomendasi Jalur: ${bestTier.name}`
    }));
    cCard.appendChild(Object.assign(document.createElement('div'), {
      className: 'ph-sub-hint',
      textContent: `SPP Terbaik: ${bestTier.monthlyTuition === 0 ? 'GRATIS (Beasiswa Penuh)' : `${rp(bestTier.monthlyTuition)}/bln`} · Kecerdasan kamu: ${stats.kecerdasan}/100`
    }));
    const enrollBtn = document.createElement('button');
    enrollBtn.type = 'button';
    const isEnrolledSame = career.collegeTierId === bestTier.id;
    enrollBtn.className = isEnrolledSame ? 'ph-btn-sm ok' : (isPostSma ? 'ph-btn-sm primary' : 'ph-btn-sm locked');
    enrollBtn.disabled = !isPostSma || isEnrolledSame;
    enrollBtn.textContent = isEnrolledSame
      ? (career.tuitionOverdue ? 'Terdaftar (UKT Menunggak)' : 'Terdaftar di Jalur Terbaik')
      : (isPostSma
        ? (canUpgradeBeasiswa
          ? `Upgrade ke ${bestTier.name} (${bestTier.monthlyTuition === 0 ? 'Gratis UKT!' : `${rp(bestTier.monthlyTuition)}/bln`})`
          : (bestTier.monthlyTuition > 0 ? `Daftar Kuliah (${rp(bestTier.monthlyTuition)}/bln)` : 'Daftar Kuliah (Gratis UKT)'))
        : 'Lulus SMA Dulu');
    if (isPostSma && !isEnrolledSame) {
      enrollBtn.addEventListener('click', () => {
        const cur = store.getState();
        const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
        let nextLedger = cur.ledger;
        if (!canUpgradeBeasiswa && bestTier.monthlyTuition > 0) {
          if (getCash(cur.ledger) < bestTier.monthlyTuition) {
            showPhoneToast(`Kas belum cukup untuk UKT bulan pertama (${rp(bestTier.monthlyTuition)})!`);
            return;
          }
          const tEntry = createTuitionEntry(clk.day, clk.month, bestTier.monthlyTuition, bestTier.name, clk.timeOfDay);
          const lRes = addEntry(cur.ledger, tEntry);
          if (lRes.error) {
            showPhoneToast(lRes.error);
            return;
          }
          nextLedger = lRes.ledger;
        }
        const nextCareerState = { ...career, collegeTierId: bestTier.id, lastTuitionPaidMonth: clk.month, tuitionOverdue: false };
        store.setState({
          ledger: nextLedger,
          lifeStage: { ...ls, pathway: 'kuliah' },
          career: nextCareerState
        });
        syncM9(housing.currentHousingId, nextCareerState);
        if (nextLedger !== cur.ledger) {
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
        }
        showPhoneToast(canUpgradeBeasiswa
          ? `Selamat! Beasiswa di-upgrade ke ${bestTier.name}!`
          : `Selamat! Resmi terdaftar di ${bestTier.name}!`);
        navigateTo('karier');
      });
    }
    cCard.appendChild(enrollBtn);

    // 1-tap Overdue UKT Payment Button (v14.0)
    if (career.tuitionOverdue && curCollegeTier && curCollegeTier.monthlyTuition > 0) {
      const payUktBtn = document.createElement('button');
      payUktBtn.type = 'button';
      payUktBtn.className = 'ph-btn-sm amber';
      payUktBtn.style.marginTop = '5px';
      payUktBtn.textContent = `Lunasi Tunggakan UKT (${rp(curCollegeTier.monthlyTuition)})`;
      payUktBtn.addEventListener('click', () => {
        const cur = store.getState();
        if (getCash(cur.ledger) < curCollegeTier.monthlyTuition) {
          showPhoneToast(`Kas kurang! Butuh ${rp(curCollegeTier.monthlyTuition)}.`);
          return;
        }
        const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
        const tEntry = createTuitionEntry(clk.day, clk.month, curCollegeTier.monthlyTuition, `Pelunasan UKT ${curCollegeTier.name}`, clk.timeOfDay);
        const lRes = addEntry(cur.ledger, tEntry);
        if (!lRes.error) {
          store.setState({
            ledger: lRes.ledger,
            career: { ...career, lastTuitionPaidMonth: clk.month, tuitionOverdue: false }
          });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
          showPhoneToast('Tunggakan UKT lunas! Akses kelas kuliah terbuka kembali.');
          navigateTo('karier');
        }
      });
      cCard.appendChild(payUktBtn);
    }
    bodyEl.appendChild(cCard);

    // 3. Pekerjaan Penuh Waktu & Sambilan (bebas bergonta-ganti kerja kapan saja di Pasca-SMA!)
    const jTitle = document.createElement('div');
    jTitle.className = 'ph-section-title';
    jTitle.textContent = 'Peluang Karier & Ganti Pekerjaan Bebas';
    bodyEl.appendChild(jTitle);

    const jStack = document.createElement('div');
    jStack.className = 'ph-stack';
    [...FULL_TIME_JOBS, ...PART_TIME_JOBS].forEach(job => {
      const isPart = PART_TIME_JOBS.some(p => p.id === job.id);
      const reqCheck = meetsRequirements(stats, job.requirements);
      const isActive = (isPart ? career.partTimeJobId : career.jobId) === job.id;
      const hasOtherJob = Boolean(isPart ? career.partTimeJobId : career.jobId) && !isActive;
      const card = document.createElement('div');
      card.className = `ph-card ${isActive ? 'ph-card-active' : ''}`;

      const top = document.createElement('div');
      top.className = 'ph-row-between';
      top.appendChild(Object.assign(document.createElement('strong'), { textContent: job.title }));
      top.appendChild(Object.assign(document.createElement('span'), { className: 'ph-stat-score', textContent: `${rp(job.shiftPay)}/shift` }));

      const sub = document.createElement('div');
      sub.className = 'ph-sub-hint';
      const missingTxt = Array.isArray(reqCheck.missing)
        ? reqCheck.missing.map(m => `${m.stat} ≥ ${m.required}`).join(', ')
        : 'tingkatkan stat';
      sub.textContent = `${isPart ? 'Sambilan' : 'Penuh Waktu'} · ${reqCheck.met ? 'Syarat stat terpenuhi' : `Syarat: ${missingTxt}`}`;

      card.append(top, sub);
      if (isPostSma && reqCheck.met && !isActive) {
        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.className = 'ph-btn-sm primary';
        applyBtn.textContent = hasOtherJob
          ? (isPart ? 'Ganti Sambilan ke Sini' : 'Pindah Kerja ke Sini')
          : (isPart ? 'Ambil Kerja Sambilan' : 'Lamar Pekerjaan Ini');
        applyBtn.addEventListener('click', () => {
          const nextCareerState = isPart
            ? { ...career, partTimeJobId: job.id, partTimeTitle: job.title }
            : { ...career, pathway: 'kerja', jobId: job.id, jobTitle: job.title };
          store.setState({
            lifeStage: isPart ? ls : { ...ls, pathway: 'kerja' },
            career: nextCareerState
          });
          syncM9(housing.currentHousingId, nextCareerState);
          showPhoneToast(hasOtherJob
            ? `Berhasil pindah karier ke ${job.title}!`
            : `Diterima sebagai ${job.title}!`);
          navigateTo('karier');
        });
        card.appendChild(applyBtn);
      } else if (isActive) {
        const activeRow = document.createElement('div');
        activeRow.className = 'ph-row-between';
        activeRow.style.marginTop = '5px';
        activeRow.appendChild(Object.assign(document.createElement('div'), { className: 'ph-pill-ok', textContent: 'Pekerjaan Aktif' }));
        const resignBtn = document.createElement('button');
        resignBtn.type = 'button';
        resignBtn.className = 'ph-btn-sm secondary';
        resignBtn.style.width = 'auto';
        resignBtn.style.padding = '4px 10px';
        resignBtn.textContent = 'Resign';
        resignBtn.addEventListener('click', () => {
          store.setState({
            career: isPart
              ? { ...career, partTimeJobId: null, partTimeTitle: null }
              : { ...career, jobId: null, jobTitle: null }
          });
          showPhoneToast(`Kamu berhenti sementara dari ${job.title}. Bebas pilih karier lain kapan saja!`);
          navigateTo('karier');
        });
        activeRow.appendChild(resignBtn);
        card.appendChild(activeRow);
      }
      jStack.appendChild(card);
    });
    bodyEl.appendChild(jStack);

    // 4. v10.5 Tonggak Pencapaian Pasca-SMA (Game Terus Berlanjut Tanpa Batas!)
    const endTitle = document.createElement('div');
    endTitle.className = 'ph-section-title';
    endTitle.textContent = 'Tonggak Pencapaian Pasca-SMA';
    bodyEl.appendChild(endTitle);

    const endCheck = checkEndingEligibility(state);
    const endPreview = evaluateLifeEnding(state);
    const alreadyEnded = Boolean(state.story?.endingReached);

    const endCard = document.createElement('div');
    endCard.className = `ph-card ${endCheck.eligible ? 'ph-card-active' : ''}`;
    endCard.appendChild(Object.assign(document.createElement('strong'), {
      textContent: endCheck.eligible
        ? `Tonggak Aktif: ${endPreview.ending.title}`
        : 'Menuju Bab 5 · Tonggak Kemandirian'
    }));
    endCard.appendChild(Object.assign(document.createElement('div'), {
      className: 'ph-sub-hint',
      textContent: endCheck.eligible
        ? `Skor Kehidupan: ${endPreview.totalScore}/100 (Peringkat ${endPreview.rank}). Fase Pasca-SMA bukan akhir — game terus berlanjut bebas!`
        : endCheck.reason
    }));

    const endBtn = document.createElement('button');
    endBtn.type = 'button';
    endBtn.className = endCheck.eligible ? 'ph-btn-primary' : 'ph-btn-sm locked';
    endBtn.disabled = !endCheck.eligible || typeof options.onTriggerEnding !== 'function';
    endBtn.style.marginTop = '6px';
    endBtn.textContent = endCheck.eligible
      ? (alreadyEnded ? 'Lihat Rapor Tonggak & Lanjut Main' : 'Buka Bab 5 & Tonggak Pencapaian!')
      : 'Belum Memenuhi Syarat Bab 5';
    if (endCheck.eligible && typeof options.onTriggerEnding === 'function') {
      endBtn.addEventListener('click', () => options.onTriggerEnding());
    }
    endCard.appendChild(endBtn);
    bodyEl.appendChild(endCard);
  }

  // ── APP 7: PENGATURAN GAME ─────────────────────────────────────────────
  function renderSetelan() {
    const state = store?.getState?.() || {};
    const prefs = audioManager.getPrefs();

    // 1. Progres Permainan
    const s1 = document.createElement('div');
    s1.className = 'ph-card ph-stack';
    s1.appendChild(Object.assign(document.createElement('strong'), { textContent: 'Progres Permainan' }));

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'ph-btn-primary';
    saveBtn.textContent = 'Simpan Permainan Sekarang';
    saveBtn.addEventListener('click', () => {
      saveGame(store.getState());
      showPhoneToast('Progres berhasil disimpan!');
    });
    s1.appendChild(saveBtn);

    // Skip Tutorial Completely button (when tutorial is active)
    const tut = state.tutorial;
    if (tut && tut.active && !tut.completed && typeof options.onSkipAllTutorial === 'function') {
      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'ph-btn-sm amber';
      skipBtn.textContent = 'Lewati Tutorial Sepenuhnya (Siap Main)';
      skipBtn.addEventListener('click', () => {
        closeSmartphoneMenu();
        options.onSkipAllTutorial();
      });
      s1.appendChild(skipBtn);
    }

    if (typeof options.onExitToMainMenu === 'function') {
      const exitBtn = document.createElement('button');
      exitBtn.type = 'button';
      exitBtn.className = 'ph-btn-sm secondary';
      exitBtn.textContent = 'Simpan & Keluar ke Menu Utama';
      exitBtn.addEventListener('click', () => {
        saveGame(store.getState());
        closeSmartphoneMenu();
        options.onExitToMainMenu();
      });
      s1.appendChild(exitBtn);
    }
    bodyEl.appendChild(s1);

    // 1b. v9.5 Offline Save Backup / Transfer Code (Web <-> Android without database)
    const sBackup = document.createElement('div');
    sBackup.className = 'ph-card ph-stack';
    sBackup.appendChild(Object.assign(document.createElement('strong'), { textContent: 'Cadangkan & Pindah Save (Offline)' }));
    sBackup.appendChild(Object.assign(document.createElement('div'), {
      className: 'ph-sub-hint',
      textContent: 'Salin Kode Save untuk backup atau pindah progres antara Web & Android tanpa server.'
    }));

    const codeBox = document.createElement('textarea');
    codeBox.rows = 3;
    codeBox.placeholder = 'Tempel kode LJ95:... di sini untuk impor, atau klik Ekspor di bawah.';
    codeBox.style.cssText = 'width:100%;font-family:monospace;font-size:10px;padding:7px 8px;border-radius:8px;border:1.5px solid #D5C3AA;background:#FFFDF8;color:#3D2616;resize:vertical;box-sizing:border-box;';

    const backupStatus = document.createElement('div');
    backupStatus.className = 'ph-sub-hint';
    backupStatus.style.display = 'none';

    const backupRow = document.createElement('div');
    backupRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'ph-btn-sm primary';
    exportBtn.textContent = 'Ekspor & Salin';
    exportBtn.addEventListener('click', async () => {
      const exp = exportSaveCode(store.getState());
      if (!exp?.success || !exp.code) {
        showPhoneToast(exp?.error || 'Gagal membuat kode save.');
        return;
      }
      const code = exp.code;
      codeBox.value = code;
      codeBox.focus();
      codeBox.select();
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch (_) { /* Android WebView fallback: textarea already selected */ }
      backupStatus.style.display = 'block';
      backupStatus.style.color = '#15803D';
      backupStatus.textContent = copied
        ? `Kode tersalin (${code.length} karakter)! Simpan di catatan atau kirim ke perangkat lain.`
        : `Kode siap (${code.length} karakter) — tahan & salin teks di kotak atas.`;
      showPhoneToast(copied ? 'Kode Save disalin ke clipboard!' : 'Kode Save siap disalin!');
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'ph-btn-sm amber';
    importBtn.textContent = 'Impor Save';
    importBtn.addEventListener('click', () => {
      const res = importSaveCode(codeBox.value);
      if (!res?.success) {
        backupStatus.style.display = 'block';
        backupStatus.style.color = '#B91C1C';
        backupStatus.textContent = res?.error || 'Kode save tidak valid.';
        return;
      }
      backupStatus.style.display = 'block';
      backupStatus.style.color = '#15803D';
      backupStatus.textContent = `Save "${res.state?.character?.name || 'Pemain'}" valid! Memuat ulang...`;
      showPhoneToast('Save berhasil diimpor! Memuat ulang...');
      setTimeout(() => window.location.reload(), 650);
    });

    backupRow.append(exportBtn, importBtn);
    sBackup.append(codeBox, backupRow, backupStatus);
    bodyEl.appendChild(sBackup);

    // 2. Pengaturan Audio
    const s2 = document.createElement('div');
    s2.className = 'ph-card ph-stack';
    s2.appendChild(Object.assign(document.createElement('strong'), { textContent: 'Audio & Musik' }));
    s2.appendChild(Object.assign(document.createElement('div'), {
      className: 'ph-sub-hint',
      textContent: `Sedang diputar: ${audioManager.getCurrentTrackLabel()}`
    }));

    const bgmRow = document.createElement('label');
    bgmRow.className = 'ph-toggle-row';
    const bgmCb = document.createElement('input');
    bgmCb.type = 'checkbox';
    bgmCb.checked = prefs.bgmEnabled;
    bgmCb.addEventListener('change', () => audioManager.setBgmEnabled(bgmCb.checked));
    bgmRow.append(Object.assign(document.createElement('span'), { textContent: 'Musik Latar (BGM)' }), bgmCb);

    const sfxRow = document.createElement('label');
    sfxRow.className = 'ph-toggle-row';
    const sfxCb = document.createElement('input');
    sfxCb.type = 'checkbox';
    sfxCb.checked = prefs.sfxEnabled;
    sfxCb.addEventListener('change', () => {
      audioManager.setSfxEnabled(sfxCb.checked);
      if (sfxCb.checked) audioManager.playSfx('ui_click');
    });
    sfxRow.append(Object.assign(document.createElement('span'), { textContent: 'Efek Suara (SFX)' }), sfxCb);

    const volWrap = document.createElement('div');
    volWrap.className = 'ph-row-between';
    const volLbl = document.createElement('span');
    volLbl.className = 'ph-sub-hint';
    volLbl.textContent = `Volume BGM (${Math.round(prefs.bgmVolume * 100)}%)`;
    const volRange = document.createElement('input');
    volRange.type = 'range';
    volRange.min = '0';
    volRange.max = '100';
    volRange.value = String(Math.round(prefs.bgmVolume * 100));
    volRange.className = 'ph-range sm';
    volRange.addEventListener('input', () => {
      volLbl.textContent = `Volume BGM (${volRange.value}%)`;
      audioManager.setBgmVolume(Number(volRange.value) / 100);
    });
    volWrap.append(volLbl, volRange);

    const sfxVolWrap = document.createElement('div');
    sfxVolWrap.className = 'ph-row-between';
    const sfxVolLbl = document.createElement('span');
    sfxVolLbl.className = 'ph-sub-hint';
    sfxVolLbl.textContent = `Volume SFX (${Math.round(prefs.sfxVolume * 100)}%)`;
    const sfxVolRange = document.createElement('input');
    sfxVolRange.type = 'range';
    sfxVolRange.min = '0';
    sfxVolRange.max = '100';
    sfxVolRange.value = String(Math.round(prefs.sfxVolume * 100));
    sfxVolRange.className = 'ph-range sm';
    sfxVolRange.addEventListener('input', () => {
      sfxVolLbl.textContent = `Volume SFX (${sfxVolRange.value}%)`;
      audioManager.setSfxVolume(Number(sfxVolRange.value) / 100);
    });
    sfxVolRange.addEventListener('change', () => audioManager.playSfx('ui_click'));
    sfxVolWrap.append(sfxVolLbl, sfxVolRange);

    s2.append(bgmRow, sfxRow, volWrap, sfxVolWrap);
    bodyEl.appendChild(s2);

    // 3. Panduan Singkat Kontrol
    const s3 = document.createElement('div');
    s3.className = 'ph-card ph-stack';
    s3.appendChild(Object.assign(document.createElement('strong'), { textContent: 'Panduan Kontrol' }));
    [
      'WASD / Panah / Klik Lantai: Berjalan',
      'E / Spasi: Interaksi, Pintu, Bicara & Halte Bus',
      'V: Naik / Turun Motor di area luar ruangan',
      'M: Buka / Tutup Smartphone HarmoniOS',
      'C / R: Buka cepat Profil / Kontak di HP'
    ].forEach(line => {
      s3.appendChild(Object.assign(document.createElement('div'), { className: 'ph-sub-hint', textContent: line }));
    });
    bodyEl.appendChild(s3);

    // 4. Reset Data (2-tap safe confirmation)
    const s4 = document.createElement('div');
    s4.className = 'ph-card ph-stack';
    let armedReset = false;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ph-btn-sm danger';
    resetBtn.textContent = 'Hapus Save & Mulai Ulang';
    resetBtn.addEventListener('click', () => {
      if (!armedReset) {
        armedReset = true;
        resetBtn.textContent = 'Ketuk Sekali Lagi untuk Konfirmasi Reset';
        return;
      }
      resetSave();
      window.location.reload();
    });
    s4.appendChild(resetBtn);
    bodyEl.appendChild(s4);
  }

  // Keyboard Escape navigates back to phone Home first, then closes phone
  activeEscHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (currentApp !== 'home') navigateTo('home');
      else closeSmartphoneMenu();
    }
  };
  window.addEventListener('keydown', activeEscHandler);

  navigateTo(currentApp);
}

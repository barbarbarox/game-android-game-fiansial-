/**
 * hud.js — HUD DOM overlay untuk Life Journey (v7.7 Minimalist & Aesthetic).
 * - Status Dashboard kiri atas (Hari, Dial Langit SVG, Tanggal, Jam, Kas, Tabungan, Bensin, Energi, Stage/Buff)
 * - Badge Misi Aktif tengah atas
 * - Menu kanan atas yang ringkas & bersih (bebas emoji):
 *   1. Motor [V]
 *   2. Tombol Smartphone HarmoniOS [M] — membuka layar HP pastel berisi aplikasi
 *      Info Karakter, Kontak, Tabungan, Anggaran, Karier & Pengaturan.
 * Anti-XSS: textContent & DOM/SVG creation only, no innerHTML.
 */

import { getCash, getSavings } from '../domain/ledger.js';
import { subscribe, DOMAIN_EVENTS } from '../domain/events.js';
import { MAP_LABELS } from '../domain/npcSchedule.js';
import { DAYS_OF_WEEK, getDayOfWeek, formatCalendarDate } from '../domain/clock.js';
import { getWeatherForDate } from '../domain/weather.js';
import { createSvgIcon } from './icons.js';
import { computePhoneBadges } from './phoneApps/notificationBadges.js';

function makeIcon(src, alt = '') {
  const img = document.createElement('img');
  img.className = 'hm-icon-img';
  img.src = src;
  img.alt = alt;
  return img;
}

export function createHUD(
  container,
  store,
  onOpenSmartphone,
  onToggleVehicle
) {
  const hudElement = document.createElement('header');
  hudElement.className = 'lj-hud';
  hudElement.setAttribute('role', 'region');
  hudElement.setAttribute('aria-label', 'Status Permainan');

  // ================= 1. HARVEST MOON STATUS DASHBOARD (KIRI ATAS) =================
  const statusWidget = document.createElement('div');
  statusWidget.className = 'hm-status-widget';
  statusWidget.setAttribute('role', 'status');

  const dayTab = document.createElement('div');
  dayTab.className = 'hm-day-tab';
  const dayPill = document.createElement('span');
  dayPill.className = 'hm-day-text';
  dayPill.textContent = 'SENIN';
  dayTab.appendChild(dayPill);
  statusWidget.appendChild(dayTab);

  const mainBox = document.createElement('div');
  mainBox.className = 'hm-main-box';

  // Kolom Kiri: Dial Langit / Waktu (SVG vector icon — no pure emoji)
  const skyBox = document.createElement('div');
  skyBox.className = 'hm-sky-box sky-pagi';
  const skyMarker = document.createElement('span');
  skyMarker.className = 'hm-sky-marker';
  skyMarker.appendChild(createSvgIcon('sunrise', 20));
  const skyArrow = document.createElement('div');
  skyArrow.className = 'hm-sky-arrow';
  skyArrow.textContent = '▲';
  skyBox.appendChild(skyMarker);
  skyBox.appendChild(skyArrow);
  mainBox.appendChild(skyBox);

  let lastSkyIcon = 'sunrise';
  function setSkyIcon(name) {
    if (name === lastSkyIcon) return;
    lastSkyIcon = name;
    skyMarker.replaceChildren(createSvgIcon(name, 20));
  }

  // Kolom Kanan: 4 Kotak Inset (Tanggal, Jam, Kas, Tabungan)
  const infoCol = document.createElement('div');
  infoCol.className = 'hm-info-column';

  const dateBox = document.createElement('div');
  dateBox.className = 'hm-inset-box hm-date-box';
  const dateText = document.createElement('span');
  dateText.className = 'hm-date-text';
  dateText.textContent = '1 Juli Tahun 1';
  dateBox.appendChild(dateText);
  infoCol.appendChild(dateBox);

  const timeBox = document.createElement('div');
  timeBox.className = 'hm-inset-box hm-time-box';
  const timeIcon = makeIcon('assets/icons/icon_jam.png', 'Jam');
  const digitalVal = document.createElement('span');
  digitalVal.className = 'hm-time-text hud-val-clock';
  digitalVal.textContent = '08:00';
  const periodBadge = document.createElement('span');
  periodBadge.className = 'hm-period-badge';
  periodBadge.textContent = 'PAGI';
  timeBox.appendChild(timeIcon);
  timeBox.appendChild(digitalVal);
  timeBox.appendChild(periodBadge);
  infoCol.appendChild(timeBox);

  const cashBox = document.createElement('div');
  cashBox.className = 'hm-inset-box hm-cash-box';
  const cashIcon = makeIcon('assets/icons/icon_coin.png', 'Kas');
  const cashVal = document.createElement('span');
  cashVal.className = 'hm-cash-text hud-val-cash';
  cashVal.textContent = 'Rp1.000.000';
  cashBox.appendChild(cashIcon);
  cashBox.appendChild(cashVal);
  infoCol.appendChild(cashBox);

  const savingsBox = document.createElement('div');
  savingsBox.className = 'hm-inset-box hm-savings-box';
  const savingsIcon = makeIcon('assets/icons/icon_celengan.png', 'Tabungan');
  const savingsVal = document.createElement('span');
  savingsVal.className = 'hm-savings-text hud-val-savings';
  savingsVal.textContent = 'Rp0';
  savingsBox.appendChild(savingsIcon);
  savingsBox.appendChild(savingsVal);
  infoCol.appendChild(savingsBox);

  mainBox.appendChild(infoCol);
  statusWidget.appendChild(mainBox);

  // Bar Bensin
  const fuelContainer = document.createElement('div');
  fuelContainer.className = 'hm-fuel-bar-container';
  const fuelIcon = makeIcon('assets/icons/icon_bensin.png', 'Bensin');
  fuelIcon.className = 'hm-fuel-icon';
  const fuelTrack = document.createElement('div');
  fuelTrack.className = 'hm-fuel-track';
  const fuelFill = document.createElement('div');
  fuelFill.className = 'hm-fuel-fill';
  fuelFill.style.width = '100%';
  const fuelText = document.createElement('span');
  fuelText.className = 'hm-fuel-text hud-val-gas';
  fuelText.textContent = '100%';
  fuelFill.appendChild(fuelText);
  fuelTrack.appendChild(fuelFill);
  fuelContainer.appendChild(fuelIcon);
  fuelContainer.appendChild(fuelTrack);
  statusWidget.appendChild(fuelContainer);

  // Bar Energi
  const energyContainer = document.createElement('div');
  energyContainer.className = 'hm-energy-bar-container';
  const energyIcon = makeIcon('assets/icons/icon_energi.png', 'Energi');
  energyIcon.className = 'hm-energy-icon';
  const energyTrack = document.createElement('div');
  energyTrack.className = 'hm-energy-track';
  const energyFill = document.createElement('div');
  energyFill.className = 'hm-energy-fill';
  energyFill.style.width = '100%';
  const energyText = document.createElement('span');
  energyText.className = 'hm-energy-text hud-val-energy';
  energyText.textContent = '100%';
  energyFill.appendChild(energyText);
  energyTrack.appendChild(energyFill);
  energyContainer.appendChild(energyIcon);
  energyContainer.appendChild(energyTrack);
  statusWidget.appendChild(energyContainer);

  // Status Badges Row: Umur/Tahap + Active Masjid Buff (clean SVG — no emoji)
  const v7BadgesRow = document.createElement('div');
  v7BadgesRow.className = 'hm-v7-badges-row';
  const stageBadge = document.createElement('span');
  stageBadge.className = 'hm-v7-stage-badge hud-val-stage';
  stageBadge.textContent = '17 Thn · SMA';
  const weatherBadge = document.createElement('span');
  weatherBadge.className = 'hm-v7-stage-badge hud-val-weather';
  weatherBadge.textContent = 'Cerah';
  const buffBadge = document.createElement('span');
  buffBadge.className = 'hm-v7-buff-badge hud-val-buff hidden';
  const buffIcon = createSvgIcon('sparkle', 11);
  const buffText = document.createElement('span');
  buffBadge.appendChild(buffIcon);
  buffBadge.appendChild(buffText);
  v7BadgesRow.appendChild(stageBadge);
  v7BadgesRow.appendChild(weatherBadge);
  v7BadgesRow.appendChild(buffBadge);
  statusWidget.appendChild(v7BadgesRow);

  hudElement.appendChild(statusWidget);

  // ================= 2. AREA BANNER CITAMPI + MISI AKTIF (TENGAH ATAS) =================
  const centerStack = document.createElement('div');
  centerStack.className = 'hud-center-stack';

  const areaBanner = document.createElement('div');
  areaBanner.className = 'hud-area-banner';
  const areaBannerText = document.createElement('span');
  areaBannerText.className = 'hud-area-banner-text';
  areaBannerText.textContent = 'KAMPUNG HALAMAN';
  areaBanner.appendChild(areaBannerText);
  centerStack.appendChild(areaBanner);

  const missionBadge = document.createElement('button');
  missionBadge.type = 'button';
  missionBadge.className = 'hud-mission-badge';
  missionBadge.title = 'Klik untuk membuka daftar Misi di HP';
  missionBadge.style.cursor = 'pointer';
  const missionIcon = document.createElement('img');
  missionIcon.className = 'hm-icon-img';
  missionIcon.src = 'assets/icons/icon_misi.png';
  missionIcon.alt = 'Misi';
  const missionTag = document.createElement('span');
  missionTag.className = 'hud-tag tag-mission';
  missionTag.textContent = 'MISI';
  const missionTitle = document.createElement('span');
  missionTitle.className = 'hud-val-mission';
  missionTitle.textContent = '...';
  missionBadge.appendChild(missionIcon);
  missionBadge.appendChild(missionTag);
  missionBadge.appendChild(missionTitle);
  if (onOpenSmartphone) {
    missionBadge.addEventListener('click', () => onOpenSmartphone('misi'));
  }
  centerStack.appendChild(missionBadge);
  hudElement.appendChild(centerStack);

  // ================= 3. TOMBOL KANAN ATAS RINGKAS (MOTOR + SMARTPHONE HUB) =================
  const navGroup = document.createElement('div');
  navGroup.className = 'hud-group hud-nav hud-nav-compact';

  const vehicleBtn = document.createElement('button');
  vehicleBtn.type = 'button';
  vehicleBtn.className = 'lj-btn secondary btn-sm hud-btn hud-btn-vehicle';
  vehicleBtn.title = 'Naik / Turun Motor [V]';
  vehicleBtn.appendChild(createSvgIcon('scooter', 15));
  const vLabel = document.createElement('span');
  vLabel.textContent = 'Motor [V]';
  vehicleBtn.appendChild(vLabel);
  if (onToggleVehicle) {
    vehicleBtn.addEventListener('click', () => onToggleVehicle());
  }

  // Sleek Smartphone Launcher Button (Uiverse cream-pink aesthetic pill)
  const phoneBtn = document.createElement('button');
  phoneBtn.type = 'button';
  phoneBtn.className = 'hud-btn-phone';
  phoneBtn.title = 'Buka Menu Smartphone HarmoniOS [M]';
  phoneBtn.setAttribute('aria-label', 'Buka Menu Smartphone');

  const miniPhoneIcon = document.createElement('span');
  miniPhoneIcon.className = 'hud-mini-phone-shell';
  const miniPhoneCam = document.createElement('span');
  miniPhoneCam.className = 'hud-mini-phone-cam';
  const miniPhoneScr = document.createElement('span');
  miniPhoneScr.className = 'hud-mini-phone-scr';
  miniPhoneIcon.appendChild(miniPhoneCam);
  miniPhoneIcon.appendChild(miniPhoneScr);

  const phoneTextWrap = document.createElement('span');
  phoneTextWrap.className = 'hud-phone-btn-text';
  const phoneTitle = document.createElement('strong');
  phoneTitle.textContent = 'Menu HP';
  const phoneSub = document.createElement('small');
  phoneSub.textContent = 'Tekan [M]';
  phoneTextWrap.appendChild(phoneTitle);
  phoneTextWrap.appendChild(phoneSub);

  phoneBtn.appendChild(miniPhoneIcon);
  phoneBtn.appendChild(phoneTextWrap);
  const phoneNotifBadge = document.createElement('span');
  phoneNotifBadge.className = 'hud-phone-notif-badge hidden';
  phoneBtn.appendChild(phoneNotifBadge);
  if (onOpenSmartphone) {
    phoneBtn.addEventListener('click', () => onOpenSmartphone('home'));
  }

  navGroup.appendChild(vehicleBtn);
  navGroup.appendChild(phoneBtn);
  hudElement.appendChild(navGroup);

  container.appendChild(hudElement);

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  });

  const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

  // Dirty-check cache so 1-second clock ticks NEVER trigger wasteful DOM/SVG rebuilds!
  const prevHud = {
    dayKey: '', timeStr: '', period: '', skyClass: '', iconName: '', arrowPx: NaN,
    cash: NaN, savings: NaN, gas: NaN, energyPct: NaN, mission: '', stage: '', weather: '', buff: '', mounted: null,
    mapId: '', phoneAlertKey: ''
  };

  function updateAreaBanner(mapId) {
    if (!mapId || prevHud.mapId === mapId) return;
    prevHud.mapId = mapId;
    const label = MAP_LABELS[mapId] || mapId;
    areaBannerText.textContent = label.toUpperCase();
  }

  function applyClockToHUD(clock) {
    const day = clock.day || 1;
    const month = clock.month || 1;
    const year = clock.year || 1;
    const totalMin = (clock.gameMinutes !== undefined) ? (clock.gameMinutes % 1440) : (clock.timeOfDay ?? (6 * 60));

    const hours = Math.floor(totalMin / 60) % 24;
    const mins = Math.floor(totalMin % 60);
    const hh = String(hours).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');

    const dayKey = `${day}:${month}:${year}`;
    if (prevHud.dayKey !== dayKey) {
      prevHud.dayKey = dayKey;
      const dow = getDayOfWeek({ day, month, year });
      const dayName = DAYS_OF_WEEK[dow - 1] || 'Senin';
      dayPill.textContent = dayName.toUpperCase();
      dayTab.classList.toggle('weekend', dow === 6 || dow === 7);
      dateText.textContent = formatCalendarDate(day, month, year);
    }

    const timeStr = `${hh}:${mm}`;
    if (prevHud.timeStr !== timeStr) {
      prevHud.timeStr = timeStr;
      digitalVal.textContent = timeStr;
    }

    let period = 'PAGI';
    let skyClass = 'sky-pagi';
    let iconName = 'sunrise';

    if (hours >= 6 && hours < 12) {
      period = 'PAGI'; skyClass = 'sky-pagi'; iconName = 'sunrise';
    } else if (hours >= 12 && hours < 17) {
      period = 'SIANG'; skyClass = 'sky-siang'; iconName = 'sun';
    } else if (hours >= 17 && hours < 19) {
      period = 'SORE'; skyClass = 'sky-sore'; iconName = 'sunset';
    } else {
      period = 'MALAM'; skyClass = 'sky-malam'; iconName = 'moon';
    }

    if (prevHud.period !== period) {
      prevHud.period = period;
      periodBadge.textContent = period;
    }
    if (prevHud.skyClass !== skyClass) {
      prevHud.skyClass = skyClass;
      skyBox.className = `hm-sky-box ${skyClass}`;
    }
    if (prevHud.iconName !== iconName) {
      prevHud.iconName = iconName;
      setSkyIcon(iconName);
    }

    const progressFraction = Math.max(0, Math.min(1, totalMin / 1440));
    const arrowOffsetPx = Math.round((progressFraction - 0.5) * 28);
    if (prevHud.arrowPx !== arrowOffsetPx) {
      prevHud.arrowPx = arrowOffsetPx;
      skyArrow.style.transform = `translateX(${arrowOffsetPx}px)`;
    }
  }

  function updateUI(state) {
    if (!state) return;

    const cash = getCash(state.ledger);
    if (prevHud.cash !== cash) {
      prevHud.cash = cash;
      cashVal.textContent = rupiahFormatter.format(cash);
    }
    const savings = getSavings(state.ledger);
    if (prevHud.savings !== savings) {
      prevHud.savings = savings;
      savingsVal.textContent = rupiahFormatter.format(savings);
    }

    const gasPercent = Math.max(0, Math.min(100, Math.round(state.gasoline ?? 100)));
    if (prevHud.gas !== gasPercent) {
      prevHud.gas = gasPercent;
      fuelText.textContent = `${gasPercent}%`;
      fuelFill.style.width = `${gasPercent}%`;
      fuelFill.className = 'hm-fuel-fill';
      if (gasPercent < 30) fuelFill.classList.add('danger');
      else if (gasPercent < 60) fuelFill.classList.add('warning');
    }

    const energyState = state.energy || { current: 100, max: 100 };
    const energyCur = energyState.current ?? 100;
    const energyMax = energyState.max ?? 100;
    const energyPct = energyMax > 0 ? Math.max(0, Math.min(100, Math.round((energyCur / energyMax) * 100))) : 0;
    if (prevHud.energyPct !== energyPct) {
      prevHud.energyPct = energyPct;
      energyText.textContent = `${energyPct}%`;
      energyFill.style.width = `${energyPct}%`;
      if (energyPct <= 25) {
        energyFill.style.backgroundColor = '#C0654A';
        energyFill.classList.add('danger');
      } else {
        energyFill.style.backgroundColor = '#6F9262';
        energyFill.classList.remove('danger');
      }
    }

    applyClockToHUD(state.clock || {});
    if (state.currentMap) updateAreaBanner(state.currentMap);

    const activeM = state.missions?.find(m => !m.completed);
    const missionLabel = activeM ? activeM.title : 'Semua Selesai';
    if (prevHud.mission !== missionLabel) {
      prevHud.mission = missionLabel;
      missionTitle.textContent = missionLabel;
    }

    const ls = state.lifeStage || { stage: 'sma', age: 17 };
    const stageShort = ls.stage === 'post_sma'
      ? (ls.pathway === 'kuliah' ? 'Kuliah' : (ls.pathway === 'kerja' ? 'Kerja' : 'Pasca-SMA'))
      : 'SMA';
    const stageStr = `${ls.age || 17} Thn · ${stageShort}`;
    if (prevHud.stage !== stageStr) {
      prevHud.stage = stageStr;
      stageBadge.textContent = stageStr;
      stageBadge.classList.toggle('post-sma', ls.stage === 'post_sma');
    }

    const curW = getWeatherForDate(state.clock || {}, state.seed || 77);
    if (prevHud.weather !== curW.shortLabel) {
      prevHud.weather = curW.shortLabel;
      weatherBadge.textContent = curW.shortLabel;
      weatherBadge.title = curW.tip;
      weatherBadge.style.background = curW.isRainy ? '#2B5B84' : '';
    }

    const bless = state.blessing || {};
    const buffStr = bless.statBoostCharges > 0
      ? `2x Stat (${bless.statBoostCharges}/3)`
      : (bless.workBonusCharges > 0
        ? `+20% Kerja (${bless.workBonusCharges}x)`
        : (bless.pendingRezeki ? 'Rezeki di Rumah' : ''));
    if (prevHud.buff !== buffStr) {
      prevHud.buff = buffStr;
      if (buffStr) {
        buffText.textContent = buffStr;
        buffBadge.classList.remove('hidden');
      } else {
        buffBadge.classList.add('hidden');
      }
    }

    const isMounted = Boolean(state.vehicle?.mounted);
    if (prevHud.mounted !== isMounted) {
      prevHud.mounted = isMounted;
      if (isMounted) {
        vehicleBtn.classList.add('active');
        vehicleBtn.style.borderColor = '#D9A441';
        vehicleBtn.style.backgroundColor = '#2A3654';
      } else {
        vehicleBtn.classList.remove('active');
        vehicleBtn.style.borderColor = '';
        vehicleBtn.style.backgroundColor = '';
      }
    }

    // v21.0 Live Red Notification Badge on HUD Menu HP Button (dirty-checked!)
    const pBadges = computePhoneBadges(state);
    const alertKey = `${pBadges.hudAlertCount}|${pBadges.reasons[0] || ''}`;
    if (prevHud.phoneAlertKey !== alertKey) {
      prevHud.phoneAlertKey = alertKey;
      if (pBadges.hudAlertCount > 0) {
        phoneNotifBadge.textContent = pBadges.hudAlertCount > 9 ? '9+' : String(pBadges.hudAlertCount);
        phoneNotifBadge.classList.remove('hidden');
        phoneBtn.title = `Menu HP [M] · ${pBadges.hudAlertCount} Notifikasi: ${pBadges.reasons.join(' · ')}`;
      } else {
        phoneNotifBadge.classList.add('hidden');
        phoneBtn.title = 'Buka Menu Smartphone HarmoniOS [M]';
      }
    }
  }

  const unsubs = [];
  if (store) {
    updateUI(store.getState());
    unsubs.push(store.subscribe(updateUI));
  }

  unsubs.push(subscribe(DOMAIN_EVENTS.FUEL_CHANGED, (payload) => {
    const gasPercent = Math.max(0, Math.min(100, Math.round(payload.gasoline ?? 100)));
    fuelText.textContent = `${gasPercent}%`;
    fuelFill.style.width = `${gasPercent}%`;
    fuelFill.className = 'hm-fuel-fill';
    if (gasPercent < 30) fuelFill.classList.add('danger');
    else if (gasPercent < 60) fuelFill.classList.add('warning');
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.ENERGY_CHANGED, (payload) => {
    const storeMax = store?.getState?.()?.energy?.max ?? 100;
    const current = typeof payload === 'number' ? payload : (payload?.current ?? 100);
    const max = (typeof payload === 'object' && payload?.max !== undefined) ? payload.max : storeMax;
    const energyPct = max > 0 ? Math.max(0, Math.min(100, Math.round((current / max) * 100))) : 0;
    energyText.textContent = `${energyPct}%`;
    energyFill.style.width = `${energyPct}%`;
    if (energyPct <= 25) {
      energyFill.style.backgroundColor = '#C0654A';
      energyFill.classList.add('danger');
    } else {
      energyFill.style.backgroundColor = '#6F9262';
      energyFill.classList.remove('danger');
    }
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.CASH_CHANGED, (payload) => {
    const c = typeof payload === 'number' ? payload : payload?.cash;
    if (c !== undefined) cashVal.textContent = rupiahFormatter.format(c);
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.SAVINGS_CHANGED, (payload) => {
    const s = typeof payload === 'number' ? payload : payload?.savings;
    if (s !== undefined) savingsVal.textContent = rupiahFormatter.format(s);
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.MISSION_CHANGED, (payload) => {
    const missions = payload.missions || [];
    const activeM = missions.find(m => !m.completed);
    missionTitle.textContent = activeM ? activeM.title : 'Semua Selesai';
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.TIME_CHANGED, (payload) => {
    applyClockToHUD(payload.clock || payload || {});
  }));

  unsubs.push(subscribe(DOMAIN_EVENTS.MAP_CHANGED, (payload) => {
    if (payload?.mapId) updateAreaBanner(payload.mapId);
  }));

  hudElement.destroy = () => {
    for (const u of unsubs) {
      if (typeof u === 'function') {
        try { u(); } catch (_) {}
      }
    }
    unsubs.length = 0;
    hudElement.remove();
  };

  return hudElement;
}

/**
 * petaApp.js — Harmoni Maps Real Full Zoomable Landscape Map App (Extracted v21.0).
 * Displays clean pre-rendered real maps of all 3 exterior districts
 * (Kampung Halaman, Pusat Kota, Universitas Barox — buildings & decor only, zero NPCs/animals)
 * with 1.0x–3.5x zoom (buttons, wheel, 2-finger pinch), drag pan, live player pin & Ojek shortcut.
 */

import { WORLD_AREAS, resolveAreaForMap } from '../../domain/worldAtlas.js';
import { isLocationOpen } from '../../domain/clock.js';
import { canOrderOjek, pickOjekDriver, OJEK_FLAT_FARE } from '../../domain/ojekOnline.js';
import { audioManager } from '../../game/audioManager.js';
import { createSvgIcon } from '../icons.js';

export const WORLD_MAP_IMAGES = {
  town_hub: 'assets/maps/worldmap_town_hub.webp',
  kota_pusat: 'assets/maps/worldmap_kota_pusat.webp',
  distrik_kampus: 'assets/maps/worldmap_distrik_kampus.webp'
};

export function renderPetaApp({ bodyEl, store, options = {}, rp }) {
  const state = store?.getState?.() || {};
  const currentMapId = state.currentMap || 'home';
  const playerArea = resolveAreaForMap(currentMapId);
  const clock = state.clock || { day: 1, timeOfDay: 480 };
  const isPostSma = state.lifeStage?.stage === 'post_sma';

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

    // 1. Compact Landscape Top Control Bar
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

    // 2. Full-Bleed Real Map Interactive Viewport
    const viewport = document.createElement('div');
    viewport.className = 'ph-realmap-viewport';

    const stage = document.createElement('div');
    stage.className = 'ph-realmap-stage';
    stage.style.aspectRatio = `${area.widthTiles} / ${area.heightTiles}`;

    const mapImg = document.createElement('img');
    mapImg.className = 'ph-realmap-img';
    mapImg.src = WORLD_MAP_IMAGES[selectedAreaId] || WORLD_MAP_IMAGES.town_hub;
    mapImg.alt = `Peta Asli ${area.name}`;
    mapImg.draggable = false;
    stage.appendChild(mapImg);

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

    viewport.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      setZoom(zoom + (ev.deltaY < 0 ? 0.35 : -0.35));
    }, { passive: false });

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

/**
 * mobile-bridge.js — Native Android Landscape Bridge & Tactile Controls for Life Journey.
 *
 * Responsibilities:
 *  1. Proportional 960x540 DOM UI scaling matching Phaser's native Scale.FIT viewport.
 *  2. Multi-touch Virtual Analog Joystick -> window.__LJ_MOBILE_INPUT__ (smooth 360-deg movement).
 *  3. Context-Aware Primary Action Button ([Bicara] / [Masuk] / [Belajar] / [Doa] / [Aksi]),
 *     plus quick Motor & HarmoniOS Smartphone thumb buttons.
 *  4. Native Capacitor App integration: Android Hardware Back button cascade,
 *     auto-save on pause, BGM pause/resume on backgrounding, fullscreen status bar hide.
 */

(function initLifeJourneyMobile() {
  if (window.__LJ_MOBILE_INIT__) return;
  window.__LJ_MOBILE_INIT__ = true;

  // Shared live analog vector consumed by PlayerController._handleInput()
  window.__LJ_MOBILE_INPUT__ = { active: false, dx: 0, dy: 0 };

  document.body.classList.add('lj-mobile-active');

  // ── 1. Edge-to-Edge Dynamic Ultrawide Fullscreen Scaling (Citampi-style 100% fill!) ──
  function updateUiScale() {
    const vw = window.innerWidth || 960;
    const vh = window.innerHeight || 540;
    // DOM UI stays locked to crisp 540h scale while Phaser framebuffer renders at 720h
    // so exact integer 2.0x camera zoom eliminates ALL fractional-pixel map vibration!
    const uiScale = vh / 540;
    const uiW = Math.max(720, Math.min(1440, Math.round(vw / Math.max(0.1, uiScale))));
    const phaserW = Math.max(960, Math.min(1920, Math.round(uiW * (720 / 540))));
    document.documentElement.style.setProperty('--lj-ui-scale', String(uiScale));
    document.documentElement.style.setProperty('--lj-ui-w', `${uiW}px`);
    if (typeof window.__LJ_RESIZE_VIEWPORT__ === 'function') {
      window.__LJ_RESIZE_VIEWPORT__(phaserW, 720);
    } else if (window.__GAME__?.scale?.resize) {
      try {
        window.__GAME__.scale.resize(phaserW, 720);
        window.__GAME__.scale.refresh();
      } catch (_) {}
    }
  }
  updateUiScale();
  window.addEventListener('resize', updateUiScale);
  window.addEventListener('orientationchange', () => setTimeout(updateUiScale, 150));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', updateUiScale);
  }
  // Re-sync after Android finishes hiding status/navigation bars during immersive boot
  setTimeout(updateUiScale, 250);
  setTimeout(updateUiScale, 750);

  // ── 2. Build Clean SVG Icons & Mobile Controls DOM ──
  function makeSvg(pathD, size = 22) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.1');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', pathD);
    svg.appendChild(p);
    return svg;
  }

  const ICONS = {
    action: 'M12 3v3m0 12v3M3 12h3m12 0h3M8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0',
    talk:   'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
    door:   'M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5M9 12h9m-3-3 3 3-3 3M4 4h6v16H4z',
    motor:  'M5 17a3 3 0 1 0 6 0 3 3 0 0 0-6 0m8 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0M8 14l2-5h4l2 5M14 9l1-3h3',
    phone:  'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 16h.01',
  };

  const layer = document.createElement('div');
  layer.id = 'mobile-controls-layer';

  // Left Thumb Virtual Joystick
  const joyZone = document.createElement('div');
  joyZone.className = 'lj-joy-zone';
  const joyBase = document.createElement('div');
  joyBase.className = 'lj-joy-base';
  for (const dir of ['up', 'down', 'left', 'right']) {
    const arr = document.createElement('span');
    arr.className = `lj-joy-arrow ${dir}`;
    joyBase.appendChild(arr);
  }
  const joyKnob = document.createElement('div');
  joyKnob.className = 'lj-joy-knob';
  joyBase.appendChild(joyKnob);
  joyZone.appendChild(joyBase);

  // Right Thumb Action Cluster
  const cluster = document.createElement('div');
  cluster.className = 'lj-action-cluster';

  const btnAction = document.createElement('button');
  btnAction.type = 'button';
  btnAction.id = 'lj-btn-action';
  btnAction.className = 'lj-touch-btn';
  const actionIconWrap = document.createElement('span');
  actionIconWrap.appendChild(makeSvg(ICONS.action, 24));
  const actionLabel = document.createElement('span');
  actionLabel.className = 'lj-btn-label';
  actionLabel.textContent = 'Aksi';
  btnAction.append(actionIconWrap, actionLabel);

  const btnMotor = document.createElement('button');
  btnMotor.type = 'button';
  btnMotor.id = 'lj-btn-motor';
  btnMotor.className = 'lj-touch-btn';
  btnMotor.append(makeSvg(ICONS.motor, 18), Object.assign(document.createElement('span'), { textContent: 'Motor' }));

  const btnPhone = document.createElement('button');
  btnPhone.type = 'button';
  btnPhone.id = 'lj-btn-phone';
  btnPhone.className = 'lj-touch-btn';
  btnPhone.append(makeSvg(ICONS.phone, 18), Object.assign(document.createElement('span'), { textContent: 'HP' }));

  cluster.append(btnAction, btnMotor, btnPhone);
  layer.append(joyZone, cluster);
  document.body.appendChild(layer);

  // Portrait fallback banner (only visible if tested in portrait browser)
  const rotateNotice = document.createElement('div');
  rotateNotice.id = 'lj-rotate-notice';
  rotateNotice.append(
    makeSvg('M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zm5 5h6', 44),
    Object.assign(document.createElement('strong'), { textContent: 'Mode Lanskap Diperlukan' }),
    Object.assign(document.createElement('span'), { textContent: 'Putar perangkat Anda ke posisi mendatar (lanskap) untuk bermain Life Journey.' })
  );
  document.body.appendChild(rotateNotice);

  // ── 3. Multi-Touch Analog Joystick Logic ──
  let activeJoyPointer = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const MAX_RADIUS = 38;
  const DEADZONE = 0.14;

  function resetJoystick() {
    activeJoyPointer = null;
    joyZone.classList.remove('active');
    joyKnob.style.transform = 'translate3d(0px, 0px, 0)';
    window.__LJ_MOBILE_INPUT__.active = false;
    window.__LJ_MOBILE_INPUT__.dx = 0;
    window.__LJ_MOBILE_INPUT__.dy = 0;
  }

  function updateJoystickFromPoint(clientX, clientY) {
    const rawX = clientX - joyCenterX;
    const rawY = clientY - joyCenterY;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(rawY, rawX);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    joyKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;

    const norm = clamped / MAX_RADIUS;
    if (norm < DEADZONE) {
      window.__LJ_MOBILE_INPUT__.active = false;
      window.__LJ_MOBILE_INPUT__.dx = 0;
      window.__LJ_MOBILE_INPUT__.dy = 0;
    } else {
      const mag = Math.min(1, (norm - DEADZONE) / (1 - DEADZONE));
      window.__LJ_MOBILE_INPUT__.active = true;
      window.__LJ_MOBILE_INPUT__.dx = Math.cos(angle) * mag;
      window.__LJ_MOBILE_INPUT__.dy = Math.sin(angle) * mag;
    }
  }

  joyZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (activeJoyPointer !== null) return;
    activeJoyPointer = e.pointerId;
    try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
    const rect = joyBase.getBoundingClientRect();
    joyCenterX = rect.left + rect.width / 2;
    joyCenterY = rect.top + rect.height / 2;
    joyZone.classList.add('active');
    updateJoystickFromPoint(e.clientX, e.clientY);
  }, { passive: false });

  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeJoyPointer) return;
    e.preventDefault();
    e.stopPropagation();
    updateJoystickFromPoint(e.clientX, e.clientY);
  }, { passive: false });

  const endJoy = (e) => {
    if (e.pointerId !== activeJoyPointer) return;
    e.preventDefault();
    e.stopPropagation();
    resetJoystick();
  };
  joyZone.addEventListener('pointerup', endJoy, { passive: false });
  joyZone.addEventListener('pointercancel', endJoy, { passive: false });

  // ── 4. Helper to inspect active Phaser World scene & blocking overlays ──
  function getWorldScene() {
    const g = window.__GAME__;
    if (!g?.scene?.isActive?.('World')) return null;
    return g.scene.getScene('World') || null;
  }

  function isBackpackVisible() {
    const bp = document.querySelector('.backpack-modal-overlay');
    if (!bp) return false;
    return bp.style.display !== 'none' && getComputedStyle(bp).display !== 'none';
  }

  function isAnyBlockingOverlayOpen() {
    return Boolean(
      document.querySelector('.lj-story-overlay') ||
      document.querySelector('.lj-phone-backdrop') ||
      document.querySelector('.lj-phone-overlay') ||
      document.querySelector('.dialogue-overlay.visible') ||
      document.querySelector('.lj-modal-backdrop') ||
      document.querySelector('.timeskip-overlay:not(.hidden)') ||
      document.querySelector('.exhaustion-blackout-overlay') ||
      document.querySelector('.item-action-popup') ||
      isBackpackVisible() ||
      document.getElementById('lj-exit-dialog')
    );
  }

  function getContextAction(world) {
    if (!world) return null;
    if (world._player?.isSitting) {
      return { type: 'stand_up', label: 'Berdiri', icon: 'action' };
    }
    // 1. Nearby interactive NPC in range
    const nearNpc = world._npcManager?.npcs?.find((n) => !n.decorative && n.inRange);
    if (nearNpc) {
      return { type: 'npc', npc: nearNpc, label: nearNpc.commuteState ? 'Sapa' : 'Bicara', icon: 'talk' };
    }
    // 2. Best interactable candidate tracked by World._checkInteractables()
    const cand = world._currentCandidateMeta;
    if (cand && cand.target) {
      if (cand.entityType === 'npc') {
        return { type: 'npc_meta', target: cand.target, label: 'Bicara', icon: 'talk' };
      }
      const t = cand.target;
      let label = 'Aksi';
      let icon = 'action';
      if (t.type === 'bench') {
        label = 'Duduk';
        icon = 'action';
      } else if (t.type === 'door' || t.type === 'exit') {
        label = t.type === 'exit' ? 'Keluar' : 'Masuk';
        icon = 'door';
      } else if (t.type === 'bus_stop') {
        label = 'Naik Bus';
        icon = 'door';
      } else if (t.action === 'sleep' || t.activityId === 'tidur' || t.activityId === 'tidur_malam') {
        label = 'Tidur';
      } else if (t.action === 'masjid' || t.type === 'masjid_activity') {
        label = 'Ibadah';
      } else if (typeof cand.prompt === 'string') {
        const clean = cand.prompt.replace(/^(Tekan\s*)?(\[E\]|E\s*[·:-])\s*/i, '').trim();
        label = clean.split(/[\s(]/)[0] || 'Aksi';
      }
      return { type: 'interactable', target: t, label: label.slice(0, 10), icon };
    }
    return null;
  }

  // ── 5. Action / Motor / Phone Button Triggers ──
  function stopBubble(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  btnAction.addEventListener('pointerdown', (e) => {
    stopBubble(e);
    btnAction.classList.add('pressed');
    const world = getWorldScene();
    if (!world || isAnyBlockingOverlayOpen()) return;
    const ctx = getContextAction(world);
    if (!ctx) return;

    const uiContainer = document.getElementById('ui-container') || document.body;
    if (ctx.type === 'stand_up') {
      world._player.standUp(world._mapManager?.getColliderRects?.());
    } else if (ctx.type === 'npc') {
      world._npcManager.openDialog(ctx.npc, uiContainer);
    } else if (ctx.type === 'npc_meta') {
      const match = world._npcManager?.npcs?.find((n) => n.def?.id === ctx.target?.id);
      if (match) world._npcManager.openDialog(match, uiContainer);
      else if (ctx.target?.dialogId && window.__LJ__?.startDialogue) {
        window.__LJ__.startDialogue(ctx.target.dialogId, ctx.target.id);
      }
    } else if (ctx.type === 'interactable') {
      world._openInteraction(ctx.target);
    }
  }, { passive: false });
  btnAction.addEventListener('pointerup', (e) => { stopBubble(e); btnAction.classList.remove('pressed'); }, { passive: false });
  btnAction.addEventListener('pointercancel', () => btnAction.classList.remove('pressed'));

  btnMotor.addEventListener('pointerdown', (e) => {
    stopBubble(e);
    btnMotor.classList.add('pressed');
    const world = getWorldScene();
    if (world && !isAnyBlockingOverlayOpen() && typeof world._toggleVehicle === 'function') {
      world._toggleVehicle();
    }
  }, { passive: false });
  btnMotor.addEventListener('pointerup', (e) => { stopBubble(e); btnMotor.classList.remove('pressed'); }, { passive: false });
  btnMotor.addEventListener('pointercancel', () => btnMotor.classList.remove('pressed'));

  btnPhone.addEventListener('pointerdown', (e) => {
    stopBubble(e);
    btnPhone.classList.add('pressed');
    const world = getWorldScene();
    if (world && !isAnyBlockingOverlayOpen() && typeof world._openSmartphone === 'function') {
      world._openSmartphone('home');
    }
  }, { passive: false });
  btnPhone.addEventListener('pointerup', (e) => { stopBubble(e); btnPhone.classList.remove('pressed'); }, { passive: false });
  btnPhone.addEventListener('pointercancel', () => btnPhone.classList.remove('pressed'));

  // ── 6. Live Context Poll (Visibility, Dynamic Action Label, Mounted State) ──
  let lastIconKey = 'action';
  setInterval(() => {
    const world = getWorldScene();
    const shouldShow = Boolean(world && !isAnyBlockingOverlayOpen());
    if (shouldShow) {
      layer.classList.add('visible');
    } else {
      layer.classList.remove('visible');
      if (activeJoyPointer !== null || window.__LJ_MOBILE_INPUT__.active) {
        resetJoystick();
      }
      return;
    }

    const ctx = getContextAction(world);
    if (ctx) {
      btnAction.classList.add('ready');
      actionLabel.textContent = ctx.label;
      if (lastIconKey !== ctx.icon) {
        lastIconKey = ctx.icon;
        actionIconWrap.replaceChildren(makeSvg(ICONS[ctx.icon] || ICONS.action, 24));
      }
    } else {
      btnAction.classList.remove('ready');
      actionLabel.textContent = 'Aksi';
      if (lastIconKey !== 'action') {
        lastIconKey = 'action';
        actionIconWrap.replaceChildren(makeSvg(ICONS.action, 24));
      }
    }

    if (world._player?.isMounted) {
      btnMotor.classList.add('mounted');
    } else {
      btnMotor.classList.remove('mounted');
    }
  }, 150);

  // ── 7. Android Hardware Back Button & App Lifecycle via Capacitor Bridge ──
  function showExitConfirm(onConfirm) {
    if (document.getElementById('lj-exit-dialog')) return;
    const dlg = document.createElement('div');
    dlg.id = 'lj-exit-dialog';
    const card = document.createElement('div');
    card.className = 'lj-exit-card';

    const title = document.createElement('h3');
    title.textContent = 'Keluar dari Life Journey?';
    const msg = document.createElement('p');
    msg.textContent = 'Progres permainan kamu akan disimpan otomatis sebelum keluar.';

    const actions = document.createElement('div');
    actions.className = 'lj-exit-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'lj-exit-btn cancel';
    cancelBtn.textContent = 'Lanjut Main';
    cancelBtn.addEventListener('click', () => dlg.remove());

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'lj-exit-btn confirm';
    okBtn.textContent = 'Simpan & Keluar';
    okBtn.addEventListener('click', () => {
      dlg.remove();
      onConfirm();
    });

    actions.append(cancelBtn, okBtn);
    card.append(title, msg, actions);
    dlg.appendChild(card);
    document.body.appendChild(dlg);
  }

  function handleAndroidBack() {
    // 1. Close exit dialog if open
    const exitDlg = document.getElementById('lj-exit-dialog');
    if (exitDlg) { exitDlg.remove(); return; }

    // 1b. Close floating item action popup or Backpack modal if open
    const itemPopup = document.querySelector('.item-action-popup');
    if (itemPopup) { itemPopup.remove(); return; }
    if (isBackpackVisible()) {
      const bpClose = document.querySelector('.backpack-close-btn');
      if (bpClose) { bpClose.click(); return; }
    }

    // 2. Navigate back inside HarmoniOS Smartphone or close it
    const phoneBack = document.querySelector('.lj-phone-back-btn');
    if (phoneBack && phoneBack.offsetParent !== null) { phoneBack.click(); return; }
    const phoneClose = document.querySelector('.lj-phone-side-btn.top') || document.querySelector('.lj-phone-close');
    if ((document.querySelector('.lj-phone-backdrop') || document.querySelector('.lj-phone-overlay')) && phoneClose) {
      phoneClose.click();
      return;
    }

    // 3. Close any open modal backdrop
    const modalClose = document.querySelector('.lj-modal-backdrop .lj-modal-close, .lj-modal-backdrop [data-close], .lj-modal-backdrop .btn-close');
    if (modalClose) { modalClose.click(); return; }
    const modalBackdrop = document.querySelector('.lj-modal-backdrop');
    if (modalBackdrop) { modalBackdrop.click(); return; }

    // 4. Close Dialogue Box
    if (document.querySelector('.dialogue-overlay.visible') && window.__LJ__?.closeDialogue) {
      window.__LJ__.closeDialogue();
      return;
    }

    // 5. During Story Cutscene: don't accidentally quit
    if (document.querySelector('.lj-story-overlay')) {
      return;
    }

    // 6. Save & exit confirmation
    showExitConfirm(() => {
      try {
        const w = getWorldScene();
        if (w?._flushPendingSave) w._flushPendingSave();
      } catch (_) {}
      const capApp = window.Capacitor?.Plugins?.App;
      if (capApp?.exitApp) {
        capApp.exitApp();
      }
    });
  }

  // Hook Capacitor Native Plugins when running inside Android APK
  function bindCapacitorNative() {
    const cap = window.Capacitor;
    if (!cap?.Plugins) return;

    const { App, StatusBar } = cap.Plugins;
    if (StatusBar?.hide) {
      try { StatusBar.hide(); } catch (_) {}
    }
    if (App?.addListener) {
      App.addListener('backButton', () => handleAndroidBack());
      App.addListener('appStateChange', async ({ isActive }) => {
        try {
          if (!isActive) {
            const w = getWorldScene();
            if (w?._flushPendingSave) w._flushPendingSave();
          }
          const { audioManager } = await import('/src/game/audioManager.js');
          if (!isActive) {
            if (audioManager._currentAudio && !audioManager._currentAudio.paused) {
              audioManager._currentAudio.pause();
              window.__LJ_BGM_WAS_PLAYING__ = true;
            }
            if (audioManager._sfxCtx && audioManager._sfxCtx.state === 'running') {
              audioManager._sfxCtx.suspend().catch(() => {});
            }
          } else {
            if (window.__LJ_BGM_WAS_PLAYING__) {
              window.__LJ_BGM_WAS_PLAYING__ = false;
              audioManager._currentAudio?.play?.().catch(() => {});
            }
            if (audioManager._sfxCtx && audioManager._sfxCtx.state === 'suspended') {
              audioManager._sfxCtx.resume().catch(() => {});
            }
          }
        } catch (_) {}
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindCapacitorNative);
  } else {
    bindCapacitorNative();
  }
})();

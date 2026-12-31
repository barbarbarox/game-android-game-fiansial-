/**
 * teleponApp.js — HarmoniOS Telepon App Module (Extracted v21.0).
 * Allows calling unlocked canonical NPCs to ask their live real-time location,
 * with personalized Indonesian dialogue & 22:00–04:59 sleeping guard.
 */

import { NPC_REGISTRY } from '../../domain/affinity.js';
import { buildPhoneCallDialogue, canCallNpc, isPhoneSleepHour } from '../../domain/phoneCallDialogues.js';
import { showQuickDialogue, showPlayerMonologue } from '../dialogueBox.js';
import { audioManager } from '../../game/audioManager.js';
import { createSvgIcon } from '../icons.js';

export function renderTeleponApp({
  bodyEl,
  store,
  navigateTo,
  closeSmartphoneMenu,
  setRingTimer,
  clearRingTimer
}) {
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

  Object.values(NPC_REGISTRY).forEach(meta => {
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
      clearRingTimer();
      navigateTo('telepon', true);
    });

    stage.append(ringWrap, title, status, cancelBtn);
    bodyEl.appendChild(stage);

    setRingTimer(setTimeout(() => {
      clearRingTimer();
      const latestState = store?.getState?.() || state;
      const callPayload = buildPhoneCallDialogue(meta.id, latestState, {
        currentMapId: latestState.currentMap || 'home'
      });

      if (!callPayload.answered) {
        status.textContent = 'Tidak diangkat...';
        setRingTimer(setTimeout(() => {
          clearRingTimer();
          closeSmartphoneMenu();
          showPlayerMonologue([callPayload.lines[0].text], { expression: 'thinking' });
        }, 420));
      } else {
        status.textContent = 'Tersambung!';
        setRingTimer(setTimeout(() => {
          clearRingTimer();
          closeSmartphoneMenu();
          showQuickDialogue(callPayload);
        }, 260));
      }
    }, 950));
  }
}

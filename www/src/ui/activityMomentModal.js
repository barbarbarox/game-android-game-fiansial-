/**
 * activityMomentModal.js — Interactive Activity Micro-Moment Modal (Life Journey v14.0).
 * Warm Citampi wood-cream overlay that turns repetitive time-skips into quick,
 * human 2-choice micro-vignettes. Anti-XSS: textContent only, zero innerHTML.
 */

import { audioManager } from '../game/audioManager.js';
import { getCash } from '../domain/ledger.js';

let activeMomentBackdrop = null;

export function closeActivityMomentModal() {
  if (activeMomentBackdrop) {
    activeMomentBackdrop.remove();
    activeMomentBackdrop = null;
  }
}

export function isActivityMomentOpen() {
  return Boolean(activeMomentBackdrop && activeMomentBackdrop.isConnected);
}

/**
 * Display a 2-choice interactive activity micro-moment.
 * @param {HTMLElement} container
 * @param {object} moment
 * @param {object} state
 * @param {(choice: object) => { summary?: string }} onResolve
 */
export function showActivityMomentModal(container, moment, state, onResolve) {
  if (!moment) return null;
  closeActivityMomentModal();

  const cash = getCash(state?.ledger);

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-moment-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', moment.title || 'Momen Aktivitas');
  activeMomentBackdrop = backdrop;

  const panel = document.createElement('div');
  panel.className = 'lj-panel lj-moment-panel';
  panel.style.cssText = 'width:min(460px,92vw);max-height:88vh;overflow-y:auto;background:linear-gradient(180deg,#FFFDF6 0%,#F7ECDA 100%);border:3px solid #7A4B26;border-radius:16px;padding:0;color:#3D2616;box-shadow:0 6px 0 #4D2D15,0 16px 38px rgba(0,0,0,0.45);';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 15px;background:linear-gradient(180deg,#F5DFB6 0%,#EAC98E 100%);border-bottom:2px solid #B58752;border-radius:13px 13px 0 0;';
  const titleEl = document.createElement('strong');
  titleEl.style.cssText = 'font-size:14px;color:#4D2D15;';
  titleEl.textContent = moment.title || 'Momen Singkat';
  const tagEl = document.createElement('span');
  tagEl.style.cssText = 'font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:#FFF7E4;color:#7A4B26;border:1px solid #C89F62;';
  tagEl.textContent = 'Momen Aktivitas';
  header.append(titleEl, tagEl);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px;';

  const promptEl = document.createElement('p');
  promptEl.style.cssText = 'margin:0;font-size:13px;line-height:1.55;color:#3D2616;';
  promptEl.textContent = moment.prompt || '';
  body.appendChild(promptEl);

  const choicesWrap = document.createElement('div');
  choicesWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

  const reactionBox = document.createElement('div');
  reactionBox.style.cssText = 'display:none;flex-direction:column;gap:8px;padding:11px 13px;border-radius:12px;background:#FFFFFF;border:2px solid #D5BC94;';
  const reactionText = document.createElement('p');
  reactionText.style.cssText = 'margin:0;font-size:12.5px;line-height:1.5;color:#3D2616;';
  const summaryPill = document.createElement('div');
  summaryPill.style.cssText = 'font-size:11px;font-weight:800;color:#2E7D32;';
  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.className = 'btn btn-primary';
  okBtn.style.cssText = 'width:100%;padding:9px;font-size:12.5px;font-weight:800;margin-top:4px;';
  okBtn.textContent = 'Lanjutkan';
  okBtn.addEventListener('click', () => {
    audioManager.playSfx('ui_click');
    closeActivityMomentModal();
  });
  reactionBox.append(reactionText, summaryPill, okBtn);

  (moment.choices || []).forEach(choice => {
    const cost = choice.cashDelta && choice.cashDelta < 0 ? Math.abs(choice.cashDelta) : 0;
    const cantAfford = cost > 0 && cash < cost;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = cantAfford;
    btn.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;text-align:left;padding:10px 12px;border-radius:11px;border:2px solid ${cantAfford ? '#D1C4B0' : '#B58752'};background:${cantAfford ? '#EFE8DC' : '#FFFFFF'};color:${cantAfford ? '#8C7A65' : '#3D2616'};cursor:${cantAfford ? 'not-allowed' : 'pointer'};font-size:12.5px;font-weight:700;`;

    const lbl = document.createElement('span');
    lbl.textContent = choice.label;
    btn.appendChild(lbl);

    if (choice.badge || cantAfford) {
      const bdg = document.createElement('span');
      bdg.style.cssText = 'flex-shrink:0;font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:#F5E6C8;color:#6E4417;border:1px solid #CFA86A;';
      bdg.textContent = cantAfford ? 'Kas kurang' : choice.badge;
      btn.appendChild(bdg);
    }

    if (!cantAfford) {
      btn.addEventListener('click', () => {
        audioManager.playSfx('ui_click');
        const res = typeof onResolve === 'function' ? (onResolve(choice) || {}) : {};
        choicesWrap.style.display = 'none';
        reactionText.textContent = choice.reaction || 'Momen yang berkesan.';
        summaryPill.textContent = res.summary || '';
        summaryPill.style.display = res.summary ? 'block' : 'none';
        reactionBox.style.display = 'flex';
      });
    }

    choicesWrap.appendChild(btn);
  });

  body.append(choicesWrap, reactionBox);
  panel.appendChild(body);
  backdrop.appendChild(panel);
  (container || document.body).appendChild(backdrop);

  return backdrop;
}

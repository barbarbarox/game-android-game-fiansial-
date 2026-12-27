/**
 * decisionDialog.js — Clean Citampi x Stardew Financial Dilemma Event Modal (Life Journey v9.5).
 * Displays random real-life financial dilemmas (E01–E11), live Cash/Savings context,
 * disables unaffordable options cleanly, and shows educational feedback after deciding!
 * Anti-XSS: textContent only, zero innerHTML.
 */

import { getCash, getSavings } from '../domain/ledger.js';
import { createSvgIcon } from './icons.js';
import { audioManager } from '../game/audioManager.js';

let activeDecisionBackdrop = null;

export function isDecisionModalOpen() {
  return activeDecisionBackdrop !== null;
}

export function closeDecisionModal() {
  if (activeDecisionBackdrop) {
    activeDecisionBackdrop.remove();
    activeDecisionBackdrop = null;
  }
}

const rp = (n) => `Rp${Math.round(Math.abs(n || 0)).toLocaleString('id-ID')}`;

/**
 * Inspect choice effects to calculate cash/savings requirements and human-readable badges.
 */
function analyzeChoice(choice, cash, savings) {
  const effects = Array.isArray(choice.effects) ? choice.effects : [];
  let cashCost = 0;
  let savingsWithdraw = 0;
  let incomeGain = 0;
  let depositAmt = 0;

  for (const eff of effects) {
    if (!eff) continue;
    if (eff.type === 'ledger' && eff.amount < 0) cashCost += Math.abs(eff.amount);
    else if (eff.type === 'loan_out' && eff.amount > 0) cashCost += eff.amount;
    else if (eff.type === 'savings_withdraw' && eff.amount > 0) savingsWithdraw += eff.amount;
    else if (eff.type === 'income' && eff.amount > 0) incomeGain += eff.amount;
    else if (eff.type === 'savings_deposit' && eff.amount > 0) depositAmt += eff.amount;
  }

  // Account for income or savings withdrawal funding an expense within the same choice
  const effectiveCashAfter = cash + incomeGain + savingsWithdraw - cashCost;
  const disabled = (savingsWithdraw > savings) || (effectiveCashAfter < 0);
  let disabledReason = '';
  if (savingsWithdraw > savings) {
    disabledReason = `Tabungan kurang (butuh ${rp(savingsWithdraw)})`;
  } else if (effectiveCashAfter < 0) {
    disabledReason = `Kas kurang (butuh ${rp(cashCost)})`;
  }

  let badgeText = 'Gratis';
  let badgeTone = 'free';
  if (incomeGain > 0 && depositAmt > 0) {
    badgeText = `+${rp(incomeGain)} · Tabung ${rp(depositAmt)}`;
    badgeTone = 'gain';
  } else if (incomeGain > 0) {
    badgeText = `+${rp(incomeGain)}`;
    badgeTone = 'gain';
  } else if (savingsWithdraw > 0) {
    badgeText = `Tarik Tabungan ${rp(savingsWithdraw)}`;
    badgeTone = 'warn';
  } else if (cashCost > 0) {
    badgeText = `-${rp(cashCost)}`;
    badgeTone = 'cost';
  }

  return { disabled, disabledReason, badgeText, badgeTone };
}

/**
 * Open the Financial Dilemma Decision Modal.
 * @param {HTMLElement} container
 * @param {object} eventData - entry from events.phase1.json
 * @param {object} state - current game state (for cash/savings readout)
 * @param {function} onResolveChoice - (choice) => { statSummary?: string }
 */
export function createDecisionModal(container, eventData, state, onResolveChoice) {
  closeDecisionModal();

  const cash = getCash(state?.ledger);
  const savings = getSavings(state?.ledger);

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-decision-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Dilema Finansial');
  activeDecisionBackdrop = backdrop;

  const card = document.createElement('div');
  card.className = 'lj-panel lj-decision-card';
  card.style.cssText = 'width:min(490px,92vw);max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,#FFFDF6 0%,#F7ECDA 100%);border:3px solid #7A4B26;border-radius:16px;padding:0;color:#3D2616;box-shadow:0 6px 0 #4D2D15,0 16px 40px rgba(0,0,0,0.45);';

  // Header
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;background:linear-gradient(180deg,#F5DFB6 0%,#EAC98E 100%);border-bottom:2px solid #B58752;border-radius:13px 13px 0 0;';

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'display:flex;align-items:center;gap:8px;';
  const badgeIcon = document.createElement('span');
  badgeIcon.style.cssText = 'width:28px;height:28px;border-radius:8px;background:#45AB4D;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #236429;';
  badgeIcon.appendChild(createSvgIcon('sparkle', 16));
  const titleEl = document.createElement('strong');
  titleEl.style.cssText = 'font-size:15px;color:#4D2D15;';
  titleEl.textContent = 'Momen Keputusan Finansial';
  titleWrap.append(badgeIcon, titleEl);

  const tagPill = document.createElement('span');
  tagPill.style.cssText = 'font-size:10.5px;font-weight:800;padding:3px 9px;border-radius:999px;background:#FFFBF0;border:1.5px solid #B38B61;color:#6E4220;';
  tagPill.textContent = eventData.learningTag ? `Topik: ${eventData.learningTag}` : 'Literasi Finansial';
  header.append(titleWrap, tagPill);
  card.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px;';

  // Live Balance Bar
  const balBar = document.createElement('div');
  balBar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
  [
    ['Kas Saat Ini', rp(cash), '#ECFBF0', '#3E9D47', '#1E5B24'],
    ['Tabungan Celengan', rp(savings), '#EFF6FF', '#3B82F6', '#1D4ED8']
  ].forEach(([lbl, val, bg, bdr, col]) => {
    const pill = document.createElement('div');
    pill.style.cssText = `flex:1;min-width:140px;padding:6px 10px;border-radius:10px;background:${bg};border:1.5px solid ${bdr};display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:${col};`;
    pill.append(
      Object.assign(document.createElement('span'), { textContent: lbl }),
      Object.assign(document.createElement('strong'), { textContent: val })
    );
    balBar.appendChild(pill);
  });
  body.appendChild(balBar);

  // Story Prompt Box
  const promptBox = document.createElement('p');
  promptBox.style.cssText = 'margin:0;padding:12px 14px;border-radius:12px;background:#FFFFFF;border:2px solid #D5BC94;font-size:13.5px;line-height:1.5;font-weight:700;color:#3B220E;';
  promptBox.textContent = eventData.text;
  body.appendChild(promptBox);

  // Choices Wrap
  const choicesWrap = document.createElement('div');
  choicesWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

  (eventData.choices || []).forEach((choice, idx) => {
    const meta = analyzeChoice(choice, cash, savings);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = meta.disabled;
    btn.style.cssText = meta.disabled
      ? 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 13px;border-radius:11px;background:#EDE6D8;border:2px solid #C6B79E;color:#8D7E69;font-size:12.5px;font-weight:800;text-align:left;cursor:not-allowed;'
      : 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 13px;border-radius:11px;background:#FFFFFF;border:2px solid #9D7144;box-shadow:0 3px 0 #C4A278;color:#3D2616;font-size:12.5px;font-weight:800;text-align:left;cursor:pointer;';

    const leftSpan = document.createElement('span');
    leftSpan.textContent = `${idx + 1}. ${choice.text}`;

    const rightBadge = document.createElement('span');
    const badgeColors = {
      cost: 'background:#FFF0EC;color:#B83B24;border:1px solid #E29280;',
      warn: 'background:#FFF7E0;color:#9A620A;border:1px solid #E5BC68;',
      gain: 'background:#ECFBF0;color:#1D6F28;border:1px solid #79C982;',
      free: 'background:#F0F6FF;color:#275EA8;border:1px solid #9BC0F0;'
    };
    rightBadge.style.cssText = `flex-shrink:0;font-size:10.5px;font-weight:800;padding:3px 8px;border-radius:999px;${meta.disabled ? 'background:#E2D9C9;color:#7D705D;' : badgeColors[meta.badgeTone]}`;
    rightBadge.textContent = meta.disabled ? meta.disabledReason : meta.badgeText;

    btn.append(leftSpan, rightBadge);

    if (!meta.disabled) {
      btn.addEventListener('click', () => {
        audioManager.playSfx('ui_click');
        const result = onResolveChoice ? onResolveChoice(choice, idx) : null;
        showFeedbackView(choice, result);
      });
    }
    choicesWrap.appendChild(btn);
  });

  body.appendChild(choicesWrap);
  card.appendChild(body);
  backdrop.appendChild(card);
  container.appendChild(backdrop);

  function showFeedbackView(choice, result) {
    choicesWrap.replaceChildren();
    const fbCard = document.createElement('div');
    fbCard.style.cssText = 'padding:12px 14px;border-radius:12px;background:#ECFBF0;border:2px solid #45AB4D;color:#1F5526;font-size:13px;line-height:1.5;font-weight:700;';
    fbCard.textContent = choice.feedback || 'Keputusan dicatat ke Buku Kas!';
    choicesWrap.appendChild(fbCard);

    if (result?.summary) {
      const sumEl = document.createElement('div');
      sumEl.style.cssText = 'font-size:11.5px;font-weight:800;color:#6E4220;background:#FFF7DF;border:1.5px solid #D9AF5B;border-radius:9px;padding:7px 10px;text-align:center;';
      sumEl.textContent = result.summary;
      choicesWrap.appendChild(sumEl);
    }

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn btn-primary';
    okBtn.style.cssText = 'width:100%;padding:10px;font-size:13px;font-weight:900;';
    okBtn.textContent = 'Lanjutkan Aktivitas';
    okBtn.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      closeDecisionModal();
    });
    choicesWrap.appendChild(okBtn);
  }
}

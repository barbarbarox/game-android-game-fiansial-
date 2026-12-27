/**
 * endingModal.js — Epilog & Rapor Kehidupan Akhir (Life Journey v10.0).
 * Presents the player's earned Life Ending (I / II / III), Final Literacy Rank (S/A/B/C),
 * Special Achievement Titles, full life summary, and "Lanjutkan Bermain (Mode Bebas)"!
 * Anti-XSS: textContent only, zero innerHTML.
 */

import { evaluateLifeEnding } from '../domain/ending.js';
import { createSvgIcon } from './icons.js';
import { audioManager } from '../game/audioManager.js';

let activeEndingBackdrop = null;

export function closeEndingModal() {
  if (activeEndingBackdrop) {
    activeEndingBackdrop.remove();
    activeEndingBackdrop = null;
  }
}

const rp = (n) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

/**
 * Show the Epilogue & Final Life Report Card modal after the Ending Cutscene completes.
 * @param {HTMLElement} container
 * @param {object} state
 * @param {object} [opts] - { onContinueEndless?: fn, onOpenMonthlyReport?: fn }
 */
export function showEndingModal(container, state, opts = {}) {
  closeEndingModal();

  const evalRes = evaluateLifeEnding(state);
  const { ending, rank, totalScore, titles, summary } = evalRes;
  const gender = (state?.character?.gender === 'f' || state?.gender === 'f') ? 'f' : 'm';
  const charName = state?.character?.name || state?.playerName || 'Pemain';
  const imgSrc = ending.imageTemplate.replace('{gender}', gender);

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-ending-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `Tonggak Pencapaian: ${ending.title}`);
  activeEndingBackdrop = backdrop;

  const panel = document.createElement('div');
  panel.className = 'lj-panel lj-ending-panel';
  panel.style.cssText = 'width:min(560px,94vw);max-height:92vh;overflow-y:auto;background:linear-gradient(180deg,#FFFDF6 0%,#F6EAD5 100%);border:3px solid #7A4B26;border-radius:16px;padding:0;color:#3D2616;box-shadow:0 8px 0 #4D2D15,0 20px 50px rgba(0,0,0,0.55);';

  // Top 16:9 Banner Image with Overlay Title
  const heroWrap = document.createElement('div');
  heroWrap.style.cssText = 'position:relative;width:100%;aspect-ratio:16/7;overflow:hidden;border-radius:13px 13px 0 0;border-bottom:3px solid #B58752;background:#1A263C;';
  const heroImg = document.createElement('img');
  heroImg.src = `${imgSrc}?v=100`;
  heroImg.alt = ending.title;
  heroImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
  const heroGrad = document.createElement('div');
  heroGrad.style.cssText = 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,14,8,0.12) 0%,rgba(20,14,8,0.78) 100%);display:flex;flex-direction:column;justify-content:flex-end;padding:14px 16px;color:#FFFDF6;';

  const badge = document.createElement('span');
  badge.style.cssText = `align-self:flex-start;font-size:10px;font-weight:900;letter-spacing:0.6px;padding:3px 9px;border-radius:999px;background:${ending.accent};color:#FFFFFF;margin-bottom:5px;`;
  badge.textContent = ending.badge;

  const hTitle = document.createElement('h2');
  hTitle.style.cssText = 'margin:0;font-size:19px;font-weight:900;text-shadow:0 2px 8px rgba(0,0,0,0.6);';
  hTitle.textContent = ending.title;

  const hSub = document.createElement('div');
  hSub.style.cssText = 'font-size:11.5px;opacity:0.95;margin-top:2px;';
  hSub.textContent = `${charName} (${summary.age} Thn · Bulan ${summary.month}) — ${ending.subtitle}`;

  heroGrad.append(badge, hTitle, hSub);
  heroWrap.append(heroImg, heroGrad);
  panel.appendChild(heroWrap);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:11px;';

  // Rank & Epilogue Note Card
  const rankRow = document.createElement('div');
  rankRow.style.cssText = `display:flex;align-items:center;gap:12px;padding:10px 13px;border-radius:12px;background:${ending.bgTint};border:2px solid ${ending.accent};`;
  const rankBadge = document.createElement('div');
  rankBadge.style.cssText = `width:54px;height:54px;border-radius:14px;background:${ending.accent};color:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 3px 0 rgba(0,0,0,0.22);`;
  rankBadge.append(
    Object.assign(document.createElement('strong'), { style: 'font-size:24px;line-height:1;', textContent: rank }),
    Object.assign(document.createElement('span'), { style: 'font-size:9.5px;font-weight:800;', textContent: `${totalScore}/100` })
  );
  const noteEl = document.createElement('p');
  noteEl.style.cssText = 'margin:0;font-size:12px;line-height:1.48;font-weight:700;color:#3D2616;';
  noteEl.textContent = ending.epilogueNote;
  rankRow.append(rankBadge, noteEl);
  body.appendChild(rankRow);

  // Key Journey Stats Grid
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:7px;';
  [
    ['Total Kekayaan', rp(summary.netWorth)],
    ['Saldo Tabungan', rp(summary.savings)],
    ['Rata-rata Stat', `${summary.avgStat} / 100`],
    ['Hunian Mandiri', summary.housingName],
    ['Jalur Akademik', summary.collegeName],
    ['Karier Aktif', summary.jobTitle]
  ].forEach(([lbl, val]) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'padding:7px 9px;border-radius:10px;background:#FFFFFF;border:1.5px solid #D9C39E;display:flex;flex-direction:column;gap:2px;';
    cell.append(
      Object.assign(document.createElement('span'), { style: 'font-size:9.5px;font-weight:700;color:#7D5D3E;', textContent: lbl }),
      Object.assign(document.createElement('strong'), { style: 'font-size:11.5px;color:#3D2616;', textContent: val })
    );
    grid.appendChild(cell);
  });
  body.appendChild(grid);

  // Special Titles Unlocked
  const titleCard = document.createElement('div');
  titleCard.style.cssText = 'padding:9px 12px;border-radius:12px;background:#FFFFFF;border:1.5px solid #D9C39E;display:flex;flex-direction:column;gap:6px;';
  const tHead = document.createElement('div');
  tHead.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;color:#523217;';
  tHead.append(createSvgIcon('sparkle', 14), Object.assign(document.createElement('span'), { textContent: 'Gelar & Pencapaian Hidupmu' }));
  const pillsWrap = document.createElement('div');
  pillsWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';
  titles.forEach(t => {
    const pill = document.createElement('span');
    pill.style.cssText = 'font-size:10.5px;font-weight:800;padding:3px 9px;border-radius:999px;background:#FFF7DF;border:1.5px solid #D9AF5B;color:#6E4220;';
    pill.textContent = t;
    pillsWrap.appendChild(pill);
  });
  titleCard.append(tHead, pillsWrap);
  body.appendChild(titleCard);

  // Action Buttons
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';

  const contBtn = document.createElement('button');
  contBtn.type = 'button';
  contBtn.className = 'btn btn-primary';
  contBtn.style.cssText = 'flex:1;min-width:200px;padding:10px 14px;font-size:12.5px;font-weight:900;';
  contBtn.textContent = 'Lanjutkan Kehidupan Pasca-SMA';
  contBtn.addEventListener('click', () => {
    audioManager.playSfx('ui_click');
    closeEndingModal();
    if (opts.onContinueEndless) opts.onContinueEndless(evalRes);
  });
  actions.appendChild(contBtn);

  if (typeof opts.onOpenMonthlyReport === 'function') {
    const repBtn = document.createElement('button');
    repBtn.type = 'button';
    repBtn.className = 'btn btn-secondary';
    repBtn.style.cssText = 'padding:10px 14px;font-size:12px;font-weight:800;';
    repBtn.textContent = 'Rapor Keuangan';
    repBtn.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      closeEndingModal();
      opts.onOpenMonthlyReport();
    });
    actions.appendChild(repBtn);
  }

  body.appendChild(actions);
  panel.appendChild(body);
  backdrop.appendChild(panel);
  container.appendChild(backdrop);
  audioManager.playSfx('success');
}

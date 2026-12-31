/**
 * endgameModal.js — Promosi Karier PT Barox Jaya, Rumah Impian (Tunai/KPR) & Festival Tahunan (v26.0).
 * Styled with the unified Citampi cream/wood/green aesthetic.
 */

import {
  CAREER_RANKS, evaluatePromotionEligibility, promoteCareerRank
} from '../domain/promotion.js';
import {
  DREAM_HOME_CASH_PRICE, DREAM_HOME_KPR_DP, DREAM_HOME_KPR_INSTALLMENT,
  DREAM_HOME_KPR_MONTHS, ROOM_THEMES, normalizeOwnership,
  buyDreamHomeCash, buyDreamHomeKpr, payKprInstallment, unlockOrApplyTheme
} from '../domain/homeOwnership.js';
import {
  ANNUAL_FESTIVALS, normalizeFestivals, getActiveFestivalForClock,
  canCelebrateFestival, celebrateFestival
} from '../domain/festivals.js';
import { syncEndgameMissions } from '../domain/endgameMissions.js';
import { getCash, addEntry, createIncomeEntry, createExpenseEntry } from '../domain/ledger.js';
import { formatCalendarDate } from '../domain/clock.js';
import { applyStatGain, formatStatGainTokens } from '../domain/characterStats.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { audioManager } from '../game/audioManager.js';

let activeBackdrop = null;
let activeEscHandler = null;

export function closeEndgameModal() {
  if (activeBackdrop && activeBackdrop.parentNode) {
    activeBackdrop.parentNode.removeChild(activeBackdrop);
  }
  activeBackdrop = null;
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

export function isEndgameModalOpen() {
  return Boolean(activeBackdrop);
}

function el(tag, cls = '', text = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== '') n.textContent = text;
  return n;
}

function rp(val) {
  return `Rp${Math.round(Number(val) || 0).toLocaleString('id-ID')}`;
}

export function openEndgameModal(store, options = {}) {
  closeEndgameModal();
  const host = options.container || document.getElementById('ui-container') || document.body;
  let activeTab = options.initialTab || 'promosi';
  let notice = options.notice || '';
  let noticeTone = 'ok';

  const backdrop = el('div', 'acad-backdrop');
  const card = el('div', 'acad-modal');
  backdrop.appendChild(card);

  const setNotice = (msg, tone = 'ok') => {
    notice = msg;
    noticeTone = tone;
  };

  const finalizeMissions = (baseUpdates) => {
    const cur = store.getState();
    const merged = { ...cur, ...baseUpdates };
    const mRes = syncEndgameMissions(merged);
    baseUpdates.missions = mRes.missions;
    store.setState(baseUpdates);
    if (baseUpdates.ledger) emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(baseUpdates.ledger) });
    if (baseUpdates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, baseUpdates.stats);
    if (mRes.newlyCompleted.length > 0) emit(DOMAIN_EVENTS.MISSION_CHANGED, { missions: mRes.missions });
  };

  const render = () => {
    card.replaceChildren();
    const st = store.getState() || {};
    const cash = getCash(st.ledger);
    const clk = st.clock || { day: 1, month: 1, year: 1, timeOfDay: 480 };
    const ownership = normalizeOwnership(st.ownership);
    const festivals = normalizeFestivals(st.festivals);
    const promo = evaluatePromotionEligibility(st.career, st.stats);
    const activeFest = getActiveFestivalForClock(clk);

    const header = el('div', 'acad-header');
    const tw = el('div', 'acad-title-wrap');
    tw.appendChild(el('div', 'acad-title', '🏆 Puncak Karier, Rumah Impian & Festival'));
    tw.appendChild(el('div', 'acad-subtitle', `${formatCalendarDate(clk.day, clk.month, clk.year)} · Kas: ${rp(cash)}`));
    const closeBtn = el('button', 'acad-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closeEndgameModal);
    header.append(tw, closeBtn);
    card.appendChild(header);

    const tabs = el('div', 'acad-tabs');
    for (const [id, lbl] of [
      ['promosi', '🚀 Promosi PT Barox'],
      ['rumah', '🏡 Rumah Impian'],
      ['festival', `🎉 Festival${activeFest ? ' (Aktif!)' : ''}`]
    ]) {
      const b = el('button', `acad-tab${activeTab === id ? ' active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { activeTab = id; notice = ''; render(); });
      tabs.appendChild(b);
    }
    card.appendChild(tabs);

    if (notice) {
      card.appendChild(el('div', `acad-banner${noticeTone === 'err' ? ' err' : ''}`, notice));
    }

    const body = el('div', 'acad-body');
    card.appendChild(body);

    // ── TAB 1: PROMOSI KARIER PT BAROX JAYA ─────────────────────────────
    if (activeTab === 'promosi') {
      const top = el('div', `acad-card${promo.canPromote ? ' highlight' : ''}`);
      top.appendChild(el('div', 'acad-card-title', `Pangkat Saat Ini: ${promo.currentRank.label} (${Math.round(promo.currentRank.salaryMult * 100)}% Gaji)`));
      top.appendChild(el('div', 'acad-hint', promo.reason));
      if (!promo.isMaxRank) {
        const btn = el('button', `acad-btn ${promo.canPromote ? 'primary' : 'locked'}`, promo.canPromote ? `🚀 Ajukan Promosi ke ${promo.nextRank.label}` : 'Syarat Belum Terpenuhi');
        btn.type = 'button';
        btn.disabled = !promo.canPromote;
        btn.addEventListener('click', () => {
          const cur = store.getState();
          const res = promoteCareerRank(cur.career, cur.stats);
          if (!res.ok) { setNotice(res.reason, 'err'); render(); return; }
          const updates = { career: res.career };
          const inc = addEntry(cur.ledger, createIncomeEntry(clk.day, clk.month, res.bonusCash, `Bonus Promosi ${res.newRank.label} PT Barox Jaya`, clk.timeOfDay));
          if (!inc.error) updates.ledger = inc.ledger;
          const sRes = applyStatGain(cur.stats, res.statBonus, null, 0);
          updates.stats = sRes.stats;
          finalizeMissions(updates);
          audioManager.playSfx('success');
          setNotice(`SELAMAT! Naik jabatan ke ${res.newRank.label}! Bonus +${rp(res.bonusCash)} · ${formatStatGainTokens(sRes.appliedGains).join(' · ')}.`, 'ok');
          render();
        });
        top.appendChild(btn);
      }
      body.appendChild(top);

      const ladder = el('div', 'acad-major-list');
      for (const r of CAREER_RANKS) {
        const reached = promo.currentRank.level >= r.level;
        const c = el('div', `acad-major-item${reached ? ' selected' : ''}`);
        c.appendChild(el('strong', '', `${reached ? '✓ ' : ''}${r.label} (×${r.salaryMult.toFixed(2)})`));
        c.appendChild(el('div', 'acad-hint', r.perk));
        if (r.level > 0) {
          c.appendChild(el('div', 'acad-hint', `Syarat: ${r.requiredShifts} shift · Avg stat ${r.requiredAvgStat} · Bonus ${rp(r.bonusCash)}`));
        }
        ladder.appendChild(c);
      }
      body.appendChild(ladder);
    }

    // ── TAB 2: RUMAH IMPIAN & TEMA KAMAR ────────────────────────────────
    else if (activeTab === 'rumah') {
      if (!ownership.owned) {
        const info = el('div', 'acad-card highlight');
        info.appendChild(el('div', 'acad-card-title', '🏡 Miliki Rumah Impian Pribadi — Bebas Sewa Permanen!'));
        info.appendChild(el('div', 'acad-hint', 'Keuntungan permanen: Rp0 sewa bulanan selamanya, +20% Stat Gain, +20 Max Energi, Dapur Pribadi & Kustomisasi Tema Kamar!'));
        body.appendChild(info);

        const grid = el('div', 'acad-major-list');
        const cashCard = el('div', 'acad-major-item');
        cashCard.appendChild(el('strong', '', `Beli Tunai — ${rp(DREAM_HOME_CASH_PRICE)}`));
        cashCard.appendChild(el('div', 'acad-hint', 'Langsung LUNAS tanpa cicilan bulanan sama sekali.'));
        const cb = el('button', 'acad-btn sm primary', `Beli Tunai (${rp(DREAM_HOME_CASH_PRICE)})`);
        cb.type = 'button';
        cb.addEventListener('click', () => {
          const cur = store.getState();
          if (getCash(cur.ledger) < DREAM_HOME_CASH_PRICE) {
            setNotice(`Kas belum cukup! Butuh ${rp(DREAM_HOME_CASH_PRICE)}.`, 'err');
            render();
            return;
          }
          const exp = addEntry(cur.ledger, createExpenseEntry(clk.day, clk.month, 'sewa', DREAM_HOME_CASH_PRICE, 'Beli Rumah Impian (Tunai)', clk.timeOfDay));
          if (exp.error) { setNotice(exp.error, 'err'); render(); return; }
          const r = buyDreamHomeCash(ownership, formatCalendarDate(clk.day, clk.month, clk.year));
          finalizeMissions({
            ledger: exp.ledger,
            ownership: r.ownership,
            housing: { ...(cur.housing || {}), currentHousingId: 'rumah_impian', rentOverdue: false }
          });
          audioManager.playSfx('success');
          setNotice('SELAMAT! Rumah Impian kini milikmu sepenuhnya — bebas sewa selamanya!', 'ok');
          render();
        });
        cashCard.appendChild(cb);

        const kprCard = el('div', 'acad-major-item');
        kprCard.appendChild(el('strong', '', `Skema KPR Sehat — DP ${rp(DREAM_HOME_KPR_DP)}`));
        kprCard.appendChild(el('div', 'acad-hint', `Cicilan ${rp(DREAM_HOME_KPR_INSTALLMENT)}/bln × ${DREAM_HOME_KPR_MONTHS} bln (bunga ringan edukatif 0%).`));
        const kb = el('button', 'acad-btn sm primary', `Ambil KPR (DP ${rp(DREAM_HOME_KPR_DP)})`);
        kb.type = 'button';
        kb.addEventListener('click', () => {
          const cur = store.getState();
          if (getCash(cur.ledger) < DREAM_HOME_KPR_DP) {
            setNotice(`Kas belum cukup untuk DP! Butuh ${rp(DREAM_HOME_KPR_DP)}.`, 'err');
            render();
            return;
          }
          const exp = addEntry(cur.ledger, createExpenseEntry(clk.day, clk.month, 'sewa', DREAM_HOME_KPR_DP, 'DP KPR Rumah Impian', clk.timeOfDay));
          if (exp.error) { setNotice(exp.error, 'err'); render(); return; }
          const r = buyDreamHomeKpr(ownership, formatCalendarDate(clk.day, clk.month, clk.year));
          finalizeMissions({
            ledger: exp.ledger,
            ownership: r.ownership,
            housing: { ...(cur.housing || {}), currentHousingId: 'rumah_impian', rentOverdue: false }
          });
          audioManager.playSfx('success');
          setNotice('SELAMAT! Akad KPR Rumah Impian berhasil — kamu kini resmi punya rumah sendiri!', 'ok');
          render();
        });
        kprCard.appendChild(kb);
        grid.append(cashCard, kprCard);
        body.appendChild(grid);
      } else {
        const ownCard = el('div', 'acad-card highlight');
        ownCard.appendChild(el('div', 'acad-card-title', `🏡 Rumah Impian Aktif (${ownership.method === 'tunai' ? 'LUNAS Tunai' : (ownership.kprRemaining > 0 ? 'KPR Berjalan' : 'KPR LUNAS!')})`));
        ownCard.appendChild(el('div', 'acad-hint', ownership.kprRemaining > 0
          ? `Sisa KPR: ${rp(ownership.kprRemaining)} · Cicilan ${rp(ownership.kprMonthlyPayment)}/bln.`
          : 'Selamat! Rumah ini 100% bebas sewa & bebas cicilan selamanya!'));
        if (ownership.kprRemaining > 0) {
          const payAmt = Math.min(ownership.kprRemaining, ownership.kprMonthlyPayment || DREAM_HOME_KPR_INSTALLMENT);
          const pb = el('button', 'acad-btn sm primary', `Bayar Cicilan KPR (${rp(payAmt)})`);
          pb.type = 'button';
          pb.addEventListener('click', () => {
            const cur = store.getState();
            if (getCash(cur.ledger) < payAmt) { setNotice(`Kas kurang! Butuh ${rp(payAmt)}.`, 'err'); render(); return; }
            const exp = addEntry(cur.ledger, createExpenseEntry(clk.day, clk.month, 'sewa', payAmt, 'Cicilan KPR Rumah Impian', clk.timeOfDay));
            if (exp.error) { setNotice(exp.error, 'err'); render(); return; }
            const r = payKprInstallment(ownership, payAmt);
            finalizeMissions({ ledger: exp.ledger, ownership: r.ownership });
            audioManager.playSfx('success');
            setNotice(r.cleared ? '🎉 KPR LUNAS SEPENUHNYA!' : `Cicilan ${rp(payAmt)} dibayar. Sisa ${rp(r.ownership.kprRemaining)}.`, 'ok');
            render();
          });
          ownCard.appendChild(pb);
        }
        body.appendChild(ownCard);

        // Room theme customizer
        const tCard = el('div', 'acad-card');
        tCard.appendChild(el('div', 'acad-card-title', '🎨 Kustomisasi Tema Kamar Pribadi'));
        const tGrid = el('div', 'acad-major-list');
        for (const t of ROOM_THEMES) {
          const unlocked = ownership.unlockedThemes.includes(t.id);
          const active = ownership.activeTheme === t.id;
          const tc = el('div', `acad-major-item${active ? ' selected' : ''}`);
          tc.style.borderLeftColor = t.swatch;
          tc.style.borderLeftWidth = '8px';
          tc.appendChild(el('strong', '', t.name));
          tc.appendChild(el('div', 'acad-hint', t.desc));
          const tb = el('button', `acad-btn sm ${active ? 'ok' : 'primary'}`, active ? 'Aktif ✓' : (unlocked ? 'Pakai Tema' : `Buka (${rp(t.price)})`));
          tb.type = 'button';
          tb.disabled = active;
          tb.addEventListener('click', () => {
            const cur = store.getState();
            let nl = cur.ledger;
            if (!unlocked && t.price > 0) {
              if (getCash(nl) < t.price) { setNotice(`Kas kurang! Butuh ${rp(t.price)}.`, 'err'); render(); return; }
              const exp = addEntry(nl, createExpenseEntry(clk.day, clk.month, 'lainLain', t.price, `Dekorasi Tema Kamar: ${t.name}`, clk.timeOfDay));
              if (exp.error) { setNotice(exp.error, 'err'); render(); return; }
              nl = exp.ledger;
            }
            const r = unlockOrApplyTheme(ownership, t.id);
            finalizeMissions({ ledger: nl, ownership: r.ownership });
            audioManager.playSfx('success');
            setNotice(`Tema kamar diganti ke ${t.name}!`, 'ok');
            render();
          });
          tc.appendChild(tb);
          tGrid.appendChild(tc);
        }
        tCard.appendChild(tGrid);
        body.appendChild(tCard);
      }
    }

    // ── TAB 3: FESTIVAL TAHUNAN ─────────────────────────────────────────
    else {
      body.appendChild(el('div', 'acad-hint', `Total Festival yang Pernah Dirayakan: ${festivals.totalCelebrated}×`));
      for (const f of ANNUAL_FESTIVALS) {
        const chk = canCelebrateFestival(festivals, f.id, clk);
        const fc = el('div', `acad-card${chk.ok ? ' highlight' : ''}`);
        fc.appendChild(el('div', 'acad-card-title', `${f.icon} ${f.title} — Setiap Bulan ${f.monthName}`));
        fc.appendChild(el('div', 'acad-hint', `${f.location} · ${f.desc}`));
        const rewardHint = `Hadiah: +${rp(f.rewardCash)}${f.costCash > 0 ? ` (Sedekah -${rp(f.costCash)})` : ''}`;
        fc.appendChild(el('div', 'acad-hint', rewardHint));
        const fb = el('button', `acad-btn sm ${chk.ok ? 'primary' : 'locked'}`, chk.ok ? '🎉 Rayakan Festival!' : chk.reason);
        fb.type = 'button';
        fb.disabled = !chk.ok;
        fb.addEventListener('click', () => {
          const cur = store.getState();
          let nl = cur.ledger;
          if (f.costCash > 0 && getCash(nl) < f.costCash) {
            setNotice(`Kas kurang untuk sedekah festival (${rp(f.costCash)}).`, 'err');
            render();
            return;
          }
          const cRes = celebrateFestival(festivals, f.id, clk);
          if (!cRes.ok) { setNotice(cRes.reason, 'err'); render(); return; }
          if (cRes.costCash > 0) {
            const exp = addEntry(nl, createExpenseEntry(clk.day, clk.month, 'lainLain', cRes.costCash, `Sedekah ${f.title}`, clk.timeOfDay));
            if (!exp.error) nl = exp.ledger;
          }
          const inc = addEntry(nl, createIncomeEntry(clk.day, clk.month, cRes.rewardCash, `Hadiah/THR ${f.title}`, clk.timeOfDay));
          if (!inc.error) nl = inc.ledger;
          const sRes = applyStatGain(cur.stats, cRes.statBonus, null, 0);
          finalizeMissions({ ledger: nl, stats: sRes.stats, festivals: cRes.festivals });
          audioManager.playSfx('success');
          setNotice(`🎉 ${f.title} dirayakan! +${rp(cRes.rewardCash)} · ${formatStatGainTokens(sRes.appliedGains).join(' · ')}.`, 'ok');
          render();
        });
        fc.appendChild(fb);
        body.appendChild(fc);
      }
    }

    const footer = el('div', 'acad-footer');
    const doneBtn = el('button', 'acad-btn secondary', 'Tutup');
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', closeEndgameModal);
    footer.appendChild(doneBtn);
    card.appendChild(footer);
  };

  render();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeEndgameModal();
  });
  activeEscHandler = (e) => {
    if (e.key === 'Escape') closeEndgameModal();
  };
  window.addEventListener('keydown', activeEscHandler);
  host.appendChild(backdrop);
  activeBackdrop = backdrop;
  return backdrop;
}

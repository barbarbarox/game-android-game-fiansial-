/**
 * monthlyReportModal.js — Rapor Evaluasi Keuangan Bulanan (Life Journey v9.5).
 * Powered by domain/evaluation.js (evaluateMonth) with clean Citampi cream-wood styling.
 * Shows income, expense, net savings, savings rate grade, top spending breakdown & tips!
 * Anti-XSS: textContent only, zero innerHTML.
 */

import { evaluateMonth } from '../domain/evaluation.js';
import { getCash, getSavings } from '../domain/ledger.js';
import { getTotalPortfolioValue, normalizeInvestment } from '../domain/investment.js';
import { getMonthName } from '../domain/clock.js';
import { createSvgIcon } from './icons.js';
import { audioManager } from '../game/audioManager.js';

let activeReportBackdrop = null;

export function closeMonthlyReportModal() {
  if (activeReportBackdrop) {
    activeReportBackdrop.remove();
    activeReportBackdrop = null;
  }
}

const REPORT_CATEGORIES = {
  jajan: 'Makan & Jajan',
  transportasi: 'Transportasi & BBM',
  sekolah: 'Kebutuhan Sekolah',
  pendidikan: 'Kuliah / Pendidikan',
  sewa: 'Sewa Hunian',
  hiburan: 'Hiburan & Arcade',
  gym: 'Gym & Kebugaran',
  perawatanDiri: 'Perawatan Diri',
  komunikasi: 'Kuota & Komunikasi',
  lainLain: 'Lain-lain & Sedekah'
};

const rp = (n) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

/**
 * Show Monthly Financial Evaluation Report Card.
 * @param {HTMLElement} container
 * @param {object} state
 * @param {number} targetMonth - Month number to evaluate (e.g., completed month or current month)
 * @param {object} [opts] - { notices?: string[], onClose?: fn }
 */
export function showMonthlyReportModal(container, state, targetMonth, opts = {}) {
  closeMonthlyReportModal();

  const monthNum = Math.max(1, Number(targetMonth) || state?.clock?.month || 1);
  const yearNum = Math.max(1, Number(state?.clock?.year) || 1);
  const monthLabel = `${getMonthName(monthNum)} Tahun ${yearNum}`;
  const summary = evaluateMonth(state?.ledger, monthNum, { categories: REPORT_CATEGORIES }, state?.budget);
  const cash = getCash(state?.ledger);
  const savings = getSavings(state?.ledger);
  const bRep = summary.budgetReport || { hasBudget: false, adherenceScore: 1, overBudgetCategories: [], rows: [] };
  const adherencePct = Math.round((bRep.adherenceScore ?? 1) * 100);

  const savingsRatePct = summary.income > 0
    ? Math.max(0, Math.round((Math.max(0, summary.netSaved) / summary.income) * 100))
    : 0;

  let grade = 'B';
  let gradeLabel = 'Cukup Baik';
  let gradeColor = '#2E8B57';
  let tipText = 'Pengelolaanmu cukup stabil! Coba sisihkan minimal 20% pemasukan ke tabungan setiap awal bulan.';

  if (summary.income > 0 && savingsRatePct >= 25 && cash > 0 && (!bRep.hasBudget || bRep.adherenceScore >= 0.75)) {
    grade = 'A';
    gradeLabel = 'Sangat Baik';
    gradeColor = '#2E8B57';
    tipText = 'Luar biasa! Disiplin menabung & kepatuhan anggaranmu tinggi, arus kas sehat untuk melangkah lebih jauh.';
  } else if (summary.income > 0 && savingsRatePct >= 10 && cash > 0) {
    grade = 'B';
    gradeLabel = 'Cukup Baik';
    gradeColor = '#2B78C4';
    tipText = bRep.overBudgetCategories?.length
      ? `Arus kas aman, tapi pos ${bRep.overBudgetCategories.join(', ')} melewati batas anggaran bulan ini.`
      : 'Bagus! Pengeluaranmu masih terkendali. Perhatikan pos jajan & hiburan agar tabungan tumbuh makin cepat.';
  } else if (summary.expense > summary.income || (bRep.hasBudget && bRep.adherenceScore < 0.5)) {
    grade = 'C';
    gradeLabel = 'Perlu Berhemat';
    gradeColor = '#C45335';
    tipText = 'Pengeluaran bulan ini terlalu ketat atau melebihi batas anggaran. Evaluasi pos jajan & hiburan bulan depan.';
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-report-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `Rapor Keuangan ${monthLabel}`);
  activeReportBackdrop = backdrop;

  const closeAll = () => {
    closeMonthlyReportModal();
    if (opts.onClose) opts.onClose();
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAll();
  });

  const panel = document.createElement('div');
  panel.className = 'lj-panel lj-report-panel';
  panel.style.cssText = 'width:min(510px,92vw);max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,#FFFDF6 0%,#F7ECDA 100%);border:3px solid #7A4B26;border-radius:16px;padding:0;color:#3D2616;box-shadow:0 6px 0 #4D2D15,0 16px 40px rgba(0,0,0,0.45);';

  // Header
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:linear-gradient(180deg,#F5DFB6 0%,#EAC98E 100%);border-bottom:2px solid #B58752;border-radius:13px 13px 0 0;';
  const hLeft = document.createElement('div');
  hLeft.style.cssText = 'display:flex;align-items:center;gap:8px;';
  const ic = document.createElement('span');
  ic.style.cssText = 'width:28px;height:28px;border-radius:8px;background:#3B82F6;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;';
  ic.appendChild(createSvgIcon('budget', 16));
  const title = document.createElement('strong');
  title.style.cssText = 'font-size:15px;color:#4D2D15;';
  title.textContent = `Rapor Keuangan — ${monthLabel}`;
  hLeft.append(ic, title);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closeAll);
  header.append(hLeft, closeBtn);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:11px;';

  // Grade & Net Summary Hero
  const hero = document.createElement('div');
  hero.style.cssText = 'display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;background:#FFFFFF;border:2px solid #D5BC94;';
  const gradeCircle = document.createElement('div');
  gradeCircle.style.cssText = `width:52px;height:52px;border-radius:14px;background:${gradeColor};color:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 3px 0 rgba(0,0,0,0.2);`;
  gradeCircle.append(
    Object.assign(document.createElement('strong'), { style: 'font-size:22px;line-height:1;', textContent: grade }),
    Object.assign(document.createElement('span'), { style: 'font-size:9px;font-weight:800;', textContent: `${savingsRatePct}%` })
  );

  const heroInfo = document.createElement('div');
  heroInfo.style.cssText = 'flex:1;';
  const heroTitle = document.createElement('div');
  heroTitle.style.cssText = 'font-size:13.5px;font-weight:900;color:#3D2616;';
  heroTitle.textContent = `Predikat: ${gradeLabel} · Rasio Sisa ${savingsRatePct}%`;
  const heroSub = document.createElement('div');
  heroSub.style.cssText = 'font-size:11.5px;color:#6E4D2F;margin-top:3px;line-height:1.4;';
  heroSub.textContent = tipText;
  heroInfo.append(heroTitle, heroSub);
  hero.append(gradeCircle, heroInfo);
  body.appendChild(hero);

  // 4 Key Financial Metrics Grid
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px;';
  [
    ['Total Pemasukan', rp(summary.income), '#ECFBF0', '#3E9D47', '#1E5B24'],
    ['Total Pengeluaran', rp(summary.expense), '#FFF0EC', '#D96B52', '#9A2E1B'],
    ['Kas Saat Ini', rp(cash), '#FFF9E6', '#D4A039', '#6B480A'],
    ['Saldo Tabungan', rp(savings), '#EFF6FF', '#3B82F6', '#1D4ED8']
  ].forEach(([lbl, val, bg, bdr, col]) => {
    const cell = document.createElement('div');
    cell.style.cssText = `padding:8px 10px;border-radius:10px;background:${bg};border:1.5px solid ${bdr};display:flex;flex-direction:column;gap:2px;color:${col};`;
    cell.append(
      Object.assign(document.createElement('span'), { style: 'font-size:10.5px;font-weight:700;', textContent: lbl }),
      Object.assign(document.createElement('strong'), { style: 'font-size:13.5px;', textContent: val })
    );
    grid.appendChild(cell);
  });
  body.appendChild(grid);

  // Category Breakdown
  const nonZeroCats = summary.categoryBreakdown
    .filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  const bdBox = document.createElement('div');
  bdBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#FFFFFF;border:1.5px solid #D9C39E;display:flex;flex-direction:column;gap:6px;';
  bdBox.appendChild(Object.assign(document.createElement('strong'), {
    style: 'font-size:12px;color:#523217;',
    textContent: `Rincian Pengeluaran ${monthLabel}`
  }));

  if (nonZeroCats.length === 0) {
    bdBox.appendChild(Object.assign(document.createElement('span'), {
      style: 'font-size:11.5px;color:#826344;',
      textContent: 'Belum ada catatan pengeluaran di bulan ini.'
    }));
  } else {
    const maxAmt = Math.max(1, nonZeroCats[0].amount);
    nonZeroCats.forEach(c => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-direction:column;gap:2px;';
      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;color:#4D2D15;';
      top.append(
        Object.assign(document.createElement('span'), { textContent: c.name }),
        Object.assign(document.createElement('span'), { textContent: rp(c.amount) })
      );
      const track = document.createElement('div');
      track.style.cssText = 'height:7px;border-radius:999px;background:#EFE4CE;overflow:hidden;';
      const fill = document.createElement('div');
      fill.style.cssText = `height:100%;border-radius:999px;background:#E08A3C;width:${Math.max(6, Math.round((c.amount / maxAmt) * 100))}%;`;
      track.appendChild(fill);
      row.append(top, track);
      bdBox.appendChild(row);
    });
  }
  body.appendChild(bdBox);

  // Real Budget Adherence Section (v14.0)
  if (bRep.hasBudget && bRep.rows.length > 0) {
    const BUDGET_LABELS = {
      makan: 'Makan & Jajan',
      transport: 'Transportasi',
      pendidikan: 'Pendidikan & Sewa',
      hiburan: 'Hiburan & Gaya Hidup',
      tabungan: 'Target Tabungan'
    };
    const adhBox = document.createElement('div');
    adhBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#FFFFFF;border:1.5px solid #D9C39E;display:flex;flex-direction:column;gap:5px;';
    const adhTop = document.createElement('div');
    adhTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';
    adhTop.append(
      Object.assign(document.createElement('strong'), { style: 'font-size:12px;color:#523217;', textContent: 'Kepatuhan Anggaran Bulanan' }),
      Object.assign(document.createElement('span'), {
        style: `font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:${adherencePct >= 75 ? '#ECFBF0' : '#FFF0EC'};color:${adherencePct >= 75 ? '#1E5B24' : '#9A2E1B'};`,
        textContent: `Skor ${adherencePct}%`
      })
    );
    adhBox.appendChild(adhTop);

    bRep.rows.forEach(r => {
      if (r.planned <= 0 && r.actual <= 0) return;
      const line = document.createElement('div');
      line.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#523217;';
      const statusTxt = r.isSavings
        ? (r.over ? 'Belum tercapai' : 'Tercapai')
        : (r.over ? 'Melewati batas' : 'Sesuai');
      const statusCol = r.over ? '#B93C23' : '#2E7D32';
      line.append(
        Object.assign(document.createElement('span'), { textContent: BUDGET_LABELS[r.key] || r.key }),
        Object.assign(document.createElement('span'), {
          style: `font-weight:800;color:${statusCol};`,
          textContent: `${rp(r.actual)} / ${rp(r.planned)} · ${statusTxt}`
        })
      );
      adhBox.appendChild(line);
    });
    body.appendChild(adhBox);
  }

  // v15.0 Monthly Investment Portfolio & Market Headline Card (when player owns investments)
  const invState = normalizeInvestment(state?.investment);
  const invVal = getTotalPortfolioValue(invState);
  if (invVal > 0 || invState.lastMonthReturn !== 0) {
    const invBox = document.createElement('div');
    invBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#EFF6FF;border:1.5px solid #93C5FD;display:flex;flex-direction:column;gap:4px;color:#1E3A8A;';
    const iTop = document.createElement('div');
    iTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:12px;';
    const deltaSign = invState.lastMonthReturn >= 0 ? '+' : '-';
    iTop.append(
      Object.assign(document.createElement('strong'), { textContent: `Portofolio Investasi: ${rp(invVal)}` }),
      Object.assign(document.createElement('span'), {
        style: `font-size:11px;font-weight:800;color:${invState.lastMonthReturn >= 0 ? '#15803D' : '#B91C1C'};`,
        textContent: `Imbal Hasil: ${deltaSign}${rp(Math.abs(invState.lastMonthReturn))}`
      })
    );
    const iSub = document.createElement('div');
    iSub.style.cssText = 'font-size:11px;color:#3B5998;line-height:1.4;';
    iSub.textContent = invState.lastMarketHeadline;
    invBox.append(iTop, iSub);
    body.appendChild(invBox);
  }

  // Optional Monthly Billing / Mission Notices
  if (Array.isArray(opts.notices) && opts.notices.length > 0) {
    const noteBox = document.createElement('div');
    noteBox.style.cssText = 'padding:8px 11px;border-radius:10px;background:#FFF7DF;border:1.5px solid #D9AF5B;font-size:11.5px;color:#5E3B16;line-height:1.45;';
    noteBox.textContent = opts.notices.join(' · ');
    body.appendChild(noteBox);
  }

  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.className = 'btn btn-primary';
  okBtn.style.cssText = 'width:100%;padding:10px;font-size:13px;font-weight:900;';
  okBtn.textContent = 'Siap, Lanjutkan!';
  okBtn.addEventListener('click', () => {
    audioManager.playSfx('ui_click');
    closeAll();
  });
  body.appendChild(okBtn);

  panel.appendChild(body);
  backdrop.appendChild(panel);
  container.appendChild(backdrop);
}

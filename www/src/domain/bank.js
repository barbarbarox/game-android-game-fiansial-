/**
 * bank.js — Bank Kota Deposits, Educational Credit & Credit Score (Life Journey v25.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Teaches healthy vs predatory debt:
 *  - Deposito Berjangka (higher interest than plain savings, gentle monthly growth)
 *  - Cicilan 0% Produktif (healthy low-cost installment for tools/study)
 *  - Pinjaman Bunga Tinggi (educational warning simulation: 12% monthly interest!)
 */

export const DEPOSIT_PLANS = [
  { id: 'dep_300', label: 'Deposito Mini', principal: 300000, monthlyRate: 0.025, desc: 'Bunga +2,5%/bln · Cair kapan saja lewat Bank Kota.' },
  { id: 'dep_500', label: 'Deposito Pelajar', principal: 500000, monthlyRate: 0.032, desc: 'Bunga +3,2%/bln · Ideal untuk dana target jangka menengah.' },
  { id: 'dep_1000', label: 'Deposito Mandiri', principal: 1000000, monthlyRate: 0.04, desc: 'Bunga +4,0%/bln · Imbal hasil stabil tertinggi!' }
];

export const LOAN_PRODUCTS = [
  {
    id: 'cicilan_produktif_0',
    label: 'Cicilan Edukatif 0% (Laptop/Alat)',
    amount: 600000,
    months: 3,
    monthlyRate: 0.0,
    healthy: true,
    desc: 'Tanpa bunga (0%) · Cicilan Rp200.000/bln selama 3 bulan. Cocok untuk modal belajar & kerja!'
  },
  {
    id: 'pinjaman_bunga_tinggi',
    label: 'Pinjaman Kilat Bunga Tinggi (Simulasi)',
    amount: 500000,
    months: 3,
    monthlyRate: 0.12,
    healthy: false,
    desc: '⚠️ Bunga 12%/bln! Total bayar jauh lebih mahal — simulasi bahaya utang konsumtif.'
  }
];

export function createBankState() {
  return {
    deposits: [],
    loans: [],
    creditScore: 100,
    lastSettledKey: null
  };
}

export function normalizeBank(raw) {
  const def = createBankState();
  if (!raw || typeof raw !== 'object') return def;
  const deposits = Array.isArray(raw.deposits)
    ? raw.deposits.filter(d => d && Number(d.principal) > 0).map(d => ({
        id: String(d.id || 'dep_item'),
        label: String(d.label || 'Deposito'),
        principal: Math.max(0, Math.round(Number(d.principal) || 0)),
        accruedInterest: Math.max(0, Math.round(Number(d.accruedInterest) || 0)),
        monthlyRate: Math.max(0, Math.min(0.15, Number(d.monthlyRate) || 0.025)),
        monthsHeld: Math.max(0, Math.round(Number(d.monthsHeld) || 0))
      }))
    : [];
  const loans = Array.isArray(raw.loans)
    ? raw.loans.filter(l => l && Number(l.remaining) > 0).map(l => ({
        id: String(l.id || 'loan_item'),
        productId: String(l.productId || 'cicilan_produktif_0'),
        label: String(l.label || 'Cicilan'),
        originalAmount: Math.max(0, Math.round(Number(l.originalAmount) || 0)),
        totalDue: Math.max(0, Math.round(Number(l.totalDue) || 0)),
        remaining: Math.max(0, Math.round(Number(l.remaining) || 0)),
        monthlyPayment: Math.max(0, Math.round(Number(l.monthlyPayment) || 0)),
        healthy: Boolean(l.healthy !== false)
      }))
    : [];
  return {
    deposits,
    loans,
    creditScore: Math.max(20, Math.min(100, Math.round(Number(raw.creditScore ?? 100)))),
    lastSettledKey: typeof raw.lastSettledKey === 'string' ? raw.lastSettledKey : null
  };
}

export function getCreditRatingLabel(score = 100) {
  if (score >= 85) return { label: 'Sangat Sehat', color: '#16A34A' };
  if (score >= 65) return { label: 'Cukup Sehat', color: '#CA8A04' };
  return { label: 'Waspada Utang', color: '#DC2626' };
}

export function getTotalDepositsValue(bankState) {
  const cur = normalizeBank(bankState);
  return cur.deposits.reduce((s, d) => s + d.principal + d.accruedInterest, 0);
}

export function getTotalLoanRemaining(bankState) {
  const cur = normalizeBank(bankState);
  return cur.loans.reduce((s, l) => s + l.remaining, 0);
}

export function openDeposit(bankState, planId, seq = 1) {
  const cur = normalizeBank(bankState);
  const plan = DEPOSIT_PLANS.find(p => p.id === planId);
  if (!plan) return { ok: false, bank: cur, reason: 'Paket deposito tidak ditemukan.' };
  const dep = {
    id: `dep_${plan.id}_${seq}`,
    label: plan.label,
    principal: plan.principal,
    accruedInterest: 0,
    monthlyRate: plan.monthlyRate,
    monthsHeld: 0
  };
  return { ok: true, plan, deposit: dep, bank: { ...cur, deposits: [...cur.deposits, dep] } };
}

export function withdrawDeposit(bankState, depositId) {
  const cur = normalizeBank(bankState);
  const target = cur.deposits.find(d => d.id === depositId);
  if (!target) return { ok: false, bank: cur, payout: 0, reason: 'Deposito tidak ditemukan.' };
  const payout = target.principal + target.accruedInterest;
  return {
    ok: true,
    payout,
    interest: target.accruedInterest,
    bank: { ...cur, deposits: cur.deposits.filter(d => d.id !== depositId) }
  };
}

export function takeLoan(bankState, productId, seq = 1) {
  const cur = normalizeBank(bankState);
  const prod = LOAN_PRODUCTS.find(p => p.id === productId);
  if (!prod) return { ok: false, bank: cur, reason: 'Produk pinjaman tidak ditemukan.' };
  if (cur.loans.length >= 2) {
    return { ok: false, bank: cur, reason: 'Maksimal 2 pinjaman aktif! Lunasi dulu agar keuangan tetap sehat.' };
  }
  const totalInterest = Math.round(prod.amount * prod.monthlyRate * prod.months);
  const totalDue = prod.amount + totalInterest;
  const monthlyPayment = Math.ceil(totalDue / prod.months / 1000) * 1000;
  const loan = {
    id: `loan_${prod.id}_${seq}`,
    productId: prod.id,
    label: prod.label,
    originalAmount: prod.amount,
    totalDue,
    remaining: totalDue,
    monthlyPayment,
    healthy: prod.healthy
  };
  const nextScore = prod.healthy ? cur.creditScore : Math.max(20, cur.creditScore - 8);
  return { ok: true, product: prod, loan, totalInterest, bank: { ...cur, loans: [...cur.loans, loan], creditScore: nextScore } };
}

export function repayLoan(bankState, loanId, amount) {
  const cur = normalizeBank(bankState);
  const target = cur.loans.find(l => l.id === loanId);
  if (!target) return { ok: false, bank: cur, paid: 0, reason: 'Cicilan tidak ditemukan.' };
  const paid = Math.min(target.remaining, Math.max(0, Math.round(amount || target.remaining)));
  const rem = target.remaining - paid;
  const nextLoans = rem <= 0
    ? cur.loans.filter(l => l.id !== loanId)
    : cur.loans.map(l => l.id === loanId ? { ...l, remaining: rem } : l);
  const nextScore = rem <= 0 ? Math.min(100, cur.creditScore + 6) : cur.creditScore;
  return { ok: true, paid, cleared: rem <= 0, bank: { ...cur, loans: nextLoans, creditScore: nextScore } };
}

/**
 * Settle monthly Bank Kota interest on deposits and compute due loan installments.
 */
export function settleMonthlyBank(bankState, month = 1, year = 1) {
  const cur = normalizeBank(bankState);
  const key = `${year}-${month}`;
  if (cur.lastSettledKey === key) {
    return { settled: false, bank: cur, totalInterestEarned: 0, dueInstallments: [] };
  }
  let totalInterestEarned = 0;
  const nextDeposits = cur.deposits.map(d => {
    const interest = Math.round((d.principal + d.accruedInterest) * d.monthlyRate);
    totalInterestEarned += interest;
    return { ...d, accruedInterest: d.accruedInterest + interest, monthsHeld: d.monthsHeld + 1 };
  });
  const dueInstallments = cur.loans.map(l => ({
    loanId: l.id,
    label: l.label,
    amount: Math.min(l.remaining, l.monthlyPayment)
  }));
  return {
    settled: true,
    bank: { ...cur, deposits: nextDeposits, lastSettledKey: key },
    totalInterestEarned,
    dueInstallments
  };
}

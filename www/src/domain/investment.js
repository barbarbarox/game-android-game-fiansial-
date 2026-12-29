/**
 * investment.js — Educational Compounding & Investment Portfolio Engine (Life Journey v15.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Teaches real Indonesian personal finance instruments without gambling mechanics:
 *  1. Deposito Berjangka    — Stable +0.6%/month, zero market loss, tiny 1% early fee if withdrawn same month.
 *  2. Reksa Dana Pasar Uang — Low-risk liquid yield +0.7% to +1.3%/month, ideal for emergency reserve growth.
 *  3. Reksa Dana Saham      — Volatile -4% to +7%/month based on deterministic monthly market mood;
 *                             rewards diversification & patience, warns against putting rent money in stocks!
 */

export const INVESTMENT_INSTRUMENTS = [
  {
    id: 'deposito',
    name: 'Deposito Berjangka',
    shortName: 'Deposito',
    riskLabel: 'Sangat Rendah',
    riskColor: '#16A34A',
    yieldLabel: '+0,6% / bln (Tetap)',
    minBuy: 100000,
    step: 50000,
    earlyFeeRate: 0.01,
    description: 'Bunga tetap aman setiap tanggal 1. Cocok buat dana cadangan biar nggak tergerus jajan.'
  },
  {
    id: 'rdpu',
    name: 'Reksa Dana Pasar Uang',
    shortName: 'RDPU',
    riskLabel: 'Rendah',
    riskColor: '#2563EB',
    yieldLabel: '+0,7% s.d. +1,3% / bln',
    minBuy: 50000,
    step: 50000,
    earlyFeeRate: 0,
    description: 'Imbal hasil stabil di atas deposito dan bisa dicairkan kapan saja tanpa penalti.'
  },
  {
    id: 'rdsaham',
    name: 'Reksa Dana Saham Indeks',
    shortName: 'Saham Indeks',
    riskLabel: 'Tinggi (Fluktuatif)',
    riskColor: '#D97706',
    yieldLabel: '-4% s.d. +7% / bln',
    minBuy: 100000,
    step: 50000,
    earlyFeeRate: 0,
    description: 'Potensi pertumbuhan jangka panjang paling tinggi, tapi nilainya bisa turun saat pasar koreksi. Jangan pakai uang sewa atau makan!'
  }
];

export const INSTRUMENT_MAP = Object.fromEntries(INVESTMENT_INSTRUMENTS.map(i => [i.id, i]));

export function createInvestmentState() {
  return {
    holdings: {
      deposito: { principal: 0, value: 0, monthsHeld: 0, lastBuyMonthKey: '' },
      rdpu:     { principal: 0, value: 0, monthsHeld: 0, lastBuyMonthKey: '' },
      rdsaham:  { principal: 0, value: 0, monthsHeld: 0, lastBuyMonthKey: '' }
    },
    lastSettledMonthKey: '',
    lastMarketHeadline: 'Pasar keuangan stabil — cocok mulai belajar menabung & diversifikasi sejak dini.',
    lastMarketMood: 'stabil',
    lastMonthReturn: 0,
    totalEarned: 0
  };
}

export function normalizeInvestment(raw) {
  const def = createInvestmentState();
  if (!raw || typeof raw !== 'object') return def;
  const holdings = {};
  for (const inst of INVESTMENT_INSTRUMENTS) {
    const h = raw.holdings?.[inst.id] || {};
    holdings[inst.id] = {
      principal: Math.max(0, Math.round(h.principal || 0)),
      value: Math.max(0, Math.round(h.value || 0)),
      monthsHeld: Math.max(0, Math.round(h.monthsHeld || 0)),
      lastBuyMonthKey: typeof h.lastBuyMonthKey === 'string' ? h.lastBuyMonthKey : ''
    };
  }
  return {
    holdings,
    lastSettledMonthKey: typeof raw.lastSettledMonthKey === 'string' ? raw.lastSettledMonthKey : '',
    lastMarketHeadline: typeof raw.lastMarketHeadline === 'string' ? raw.lastMarketHeadline : def.lastMarketHeadline,
    lastMarketMood: typeof raw.lastMarketMood === 'string' ? raw.lastMarketMood : 'stabil',
    lastMonthReturn: Math.round(raw.lastMonthReturn || 0),
    totalEarned: Math.round(raw.totalEarned || 0)
  };
}

export function getTotalPortfolioValue(invState) {
  const norm = normalizeInvestment(invState);
  return Object.values(norm.holdings).reduce((s, h) => s + h.value, 0);
}

export function getTotalPrincipal(invState) {
  const norm = normalizeInvestment(invState);
  return Object.values(norm.holdings).reduce((s, h) => s + h.principal, 0);
}

export function getUnrealizedGain(invState) {
  return getTotalPortfolioValue(invState) - getTotalPrincipal(invState);
}

/**
 * Buy an investment instrument (pure state update; caller records ledger entry).
 */
export function buyInvestment(invState, instrumentId, amount, month = 1, year = 1) {
  const inst = INSTRUMENT_MAP[instrumentId];
  const amt = Math.round(Number(amount) || 0);
  if (!inst) return { ok: false, error: 'Instrumen tidak ditemukan.' };
  if (amt < inst.minBuy) {
    return { ok: false, error: `Minimal pembelian ${inst.shortName} adalah Rp${inst.minBuy.toLocaleString('id-ID')}.` };
  }
  const cur = normalizeInvestment(invState);
  const h = cur.holdings[instrumentId];
  const monthKey = `${year}-${month}`;
  const next = {
    ...cur,
    holdings: {
      ...cur.holdings,
      [instrumentId]: {
        principal: h.principal + amt,
        value: h.value + amt,
        monthsHeld: h.monthsHeld,
        lastBuyMonthKey: monthKey
      }
    }
  };
  return { ok: true, investment: next, instrument: inst, amount: amt };
}

/**
 * Sell / redeem from an investment instrument (pure state update; caller records ledger entry).
 */
export function sellInvestment(invState, instrumentId, amount, month = 1, year = 1) {
  const inst = INSTRUMENT_MAP[instrumentId];
  if (!inst) return { ok: false, error: 'Instrumen tidak ditemukan.' };
  const cur = normalizeInvestment(invState);
  const h = cur.holdings[instrumentId];
  if (h.value <= 0) return { ok: false, error: `Saldo ${inst.shortName} kamu masih Rp0.` };

  const reqAmt = amount === 'all' ? h.value : Math.min(h.value, Math.max(0, Math.round(Number(amount) || 0)));
  if (reqAmt <= 0) return { ok: false, error: 'Nominal pencairan tidak valid.' };

  const monthKey = `${year}-${month}`;
  const isEarlyDeposito = instrumentId === 'deposito' && h.monthsHeld < 1 && h.lastBuyMonthKey === monthKey;
  const fee = isEarlyDeposito ? Math.round(reqAmt * inst.earlyFeeRate) : 0;
  const netPayout = Math.max(0, reqAmt - fee);

  // Reduce principal proportionally
  const ratio = h.value > 0 ? (reqAmt / h.value) : 1;
  const newVal = Math.max(0, h.value - reqAmt);
  const newPrincipal = newVal === 0 ? 0 : Math.max(0, Math.round(h.principal * (1 - ratio)));

  const next = {
    ...cur,
    holdings: {
      ...cur.holdings,
      [instrumentId]: {
        principal: newPrincipal,
        value: newVal,
        monthsHeld: newVal === 0 ? 0 : h.monthsHeld,
        lastBuyMonthKey: h.lastBuyMonthKey
      }
    }
  };

  return {
    ok: true,
    investment: next,
    instrument: inst,
    grossRedeemed: reqAmt,
    fee,
    netPayout
  };
}

function hashMonthSeed(month, year, seed = 42) {
  let n = ((year * 37 + month * 101 + (seed || 42) * 17) ^ 0x5bd1e995) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) >>> 0;
  n = (n ^ (n >>> 12)) >>> 0;
  return (n % 10000) / 10000; // [0..1)
}

/**
 * Settle monthly compounding returns on 1st of a new month.
 * Deterministic per (year, month, seed) and idempotent per monthKey!
 */
export function settleMonthlyInvestments(invState, newMonth, year = 1, seed = 42) {
  const cur = normalizeInvestment(invState);
  const monthKey = `${year}-${newMonth}`;
  if (cur.lastSettledMonthKey === monthKey) {
    return { settled: false, investment: cur, totalDelta: 0, breakdown: [], marketMood: cur.lastMarketMood, headline: cur.lastMarketHeadline };
  }

  const r = hashMonthSeed(newMonth, year, seed);
  let marketMood = 'stabil';
  let sahamRate = 0.02;
  let rdpuRate = 0.01;
  let headline = 'Pasar keuangan bulan ini bergerak stabil — deposito dan pasar uang tumbuh konsisten.';

  if (r >= 0.72) {
    marketMood = 'menguat';
    sahamRate = 0.045 + ((r - 0.72) / 0.28) * 0.025; // +4.5% .. +7.0%
    rdpuRate = 0.012;
    headline = 'Kabar Pasar: Sektor pangan & ritel menguat bulan ini — Reksa Dana Saham melonjak positif!';
  } else if (r >= 0.30) {
    marketMood = 'stabil';
    sahamRate = 0.01 + ((r - 0.30) / 0.42) * 0.025; // +1.0% .. +3.5%
    rdpuRate = 0.01;
    headline = 'Kabar Pasar: Ekonomi tumbuh tenang bulan ini — seluruh portofolio mencatat imbal hasil sehat.';
  } else {
    marketMood = 'koreksi';
    sahamRate = -0.04 + (r / 0.30) * 0.025; // -4.0% .. -1.5%
    rdpuRate = 0.008;
    headline = 'Kabar Pasar: Pasar saham sempat terkoreksi bulan ini — untung porsi Deposito & RDPU tetap tumbuh aman!';
  }

  const rates = {
    deposito: 0.006,
    rdpu: rdpuRate,
    rdsaham: sahamRate
  };

  const nextHoldings = {};
  const breakdown = [];
  let totalDelta = 0;

  for (const inst of INVESTMENT_INSTRUMENTS) {
    const h = cur.holdings[inst.id];
    if (h.value <= 0) {
      nextHoldings[inst.id] = { ...h };
      continue;
    }
    const rate = rates[inst.id];
    let delta = Math.round(h.value * rate);
    // Clamp loss so value never drops below 0
    if (h.value + delta < 0) delta = -h.value;
    const newVal = h.value + delta;
    nextHoldings[inst.id] = {
      ...h,
      value: newVal,
      monthsHeld: h.monthsHeld + 1
    };
    totalDelta += delta;
    breakdown.push({
      id: inst.id,
      name: inst.shortName,
      ratePct: Math.round(rate * 1000) / 10,
      delta,
      newValue: newVal
    });
  }

  const next = {
    holdings: nextHoldings,
    lastSettledMonthKey: monthKey,
    lastMarketHeadline: headline,
    lastMarketMood: marketMood,
    lastMonthReturn: totalDelta,
    totalEarned: cur.totalEarned + totalDelta
  };

  return {
    settled: true,
    investment: next,
    totalDelta,
    breakdown,
    marketMood,
    headline
  };
}

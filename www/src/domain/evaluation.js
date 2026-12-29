/**
 * evaluation.js — Monthly & End-of-phase financial evaluation for Life Journey (v14.0).
 * Now computes REAL budget adherence against player's monthly budget targets!
 */

import { getTotalIncome, getTotalExpense, getCash, getSavings } from './ledger.js';

const BUDGET_TO_LEDGER_CATS = {
  makan: ['jajan'],
  transport: ['transportasi'],
  pendidikan: ['sekolah', 'pendidikan', 'sewa'],
  hiburan: ['hiburan', 'gym', 'perawatanDiri', 'lainLain', 'komunikasi']
};

/**
 * Evaluate monthly budget adherence comparing actual expenses & savings vs planned budget.
 */
export function evaluateBudgetAdherence(ledger, month, budget = null) {
  if (!budget || typeof budget !== 'object' || !Object.values(budget).some(v => Number(v) > 0)) {
    return { hasBudget: false, adherenceScore: 1.0, overBudgetCategories: [], rows: [] };
  }

  const rows = [];
  const overBudgetCategories = [];

  for (const [bKey, ledgerCats] of Object.entries(BUDGET_TO_LEDGER_CATS)) {
    const planned = Math.max(0, Number(budget[bKey]) || 0);
    const actual = ledgerCats.reduce((sum, cid) => sum + getTotalExpense(ledger, month, cid), 0);
    const over = planned > 0 && actual > planned * 1.05;
    if (over) overBudgetCategories.push(bKey);
    rows.push({ key: bKey, planned, actual, over });
  }

  const plannedSavings = Math.max(0, Number(budget.tabungan) || 0);
  const actualSavings = (ledger?.entries || [])
    .filter(e => (e.month || 1) === month && e.kind === 'savings_deposit')
    .reduce((sum, e) => sum + (e.lines?.find(l => l.side === 'D')?.amount || 0), 0);
  const metSavings = plannedSavings <= 0 || actualSavings >= plannedSavings * 0.8;
  rows.push({ key: 'tabungan', planned: plannedSavings, actual: actualSavings, over: !metSavings, isSavings: true });

  const totalChecks = rows.length;
  const passedChecks = rows.filter(r => !r.over).length;
  const adherenceScore = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) / 100 : 1.0;

  return { hasBudget: true, adherenceScore, overBudgetCategories, rows };
}

/**
 * Evaluate a single month (including real budget adherence when budget is supplied!).
 * @param {object} ledger
 * @param {number} month
 * @param {object} [config]
 * @param {object|null} [budget]
 * @returns {object} month summary
 */
export function evaluateMonth(ledger, month, config = {}, budget = null) {
  const income = getTotalIncome(ledger, month);
  const expense = getTotalExpense(ledger, month);
  const categories = config?.categories ?? {};

  const categoryBreakdown = Object.keys(categories).map(catId => ({
    categoryId: catId,
    name: categories[catId],
    amount: getTotalExpense(ledger, month, catId),
  }));

  const netSaved = income - expense;
  const budgetReport = evaluateBudgetAdherence(ledger, month, budget || config?.budget || null);

  return {
    month,
    income,
    expense,
    netSaved,
    categoryBreakdown,
    budgetReport,
    budgetAdherence: budgetReport.adherenceScore
  };
}

/**
 * Evaluate full Phase 1 (all months).
 * @param {object} ledger
 * @param {object} config
 * @param {object|null} [budget]
 * @returns {object} phase1Result
 */
export function evaluatePhase1(ledger, config = {}, budget = null) {
  const months = config?.months ?? 2;
  const monthResults = [];

  for (let m = 1; m <= months; m++) {
    monthResults.push(evaluateMonth(ledger, m, config, budget));
  }

  const totalIncome = getTotalIncome(ledger);
  const totalExpense = getTotalExpense(ledger);
  const finalCash = getCash(ledger);
  const finalSavings = getSavings(ledger);

  const savingsRate = totalIncome > 0 ? finalSavings / totalIncome : 0;

  const wantsCategories = ['jajan', 'hiburan', 'perawatanDiri'];
  const wantsSpend = wantsCategories.reduce(
    (sum, cat) => sum + getTotalExpense(ledger, null, cat),
    0
  );
  const wantsRatio = totalExpense > 0 ? wantsSpend / totalExpense : 0;

  const budgetAdherence = monthResults.length > 0
    ? Math.round((monthResults.reduce((s, r) => s + (r.budgetAdherence ?? 1), 0) / monthResults.length) * 100) / 100
    : 1.0;

  let rating;
  const thresholds = config.savingsRateThresholds ?? { great: 0.15, good: 0.08 };
  const labels = config.savingsRateLabels ?? { great: 'Sangat Baik', good: 'Cukup Baik', poor: 'Perlu Berlatih' };

  if (savingsRate >= thresholds.great && budgetAdherence >= 0.75) {
    rating = labels.great;
  } else if (savingsRate >= thresholds.good) {
    rating = labels.good;
  } else {
    rating = labels.poor;
  }

  const keyDecisions = ledger.entries
    .filter(e => e.kind === 'expense' && e.description)
    .slice(-10)
    .map(e => ({ description: e.description, amount: e.lines.find(l => l.side === 'K')?.amount ?? 0, categoryId: e.categoryId }));

  return {
    totalIncome,
    totalExpense,
    finalCash,
    finalSavings,
    savingsRate,
    wantsRatio,
    budgetAdherence,
    rating,
    monthResults,
    keyDecisions,
  };
}

/**
 * ledger.js — Double-entry ledger engine for Life Journey (v7).
 *
 * Rules:
 *  - Every entry must balance: Σ Debit == Σ Kredit
 *  - Kas Pribadi cannot go negative
 *  - Tabungan cannot go negative
 *  - All amounts are integer rupiah (no floats)
 *  - Ledger is append-only; never mutate existing entries
 */

import { AccountId, CATEGORY_ACCOUNT_MAP, ACCOUNT_MAP } from './accounts.js';

let _entryCounter = 0;

/** Create an empty ledger */
export function createLedger() {
  return { entries: [] };
}

/**
 * Validate and add an entry to the ledger.
 * @param {object} ledger
 * @param {object} entry - { id?, day, month, categoryId?, kind, description, lines }
 * @returns {{ ledger: object, error: string|null, ok: boolean }}
 */
export function addEntry(ledger, entry) {
  const safeLedger = ledger && Array.isArray(ledger.entries) ? ledger : createLedger();

  // Validate lines balance
  const sumD = entry.lines
    .filter(l => l.side === 'D')
    .reduce((s, l) => s + l.amount, 0);
  const sumK = entry.lines
    .filter(l => l.side === 'K')
    .reduce((s, l) => s + l.amount, 0);

  if (sumD !== sumK) {
    return { ledger: safeLedger, ok: false, error: `Entry tidak balance: D=${sumD} K=${sumK}` };
  }

  // Check integer
  for (const line of entry.lines) {
    if (!Number.isInteger(line.amount) || line.amount < 0) {
      return { ledger: safeLedger, ok: false, error: `Jumlah harus bilangan bulat non-negatif: ${line.amount}` };
    }
  }

  // Build tentative new ledger to test for negative balances
  const newEntry = {
    id: entry.id ?? `E${++_entryCounter}`,
    day: entry.day,
    month: entry.month,
    minuteOfDay: entry.minuteOfDay ?? 360,
    categoryId: entry.categoryId ?? null,
    kind: entry.kind,
    description: entry.description,
    lines: entry.lines.map(l => ({ accountId: l.accountId, side: l.side, amount: l.amount })),
  };

  const tentativeLedger = { entries: [...safeLedger.entries, newEntry] };

  if (getBalance(tentativeLedger, AccountId.KAS_PRIBADI) < 0) {
    return { ledger: safeLedger, ok: false, error: 'Saldo Kas Pribadi tidak boleh negatif.' };
  }
  if (getBalance(tentativeLedger, AccountId.TABUNGAN) < 0) {
    return { ledger: safeLedger, ok: false, error: 'Saldo Tabungan tidak boleh negatif.' };
  }
  if (getBalance(tentativeLedger, AccountId.INVESTASI) < 0) {
    return { ledger: safeLedger, ok: false, error: 'Saldo Investasi tidak boleh negatif.' };
  }

  return { ledger: tentativeLedger, ok: true, error: null };
}

/**
 * Calculate the balance of an account from all entries.
 * Assets/Expenses: D increases, K decreases.
 * Equity/Revenue: K increases, D decreases.
 */
export function getBalance(ledger, accountId) {
  if (!ledger || !Array.isArray(ledger.entries)) return 0;

  const accDef = ACCOUNT_MAP[accountId];
  const isDebitNormal = accDef
    ? accDef.normal === 'D'
    : [
        AccountId.KAS_PRIBADI,
        AccountId.TABUNGAN,
        AccountId.BEBAN_JAJAN,
        AccountId.BEBAN_TRANSPORTASI,
        AccountId.BEBAN_SEKOLAH,
        AccountId.BEBAN_PERAWATAN_DIRI,
        AccountId.BEBAN_HIBURAN,
        AccountId.BEBAN_KOMUNIKASI,
        AccountId.BEBAN_GYM,
        AccountId.BEBAN_SEWA,
        AccountId.BEBAN_PENDIDIKAN,
        AccountId.BEBAN_LAIN,
      ].includes(accountId);

  let balance = 0;
  for (const entry of ledger.entries) {
    for (const line of entry.lines) {
      if (line.accountId !== accountId) continue;
      if (isDebitNormal) {
        balance += line.side === 'D' ? line.amount : -line.amount;
      } else {
        balance += line.side === 'K' ? line.amount : -line.amount;
      }
    }
  }
  return balance;
}

/** Current cash balance */
export function getCash(ledger) {
  return getBalance(ledger, AccountId.KAS_PRIBADI);
}

/** Current savings balance */
export function getSavings(ledger) {
  return getBalance(ledger, AccountId.TABUNGAN);
}

/** Current investment portfolio balance in ledger */
export function getInvestmentBalance(ledger) {
  return getBalance(ledger, AccountId.INVESTASI);
}

/**
 * Total income (revenue accounts) for a month (optional).
 */
export function getTotalIncome(ledger, month = null) {
  if (!ledger || !Array.isArray(ledger.entries)) return 0;
  const revenueAccounts = [
    AccountId.UANG_SAKU,
    AccountId.BONUS,
    AccountId.PENDAPATAN_GAJI,
    AccountId.PENDAPATAN_SAMBILAN,
    AccountId.PENDAPATAN_REZEKI,
    AccountId.PENDAPATAN_INVESTASI,
  ];
  let total = 0;
  for (const entry of ledger.entries) {
    if (month !== null && entry.month !== month) continue;
    for (const line of entry.lines) {
      if (revenueAccounts.includes(line.accountId) && line.side === 'K') {
        total += line.amount;
      }
    }
  }
  return total;
}

/**
 * Total expenses for a month and/or category.
 */
export function getTotalExpense(ledger, month = null, categoryId = null) {
  if (!ledger || !Array.isArray(ledger.entries)) return 0;
  const expenseAccounts = [
    AccountId.BEBAN_JAJAN,
    AccountId.BEBAN_TRANSPORTASI,
    AccountId.BEBAN_SEKOLAH,
    AccountId.BEBAN_PERAWATAN_DIRI,
    AccountId.BEBAN_HIBURAN,
    AccountId.BEBAN_KOMUNIKASI,
    AccountId.BEBAN_GYM,
    AccountId.BEBAN_SEWA,
    AccountId.BEBAN_PENDIDIKAN,
    AccountId.BEBAN_LAIN,
  ];
  let total = 0;
  for (const entry of ledger.entries) {
    if (month !== null && entry.month !== month) continue;
    if (categoryId !== null && entry.categoryId !== categoryId) continue;
    for (const line of entry.lines) {
      if (expenseAccounts.includes(line.accountId) && line.side === 'D') {
        total += line.amount;
      }
    }
  }
  return total;
}

/** Net worth = Cash + Savings + Investments */
export function getNetWorth(ledger) {
  return getCash(ledger) + getSavings(ledger) + getInvestmentBalance(ledger);
}

/** Create allowance entry: Rp1.000.000 uang saku per month */
export function createAllowanceEntry(day, month, minuteOfDay = 360, amount = 1000000) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'allowance',
    description: 'Uang saku bulanan',
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI, side: 'D', amount: safeAmt },
      { accountId: AccountId.UANG_SAKU,   side: 'K', amount: safeAmt },
    ],
  };
}

/** Create expense entry: pay from cash to expense account. */
export function createExpenseEntry(day, month, categoryId, amount, description, minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  const bebanAccount = CATEGORY_ACCOUNT_MAP[categoryId] ?? AccountId.BEBAN_LAIN;
  return {
    day,
    month,
    minuteOfDay,
    kind: 'expense',
    description,
    categoryId,
    lines: [
      { accountId: bebanAccount,          side: 'D', amount: safeAmt },
      { accountId: AccountId.KAS_PRIBADI, side: 'K', amount: safeAmt },
    ],
  };
}

/** Create savings deposit entry: transfer from kas to tabungan. */
export function createSavingsDepositEntry(day, month, amount, minuteOfDay = 360, description = 'Setor tabungan') {
  const safeAmt = Math.max(0, Math.round(amount));
  const safeMin = typeof minuteOfDay === 'number' && Number.isFinite(minuteOfDay) ? minuteOfDay : 360;
  return {
    day,
    month,
    minuteOfDay: safeMin,
    kind: 'savings_deposit',
    description: typeof description === 'string' && description ? description : 'Setor tabungan',
    categoryId: null,
    lines: [
      { accountId: AccountId.TABUNGAN,    side: 'D', amount: safeAmt },
      { accountId: AccountId.KAS_PRIBADI, side: 'K', amount: safeAmt },
    ],
  };
}

/** Create savings withdraw entry: transfer from tabungan to kas. */
export function createSavingsWithdrawEntry(day, month, amount, minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'savings_withdraw',
    description: 'Tarik tabungan',
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI, side: 'D', amount: safeAmt },
      { accountId: AccountId.TABUNGAN,    side: 'K', amount: safeAmt },
    ],
  };
}

/** Create income entry (bonus/windfall): credit revenue, debit kas. */
export function createIncomeEntry(day, month, amount, description, minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'income',
    description,
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI, side: 'D', amount: safeAmt },
      { accountId: AccountId.BONUS,       side: 'K', amount: safeAmt },
    ],
  };
}

/** Create Masjid rezeki blessing income entry from parents */
export function createRezekiEntry(day, month, amount, description = 'Rezeki tambahan dari Orang Tua (Berkah Doa)', minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'rezeki',
    description,
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI,       side: 'D', amount: safeAmt },
      { accountId: AccountId.PENDAPATAN_REZEKI, side: 'K', amount: safeAmt },
    ],
  };
}

/** Create salary or part-time income entry (Post-SMA) */
export function createSalaryEntry(day, month, amount, description, minuteOfDay = 360, isPartTime = false) {
  const safeAmt = Math.max(0, Math.round(amount));
  const revAcc = isPartTime ? AccountId.PENDAPATAN_SAMBILAN : AccountId.PENDAPATAN_GAJI;
  return {
    day,
    month,
    minuteOfDay,
    kind: isPartTime ? 'part_time_income' : 'salary',
    description,
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI, side: 'D', amount: safeAmt },
      { accountId: revAcc,                side: 'K', amount: safeAmt },
    ],
  };
}

/** Create monthly rent expense entry (Post-SMA housing) */
export function createRentEntry(day, month, amount, housingName = 'Sewa Hunian', minuteOfDay = 360) {
  return createExpenseEntry(day, month, 'sewa', amount, `Sewa bulanan: ${housingName}`, minuteOfDay);
}

/** Create monthly college tuition (UKT/SPP) expense entry (Post-SMA college) */
export function createTuitionEntry(day, month, amount, tierName = 'SPP Kuliah', minuteOfDay = 360) {
  return createExpenseEntry(day, month, 'pendidikan', amount, `Biaya Kuliah: ${tierName}`, minuteOfDay);
}

/** Move cash into investment instrument (Debit INVESTASI, Credit KAS_PRIBADI). */
export function createInvestmentBuyEntry(day, month, amount, instrumentName = 'Investasi', minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'invest_buy',
    description: `Beli ${instrumentName}`,
    categoryId: null,
    lines: [
      { accountId: AccountId.INVESTASI,   side: 'D', amount: safeAmt },
      { accountId: AccountId.KAS_PRIBADI, side: 'K', amount: safeAmt },
    ],
  };
}

/** Redeem investment instrument back to cash (Debit KAS_PRIBADI, Credit INVESTASI). */
export function createInvestmentSellEntry(day, month, amount, instrumentName = 'Investasi', minuteOfDay = 360) {
  const safeAmt = Math.max(0, Math.round(amount));
  return {
    day,
    month,
    minuteOfDay,
    kind: 'invest_sell',
    description: `Cairkan ${instrumentName}`,
    categoryId: null,
    lines: [
      { accountId: AccountId.KAS_PRIBADI, side: 'D', amount: safeAmt },
      { accountId: AccountId.INVESTASI,   side: 'K', amount: safeAmt },
    ],
  };
}

/** Record monthly investment yield gain (>0) or market correction loss (<0). */
export function createInvestmentReturnEntry(day, month, deltaAmount, description = 'Imbal hasil bulanan investasi', minuteOfDay = 360) {
  const rounded = Math.round(deltaAmount || 0);
  if (rounded >= 0) {
    return {
      day,
      month,
      minuteOfDay,
      kind: 'invest_return',
      description,
      categoryId: null,
      lines: [
        { accountId: AccountId.INVESTASI,            side: 'D', amount: rounded },
        { accountId: AccountId.PENDAPATAN_INVESTASI, side: 'K', amount: rounded },
      ],
    };
  }
  const loss = Math.abs(rounded);
  return {
    day,
    month,
    minuteOfDay,
    kind: 'invest_loss',
    description,
    categoryId: null,
    lines: [
      { accountId: AccountId.BEBAN_INVESTASI, side: 'D', amount: loss },
      { accountId: AccountId.INVESTASI,       side: 'K', amount: loss },
    ],
  };
}

/**
 * Run accounting invariants against the ledger.
 * @param {object} ledger
 * @returns {{ pass: boolean, failures: string[] }}
 */
export function runInvariants(ledger) {
  const failures = [];

  for (const entry of ledger.entries) {
    const sumD = entry.lines.filter(l => l.side === 'D').reduce((s, l) => s + l.amount, 0);
    const sumK = entry.lines.filter(l => l.side === 'K').reduce((s, l) => s + l.amount, 0);
    if (sumD !== sumK) {
      failures.push(`Entry ${entry.id} tidak balance: D=${sumD} K=${sumK}`);
    }
  }

  if (getCash(ledger) < 0) {
    failures.push(`Kas Pribadi negatif: ${getCash(ledger)}`);
  }

  if (getSavings(ledger) < 0) {
    failures.push(`Tabungan negatif: ${getSavings(ledger)}`);
  }

  if (getInvestmentBalance(ledger) < 0) {
    failures.push(`Portofolio Investasi negatif: ${getInvestmentBalance(ledger)}`);
  }

  let totalD = 0;
  let totalK = 0;
  for (const entry of ledger.entries) {
    for (const line of entry.lines) {
      if (line.side === 'D') totalD += line.amount;
      else totalK += line.amount;
    }
  }
  if (totalD !== totalK) {
    failures.push(`Total ledger tidak balance: D=${totalD} K=${totalK}`);
  }

  return { pass: failures.length === 0, failures };
}

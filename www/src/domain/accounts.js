/**
 * accounts.js — Account constants for the double-entry ledger.
 * Life Journey v7: Supports both SMA phase and Post-SMA phase (gaji, sambilan, rezeki, sewa, pendidikan, gym).
 */

/** @enum {string} */
export const AccountId = {
  KAS_PRIBADI: 'KAS_PRIBADI',
  TABUNGAN: 'TABUNGAN',
  INVESTASI: 'INVESTASI',
  KEKAYAAN_BERSIH: 'KEKAYAAN_BERSIH',
  // Revenue accounts (Kredit-normal)
  UANG_SAKU: 'UANG_SAKU',
  BONUS: 'BONUS',
  PENDAPATAN_GAJI: 'PENDAPATAN_GAJI',
  PENDAPATAN_SAMBILAN: 'PENDAPATAN_SAMBILAN',
  PENDAPATAN_REZEKI: 'PENDAPATAN_REZEKI',
  PENDAPATAN_INVESTASI: 'PENDAPATAN_INVESTASI',
  // Expense accounts (Debit-normal)
  BEBAN_JAJAN: 'BEBAN_JAJAN',
  BEBAN_TRANSPORTASI: 'BEBAN_TRANSPORTASI',
  BEBAN_SEKOLAH: 'BEBAN_SEKOLAH',
  BEBAN_PERAWATAN_DIRI: 'BEBAN_PERAWATAN_DIRI',
  BEBAN_HIBURAN: 'BEBAN_HIBURAN',
  BEBAN_KOMUNIKASI: 'BEBAN_KOMUNIKASI',
  BEBAN_GYM: 'BEBAN_GYM',
  BEBAN_SEWA: 'BEBAN_SEWA',
  BEBAN_PENDIDIKAN: 'BEBAN_PENDIDIKAN',
  BEBAN_INVESTASI: 'BEBAN_INVESTASI',
  BEBAN_LAIN: 'BEBAN_LAIN',
};

/** Map categoryId → beban AccountId */
export const CATEGORY_ACCOUNT_MAP = {
  jajan: AccountId.BEBAN_JAJAN,
  transportasi: AccountId.BEBAN_TRANSPORTASI,
  bensin: AccountId.BEBAN_TRANSPORTASI,
  sekolah: AccountId.BEBAN_SEKOLAH,
  perawatanDiri: AccountId.BEBAN_PERAWATAN_DIRI,
  hiburan: AccountId.BEBAN_HIBURAN,
  komunikasi: AccountId.BEBAN_KOMUNIKASI,
  gym: AccountId.BEBAN_GYM,
  kebugaran: AccountId.BEBAN_GYM,
  sewa: AccountId.BEBAN_SEWA,
  hunian: AccountId.BEBAN_SEWA,
  pendidikan: AccountId.BEBAN_PENDIDIKAN,
  kuliah: AccountId.BEBAN_PENDIDIKAN,
  lainLain: AccountId.BEBAN_LAIN,
  // Direct AccountId passthrough support (+ legacy aliases)
  BEBAN_JAJAN: AccountId.BEBAN_JAJAN,
  BEBAN_TRANSPORTASI: AccountId.BEBAN_TRANSPORTASI,
  BEBAN_TRANSPORT: AccountId.BEBAN_TRANSPORTASI,
  BEBAN_SEKOLAH: AccountId.BEBAN_SEKOLAH,
  BEBAN_PERAWATAN_DIRI: AccountId.BEBAN_PERAWATAN_DIRI,
  BEBAN_PRIBADI: AccountId.BEBAN_PERAWATAN_DIRI,
  BEBAN_HIBURAN: AccountId.BEBAN_HIBURAN,
  BEBAN_KOMUNIKASI: AccountId.BEBAN_KOMUNIKASI,
  BEBAN_GYM: AccountId.BEBAN_GYM,
  BEBAN_SEWA: AccountId.BEBAN_SEWA,
  BEBAN_PENDIDIKAN: AccountId.BEBAN_PENDIDIKAN,
  BEBAN_LAIN: AccountId.BEBAN_LAIN,
};

/**
 * Account definitions.
 * type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
 * normal: 'D' (debit-normal) | 'K' (kredit-normal)
 */
export const ACCOUNTS = [
  { id: AccountId.KAS_PRIBADI,          name: 'Kas Pribadi',          type: 'asset',   normal: 'D' },
  { id: AccountId.TABUNGAN,             name: 'Tabungan',             type: 'asset',   normal: 'D' },
  { id: AccountId.INVESTASI,            name: 'Portofolio Investasi', type: 'asset',   normal: 'D' },
  { id: AccountId.KEKAYAAN_BERSIH,      name: 'Kekayaan Bersih',      type: 'equity',  normal: 'K' },
  { id: AccountId.UANG_SAKU,            name: 'Uang Saku',            type: 'revenue', normal: 'K' },
  { id: AccountId.BONUS,                name: 'Bonus',                type: 'revenue', normal: 'K' },
  { id: AccountId.PENDAPATAN_GAJI,      name: 'Gaji Kerja',           type: 'revenue', normal: 'K' },
  { id: AccountId.PENDAPATAN_SAMBILAN,  name: 'Kerja Sambilan',       type: 'revenue', normal: 'K' },
  { id: AccountId.PENDAPATAN_REZEKI,    name: 'Rezeki Orang Tua',     type: 'revenue', normal: 'K' },
  { id: AccountId.PENDAPATAN_INVESTASI, name: 'Imbal Hasil Investasi',type: 'revenue', normal: 'K' },
  { id: AccountId.BEBAN_JAJAN,          name: 'Beban Jajan',          type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_TRANSPORTASI,   name: 'Beban Transportasi',   type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_SEKOLAH,        name: 'Beban Sekolah',        type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_PERAWATAN_DIRI, name: 'Beban Perawatan Diri', type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_HIBURAN,        name: 'Beban Hiburan',        type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_KOMUNIKASI,     name: 'Beban Komunikasi',     type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_GYM,            name: 'Beban Kebugaran/Gym',  type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_SEWA,           name: 'Beban Sewa Hunian',    type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_PENDIDIKAN,     name: 'Beban Kuliah/UKT',     type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_INVESTASI,      name: 'Koreksi / Biaya Investasi', type: 'expense', normal: 'D' },
  { id: AccountId.BEBAN_LAIN,           name: 'Beban Lain-lain',      type: 'expense', normal: 'D' },
];

export const ACCOUNT_MAP = Object.fromEntries(ACCOUNTS.map(a => [a.id, a]));

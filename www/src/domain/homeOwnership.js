/**
 * homeOwnership.js — Dream Home Ownership (Tunai / KPR) & Room Theme Customization (Life Journey v26.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 */

export const DREAM_HOME_CASH_PRICE = 12000000;
export const DREAM_HOME_KPR_DP = 3000000;
export const DREAM_HOME_KPR_MONTHS = 18;
export const DREAM_HOME_KPR_INSTALLMENT = 500000;
export const DREAM_HOME_KPR_TOTAL = DREAM_HOME_KPR_DP + DREAM_HOME_KPR_MONTHS * DREAM_HOME_KPR_INSTALLMENT;

export const ROOM_THEMES = [
  { id: 'minimalis_kayu', name: 'Minimalis Kayu Hangat', swatch: '#D2A97B', price: 0, desc: 'Nuansa kayu hangat ala Citampi yang bersih dan menenangkan.' },
  { id: 'modern_pastel', name: 'Modern Pastel Cerah', swatch: '#F5E1E9', price: 150000, desc: 'Nuansa cerah lembut dengan dekorasi estetik kekinian.' },
  { id: 'eksekutif_navy', name: 'Eksekutif Elegan', swatch: '#D8E2EE', price: 250000, desc: 'Nuansa biru abu modern ala profesional muda sukses.' },
  { id: 'taman_tropis', name: 'Taman Tropis Segar', swatch: '#DCE8E2', price: 200000, desc: 'Hijau sejuk dengan aksen tanaman hias dalam ruangan.' }
];

export function createOwnershipState() {
  return {
    owned: false,
    method: null,          // null | 'tunai' | 'kpr'
    kprRemaining: 0,
    kprMonthlyPayment: 0,
    activeTheme: 'minimalis_kayu',
    unlockedThemes: ['minimalis_kayu'],
    purchasedDate: null
  };
}

export function normalizeOwnership(raw) {
  const def = createOwnershipState();
  if (!raw || typeof raw !== 'object') return def;
  const validThemes = new Set(ROOM_THEMES.map(t => t.id));
  const unlocked = Array.isArray(raw.unlockedThemes)
    ? [...new Set(['minimalis_kayu', ...raw.unlockedThemes.filter(t => validThemes.has(t))])]
    : ['minimalis_kayu'];
  const active = validThemes.has(raw.activeTheme) ? raw.activeTheme : 'minimalis_kayu';
  return {
    owned: Boolean(raw.owned),
    method: raw.method === 'tunai' || raw.method === 'kpr' ? raw.method : null,
    kprRemaining: Math.max(0, Math.round(Number(raw.kprRemaining) || 0)),
    kprMonthlyPayment: Math.max(0, Math.round(Number(raw.kprMonthlyPayment) || 0)),
    activeTheme: unlocked.includes(active) ? active : 'minimalis_kayu',
    unlockedThemes: unlocked,
    purchasedDate: typeof raw.purchasedDate === 'string' ? raw.purchasedDate : null
  };
}

export function buyDreamHomeCash(ownershipState, dateLabel = 'Tahun 2') {
  const cur = normalizeOwnership(ownershipState);
  if (cur.owned) return { ok: false, ownership: cur, reason: 'Kamu sudah memiliki Rumah Impian!' };
  return {
    ok: true,
    cost: DREAM_HOME_CASH_PRICE,
    ownership: {
      ...cur,
      owned: true,
      method: 'tunai',
      kprRemaining: 0,
      kprMonthlyPayment: 0,
      purchasedDate: dateLabel
    }
  };
}

export function buyDreamHomeKpr(ownershipState, dateLabel = 'Tahun 2') {
  const cur = normalizeOwnership(ownershipState);
  if (cur.owned) return { ok: false, ownership: cur, reason: 'Kamu sudah memiliki Rumah Impian!' };
  return {
    ok: true,
    dpCost: DREAM_HOME_KPR_DP,
    ownership: {
      ...cur,
      owned: true,
      method: 'kpr',
      kprRemaining: DREAM_HOME_KPR_TOTAL - DREAM_HOME_KPR_DP,
      kprMonthlyPayment: DREAM_HOME_KPR_INSTALLMENT,
      purchasedDate: dateLabel
    }
  };
}

export function payKprInstallment(ownershipState, amount = null) {
  const cur = normalizeOwnership(ownershipState);
  if (!cur.owned || cur.kprRemaining <= 0) {
    return { ok: false, ownership: cur, paid: 0, cleared: true, reason: 'KPR sudah lunas!' };
  }
  const pay = Math.min(cur.kprRemaining, Math.max(0, Math.round(amount || cur.kprMonthlyPayment || DREAM_HOME_KPR_INSTALLMENT)));
  const rem = cur.kprRemaining - pay;
  return {
    ok: true,
    paid: pay,
    cleared: rem <= 0,
    ownership: {
      ...cur,
      kprRemaining: rem,
      kprMonthlyPayment: rem <= 0 ? 0 : cur.kprMonthlyPayment
    }
  };
}

export function unlockOrApplyTheme(ownershipState, themeId) {
  const cur = normalizeOwnership(ownershipState);
  const theme = ROOM_THEMES.find(t => t.id === themeId);
  if (!theme) return { ok: false, ownership: cur, reason: 'Tema kamar tidak ditemukan.' };
  const already = cur.unlockedThemes.includes(themeId);
  return {
    ok: true,
    cost: already ? 0 : theme.price,
    alreadyUnlocked: already,
    theme,
    ownership: {
      ...cur,
      unlockedThemes: already ? cur.unlockedThemes : [...cur.unlockedThemes, themeId],
      activeTheme: themeId
    }
  };
}

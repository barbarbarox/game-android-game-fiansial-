/**
 * persistence.js — LocalStorage save/load with schema validation (Life Journey v7 / Schema v4).
 * Supports lj_save_v4 with seamless auto-migration from lj_save_v3/v2/v1.
 * Wraps all access in try/catch. Enforces 512KB size limit.
 */

import { validateSave, migrateSave, SCHEMA_VERSION } from './schema.js';

export const SAVE_KEY_V4 = 'lj_save_v4';
export const SAVE_KEY_V3 = 'lj_save_v3';
export const SAVE_KEY_V2 = 'lj_save_v2';
export const LEGACY_SAVE_KEYS = ['lj_save_v3', 'lj_save_v2', 'life_journey_save_v1', 'lj_save_v1'];
const MAX_SAVE_SIZE = 524288; // 512 KB

export function saveGame(state) {
  try {
    const data = { ...state, schemaVersion: SCHEMA_VERSION };
    const json = JSON.stringify(data);

    if (json.length > MAX_SAVE_SIZE) {
      return { success: false, error: `Data save terlalu besar (${json.length} > ${MAX_SAVE_SIZE} bytes)` };
    }

    localStorage.setItem(SAVE_KEY_V4, json);
    return { success: true };
  } catch (err) {
    console.warn('[persistence] saveGame error:', err);
    return { success: false, error: err.message ?? 'Gagal menyimpan.' };
  }
}

export function loadGame() {
  try {
    let raw = localStorage.getItem(SAVE_KEY_V4);
    let fromLegacy = false;

    if (!raw) {
      for (const legacyKey of LEGACY_SAVE_KEYS) {
        raw = localStorage.getItem(legacyKey);
        if (raw) {
          fromLegacy = true;
          break;
        }
      }
    }

    if (!raw) {
      return { success: false, error: 'Tidak ada save yang ditemukan.' };
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (parseErr) {
      return { success: false, error: 'Data save rusak (JSON tidak valid).' };
    }

    const { valid, errors } = validateSave(parsed);
    if (!valid) {
      console.warn('[persistence] Validasi save gagal:', errors);
      return { success: false, error: 'Data save tidak valid: ' + errors.join('; ') };
    }

    const migrated = migrateSave(parsed);

    if (fromLegacy) {
      saveGame(migrated);
    }

    return { success: true, state: migrated };
  } catch (err) {
    console.warn('[persistence] loadGame error:', err);
    return { success: false, error: err.message ?? 'Gagal memuat save.' };
  }
}

export function hasValidSave() {
  const result = loadGame();
  return result.success;
}

export function resetSave() {
  try {
    localStorage.removeItem(SAVE_KEY_V4);
    localStorage.removeItem(SAVE_KEY_V3);
    localStorage.removeItem(SAVE_KEY_V2);
    for (const legacyKey of LEGACY_SAVE_KEYS) {
      localStorage.removeItem(legacyKey);
    }
    return { success: true };
  } catch (err) {
    console.warn('[persistence] resetSave error:', err);
    return { success: false, error: err.message ?? 'Gagal menghapus save.' };
  }
}

const EXPORT_PREFIX = 'LJ95:';

function utf8ToBase64(str) {
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  return Buffer.from(str, 'utf8').toString('base64');
}

function base64ToUtf8(b64) {
  if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

/**
 * Export current game state into a portable, compact offline backup code (`LJ95:...`).
 * Works identically on Web and Android without any cloud database!
 */
export function exportSaveCode(state) {
  try {
    const data = { ...state, schemaVersion: SCHEMA_VERSION };
    const json = JSON.stringify(data);
    if (json.length > MAX_SAVE_SIZE) {
      return { success: false, code: null, error: 'Ukuran data save melebihi batas 512KB.' };
    }
    return { success: true, code: `${EXPORT_PREFIX}${utf8ToBase64(json)}`, error: null };
  } catch (err) {
    return { success: false, code: null, error: err.message ?? 'Gagal mengekspor kode save.' };
  }
}

/**
 * Import a portable save code (`LJ95:...` OR raw JSON), validate & migrate strictly,
 * and persist to localStorage.
 */
export function importSaveCode(rawInput) {
  try {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) {
      return { success: false, state: null, error: 'Kode save masih kosong.' };
    }
    if (trimmed.length > MAX_SAVE_SIZE * 2) {
      return { success: false, state: null, error: 'Kode save terlalu besar.' };
    }
    let jsonStr = trimmed;
    if (trimmed.startsWith(EXPORT_PREFIX)) {
      jsonStr = base64ToUtf8(trimmed.slice(EXPORT_PREFIX.length).replace(/\s+/g, ''));
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (_) {
      return { success: false, state: null, error: 'Format kode save rusak atau terpotong.' };
    }
    const { valid, errors } = validateSave(parsed);
    if (!valid) {
      return { success: false, state: null, error: 'Save tidak valid: ' + errors.join('; ') };
    }
    const migrated = migrateSave(parsed);
    const saveRes = saveGame(migrated);
    if (!saveRes.success) {
      return { success: false, state: null, error: saveRes.error || 'Gagal menyimpan data impor.' };
    }
    return { success: true, state: migrated, error: null };
  } catch (err) {
    return { success: false, state: null, error: err.message ?? 'Gagal mengimpor kode save.' };
  }
}

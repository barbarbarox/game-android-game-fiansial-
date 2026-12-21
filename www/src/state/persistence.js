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

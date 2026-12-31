/**
 * schema.js — Save-game schema definition and validation (Life Journey v7 / Schema v4).
 * Protects against tampered/corrupt LocalStorage data & migrates v1/v2/v3 cleanly.
 * Note: Father & Mother names are standardized to "Ayah" and "Ibu".
 */

import { normalizeStats } from '../domain/characterStats.js';
import { normalizeAffinity } from '../domain/affinity.js';
import { normalizeBlessing } from '../domain/blessing.js';
import { normalizeLifeStage } from '../domain/lifeStage.js';
import { normalizeHousing } from '../domain/housing.js';
import { normalizeCareer } from '../domain/career.js';
import { normalizeStoryState } from '../domain/story.js';
import { normalizeInventory } from '../domain/inventory.js';
import { normalizeInvestment } from '../domain/investment.js';
import { normalizeWardrobe } from '../domain/wardrobe.js';
import { normalizeAcademics } from '../domain/academics.js';
import { normalizeEquipment } from '../domain/equipment.js';
import { normalizeUmkm } from '../domain/umkm.js';
import { normalizeBank } from '../domain/bank.js';
import { normalizeOwnership } from '../domain/homeOwnership.js';
import { normalizeFestivals } from '../domain/festivals.js';
import { syncEndgameMissions } from '../domain/endgameMissions.js';

export const SCHEMA_VERSION = 9;

/** Whitelist of allowed top-level keys and their types. */
export const SAVE_SCHEMA = {
  schemaVersion: { type: 'number', required: true },
  playerName: { type: 'string', required: false, maxLen: 20 },
  fatherName: { type: 'string', required: false, maxLen: 20 },
  motherName: { type: 'string', required: false, maxLen: 20 },
  gender: { type: 'string', required: false, enum: ['m', 'f'] },
  character: { type: 'object', required: false },
  ledger: { type: 'object', required: true },
  clock: { type: 'object', required: true },
  budget: { type: 'object', required: false },
  missions: { type: 'array', required: false },
  gasoline: { type: 'number', required: false, min: 0, max: 100 },
  energy: { type: 'object', required: false },
  inventory: { type: 'any', required: false }, // supports both v3 array and v4 { hotbar, backpack }
  vehicle: { type: 'object', required: false },
  eventEngine: { type: 'object', required: false },
  flags: { type: 'object', required: false },
  seed: { type: 'number', required: false },
  eventsResolved: { type: 'number', required: false, min: 0 },
  savingsEver: { type: 'boolean', required: false },
  budgetSet: { type: 'boolean', required: false },
  month1NoBroke: { type: 'boolean', required: false },
  currentMap: { type: 'string', required: false },
  playerPos: { type: 'object', required: false },
  tutorial: { type: 'object', required: false },
  school: { type: 'object', required: false },
  // v7 / Schema v4 fields
  stats: { type: 'object', required: false },
  affinity: { type: 'object', required: false },
  blessing: { type: 'object', required: false },
  lifeStage: { type: 'object', required: false },
  housing: { type: 'object', required: false },
  career: { type: 'object', required: false },
  story: { type: 'object', required: false },
  // v15.0 / Schema v6 fields
  investment: { type: 'object', required: false },
  // v22–v23 / Schema v7 fields (Wardrobe & University Academics)
  wardrobe: { type: 'object', required: false },
  academics: { type: 'object', required: false },
  // v25.0 / Schema v8 fields (Equipment, UMKM Taman Danau & Bank Kota)
  equipment: { type: 'object', required: false },
  umkm: { type: 'object', required: false },
  bank: { type: 'object', required: false },
  // v26.0 / Schema v9 fields (Dream Home Ownership & Annual Festivals)
  ownership: { type: 'object', required: false },
  festivals: { type: 'object', required: false }
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function validateSave(data) {
  const errors = [];

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, errors: ['Save data harus berupa object.'] };
  }

  for (const key of Object.keys(data)) {
    if (FORBIDDEN_KEYS.has(key)) {
      errors.push(`Kunci terlarang ditemukan: ${key}`);
    }
  }

  if (typeof data.schemaVersion !== 'number' || data.schemaVersion < 1) {
    errors.push('schemaVersion tidak valid.');
  }

  const hasCharName = (typeof data.playerName === 'string' && data.playerName.length > 0) ||
                      (data.character && typeof data.character.name === 'string');
  if (!hasCharName) {
    errors.push('Nama karakter tidak ditemukan.');
  }

  const hasGender = (typeof data.gender === 'string') ||
                    (data.character && typeof data.character.gender === 'string');
  if (!hasGender) {
    errors.push('Gender karakter tidak ditemukan.');
  }

  for (const [key, def] of Object.entries(SAVE_SCHEMA)) {
    const value = data[key];

    if (value === undefined || value === null) {
      if (def.required) {
        errors.push(`Field wajib hilang: ${key}`);
      }
      continue;
    }

    if (def.type !== 'any') {
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      if (actualType !== def.type) {
        errors.push(`Field ${key} bertipe ${actualType}, diharapkan ${def.type}`);
        continue;
      }
    }

    if (def.type === 'string') {
      if (def.maxLen && value.length > def.maxLen) {
        errors.push(`Field ${key} terlalu panjang (maks ${def.maxLen}).`);
      }
      if (def.enum && !def.enum.includes(value)) {
        errors.push(`Field ${key} harus salah satu dari: ${def.enum.join(', ')}.`);
      }
    }

    if (def.type === 'number') {
      if (def.min !== undefined && value < def.min) {
        errors.push(`Field ${key} harus >= ${def.min}.`);
      }
      if (def.max !== undefined && value > def.max) {
        errors.push(`Field ${key} harus <= ${def.max}.`);
      }
      if (!Number.isFinite(value)) {
        errors.push(`Field ${key} harus bilangan finite.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Migrate save data (v1/v2/v3 -> v4).
 * Returns a clean, whitelisted object with full v7 domain structures.
 */
export function migrateSave(data) {
  const clean = Object.create(null);

  for (const key of Object.keys(SAVE_SCHEMA)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (key in data) {
      clean[key] = data[key];
    }
  }

  clean.schemaVersion = SCHEMA_VERSION;

  clean.eventsResolved = clean.eventsResolved ?? 0;
  clean.savingsEver = clean.savingsEver ?? false;
  clean.budgetSet = clean.budgetSet ?? false;
  clean.month1NoBroke = clean.month1NoBroke ?? false;
  clean.flags = clean.flags ?? {};
  clean.gasoline = clean.gasoline ?? 100;
  clean.missions = clean.missions ?? [];
  clean.budget = clean.budget ?? {};
  clean.currentMap = clean.currentMap ?? 'home';
  clean.school = clean.school ?? { attendanceMissed: 0, attendanceCount: 0 };

  clean.tutorial = clean.tutorial ? {
    active: Boolean(clean.tutorial.active),
    stepIndex: clean.tutorial.stepIndex ?? 0,
    completedSteps: clean.tutorial.completedSteps ?? [],
    completed: Boolean(clean.tutorial.completed),
    pausedClock: Boolean(clean.tutorial.pausedClock)
  } : {
    active: false,
    stepIndex: 20,
    completedSteps: [],
    completed: true,
    pausedClock: false
  };

  clean.energy = clean.energy ? {
    current: Math.max(0, Math.min(clean.energy.max ?? 100, Math.round(clean.energy.current ?? 100))),
    max: clean.energy.max ?? 100,
    exhaustionCount: clean.energy.exhaustionCount ?? 0,
    warn50Triggered: Boolean(clean.energy.warn50Triggered),
    warn25Triggered: Boolean(clean.energy.warn25Triggered)
  } : {
    current: 100,
    max: 100,
    exhaustionCount: 0,
    warn50Triggered: false,
    warn25Triggered: false
  };

  clean.inventory = normalizeInventory(clean.inventory);

  // Standardize character (Ayah & Ibu are fixed per user requirement)
  const charName = clean.character?.name || clean.playerName || 'Pemain';
  const charGender = (clean.character?.gender || clean.gender) === 'f' ? 'f' : 'm';
  clean.character = {
    name: charName,
    gender: charGender,
    hobbyId: clean.character?.hobbyId || null,
    fatherName: 'Ayah',
    motherName: 'Ibu'
  };
  clean.playerName = charName;
  clean.gender = charGender;
  clean.fatherName = 'Ayah';
  clean.motherName = 'Ibu';

  if (clean.clock) {
    const day = clean.clock.day ?? 1;
    const timeOfDay = clean.clock.timeOfDay ?? (clean.clock.gameMinutes ? clean.clock.gameMinutes % 1440 : 360);
    const gameMinutes = clean.clock.gameMinutes ?? (((day - 1) * 1440) + timeOfDay);

    clean.clock = {
      ...clean.clock,
      day,
      month: clean.clock.month ?? 1,
      year: clean.clock.year ?? 1,
      timeOfDay,
      gameMinutes,
      accumulatedMs: clean.clock.accumulatedMs ?? 0,
      totalDays: clean.clock.totalDays ?? (day - 1),
      paused: false,
      finished: Boolean(clean.clock.finished)
    };
  }

  // v7..v14 / Schema v5 domain defaults & normalization
  clean.stats = normalizeStats(clean.stats);
  clean.affinity = normalizeAffinity(clean.affinity);
  clean.blessing = normalizeBlessing(clean.blessing);
  clean.lifeStage = normalizeLifeStage(clean.lifeStage, clean.clock);
  clean.housing = normalizeHousing(clean.housing);
  clean.career = normalizeCareer(clean.career);
  clean.story = normalizeStoryState(clean.story);
  clean.investment = normalizeInvestment(clean.investment);
  clean.wardrobe = normalizeWardrobe(clean.wardrobe, clean.lifeStage);
  clean.academics = normalizeAcademics(clean.academics, clean.career);
  clean.equipment = normalizeEquipment(clean.equipment);
  clean.umkm = normalizeUmkm(clean.umkm);
  clean.bank = normalizeBank(clean.bank);
  clean.ownership = normalizeOwnership(clean.ownership);
  clean.festivals = normalizeFestivals(clean.festivals);

  // v14.0 Ensure Post-SMA saves automatically have missions M8-M13 available
  if (clean.lifeStage.stage === 'post_sma' && Array.isArray(clean.missions)) {
    const ids = new Set(clean.missions.map(m => m.id));
    const postSmaDefaults = [
      { id: 'M8', title: 'Naik Bus ke Pusat Kota & Kunjungi Kawasan Baru', completed: false },
      { id: 'M9', title: 'Pilih Jalur Kuliah/Kerja & Sewa Hunian Mandiri', completed: Boolean(clean.housing?.currentHousingId !== 'rumah_ortu' && (clean.career?.jobId || clean.career?.collegeTierId)) },
      { id: 'M10', title: 'Selesaikan 6 Shift Kerja atau 6 Sesi Kuliah', completed: ((clean.career?.shiftsCompleted || 0) + (clean.career?.classesAttended || 0)) >= 6 },
      { id: 'M11', title: 'Lunasi Tagihan Bulan Pertama Tanpa Tunggakan', completed: Boolean((clean.housing?.lastRentPaidMonth || 0) > 0 && !clean.housing?.rentOverdue) },
      { id: 'M12', title: 'Bangun Dana Darurat Minimal Rp2.000.000', completed: false },
      { id: 'M13', title: 'Buka Bab 5 & Tonggak Kemandirian Masa Depan', completed: Boolean(clean.story?.endingReached) }
    ];
    for (const pm of postSmaDefaults) {
      if (!ids.has(pm.id)) clean.missions.push(pm);
    }
    clean.missions = syncEndgameMissions(clean).missions;
  }

  return clean;
}

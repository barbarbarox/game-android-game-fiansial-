/**
 * CharacterCreate.js — Scene for character creation (Life Journey v7 / Schema v4).
 * Initializes full v7 state (6 stats, affinity Stage 3, Masjid blessing, age 17 SMA stage,
 * housing, career, story tracker) and launches into World with Chapter 0 Prolog!
 */

import { createCharacterModal } from '../../ui/characterCreate.js';
import { createStore } from '../../state/store.js';
import { createLedger } from '../../domain/ledger.js';
import { createInventory } from '../../domain/inventory.js';
import { createCharacterStats, getEffectiveMaxEnergy } from '../../domain/characterStats.js';
import { createInitialAffinity } from '../../domain/affinity.js';
import { createBlessingState } from '../../domain/blessing.js';
import { createLifeStageState } from '../../domain/lifeStage.js';
import { createHousingState } from '../../domain/housing.js';
import { createCareerState } from '../../domain/career.js';
import { createStoryState } from '../../domain/story.js';
import { buildSkipTutorialPatch } from '../../domain/tutorial.js';
import { saveGame } from '../../state/persistence.js';
import { SCHEMA_VERSION } from '../../state/schema.js';

export class CharacterCreate extends Phaser.Scene {
  constructor() {
    super({ key: 'CharacterCreate' });
  }

  create() {
    const { width, height } = this.scale;
    if (this.textures.exists('bg_main_menu')) {
      this.add.image(width / 2, height / 2, 'bg_main_menu')
        .setDisplaySize(width, height)
        .setDepth(0);
    }
    const container = document.getElementById('ui-container') || document.body;

    createCharacterModal(container, (charData) => {
      const ledger = createLedger();
      const stats = createCharacterStats(charData.hobbyId);
      const maxEnergy = getEffectiveMaxEnergy(stats, 'rumah_ortu');

      const initialMissions = [
        { id: 'M1', title: 'Terima Uang Saku dari Ibu', completed: false },
        { id: 'M2', title: 'Susun Anggaran Bulan Ini', completed: false },
        { id: 'M3', title: 'Isi Bensin Sebelum 20%', completed: false },
        { id: 'M4', title: 'Tabung Minimal Rp100.000 Bulan Ini', completed: false },
        { id: 'M5', title: 'Latih Kemampuan di Sekolah / Gym / Masjid', completed: false },
        { id: 'M6', title: 'Pertahankan Kas > Rp0 Sampai Akhir Bulan', completed: false },
        { id: 'M7', title: 'Lulus SMA & Masuki Tahap Pasca-SMA', completed: false },
      ];

      const gameState = {
        schemaVersion: SCHEMA_VERSION,
        playerName: charData.name,
        gender: charData.gender,
        fatherName: 'Ayah',
        motherName: 'Ibu',
        character: {
          name: charData.name,
          gender: charData.gender,
          hobbyId: charData.hobbyId,
          fatherName: 'Ayah',
          motherName: 'Ibu'
        },
        currentMap: 'home',
        clock: {
          gameMinutes: 360, // 06:00
          day: 1,
          month: 1,
          year: 1,
          timeOfDay: 360,
          totalDays: 0,
          paused: false,
          finished: false
        },
        ledger,
        gasoline: 60,
        energy: {
          current: maxEnergy,
          max: maxEnergy,
          exhaustionCount: 0,
          warn50Triggered: false,
          warn25Triggered: false
        },
        inventory: createInventory(),
        budget: {},
        missions: initialMissions,
        stats,
        affinity: createInitialAffinity(), // All 12 NPCs start at Stage 3 (Kenalan)
        blessing: createBlessingState(),
        lifeStage: createLifeStageState(), // Age 17, SMA Kelas 12
        housing: createHousingState(),     // Rumah Orang Tua
        career: createCareerState(),
        story: createStoryState(),
        school: { attendanceMissed: 0, attendanceCount: 0 },
        tutorial: {
          active: true,
          stepIndex: 0,
          completedSteps: [],
          completed: false,
          pausedClock: true,
          stepStartTime: Date.now(),
          stepProgress: {}
        },
        flags: {},
        seed: 12345
      };

      let finalState = gameState;
      if (charData.skipTutorial) {
        finalState = { ...gameState, ...buildSkipTutorialPatch(gameState) };
      }

      saveGame(finalState);

      const store = createStore(finalState);
      this.game.registry.set('store', store);

      // Start World (play Chapter 0 Prolog unless player explicitly chose Skip Tutorial!)
      this.scene.start('World', { playProlog: !charData.skipTutorial });
    });
  }
}

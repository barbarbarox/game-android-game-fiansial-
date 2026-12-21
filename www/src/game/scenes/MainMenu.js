/**
 * MainMenu.js — Main menu scene for Life Journey v7 ("Era Kehidupan & Cerita").
 * Features:
 *  - Cozy twilight town diorama with glowing streetlamps, fireflies & Masjid/School/Home
 *  - Detailed Continue button preview (Name, Age, Stage, Day/Month)
 *  - New "Galeri Cerita (16:9 Anime)" button to replay unlocked story cutscenes anytime
 *  - Location-aware BGM hook via AudioManager
 *  - Keyboard + Pointer navigation, Anti-XSS.
 */

import { hasValidSave, loadGame } from '../../state/persistence.js';
import { createStore } from '../../state/store.js';
import { STORY_CHAPTERS } from '../../domain/story.js';
import { playStoryChapter } from '../../ui/storyCutscene.js';
import { createSvgIcon } from '../../ui/icons.js';
import { audioManager } from '../audioManager.js';

export class MainMenu extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenu' });
    this._buttons = [];
    this._selectedIndex = 0;
    this._cursor = null;
    this._fireflies = [];
  }

  create() {
    const { width, height } = this.scale;
    this._buttons = [];
    this._selectedIndex = 0;
    this._fireflies = [];

    audioManager.playTrack('main_menu');

    const meta = this.cache.json.get('meta') || {
      gameTitle: 'Life Journey',
      subtitle: 'Simulasi Kehidupan, Kemampuan & Literasi Finansial',
      version: '2.0.0-v7'
    };

    this._createScenicBackground(width, height);
    this._createTitleBanner(width, height, meta);
    this._createMenuPanel(width, height);

    this.add.text(width - 16, height - 14, `v7.0 · Life Journey — Era Kehidupan & Cerita`, {
      font: '11px sans-serif',
      fill: '#B8A88A',
    }).setOrigin(1, 1).setDepth(20);

    this.input.keyboard.on('keydown-UP', () => this._moveCursor(-1));
    this.input.keyboard.on('keydown-W', () => this._moveCursor(-1));
    this.input.keyboard.on('keydown-DOWN', () => this._moveCursor(1));
    this.input.keyboard.on('keydown-S', () => this._moveCursor(1));
    this.input.keyboard.on('keydown-ENTER', () => this._activateSelected());
    this.input.keyboard.on('keydown-SPACE', () => this._activateSelected());
  }

  update(time) {
    const sec = time / 1000;
    for (const f of this._fireflies) {
      f.dot.x = f.bx + Math.sin(sec * f.sx + f.px) * 18;
      f.dot.y = f.by + Math.cos(sec * f.sy + f.py) * 12;
      const blink = Math.max(0, Math.sin(sec * f.sb + f.pb));
      f.dot.setAlpha(0.15 + 0.85 * blink * blink);
    }
  }

  _createScenicBackground(width, height) {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x0B132B, 0x0B132B, 0x241E3A, 0x3A2942, 1);
    sky.fillRect(0, 0, width, height);

    // Stars & crescent moon
    const stars = this.add.graphics();
    stars.fillStyle(0xF7EEDA, 0.55);
    const starCoords = [
      [55, 36], [135, 65], [235, 28], [345, 58], [625, 42],
      [735, 76], [845, 32], [912, 62], [175, 108], [805, 118],
      [485, 22], [545, 62], [685, 30]
    ];
    for (const [sx, sy] of starCoords) {
      stars.fillRect(sx, sy, 2, 2);
    }
    stars.fillStyle(0xFFEFA8, 0.9);
    stars.fillCircle(865, 58, 16);
    stars.fillStyle(0x0B132B, 1);
    stars.fillCircle(873, 53, 14);

    // Sidewalk & road
    const ground = this.add.graphics();
    ground.fillStyle(0x28344F, 1);
    ground.fillRect(0, 405, width, 45);
    ground.fillStyle(0x3D4F7A, 1);
    ground.fillRect(0, 405, width, 3);
    ground.fillStyle(0x162038, 1);
    ground.fillRect(0, 450, width, 90);
    ground.fillStyle(0xD9A441, 0.72);
    for (let rx = 20; rx < width; rx += 60) {
      ground.fillRect(rx, 492, 36, 4);
    }

    const groundY = 408;

    // Scenic Buildings: Sekolah (left), Masjid (mid-left), Rumah (right), Apartemen silhouette (mid-right)
    if (this.textures.exists('bld_sekolah')) {
      this.add.image(118, groundY, 'bld_sekolah').setOrigin(0.5, 1.0).setScale(0.68).setAlpha(0.92).setDepth(2);
    }
    if (this.textures.exists('bld_masjid')) {
      this.add.image(270, groundY, 'bld_masjid').setOrigin(0.5, 1.0).setScale(0.66).setAlpha(0.92).setDepth(2);
    }
    if (this.textures.exists('bld_apartemen')) {
      this.add.image(700, groundY, 'bld_apartemen').setOrigin(0.5, 1.0).setScale(0.66).setAlpha(0.9).setDepth(2);
    }
    if (this.textures.exists('bld_rumah_pemain')) {
      this.add.image(855, groundY, 'bld_rumah_pemain').setOrigin(0.5, 1.0).setScale(0.75).setAlpha(0.92).setDepth(2);
    }

    if (this.textures.exists('prop_tree_large')) {
      this.add.image(35, groundY, 'prop_tree_large').setOrigin(0.5, 1.0).setDepth(3);
      this.add.image(930, groundY, 'prop_tree_large').setOrigin(0.5, 1.0).setDepth(3);
    }

    // Glowing Streetlamps
    if (this.textures.exists('prop_street_lamp')) {
      const lampXs = [55, 295, 665, 905];
      const glow = this.add.graphics().setDepth(3);
      for (const lx of lampXs) {
        this.add.image(lx, groundY + 4, 'prop_street_lamp').setOrigin(0.5, 1.0).setDepth(4);
        glow.fillStyle(0xFFD97D, 0.16);
        glow.fillCircle(lx, groundY - 40, 44);
        glow.fillStyle(0xFFEFA8, 0.25);
        glow.fillCircle(lx, groundY - 40, 18);
      }
    }

    // Characters standing on sidewalk with crisp v8.6 Stardew x Citampi idle breathing & blinking!
    const attachMenuIdle = (sprite, offsetMs) => {
      const period = 1900;
      let nextBlink = (this.time?.now || 0) + 2400 + offsetMs;
      let blinkEnd = 0;
      this.time.addEvent({
        delay: 90,
        loop: true,
        callback: () => {
          if (!sprite || !sprite.active) return;
          const t = this.time.now;
          if (t >= nextBlink) {
            blinkEnd = t + 150;
            nextBlink = t + 3200 + Math.random() * 2400;
          }
          if (t < blinkEnd) {
            sprite.setFrame(2); // Blink
          } else {
            const ph = ((t + offsetMs) % period) / period;
            sprite.setFrame(ph >= 0.48 && ph < 0.92 ? 1 : 0); // Gentle chest/head inhale
          }
        },
      });
    };
    if (this.textures.exists('char_player_m_casual')) {
      this.add.ellipse(195, groundY + 25, 28, 10, 0x0A1020, 0.42).setDepth(4);
      const charM = this.add.sprite(195, groundY + 26, 'char_player_m_casual', 0)
        .setOrigin(0.5, 1.0).setScale(1.25).setDepth(5);
      attachMenuIdle(charM, 0);
    }
    if (this.textures.exists('char_player_f_casual')) {
      this.add.ellipse(775, groundY + 25, 28, 10, 0x0A1020, 0.42).setDepth(4);
      const charF = this.add.sprite(775, groundY + 26, 'char_player_f_casual', 0)
        .setOrigin(0.5, 1.0).setScale(1.25).setDepth(5);
      attachMenuIdle(charF, 850);
    }

    // Gentle glowing night fireflies
    for (let i = 0; i < 16; i++) {
      const bx = 40 + Math.random() * (width - 80);
      const by = 220 + Math.random() * 195;
      const dot = this.add.circle(bx, by, 2 + Math.random() * 1.5, 0xE8FF8A, 0.7).setDepth(6);
      this._fireflies.push({
        dot, bx, by,
        sx: 0.5 + Math.random() * 0.6,
        sy: 0.4 + Math.random() * 0.5,
        sb: 1.2 + Math.random() * 1.3,
        px: Math.random() * 6.28,
        py: Math.random() * 6.28,
        pb: Math.random() * 6.28
      });
    }
  }

  _createTitleBanner(width, height, meta) {
    const bannerX = width / 2;
    const bannerY = 66;
    const bannerW = 560;
    const bannerH = 92;

    this.add.rectangle(bannerX, bannerY, bannerW, bannerH, 0x121A2E, 0.94)
      .setOrigin(0.5).setStrokeStyle(2, 0xD9A441, 1).setDepth(10);

    this.add.text(bannerX, bannerY - 30, 'SIMULASI KEHIDUPAN · KEMAMPUAN · LITERASI FINANSIAL', {
      font: 'bold 10px sans-serif',
      fill: '#D9A441',
    }).setOrigin(0.5).setDepth(11);

    this.add.text(bannerX, bannerY - 3, meta.gameTitle || 'Life Journey', {
      font: 'bold 34px sans-serif',
      fill: '#F7EEDA',
      stroke: '#121A2E',
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(11);

    this.add.text(bannerX, bannerY + 26, 'Dari Bangku SMA Menuju Karier, Kuliah & Kemandirian Masa Depan', {
      font: '12px sans-serif',
      fill: '#B8A88A',
    }).setOrigin(0.5).setDepth(11);
  }

  _createMenuPanel(width, height) {
    const panelX = width / 2;
    const panelY = 296;
    const panelW = 376;
    const panelH = 294;

    this.add.rectangle(panelX, panelY, panelW, panelH, 0x121A2E, 0.95)
      .setOrigin(0.5).setStrokeStyle(2, 0x34456B, 1).setDepth(10);

    this.add.rectangle(panelX, panelY - panelH / 2 + 16, panelW - 40, 1, 0x34456B, 1)
      .setOrigin(0.5).setDepth(11);

    this.add.text(panelX, panelY - panelH / 2 + 10, 'MENU UTAMA', {
      font: 'bold 10px sans-serif',
      fill: '#D9A441',
      backgroundColor: '#121A2E',
      padding: { x: 8, y: 0 }
    }).setOrigin(0.5).setDepth(12);

    const hasSave = hasValidSave();
    let saveInfoText = '(Belum ada data tersimpan)';
    let savedState = null;
    if (hasSave) {
      const saved = loadGame();
      if (saved.success && saved.state) {
        savedState = saved.state;
        const nm = savedState.character?.name || 'Pemain';
        const age = savedState.lifeStage?.age || 17;
        const stg = savedState.lifeStage?.stage === 'post_sma' ? 'Pasca-SMA' : 'SMA';
        const clk = savedState.clock || {};
        saveInfoText = `${nm} · ${age} Thn (${stg}) · Bln ${clk.month || 1} Hari ${clk.day || 1}`;
      }
    }

    const buttonDefs = [
      {
        id: 'new',
        label: 'Mulai Petualangan Baru',
        sublabel: 'Buat karakter, tonton Prolog Anime 16:9 & mulai SMA',
        action: () => this._startNew(),
        enabled: true,
        primary: true,
      },
      {
        id: 'continue',
        label: 'Lanjutkan Permainan',
        sublabel: saveInfoText,
        action: () => this._continue(),
        enabled: hasSave,
        primary: false,
      },
      {
        id: 'gallery',
        label: 'Galeri Cerita (Story 16:9)',
        sublabel: 'Tonton ulang adegan cerita anime yang sudah terbuka',
        action: () => this._openStoryGallery(savedState),
        enabled: true,
        primary: false,
      },
      {
        id: 'settings',
        label: 'Pengaturan & Bantuan',
        sublabel: 'Audio BGM/SFX, tema, panduan singkat & kredit',
        action: () => this._openSettings(),
        enabled: true,
        primary: false,
      },
    ];

    const startY = panelY - 88;
    const btnGap = 60;

    buttonDefs.forEach((def, i) => {
      this._addButton(panelX, startY + i * btnGap, def, i);
    });

    this._cursor = this.add.text(panelX - 176, startY, '►', {
      font: 'bold 17px sans-serif',
      fill: '#D9A441'
    }).setOrigin(0.5).setDepth(15);

    this.tweens.add({
      targets: this._cursor,
      x: panelX - 170,
      duration: 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this._updateButtonHighlight();
  }

  _addButton(x, y, def, index) {
    const btnW = 326;
    const btnH = 48;
    const enabled = def.enabled;

    const bgColor = enabled ? (def.primary ? 0x2A3654 : 0x1F2A44) : 0x161E2E;
    const strokeColor = enabled ? (def.primary ? 0xD9A441 : 0x34456B) : 0x26334D;

    const bg = this.add.rectangle(x, y, btnW, btnH, bgColor)
      .setOrigin(0.5).setStrokeStyle(enabled ? (def.primary ? 2 : 1) : 1, strokeColor, 1).setDepth(11);

    const prefix = enabled ? '▶  ' : '   ';
    const text = this.add.text(x - btnW / 2 + 16, y - 9, `${prefix}${def.label}`, {
      font: 'bold 13px sans-serif',
      fill: enabled ? (def.primary ? '#D9A441' : '#F7EEDA') : '#64748B',
    }).setOrigin(0, 0.5).setDepth(12);

    const subtext = this.add.text(x - btnW / 2 + 16, y + 10, def.sublabel, {
      font: '10px sans-serif',
      fill: enabled ? '#B8A88A' : '#475569',
    }).setOrigin(0, 0.5).setDepth(12);

    const hitZone = this.add.rectangle(x, y, btnW, btnH, 0x000000, 0)
      .setOrigin(0.5).setDepth(14);

    if (enabled) {
      hitZone.setInteractive({ useHandCursor: true });
      hitZone.on('pointerover', () => {
        this._selectedIndex = index;
        this._updateButtonHighlight();
      });
      hitZone.on('pointerdown', () => {
        this._clickFeedback(bg, () => def.action());
      });
    }

    this._buttons.push({ bg, text, subtext, hitZone, def, enabled, x, y });
  }

  _clickFeedback(bg, callback) {
    this.tweens.add({
      targets: bg, scaleX: 0.98, scaleY: 0.96, duration: 60, yoyo: true,
      onComplete: () => { if (callback) callback(); }
    });
  }

  _moveCursor(dir) {
    let idx = this._selectedIndex + dir;
    while (idx >= 0 && idx < this._buttons.length && !this._buttons[idx].enabled) idx += dir;
    if (idx >= 0 && idx < this._buttons.length && this._buttons[idx].enabled) {
      this._selectedIndex = idx;
      this._updateButtonHighlight();
    }
  }

  _updateButtonHighlight() {
    this._buttons.forEach((btn, i) => {
      if (!btn.enabled) return;
      const isSelected = i === this._selectedIndex;
      if (isSelected) {
        btn.bg.setFillStyle(0xD9A441, 1);
        btn.bg.setStrokeStyle(2, 0xF7EEDA, 1);
        btn.text.setStyle({ fill: '#121A2E' });
        btn.subtext.setStyle({ fill: '#2A1F1A' });
      } else {
        const bgCol = btn.def.primary ? 0x2A3654 : 0x1F2A44;
        const strCol = btn.def.primary ? 0xD9A441 : 0x34456B;
        btn.bg.setFillStyle(bgCol, 1);
        btn.bg.setStrokeStyle(btn.def.primary ? 2 : 1, strCol, 1);
        btn.text.setStyle({ fill: btn.def.primary ? '#D9A441' : '#F7EEDA' });
        btn.subtext.setStyle({ fill: '#B8A88A' });
      }
    });

    const selBtn = this._buttons[this._selectedIndex];
    if (selBtn && this._cursor) {
      this.tweens.add({ targets: this._cursor, y: selBtn.y, duration: 100, ease: 'Cubic.easeOut' });
    }
  }

  _activateSelected() {
    const btn = this._buttons[this._selectedIndex];
    if (btn?.enabled) this._clickFeedback(btn.bg, () => btn.def.action());
  }

  _startNew() {
    this.scene.start('CharacterCreate');
  }

  _continue() {
    const loaded = loadGame();
    if (loaded.success && loaded.state) {
      const store = createStore(loaded.state);
      this.game.registry.set('store', store);
      this.scene.start('World');
    }
  }

  _openStoryGallery(savedState) {
    const container = document.getElementById('ui-container') || document.body;
    const existing = container.querySelector('.lj-gallery-backdrop');
    if (existing) existing.remove();

    const unlocked = new Set(savedState?.story?.unlockedGallery || ['ch0_prolog']);
    unlocked.add('ch0_prolog'); // Prolog preview always watchable from Gallery!

    const backdrop = document.createElement('div');
    backdrop.className = 'lj-modal-backdrop lj-gallery-backdrop';

    const modal = document.createElement('div');
    modal.className = 'lj-panel lj-gallery-panel';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h2');
    title.className = 'panel-title';
    title.appendChild(createSvgIcon('film', 18));
    title.appendChild(Object.assign(document.createElement('span'), { textContent: 'Galeri Cerita Anime (16:9)' }));
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => backdrop.remove());
    header.appendChild(title);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'lj-gallery-grid';

    STORY_CHAPTERS.forEach(ch => {
      const isOpen = unlocked.has(ch.id);
      const card = document.createElement('div');
      card.className = `lj-gallery-card ${isOpen ? '' : 'locked'}`;

      const thumb = document.createElement('img');
      thumb.className = 'lj-gallery-thumb';
      const savedGender = (savedState?.character?.gender === 'f' || savedState?.gender === 'f') ? 'f' : 'm';
      thumb.src = savedGender === 'f' ? ch.thumbnail.replace('_m.png', '_f.png') : ch.thumbnail;
      thumb.alt = ch.title;

      const info = document.createElement('div');
      info.className = 'lj-gallery-info';
      const num = document.createElement('span');
      num.className = 'lj-gallery-num';
      num.textContent = ch.number;
      const ttl = document.createElement('strong');
      ttl.textContent = ch.title;
      const sub = document.createElement('p');
      sub.textContent = isOpen ? ch.subtitle : 'Buka chapter ini di dalam gameplay untuk memutarnya.';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-sm ${isOpen ? 'btn-primary' : 'btn-tertiary'}`;
      if (isOpen) {
        btn.appendChild(createSvgIcon('play', 12));
        btn.appendChild(Object.assign(document.createElement('span'), { textContent: 'Putar Scene' }));
      } else {
        btn.appendChild(createSvgIcon('lock', 12));
        btn.appendChild(Object.assign(document.createElement('span'), { textContent: 'Terkunci' }));
      }
      btn.disabled = !isOpen;
      if (isOpen) {
        btn.addEventListener('click', () => {
          backdrop.remove();
          const mockStore = savedState ? { getState: () => savedState } : {
            getState: () => ({ character: { name: 'Raka', gender: 'm' } })
          };
          playStoryChapter(ch.file, mockStore, () => {
            audioManager.playTrack('main_menu');
          }, { replayMode: true });
        });
      }

      info.appendChild(num);
      info.appendChild(ttl);
      info.appendChild(sub);
      info.appendChild(btn);
      card.appendChild(thumb);
      card.appendChild(info);
      grid.appendChild(card);
    });

    modal.appendChild(grid);
    backdrop.appendChild(modal);
    container.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
  }

  _openSettings() {
    document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'settings' } }));
  }
}

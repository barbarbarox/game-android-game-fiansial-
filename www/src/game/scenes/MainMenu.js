/**
 * MainMenu.js — Bright Sunlit Stardew Valley x Citampi Stories Main Menu (Life Journey v9.0).
 * Features:
 *  - Sunlit 16:9 pixel-art Indonesian neighborhood morning panorama (`bg_main_menu`)
 *  - Animated drifting pixel clouds, warm sunlit motes & breathing/blinking Male & Female sprites
 *  - Clean Citampi-style warm cream parchment + wood plaque + leafy emerald & cream buttons
 *  - Detailed Continue button preview, 16:9 Story Gallery, Audio/Settings modal, Anti-XSS.
 */

import { hasValidSave, loadGame } from '../../state/persistence.js';
import { createStore } from '../../state/store.js';
import { STORY_CHAPTERS } from '../../domain/story.js';
import { formatCalendarDate } from '../../domain/clock.js';
import { playStoryChapter } from '../../ui/storyCutscene.js';
import { createSvgIcon } from '../../ui/icons.js';
import { audioManager } from '../audioManager.js';

export class MainMenu extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenu' });
    this._buttons = [];
    this._selectedIndex = 0;
    this._cursor = null;
    this._motes = [];
    this._clouds = [];
  }

  create() {
    const rawW = this.scale.width || 1280;
    const rawH = this.scale.height || 720;
    const uiZoom = rawH / 540;
    const width = Math.round(rawW / uiZoom);
    const height = 540;
    this._uiWidth = width;
    this.cameras.main.setZoom(uiZoom);
    this.cameras.main.centerOn(width / 2, height / 2);

    this._lastMenuW = rawW;
    this._buttons = [];
    this._selectedIndex = 0;
    this._motes = [];
    this._clouds = [];

    // Re-center MainMenu cleanly if Android immersive fullscreen finishes resizing width
    this._onScaleResize = (gameSize) => {
      if (!this.scene?.isActive?.('MainMenu')) return;
      if (Math.abs((gameSize?.width || 0) - this._lastMenuW) >= 8) {
        this._lastMenuW = gameSize.width;
        this.scene.restart();
      }
    };
    this.scale.on('resize', this._onScaleResize);
    this.events.once('shutdown', () => {
      if (this._onScaleResize) this.scale.off('resize', this._onScaleResize);
    });

    // Smoothly dismiss HTML pixel-skyline boot loader once MainMenu is mounted
    if (typeof window.__LJ_HIDE_LOADER__ === 'function') {
      window.__LJ_HIDE_LOADER__();
    }

    audioManager.playTrack('main_menu');

    const meta = this.cache.json.get('meta') || {
      gameTitle: 'Life Journey',
      subtitle: 'Simulasi Kehidupan, Kemampuan & Literasi Finansial',
      version: '18.0'
    };

    this._createScenicBackground(width, height);
    this._createTitleBanner(width, height, meta);
    this._createMenuPanel(width, height);

    // Subtle version pill on bottom-right
    const verBg = this.add.rectangle(width - 12, height - 10, 212, 20, 0x4E3018, 0.72)
      .setOrigin(1, 1).setStrokeStyle(1, 0xD8B074, 0.8).setDepth(19);
    verBg.setVisible(true);
    this.add.text(width - 20, height - 14, 'v24.0 · Life Journey — Kampung Halaman, Pusat Kota & Universitas Barox', {
      font: 'bold 10px "Silkscreen", monospace',
      fill: '#FFF5DC',
    }).setOrigin(1, 1).setDepth(20);

    this.input.keyboard.on('keydown-UP', () => this._moveCursor(-1));
    this.input.keyboard.on('keydown-W', () => this._moveCursor(-1));
    this.input.keyboard.on('keydown-DOWN', () => this._moveCursor(1));
    this.input.keyboard.on('keydown-S', () => this._moveCursor(1));
    this.input.keyboard.on('keydown-ENTER', () => this._activateSelected());
    this.input.keyboard.on('keydown-SPACE', () => this._activateSelected());
  }

  update(time, delta) {
    const sec = time / 1000;
    const dt = Math.min(delta || 16, 100) / 1000;
    for (const c of this._clouds) {
      c.gfx.x += c.speed * dt;
      if (c.gfx.x > (this._uiWidth || 960) + 100) c.gfx.x = -120;
    }
    for (const m of this._motes) {
      m.dot.x = m.bx + Math.sin(sec * m.sx + m.px) * 16;
      m.dot.y = m.by + Math.cos(sec * m.sy + m.py) * 10;
      const shimmer = 0.45 + 0.55 * Math.sin(sec * m.sb + m.pb);
      m.dot.setAlpha(0.2 + 0.5 * shimmer);
    }
  }

  _createScenicBackground(width, height) {
    // 1. Crisp 16:9 Sunlit Pixel-Art Morning Panorama (cover-fit so ultrawide 20:9 Android has zero stretch/bars!)
    if (this.textures.exists('bg_main_menu')) {
      const bgImg = this.add.image(width / 2, height / 2, 'bg_main_menu').setDepth(0);
      const tex = this.textures.get('bg_main_menu').getSourceImage();
      if (tex && tex.width > 0 && tex.height > 0) {
        const coverScale = Math.max(width / tex.width, height / tex.height);
        bgImg.setScale(coverScale);
      } else {
        bgImg.setDisplaySize(width, height);
      }
    } else {
      const sky = this.add.graphics();
      sky.fillGradientStyle(0x6BC4F5, 0x6BC4F5, 0xFFE9B8, 0xFFD994, 1);
      sky.fillRect(0, 0, width, height);
    }

    // 2. Soft drifting pixel-art clouds across the bright morning sky
    const cloudDefs = [
      { x: 110, y: 66, s: 1.0, speed: 6.5 },
      { x: 790, y: 54, s: 0.85, speed: 5.0 },
      { x: 460, y: 112, s: 0.72, speed: 4.0 },
    ];
    for (const cd of cloudDefs) {
      const g = this.add.graphics().setDepth(1);
      g.fillStyle(0xFFFFFF, 0.72);
      g.fillRect(-32 * cd.s, -6 * cd.s, 64 * cd.s, 14 * cd.s);
      g.fillRect(-20 * cd.s, -14 * cd.s, 40 * cd.s, 10 * cd.s);
      g.fillStyle(0xFFF6DE, 0.65);
      g.fillRect(-28 * cd.s, 4 * cd.s, 56 * cd.s, 4 * cd.s);
      g.setPosition(cd.x, cd.y);
      this._clouds.push({ gfx: g, speed: cd.speed });
    }

    // 3. Breathing & blinking Stardew x Citampi Male & Female Pixel Sprites on the sunny brick road!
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
            blinkEnd = t + 145;
            nextBlink = t + 3200 + Math.random() * 2400;
          }
          if (t < blinkEnd) {
            sprite.setFrame(2); // Brief blink
          } else {
            const ph = ((t + offsetMs) % period) / period;
            sprite.setFrame(ph >= 0.48 && ph < 0.92 ? 1 : 0); // Gentle chest/head inhale
          }
        },
      });
    };

    const charY = 478;
    const leftCharX = Math.max(96, Math.round(width / 2 - 284));
    const rightCharX = Math.min(width - 96, Math.round(width / 2 + 284));
    if (this.textures.exists('char_player_m_casual')) {
      this.add.ellipse(leftCharX, charY - 2, 34, 11, 0x3A2210, 0.34).setDepth(4);
      const charM = this.add.sprite(leftCharX, charY, 'char_player_m_casual', 0)
        .setOrigin(0.5, 1.0).setScale(1.45).setDepth(5);
      attachMenuIdle(charM, 0);
    }
    if (this.textures.exists('char_player_f_casual')) {
      this.add.ellipse(rightCharX, charY - 2, 34, 11, 0x3A2210, 0.34).setDepth(4);
      const charF = this.add.sprite(rightCharX, charY, 'char_player_f_casual', 0)
        .setOrigin(0.5, 1.0).setScale(1.45).setDepth(5);
      attachMenuIdle(charF, 850);
    }

    // 4. Gentle warm golden morning sunlight motes drifting softly
    for (let i = 0; i < 14; i++) {
      const bx = 50 + Math.random() * (width - 100);
      const by = 80 + Math.random() * 340;
      const dot = this.add.rectangle(bx, by, 3, 3, 0xFFF7C2, 0.55).setDepth(6);
      this._motes.push({
        dot, bx, by,
        sx: 0.45 + Math.random() * 0.5,
        sy: 0.35 + Math.random() * 0.45,
        sb: 1.0 + Math.random() * 1.1,
        px: Math.random() * 6.28,
        py: Math.random() * 6.28,
        pb: Math.random() * 6.28
      });
    }
  }

  _createTitleBanner(width, height, meta) {
    const bannerX = width / 2;
    const bannerY = 74;
    const bannerW = 470;
    const bannerH = 92;

    // Citampi x Stardew Warm Wooden & Cream Parchment Title Plaque
    const plaque = this.add.graphics().setDepth(10);
    // Warm drop shadow
    plaque.fillStyle(0x4A2B13, 0.36);
    plaque.fillRoundedRect(bannerX - bannerW / 2, bannerY - bannerH / 2 + 5, bannerW, bannerH, 16);
    // Outer wood frame
    plaque.fillStyle(0x7A4B26, 1);
    plaque.fillRoundedRect(bannerX - bannerW / 2, bannerY - bannerH / 2, bannerW, bannerH, 16);
    // Inner warm honey trim
    plaque.fillStyle(0xE8B968, 1);
    plaque.fillRoundedRect(bannerX - bannerW / 2 + 4, bannerY - bannerH / 2 + 4, bannerW - 8, bannerH - 8, 13);
    // Crisp ivory-cream parchment face
    plaque.fillStyle(0xFFFBF0, 1);
    plaque.fillRoundedRect(bannerX - bannerW / 2 + 7, bannerY - bannerH / 2 + 7, bannerW - 14, bannerH - 14, 10);

    // Subtle green leaf ribbon pill above title
    const tagG = this.add.graphics().setDepth(11);
    tagG.fillStyle(0x46A84E, 1);
    tagG.fillRoundedRect(bannerX - 150, bannerY - 40, 300, 19, 9);

    this.add.text(bannerX, bannerY - 30.5, 'SIMULASI KEHIDUPAN · LITERASI FINANSIAL', {
      font: 'bold 10px sans-serif',
      fill: '#FFFFFF',
    }).setOrigin(0.5).setDepth(12);

    this.add.text(bannerX, bannerY + 1, meta.gameTitle || 'Life Journey', {
      font: 'bold 34px sans-serif',
      fill: '#4C2B14',
      stroke: '#FFE499',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(12);

    this.add.text(bannerX, bannerY + 29, 'Dari Bangku SMA Menuju Karier & Kemandirian Masa Depan', {
      font: 'bold 11px sans-serif',
      fill: '#7B5434',
    }).setOrigin(0.5).setDepth(12);
  }

  _createMenuPanel(width, height) {
    const panelX = width / 2;
    const panelY = 306;
    const panelW = 368;
    const panelH = 286;

    // Clean Citampi Cream Parchment Panel with Soft Wooden Frame
    const panelG = this.add.graphics().setDepth(10);
    panelG.fillStyle(0x4A2B13, 0.34);
    panelG.fillRoundedRect(panelX - panelW / 2, panelY - panelH / 2 + 5, panelW, panelH, 18);
    panelG.fillStyle(0x7A4B26, 1);
    panelG.fillRoundedRect(panelX - panelW / 2, panelY - panelH / 2, panelW, panelH, 18);
    panelG.fillStyle(0xFFF9EC, 0.97);
    panelG.fillRoundedRect(panelX - panelW / 2 + 4, panelY - panelH / 2 + 4, panelW - 8, panelH - 8, 14);

    // Header badge pill
    panelG.fillStyle(0xF1DFC0, 1);
    panelG.fillRoundedRect(panelX - 66, panelY - panelH / 2 + 12, 132, 20, 10);

    this.add.text(panelX, panelY - panelH / 2 + 22, 'MENU UTAMA', {
      font: 'bold 10px sans-serif',
      fill: '#6E4220',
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
        saveInfoText = `${nm} · ${age} Thn (${stg}) · ${formatCalendarDate(clk.day || 1, clk.month || 1, clk.year || 1)}`;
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
        sublabel: 'Audio BGM/SFX, panduan singkat & kredit',
        action: () => this._openSettings(),
        enabled: true,
        primary: false,
      },
    ];

    const startY = panelY - 78;
    const btnGap = 58;

    buttonDefs.forEach((def, i) => {
      this._addButton(panelX, startY + i * btnGap, def, i);
    });

    this._cursor = this.add.text(panelX - 172, startY, '▶', {
      font: 'bold 14px sans-serif',
      fill: '#46A84E',
      stroke: '#FFFFFF',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(15);

    this.tweens.add({
      targets: this._cursor,
      x: panelX - 166,
      duration: 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this._updateButtonHighlight();
  }

  _drawCitampiButton(gfx, w, h, style) {
    gfx.clear();
    const x = -w / 2;
    const y = -h / 2;
    // Bottom 3D tactile ledge
    gfx.fillStyle(style.ledge, 1);
    gfx.fillRoundedRect(x, y + 3, w, h, 11);
    // Border
    gfx.fillStyle(style.border, 1);
    gfx.fillRoundedRect(x, y, w, h, 11);
    // Main clean face
    gfx.fillStyle(style.fill, 1);
    gfx.fillRoundedRect(x + 2, y + 2, w - 4, h - 5, 9);
    // Subtle top sheen
    if (style.sheen) {
      gfx.fillStyle(style.sheen, 0.35);
      gfx.fillRoundedRect(x + 6, y + 4, w - 12, 6, 4);
    }
  }

  _addButton(x, y, def, index) {
    const btnW = 318;
    const btnH = 48;
    const enabled = def.enabled;

    const container = this.add.container(x, y).setDepth(12);
    const gfx = this.add.graphics();
    container.add(gfx);

    const text = this.add.text(-btnW / 2 + 16, -9, def.label, {
      font: 'bold 13px sans-serif',
      fill: '#3C2412',
    }).setOrigin(0, 0.5);

    const subtext = this.add.text(-btnW / 2 + 16, 9, def.sublabel, {
      font: '10px sans-serif',
      fill: '#7D5C3E',
    }).setOrigin(0, 0.5);

    container.add([text, subtext]);

    const hitZone = this.add.rectangle(x, y, btnW, btnH, 0x000000, 0)
      .setOrigin(0.5).setDepth(14);

    if (enabled) {
      hitZone.setInteractive({ useHandCursor: true });
      hitZone.on('pointerover', () => {
        this._selectedIndex = index;
        this._updateButtonHighlight();
      });
      hitZone.on('pointerdown', () => {
        audioManager.playSfx('ui_click');
        this._clickFeedback(container, () => def.action());
      });
    }

    this._buttons.push({ container, gfx, btnW, btnH, text, subtext, hitZone, def, enabled, x, y });
  }

  _clickFeedback(target, callback) {
    this.tweens.add({
      targets: target, scaleX: 0.97, scaleY: 0.94, duration: 55, yoyo: true,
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
      if (!btn.enabled) {
        this._drawCitampiButton(btn.gfx, btn.btnW, btn.btnH, {
          fill: 0xECE4D4, border: 0xC6B79E, ledge: 0xBEB098, sheen: null
        });
        btn.text.setStyle({ fill: '#9A8B76' });
        btn.subtext.setStyle({ fill: '#ADA08D' });
        return;
      }

      const isSelected = i === this._selectedIndex;
      if (btn.def.primary) {
        // Fresh Citampi Leafy Emerald Primary Button!
        this._drawCitampiButton(btn.gfx, btn.btnW, btn.btnH, isSelected
          ? { fill: 0x56C25E, border: 0x266B2C, ledge: 0x1E5623, sheen: 0xB8F5BC }
          : { fill: 0x45AB4D, border: 0x29692F, ledge: 0x215726, sheen: 0x9DE8A2 }
        );
        btn.text.setStyle({ fill: '#FFFFFF' });
        btn.subtext.setStyle({ fill: '#E5FFE8' });
      } else if (isSelected) {
        // Warm Sunny Honey-Cream Highlight (clean, soft & inviting!)
        this._drawCitampiButton(btn.gfx, btn.btnW, btn.btnH, {
          fill: 0xFFE99A, border: 0x8F5E24, ledge: 0xC6903B, sheen: 0xFFF8D6
        });
        btn.text.setStyle({ fill: '#3B220E' });
        btn.subtext.setStyle({ fill: '#6E461F' });
      } else {
        // Clean Warm Cream Paper Button
        this._drawCitampiButton(btn.gfx, btn.btnW, btn.btnH, {
          fill: 0xFFFFFF, border: 0xB38B61, ledge: 0xD2B592, sheen: 0xFFFFFF
        });
        btn.text.setStyle({ fill: '#432A16' });
        btn.subtext.setStyle({ fill: '#826040' });
      }
    });

    const selBtn = this._buttons[this._selectedIndex];
    if (selBtn && this._cursor) {
      this.tweens.add({ targets: this._cursor, y: selBtn.y, duration: 100, ease: 'Cubic.easeOut' });
    }
  }

  _activateSelected() {
    const btn = this._buttons[this._selectedIndex];
    if (btn?.enabled) this._clickFeedback(btn.container, () => btn.def.action());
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
    unlocked.add('ch0_prolog');

    const backdrop = document.createElement('div');
    backdrop.className = 'lj-modal-backdrop lj-gallery-backdrop';

    const modal = document.createElement('div');
    modal.className = 'lj-panel lj-gallery-panel';

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h2');
    title.className = 'panel-title';
    title.appendChild(createSvgIcon('book', 16));
    const titleSpan = document.createElement('span');
    titleSpan.textContent = 'Galeri Adegan Cerita (Anime 16:9)';
    title.appendChild(titleSpan);
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-close';
    closeBtn.appendChild(createSvgIcon('close', 14));
    closeBtn.addEventListener('click', () => backdrop.remove());
    header.appendChild(title);
    header.appendChild(closeBtn);

    const grid = document.createElement('div');
    grid.className = 'lj-gallery-grid';

    const savedGender = (savedState?.character?.gender === 'f' || savedState?.gender === 'f') ? 'f' : 'm';

    STORY_CHAPTERS.forEach(ch => {
      const isOpen = unlocked.has(ch.id);
      const card = document.createElement('div');
      card.className = `lj-gallery-card ${isOpen ? 'unlocked' : 'locked'}`;

      const thumb = document.createElement('img');
      thumb.src = String(ch.thumbnail || '').replace(/{gender}/g, savedGender);
      thumb.alt = ch.title;
      thumb.className = 'lj-gallery-thumb';
      if (!isOpen) thumb.style.filter = 'grayscale(1) brightness(0.45)';

      const info = document.createElement('div');
      info.className = 'lj-gallery-info';
      const chBadge = document.createElement('span');
      chBadge.style.cssText = 'font-size:10px;font-weight:800;color:#8D5B2B;text-transform:uppercase;letter-spacing:0.4px;';
      chBadge.textContent = ch.number || 'Cerita';
      const chTitle = document.createElement('strong');
      chTitle.textContent = ch.title;
      const chSub = document.createElement('div');
      chSub.className = 'lj-gallery-sub';
      chSub.textContent = isOpen ? ch.subtitle : 'Mainkan cerita di gameplay untuk membuka';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = `btn btn-sm ${isOpen ? 'btn-primary' : 'btn-secondary'}`;
      playBtn.disabled = !isOpen;
      playBtn.appendChild(createSvgIcon(isOpen ? 'play' : 'lock', 12));
      const pLbl = document.createElement('span');
      pLbl.textContent = isOpen ? 'Putar Ulang' : 'Terkunci';
      playBtn.appendChild(pLbl);
      if (isOpen) {
        playBtn.addEventListener('click', () => {
          backdrop.remove();
          const mockStore = {
            getState: () => savedState || {
              character: { name: 'Raka', gender: 'm' },
              housing: 'rumah_ortu',
              lifeStage: { stage: 'sma', age: 17 },
              stats: { kekuatan: 15, kecerdasan: 15, komunikasi: 15, penampilan: 15, kerjaTim: 15, finansial: 15 },
              blessing: { statBoostCharges: 0 },
              affinity: {},
              story: { seenChapters: [] },
              clock: { day: 1, month: 1, timeOfDay: 480 }
            },
            setState: () => { }
          };
          playStoryChapter(ch.file, mockStore, () => {
            audioManager.playTrack('main_menu');
          }, { replayMode: true });
        });
      }

      info.appendChild(chBadge);
      info.appendChild(chTitle);
      info.appendChild(chSub);
      info.appendChild(playBtn);
      card.appendChild(thumb);
      card.appendChild(info);
      grid.appendChild(card);
    });

    modal.appendChild(header);
    modal.appendChild(grid);
    backdrop.appendChild(modal);
    container.appendChild(backdrop);
  }

  _openSettings() {
    document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'settings' } }));
  }
}

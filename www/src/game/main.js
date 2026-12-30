/**
 * main.js — Game entry point for Life Journey
 * Sets up Phaser 3 with pixelArt: true, logical resolution 960x540.
 */

import { Boot } from './scenes/Boot.js';
import { Preload } from './scenes/Preload.js';
import { MainMenu } from './scenes/MainMenu.js';
import { CharacterCreate } from './scenes/CharacterCreate.js';
import { World } from './scenes/World.js';
import { createSettingsModal } from '../ui/settings.js';
import { createCreditsModal } from '../ui/credits.js';

function computeLogicalSize() {
  if (!window.__LJ_MOBILE_FULLSCREEN__) {
    return { width: 960, height: 540 };
  }
  const vw = window.innerWidth || 960;
  const vh = window.innerHeight || 540;
  const landW = Math.max(vw, vh);
  const landH = Math.min(vw, vh);
  const ratio = Math.max(1.33, Math.min(2.6, landW / Math.max(1, landH)));
  return { width: Math.round(540 * ratio), height: 540 };
}

function initGame() {
  if (window.__GAME__) return;

  // Restore saved theme (Dark vs Light mode)
  try {
    const savedTheme = localStorage.getItem('lj_theme');
    if (savedTheme === 'light') {
      document.body.classList.add('lj-light');
    }
  } catch (_) {}

  const initSize = computeLogicalSize();

  const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: initSize.width,
    height: initSize.height,
    pixelArt: true,
    antialias: false,
    roundPixels: false,
    disableContextMenu: true,
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: false,
      powerPreference: 'high-performance',
      batchSize: 2048,
    },
    fps: {
      target: 60,
      smoothStep: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 0 },
        debug: false,
      },
    },
    scene: [Boot, Preload, MainMenu, CharacterCreate, World],
  };

  const game = new Phaser.Game(config);
  window.__GAME__ = game;
  window.game = game;

  window.__LJ_RESIZE_VIEWPORT__ = (targetW, targetH = 540) => {
    if (!game?.scale) return;
    const w = Math.max(720, Math.min(1440, Math.round(targetW || initSize.width)));
    const h = Math.max(480, Math.round(targetH || 540));
    if (Math.abs(game.scale.width - w) >= 2 || Math.abs(game.scale.height - h) >= 2) {
      game.scale.resize(w, h);
    }
    game.scale.refresh();
  };

  // Global UI event listener for DOM overlays
  document.addEventListener('lj:openPanel', (e) => {
    const panelName = e.detail?.panel;
    const uiContainer = document.getElementById('ui-container') || document.body;

    if (panelName === 'settings') {
      createSettingsModal(uiContainer, null, () => {
        createCreditsModal(uiContainer, null);
      });
    } else if (panelName === 'credits') {
      createCreditsModal(uiContainer, null);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}

/**
 * wardrobeModal.js — Citampi-Styled Interactive Wardrobe & Auto-Outfit Modal (Life Journey v23.0).
 * Accessible from Lemari Pakaian at Rumah Orang Tua, Rumah Kos, or Apartemen Studio!
 * Lets player:
 *  - Switch between unlocked outfits (Kasual, Seragam SMA, Jas Almamater Universitas Barox, Setelan Kantor)
 *  - Toggle Auto-Outfit contextual switching (+Penampilan bonus at School / Universitas Barox / Office!)
 *  - Inspect daily contextual stat bonus status for each outfit
 * Anti-XSS: textContent only, zero innerHTML.
 */

import {
  OUTFIT_CATALOG,
  normalizeWardrobe,
  equipOutfit,
  setAutoOutfit
} from '../domain/wardrobe.js';
import { getAbsoluteDayKey } from '../domain/clock.js';
import { saveGame } from '../state/persistence.js';
import { audioManager } from '../game/audioManager.js';

let activeBackdrop = null;
let activeEscHandler = null;

export function closeWardrobeModal() {
  if (activeBackdrop) {
    activeBackdrop.remove();
    activeBackdrop = null;
  }
  if (activeEscHandler) {
    document.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

export function createWardrobeModal(container, store, options = {}) {
  closeWardrobeModal();

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop';
  activeBackdrop = backdrop;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeWardrobeModal();
      if (options.onClose) options.onClose();
    }
  });

  const modal = document.createElement('div');
  modal.className = 'lj-panel lj-wardrobe-panel';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Lemari Pakaian & Kostum');

  function renderContent() {
    modal.replaceChildren();
    const state = store.getState();
    const lifeStage = state.lifeStage?.stage || 'sma';
    const wardrobe = normalizeWardrobe(state.wardrobe, lifeStage);
    const absDay = getAbsoluteDayKey(state.clock || {});

    // Header
    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h2');
    title.className = 'panel-title';
    title.textContent = 'Lemari Pakaian & Kostum';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => {
      closeWardrobeModal();
      if (options.onClose) options.onClose();
    });
    header.append(title, closeBtn);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.className = 'lj-wardrobe-body';

    // Auto-Outfit Toggle Banner
    const autoCard = document.createElement('div');
    autoCard.className = 'lj-wardrobe-auto-card';

    const autoTextWrap = document.createElement('div');
    const autoTitle = document.createElement('strong');
    autoTitle.textContent = 'Mode Auto-Outfit Kontekstual';
    const autoDesc = document.createElement('div');
    autoDesc.className = 'lj-wardrobe-auto-desc';
    autoDesc.textContent = wardrobe.autoOutfit
      ? 'Aktif — Otomatis memakai Seragam di SMA, Almamater di Universitas Barox, Setelan di Kantor, dan Kasual saat santai (+Penampilan harian!).'
      : 'Nonaktif — Pakaian tetap sesuai pilihan manual kamu di lemari.';
    autoTextWrap.append(autoTitle, autoDesc);

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = `lj-wardrobe-toggle-btn ${wardrobe.autoOutfit ? 'on' : 'off'}`;
    autoBtn.textContent = wardrobe.autoOutfit ? 'AKTIF' : 'NONAKTIF';
    autoBtn.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      const cur = store.getState();
      const nextW = setAutoOutfit(cur.wardrobe, !wardrobe.autoOutfit, cur.lifeStage);
      store.setState({ wardrobe: nextW });
      saveGame(store.getState());
      renderContent();
    });
    autoCard.append(autoTextWrap, autoBtn);
    body.appendChild(autoCard);

    // Outfit Cards Grid
    const grid = document.createElement('div');
    grid.className = 'lj-wardrobe-grid';

    OUTFIT_CATALOG.forEach(outfit => {
      const unlocked = wardrobe.unlockedOutfits.includes(outfit.id);
      const equipped = wardrobe.currentOutfit === outfit.id;
      const bonusDoneToday = wardrobe.lastBonusByContext?.[outfit.id] === absDay;

      const card = document.createElement('div');
      card.className = `lj-wardrobe-card ${equipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}`;

      const head = document.createElement('div');
      head.className = 'lj-wardrobe-card-head';

      const swatch = document.createElement('span');
      swatch.className = 'lj-wardrobe-swatch';
      swatch.style.background = outfit.accent;

      const nameEl = document.createElement('strong');
      nameEl.textContent = outfit.name;

      const badge = document.createElement('span');
      badge.className = `lj-wardrobe-badge ${equipped ? 'eq' : (unlocked ? 'ok' : 'lock')}`;
      badge.textContent = equipped ? 'DIPAKAI' : (unlocked ? 'TERSEDIA' : 'PASCA-SMA');

      head.append(swatch, nameEl, badge);

      const desc = document.createElement('p');
      desc.className = 'lj-wardrobe-desc';
      desc.textContent = outfit.description;

      const perk = document.createElement('div');
      perk.className = 'lj-wardrobe-perk';
      perk.textContent = bonusDoneToday
        ? `${outfit.bonusLabel} (Bonus hari ini sudah didapat ✓)`
        : outfit.bonusLabel;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = equipped ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm';
      btn.disabled = equipped || !unlocked;
      btn.textContent = equipped
        ? 'Sedang Dipakai'
        : (unlocked ? `Pakai ${outfit.shortName}` : 'Terbuka Setelah Lulus SMA');

      if (unlocked && !equipped) {
        btn.addEventListener('click', () => {
          audioManager.playSfx('success');
          const cur = store.getState();
          const res = equipOutfit(cur.wardrobe, outfit.id, cur.lifeStage);
          if (res.ok) {
            store.setState({ wardrobe: res.wardrobe });
            saveGame(store.getState());
            if (typeof options.onEquip === 'function') {
              options.onEquip(outfit, res.wardrobe);
            }
            renderContent();
          }
        });
      }

      card.append(head, desc, perk, btn);
      grid.appendChild(card);
    });

    body.appendChild(grid);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'panel-footer lj-wardrobe-footer';
    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-primary btn-sm';
    doneBtn.textContent = 'Selesai';
    doneBtn.addEventListener('click', () => {
      closeWardrobeModal();
      if (options.onClose) options.onClose();
    });
    footer.appendChild(doneBtn);

    modal.append(body, footer);
  }

  renderContent();
  backdrop.appendChild(modal);
  container.appendChild(backdrop);

  activeEscHandler = (e) => {
    if (e.key === 'Escape') {
      closeWardrobeModal();
      if (options.onClose) options.onClose();
    }
  };
  document.addEventListener('keydown', activeEscHandler);
}

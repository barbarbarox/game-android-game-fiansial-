/**
 * characterCreate.js — Clean Citampi x Stardew Character Creation Modal (Life Journey v9.0).
 * - Warm cream parchment + wood frame that fits 100% cleanly on BOTH PC & Android landscape
 * - Live Anime Portrait Preview (Laki-laki / Perempuan)
 * - Custom 1-Tap Talent Chips (replaces native <select> so Android NEVER triggers broken popup dialog!)
 * - Identitas Awal: Umur 17 Tahun · Siswa Kelas 12 SMA · Ayah & Ibu tetap
 * - Anti-XSS: textContent only.
 */

import { HOBBY_PRESETS } from '../domain/characterStats.js';
import { createSvgIcon } from './icons.js';
import { audioManager } from '../game/audioManager.js';

export function createCharacterModal(container, onComplete) {
  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop cc-v9-backdrop';

  const modal = document.createElement('div');
  modal.className = 'lj-panel charcreate-panel lj-charcreate-v7';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Buat Karakter Life Journey');

  const header = document.createElement('div');
  header.className = 'panel-header cc-v9-header';
  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Buat Karakter — Tahun Terakhir SMA';
  header.appendChild(title);

  const layout = document.createElement('div');
  layout.className = 'cc-v7-layout';

  // Left: Live Anime Portrait Preview + Identity Card
  const previewCol = document.createElement('div');
  previewCol.className = 'cc-v7-preview';

  const portraitFrame = document.createElement('div');
  portraitFrame.className = 'cc-v7-portrait-frame';
  const portraitImg = document.createElement('img');
  portraitImg.className = 'cc-v7-portrait-img';
  portraitImg.src = 'assets/portraits/portrait_player_m.webp';
  portraitImg.alt = 'Preview Karakter Anime';
  portraitFrame.appendChild(portraitImg);

  const ageBadge = document.createElement('div');
  ageBadge.className = 'cc-v7-age-badge';
  ageBadge.textContent = '17 Tahun · Kelas 12 SMA';

  const parentNote = document.createElement('div');
  parentNote.className = 'cc-v7-parent-note';
  parentNote.textContent = 'Keluarga: Ayah & Ibu · Kampung Halaman';

  previewCol.appendChild(portraitFrame);
  previewCol.appendChild(ageBadge);
  previewCol.appendChild(parentNote);

  // Right: Compact Form
  const form = document.createElement('form');
  form.className = 'charcreate-form cc-v7-form';

  // Top Row: Gender Toggle + Name Input side-by-side so everything stays super compact & unclipped!
  const topRow = document.createElement('div');
  topRow.className = 'cc-top-row';

  const genderGroup = document.createElement('div');
  genderGroup.className = 'form-group cc-compact-group';
  const genderLabel = document.createElement('label');
  genderLabel.textContent = 'Pilih Karakter';
  const genderRow = document.createElement('div');
  genderRow.className = 'cc-gender-row';

  let selectedGender = 'm';
  const btnM = document.createElement('button');
  btnM.type = 'button';
  btnM.className = 'cc-gender-btn active';
  btnM.dataset.gender = 'm';
  btnM.appendChild(createSvgIcon('profile', 13));
  btnM.appendChild(Object.assign(document.createElement('span'), { textContent: 'Laki-laki' }));

  const btnF = document.createElement('button');
  btnF.type = 'button';
  btnF.className = 'cc-gender-btn';
  btnF.dataset.gender = 'f';
  btnF.appendChild(createSvgIcon('profile', 13));
  btnF.appendChild(Object.assign(document.createElement('span'), { textContent: 'Perempuan' }));

  function setGender(g) {
    selectedGender = g;
    audioManager.playSfx('ui_click');
    btnM.classList.toggle('active', g === 'm');
    btnF.classList.toggle('active', g === 'f');
    portraitImg.src = g === 'f'
      ? 'assets/portraits/portrait_player_f.webp'
      : 'assets/portraits/portrait_player_m.webp';
  }
  btnM.addEventListener('click', () => setGender('m'));
  btnF.addEventListener('click', () => setGender('f'));

  genderRow.appendChild(btnM);
  genderRow.appendChild(btnF);
  genderGroup.appendChild(genderLabel);
  genderGroup.appendChild(genderRow);

  const nameGroup = document.createElement('div');
  nameGroup.className = 'form-group cc-compact-group';
  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Nama Karaktermu';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 20;
  nameInput.required = true;
  nameInput.placeholder = 'Contoh: Raka atau Nadia';
  nameInput.value = 'Raka';
  nameInput.className = 'input-field cc-name-input';
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  topRow.appendChild(genderGroup);
  topRow.appendChild(nameGroup);

  // Starting Hobby / Bonus Stat Preset — Clean 1-Tap In-Game Talent Cards (NO broken native <select>!)
  const hobbyGroup = document.createElement('div');
  hobbyGroup.className = 'form-group cc-compact-group';
  const hobbyLabel = document.createElement('label');
  hobbyLabel.textContent = 'Minat & Bakat Awal (+6 Kemampuan)';
  const hobbyGrid = document.createElement('div');
  hobbyGrid.className = 'cc-hobby-grid';

  let selectedHobbyId = HOBBY_PRESETS[0]?.id || 'olahraga';
  const hobbyChips = [];

  HOBBY_PRESETS.forEach((h, idx) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `cc-hobby-chip${idx === 0 ? ' active' : ''}`;
    chip.dataset.hobby = h.id;

    const hTitle = document.createElement('strong');
    hTitle.textContent = h.label;
    const hDesc = document.createElement('span');
    hDesc.textContent = h.desc;
    chip.appendChild(hTitle);
    chip.appendChild(hDesc);

    chip.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      selectedHobbyId = h.id;
      hobbyChips.forEach((c) => c.classList.toggle('active', c === chip));
    });
    hobbyChips.push(chip);
    hobbyGrid.appendChild(chip);
  });

  hobbyGroup.appendChild(hobbyLabel);
  hobbyGroup.appendChild(hobbyGrid);

  // Optional Skip Tutorial toggle
  const skipWrap = document.createElement('label');
  skipWrap.className = 'cc-skip-tut-toggle';
  const skipCheck = document.createElement('input');
  skipCheck.type = 'checkbox';
  skipCheck.id = 'cc-skip-tutorial';
  const skipTxt = document.createElement('span');
  skipTxt.textContent = 'Lewati Tutorial & Langsung Siap Main (Kas Rp850rb · Tabungan Rp150rb · Siap Jelajah)';
  skipWrap.appendChild(skipCheck);
  skipWrap.appendChild(skipTxt);

  const errorMsg = document.createElement('div');
  errorMsg.className = 'cc-v7-error hidden';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary cc-v7-submit';
  submitBtn.appendChild(createSvgIcon('play', 14));
  submitBtn.appendChild(Object.assign(document.createElement('span'), { textContent: 'Mulai Kisah & Petualangan' }));

  form.appendChild(topRow);
  form.appendChild(hobbyGroup);
  form.appendChild(skipWrap);
  form.appendChild(errorMsg);
  form.appendChild(submitBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameRegex = /^[a-zA-Z\s'-]{1,20}$/;
    const name = nameInput.value.trim();

    if (!nameRegex.test(name)) {
      errorMsg.textContent = 'Nama hanya boleh huruf, spasi, tanda hubung, atau apostrof (1–20 karakter).';
      errorMsg.classList.remove('hidden');
      return;
    }

    audioManager.playSfx('success');
    backdrop.remove();
    onComplete({
      gender: selectedGender,
      name,
      hobbyId: selectedHobbyId,
      skipTutorial: Boolean(skipCheck.checked),
      fatherName: 'Ayah',
      motherName: 'Ibu'
    });
  });

  layout.appendChild(previewCol);
  layout.appendChild(form);
  modal.appendChild(header);
  modal.appendChild(layout);
  backdrop.appendChild(modal);
  container.appendChild(backdrop);
}

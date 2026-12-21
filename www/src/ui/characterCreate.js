/**
 * characterCreate.js — Alur pembuatan karakter baru (Life Journey v7).
 * - Live Anime Portrait Preview (Laki-laki / Perempuan)
 * - Input Nama Karakter + Pilihan Minat Awal (+6 stat awal)
 * - Identitas Awal: Umur 17 Tahun · Siswa Kelas 12 SMA
 * - Nama orang tua TETAP ("Ayah" dan "Ibu", tidak dikustomisasi per permintaan user)
 * - Anti-XSS: textContent only.
 */

import { HOBBY_PRESETS } from '../domain/characterStats.js';
import { createSvgIcon } from './icons.js';

export function createCharacterModal(container, onComplete) {
  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'lj-panel charcreate-panel lj-charcreate-v7';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Buat Karakter Life Journey');

  const header = document.createElement('div');
  header.className = 'panel-header';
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
  ageBadge.textContent = 'Umur 17 Tahun · Kelas 12 SMA';

  const parentNote = document.createElement('div');
  parentNote.className = 'cc-v7-parent-note';
  parentNote.textContent = 'Keluarga: Ayah & Ibu · Kota Harmoni';

  previewCol.appendChild(portraitFrame);
  previewCol.appendChild(ageBadge);
  previewCol.appendChild(parentNote);

  // Right: Form
  const form = document.createElement('form');
  form.className = 'charcreate-form cc-v7-form';

  // Gender Selection (Visual Toggle Buttons)
  const genderGroup = document.createElement('div');
  genderGroup.className = 'form-group';
  const genderLabel = document.createElement('label');
  genderLabel.textContent = 'Pilih Karakter:';
  const genderRow = document.createElement('div');
  genderRow.className = 'cc-gender-row';

  let selectedGender = 'm';
  const btnM = document.createElement('button');
  btnM.type = 'button';
  btnM.className = 'cc-gender-btn active';
  btnM.appendChild(createSvgIcon('profile', 15));
  const btnMLbl = document.createElement('span');
  btnMLbl.textContent = 'Laki-laki (Siswa)';
  btnM.appendChild(btnMLbl);

  const btnF = document.createElement('button');
  btnF.type = 'button';
  btnF.className = 'cc-gender-btn';
  btnF.appendChild(createSvgIcon('profile', 15));
  const btnFLbl = document.createElement('span');
  btnFLbl.textContent = 'Perempuan (Siswi)';
  btnF.appendChild(btnFLbl);

  function setGender(g) {
    selectedGender = g;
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

  // Character Name Input (NO father/mother custom inputs!)
  const nameGroup = document.createElement('div');
  nameGroup.className = 'form-group';
  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Nama Karaktermu:';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 20;
  nameInput.required = true;
  nameInput.placeholder = 'Contoh: Raka atau Nadia';
  nameInput.value = 'Raka';
  nameInput.className = 'input-field';
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  // Starting Hobby / Bonus Stat Preset
  const hobbyGroup = document.createElement('div');
  hobbyGroup.className = 'form-group';
  const hobbyLabel = document.createElement('label');
  hobbyLabel.textContent = 'Minat & Bakat Awal (+6 Kemampuan):';
  const hobbySelect = document.createElement('select');
  hobbySelect.className = 'input-field';
  HOBBY_PRESETS.forEach(h => {
    const opt = document.createElement('option');
    opt.value = h.id;
    opt.textContent = `${h.label} (${h.desc})`;
    hobbySelect.appendChild(opt);
  });
  hobbyGroup.appendChild(hobbyLabel);
  hobbyGroup.appendChild(hobbySelect);

  // Optional Skip Tutorial toggle (instant ready-to-play mode!)
  const skipWrap = document.createElement('label');
  skipWrap.className = 'cc-skip-tut-toggle';
  const skipCheck = document.createElement('input');
  skipCheck.type = 'checkbox';
  skipCheck.id = 'cc-skip-tutorial';
  const skipTxt = document.createElement('span');
  skipTxt.textContent = 'Lewati Tutorial & Langsung Siap Main (Kas Rp850rb, Tabungan Rp150rb, Anggaran & Stat Siap)';
  skipWrap.appendChild(skipCheck);
  skipWrap.appendChild(skipTxt);

  const errorMsg = document.createElement('div');
  errorMsg.className = 'cc-v7-error hidden';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary cc-v7-submit';
  submitBtn.appendChild(createSvgIcon('play', 14));
  const subLbl = document.createElement('span');
  subLbl.textContent = 'Mulai Kisah & Petualangan';
  submitBtn.appendChild(subLbl);

  form.appendChild(genderGroup);
  form.appendChild(nameGroup);
  form.appendChild(hobbyGroup);
  form.appendChild(skipWrap);
  form.appendChild(errorMsg);
  form.appendChild(submitBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameRegex = /^[a-zA-Z\s'-]{1,20}$/;
    const name = nameInput.value.trim();

    if (!nameRegex.test(name)) {
      errorMsg.textContent = 'Nama hanya boleh berisi huruf, spasi, tanda hubung, atau apostrof (1–20 karakter).';
      errorMsg.classList.remove('hidden');
      return;
    }

    backdrop.remove();
    onComplete({
      gender: selectedGender,
      name,
      hobbyId: hobbySelect.value,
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

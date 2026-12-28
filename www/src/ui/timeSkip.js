/**
 * timeSkip.js — Cozy Pixel-Art Time-Skip, Study Book & Player Sleep Animations (Life Journey v13.0).
 *
 * Modes:
 *  - 'study'   : Multi-second pixel-art textbook opening, page-flipping w/ sparkles, & closing (`anim_study_book.png`).
 *  - 'sleep'   : Multi-second dreamy starlit sleep animation featuring Player M/F tucked in bed (`anim_sleep_m/f.png`)
 *                with gentle breathing motion & rising pixel Zzz bubbles.
 *  - 'default' : Clean Citampi x Stardew warm cream-parchment & oak activity card.
 *
 * Anti-XSS: strict DOM creation & textContent only (zero innerHTML).
 */

let overlayContainer = null;

function ensureContainer() {
  if (!overlayContainer) {
    overlayContainer = document.createElement('div');
    overlayContainer.id = 'timeskip-overlay';
    overlayContainer.className = 'timeskip-overlay hidden';
    overlayContainer.setAttribute('role', 'dialog');
    overlayContainer.setAttribute('aria-modal', 'true');
    overlayContainer.setAttribute('aria-live', 'polite');
    document.body.appendChild(overlayContainer);
  }
  return overlayContainer;
}

const STUDY_SEQUENCE = [
  { frame: 0, caption: 'Menyiapkan buku catatan...' },
  { frame: 1, caption: 'Membuka halaman pelajaran...' },
  { frame: 2, caption: 'Fokus membaca & mencatat...' },
  { frame: 3, caption: 'Membalik halaman berikutnya...' },
  { frame: 2, caption: 'Memahami inti materi...' },
  { frame: 3, caption: 'Merangkum poin penting...' },
  { frame: 1, caption: 'Menutup buku dengan rapi...' },
  { frame: 0, caption: 'Sesi belajar selesai!' }
];

const SLEEP_CAPTIONS = [
  'Menarik selimut & memejamkan mata...',
  'Tertidur pulas di kamar yang nyaman... Zzz...',
  'Langit malam perlahan berganti fajar...',
  'Selamat pagi! Energi kembali segar!'
];

function formatDurationLabel(minutes, mode) {
  const m = Math.max(1, Math.round(minutes || 0));
  if (mode === 'sleep') {
    const hrs = Math.floor(m / 60);
    const rem = m % 60;
    return hrs > 0
      ? `Beristirahat ${hrs} Jam${rem > 0 ? ` ${rem} Menit` : ''} hingga Pagi`
      : `Beristirahat ${m} Menit`;
  }
  if (m >= 60 && m % 60 === 0) {
    return `+${m / 60} Jam (${m} Menit) Berlalu...`;
  }
  return `+${m} Menit Berlalu...`;
}

/**
 * Show a themed Time-Skip / Study / Sleep animation overlay while advancing game time.
 * @param {object} options
 * @param {string} options.title - Nama aktivitas (contoh: "Belajar di Kelas")
 * @param {number} options.minutes - Menit yang berlalu
 * @param {'default'|'study'|'sleep'} [options.mode='default']
 * @param {'m'|'f'} [options.gender='m'] - Gender pemain untuk animasi tidur
 * @param {string} [options.costText] - Keterangan biaya atau pemulihan energi
 * @param {string} [options.icon] - Path icon aktivitas (untuk mode default)
 * @param {function} [options.onComplete] - Callback saat overlay selesai
 * @param {number} [options.displayDurationMs] - Durasi tampilan animasi overlay
 * @returns {Promise<void>}
 */
export function showTimeSkip(options) {
  const {
    title,
    minutes,
    mode = 'default',
    gender = 'm',
    costText = null,
    icon = 'assets/icons/icon_jam.png',
    onComplete = null,
    displayDurationMs = mode === 'sleep' ? 3400 : (mode === 'study' ? 2800 : 950)
  } = options;

  return new Promise((resolve) => {
    const container = ensureContainer();
    container.replaceChildren();
    container.classList.remove('mode-study', 'mode-sleep', 'mode-default');
    container.classList.add(`mode-${mode}`);

    const card = document.createElement('div');
    card.className = `timeskip-card mode-${mode}`;

    const activeTimers = [];
    let captionEl = null;

    if (mode === 'study') {
      // Cozy desk-lamp study animation: 4-frame pixel textbook open -> read -> page-flip -> close!
      const stage = document.createElement('div');
      stage.className = 'ts-study-stage';

      const bookSprite = document.createElement('div');
      bookSprite.className = 'ts-study-book-sprite';
      bookSprite.setAttribute('aria-hidden', 'true');
      stage.appendChild(bookSprite);

      // Subtle floating pixel sparkles around the open textbook
      for (let i = 1; i <= 4; i++) {
        const sp = document.createElement('span');
        sp.className = `ts-sparkle ts-sparkle-${i}`;
        stage.appendChild(sp);
      }
      card.appendChild(stage);

      captionEl = document.createElement('div');
      captionEl.className = 'ts-anim-caption';
      captionEl.textContent = STUDY_SEQUENCE[0].caption;

      const stepMs = Math.max(240, Math.floor(displayDurationMs / STUDY_SEQUENCE.length));
      STUDY_SEQUENCE.forEach((step, idx) => {
        const t = setTimeout(() => {
          bookSprite.style.backgroundPosition = `${-step.frame * 128}px 0px`;
          if (captionEl) captionEl.textContent = step.caption;
          // Gentle celebratory hop when flipping pages!
          if (step.frame === 3) {
            bookSprite.classList.remove('ts-book-pop');
            void bookSprite.offsetWidth;
            bookSprite.classList.add('ts-book-pop');
          }
        }, idx * stepMs);
        activeTimers.push(t);
      });
    } else if (mode === 'sleep') {
      // Dreamy starlit sleep scene featuring dedicated Player Male / Female pixel sleeping sprite!
      const stage = document.createElement('div');
      stage.className = 'ts-sleep-stage';

      // Twinkling pixel stars & crescent moon inside the bedroom window backdrop
      for (let i = 1; i <= 6; i++) {
        const st = document.createElement('span');
        st.className = `ts-star ts-star-${i}`;
        stage.appendChild(st);
      }
      const moon = document.createElement('span');
      moon.className = 'ts-crescent-moon';
      stage.appendChild(moon);

      const isFemale = gender === 'f' || gender === 'female';
      const sleepImg = document.createElement('img');
      sleepImg.src = isFemale ? 'assets/animations/anim_sleep_f.png' : 'assets/animations/anim_sleep_m.png';
      sleepImg.alt = 'Karakter sedang tidur';
      sleepImg.className = 'ts-sleep-sprite ts-sleep-sprite-breathe';
      stage.appendChild(sleepImg);

      // Rising pixel Zzz letters floating peacefully above the pillow
      const zzzWrap = document.createElement('div');
      zzzWrap.className = 'ts-zzz-wrap';
      ['z', 'Z', 'Z'].forEach((ch, idx) => {
        const z = document.createElement('span');
        z.className = `ts-zzz-letter ts-zzz-${idx + 1}`;
        z.textContent = ch;
        zzzWrap.appendChild(z);
      });
      stage.appendChild(zzzWrap);

      card.appendChild(stage);

      captionEl = document.createElement('div');
      captionEl.className = 'ts-anim-caption ts-sleep-caption';
      captionEl.textContent = SLEEP_CAPTIONS[0];

      const stepMs = Math.max(600, Math.floor(displayDurationMs / SLEEP_CAPTIONS.length));
      SLEEP_CAPTIONS.forEach((text, idx) => {
        const t = setTimeout(() => {
          if (captionEl) captionEl.textContent = text;
          if (idx >= 2) stage.classList.add('ts-dawn-glow');
        }, idx * stepMs);
        activeTimers.push(t);
      });
    } else {
      const iconImg = document.createElement('img');
      iconImg.src = icon;
      iconImg.alt = '';
      iconImg.className = 'timeskip-icon';
      card.appendChild(iconImg);
    }

    const heading = document.createElement('h3');
    heading.className = 'timeskip-title';
    heading.textContent = title;
    card.appendChild(heading);

    if (captionEl) {
      card.appendChild(captionEl);
    }

    const timeInfo = document.createElement('div');
    timeInfo.className = 'timeskip-time';
    timeInfo.textContent = formatDurationLabel(minutes, mode);
    card.appendChild(timeInfo);

    if (costText) {
      const costBadge = document.createElement('div');
      costBadge.className = 'timeskip-cost';
      costBadge.textContent = costText;
      card.appendChild(costBadge);
    }

    const progressBar = document.createElement('div');
    progressBar.className = 'timeskip-progress-bar';
    const progressFill = document.createElement('div');
    progressFill.className = 'timeskip-progress-fill';
    progressFill.style.transitionDuration = `${Math.max(300, displayDurationMs - 80)}ms`;
    progressBar.appendChild(progressFill);
    card.appendChild(progressBar);

    const hintEl = document.createElement('div');
    hintEl.className = 'timeskip-skip-hint';
    hintEl.textContent = mode === 'default' ? 'Klik / Spasi untuk lanjut' : 'Menikmati momen...';
    card.appendChild(hintEl);

    container.appendChild(card);
    container.classList.remove('hidden');
    container.classList.add('visible');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        progressFill.style.width = '100%';
      });
    });

    const minWatchMs = mode === 'sleep' ? 1200 : (mode === 'study' ? 950 : 180);
    const openedAt = Date.now();
    const hintUnlockTimer = setTimeout(() => {
      if (hintEl) hintEl.textContent = 'Klik / Spasi untuk lewati';
    }, minWatchMs);
    activeTimers.push(hintUnlockTimer);

    let completed = false;
    const cleanup = () => {
      for (const t of activeTimers) clearTimeout(t);
      activeTimers.length = 0;
      window.removeEventListener('keydown', skipListener);
      container.removeEventListener('click', skipListener);
    };

    const finish = () => {
      if (completed) return;
      completed = true;
      cleanup();
      container.classList.remove('visible');
      container.classList.add('hidden');
      if (onComplete) onComplete();
      resolve();
    };

    const skipListener = (e) => {
      if (Date.now() - openedAt < minWatchMs) return;
      if (e.type === 'click' || e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        finish();
      }
    };
    window.addEventListener('keydown', skipListener);
    container.addEventListener('click', skipListener);

    const endTimer = setTimeout(finish, displayDurationMs);
    activeTimers.push(endTimer);
  });
}


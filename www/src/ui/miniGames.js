/**
 * miniGames.js — 4 Optional, Fast Citampi-Styled Mini-Games (Life Journey v25.0).
 * Always includes a prominent "⚡ Selesaikan Cepat" skip button so gameplay stays smooth!
 *
 * Modes:
 *   1. 'kasir'   : Kasir & Kembalian Kilat (work_shift / asisten lab -> tip + Finansial/Komunikasi)
 *   2. 'kuis'    : Lab & Kuis Kilat (pelajaran sekolah / praktikum / kuliah -> extra Kecerdasan)
 *   3. 'reflex'  : Pixel Reflex Arena (game_center arcade -> Kerja Tim + Komunikasi + prize cash)
 *   4. 'stamina' : Timing Barbell / Stamina Bar (gym -> extra Kekuatan + energy discount!)
 */

import { audioManager } from '../game/audioManager.js';

let activeBackdrop = null;
let activeCleanup = null;

export function closeMiniGameModal() {
  if (activeCleanup) {
    try { activeCleanup(); } catch (_) {}
    activeCleanup = null;
  }
  if (activeBackdrop && activeBackdrop.parentNode) {
    activeBackdrop.parentNode.removeChild(activeBackdrop);
  }
  activeBackdrop = null;
}

export function isMiniGameOpen() {
  return Boolean(activeBackdrop);
}

function el(tag, cls = '', text = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== '') n.textContent = text;
  return n;
}

function rp(val) {
  return `Rp${Math.round(Number(val) || 0).toLocaleString('id-ID')}`;
}

const QUICK_QUIZ_POOL = [
  { q: 'Agar arus kas tetap sehat setiap bulan, apa langkah pertama saat menerima gaji/uang saku?', opts: ['Langsung pisahkan tabungan & dana darurat', 'Habiskan dulu baru menabung sisa', 'Tunggu akhir bulan tanpa catatan'], ans: 0 },
  { q: 'Manakah contoh pengeluaran "Kebutuhan" yang paling prioritas?', opts: ['Top-up skin langka saat promo', 'Makan bergizi & transportasi sekolah/kerja', 'Beli kopi kekinian 3× sehari'], ans: 1 },
  { q: 'Dalam percobaan lab sains, mengapa kita harus mengulang pengukuran bila hasilnya janggal?', opts: ['Supaya terlihat sibuk', 'Memastikan ketelitian & kevalidan data', 'Untuk memanipulasi hasil akhir'], ans: 1 },
  { q: 'Jika menabung Rp100.000 setiap bulan secara konsisten, setahun tanpa bunga terkumpul berapa?', opts: ['Rp1.000.000', 'Rp1.200.000', 'Rp1.500.000'], ans: 1 },
  { q: 'Saat menghadapi tekanan FOMO dari ajakan nongkrong mahal, sikap paling cerdas adalah?', opts: ['Ikut saja meski pakai uang darurat', 'Ajak opsi lebih hemat sesuai anggaran', 'Meminjam uang bunga tinggi'], ans: 1 },
  { q: 'Manfaat utama memiliki dana darurat sebelum berinvestasi risiko tinggi adalah?', opts: ['Melindungi dari kebutuhan mendadak tanpa menjual rugi', 'Membuat saldo terlihat penuh saja', 'Tidak ada manfaatnya'], ans: 0 }
];

/**
 * Open an optional mini-game overlay.
 * @param {'kasir'|'kuis'|'reflex'|'stamina'} mode
 * @param {object} [opts] - { title, subtitle, onFinish(result) }
 */
export function openMiniGame(mode, opts = {}) {
  closeMiniGameModal();
  const host = opts.container || document.getElementById('ui-container') || document.body;
  const finish = (result) => {
    closeMiniGameModal();
    if (typeof opts.onFinish === 'function') opts.onFinish(result);
  };

  const backdrop = el('div', 'mg-backdrop');
  const card = el('div', 'mg-modal');
  backdrop.appendChild(card);

  const metaByMode = {
    kasir: { icon: '🧾', title: 'Kasir & Kembalian Kilat', sub: 'Hitung kembalian 3 pelanggan untuk bonus tip!' },
    kuis: { icon: '🧪', title: 'Lab & Kuis Kilat', sub: 'Jawab cepat 3 soal untuk ekstra Kecerdasan!' },
    reflex: { icon: '🕹️', title: 'Pixel Reflex Arena', sub: 'Ketuk kotak target menyala selama 12 detik!' },
    stamina: { icon: '🏋️', title: 'Timing Barbell Gym', sub: 'Hentikan jarum di zona HIJAU dalam 3 repetisi!' }
  };
  const meta = metaByMode[mode] || metaByMode.kuis;

  const header = el('div', 'mg-header');
  const hText = el('div', 'mg-title-wrap');
  hText.appendChild(el('div', 'mg-title', `${meta.icon} ${opts.title || meta.title}`));
  hText.appendChild(el('div', 'mg-subtitle', opts.subtitle || meta.sub));
  header.appendChild(hText);

  const skipBtn = el('button', 'mg-skip-btn', '⚡ Selesaikan Cepat');
  skipBtn.type = 'button';
  skipBtn.addEventListener('click', () => {
    finish({ mode, skipped: true, score: 0, total: 3, bonusCash: 0, bonusStats: {}, energyRefundRate: 0 });
  });
  header.appendChild(skipBtn);
  card.appendChild(header);

  const body = el('div', 'mg-body');
  card.appendChild(body);

  let escHandler = (e) => {
    if (e.key === 'Escape') {
      finish({ mode, skipped: true, score: 0, total: 3, bonusCash: 0, bonusStats: {}, energyRefundRate: 0 });
    }
  };
  window.addEventListener('keydown', escHandler);

  let timerId = null;
  let rafId = null;
  activeCleanup = () => {
    window.removeEventListener('keydown', escHandler);
    if (timerId) clearInterval(timerId);
    if (rafId) cancelAnimationFrame(rafId);
  };

  // ── 1. KASIR & KEMBALIAN KILAT ──────────────────────────────────────────
  if (mode === 'kasir') {
    let round = 0;
    let score = 0;
    const totals = [13000, 27000, 34000, 18000, 42000, 21000];
    const paids = [20000, 50000, 50000, 20000, 50000, 50000];
    const seed = Math.floor(Math.random() * totals.length);

    const drawRound = () => {
      body.replaceChildren();
      if (round >= 3) {
        const bonusCash = score * 10000;
        const bonusStats = score > 0 ? { finansial: score, komunikasi: Math.max(1, Math.floor(score / 2)) } : {};
        body.appendChild(el('div', 'mg-result-big', `Selesai! Benar ${score}/3`));
        body.appendChild(el('div', 'mg-result-sub', bonusCash > 0
          ? `Tip Pelanggan +${rp(bonusCash)} · Bonus Finansial +${bonusStats.finansial || 0}!`
          : 'Tetap lanjut shift normal tanpa bonus tip.'));
        const done = el('button', 'mg-btn primary', 'Klaim & Lanjutkan');
        done.type = 'button';
        done.addEventListener('click', () => finish({ mode, skipped: false, score, total: 3, bonusCash, bonusStats, energyRefundRate: 0 }));
        body.appendChild(done);
        return;
      }
      const idx = (seed + round) % totals.length;
      const totalBill = totals[idx];
      const paid = paids[idx];
      const exact = paid - totalBill;
      const options = [exact, Math.max(1000, exact - 2000), exact + 3000].sort(() => Math.random() - 0.5);

      body.appendChild(el('div', 'mg-pill', `Pelanggan ${round + 1} / 3 · Benar: ${score}`));
      const desk = el('div', 'mg-kasir-desk');
      desk.appendChild(el('div', 'mg-kasir-row', `Total Belanja: ${rp(totalBill)}`));
      desk.appendChild(el('div', 'mg-kasir-row', `Uang Dibayar: ${rp(paid)}`));
      desk.appendChild(el('div', 'mg-kasir-ask', 'Berapa kembalian yang tepat?'));
      body.appendChild(desk);

      const grid = el('div', 'mg-choice-grid');
      for (const opt of options) {
        const b = el('button', 'mg-btn choice', rp(opt));
        b.type = 'button';
        b.addEventListener('click', () => {
          if (opt === exact) {
            score++;
            audioManager.playSfx('success');
          } else {
            audioManager.playSfx('error');
          }
          round++;
          drawRound();
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    };
    drawRound();
  }

  // ── 2. LAB & KUIS KILAT ─────────────────────────────────────────────────
  else if (mode === 'kuis') {
    let round = 0;
    let score = 0;
    const shuffled = [...QUICK_QUIZ_POOL].sort(() => Math.random() - 0.5).slice(0, 3);

    const drawQ = () => {
      body.replaceChildren();
      if (round >= 3) {
        const bonusStats = score > 0 ? { kecerdasan: score + (score === 3 ? 1 : 0) } : {};
        body.appendChild(el('div', 'mg-result-big', `Skor Kuis: ${score}/3`));
        body.appendChild(el('div', 'mg-result-sub', score > 0
          ? `Fokus mantap! Bonus +${bonusStats.kecerdasan} Kecerdasan!`
          : 'Lanjut sesi normal.'));
        const done = el('button', 'mg-btn primary', 'Klaim & Lanjutkan');
        done.type = 'button';
        done.addEventListener('click', () => finish({ mode, skipped: false, score, total: 3, bonusCash: 0, bonusStats, energyRefundRate: 0 }));
        body.appendChild(done);
        return;
      }
      const item = shuffled[round];
      body.appendChild(el('div', 'mg-pill', `Soal ${round + 1} / 3 · Skor: ${score}`));
      body.appendChild(el('div', 'mg-question', item.q));
      const list = el('div', 'mg-choice-col');
      item.opts.forEach((optTxt, oi) => {
        const b = el('button', 'mg-btn choice left', optTxt);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (oi === item.ans) {
            score++;
            audioManager.playSfx('success');
          } else {
            audioManager.playSfx('error');
          }
          round++;
          drawQ();
        });
        list.appendChild(b);
      });
      body.appendChild(list);
    };
    drawQ();
  }

  // ── 3. PIXEL REFLEX ARENA ───────────────────────────────────────────────
  else if (mode === 'reflex') {
    let score = 0;
    let timeLeft = 12;
    let activeIdx = Math.floor(Math.random() * 9);

    const status = el('div', 'mg-pill', `Waktu: ${timeLeft} dtk · Skor: ${score}`);
    body.appendChild(status);

    const grid = el('div', 'mg-reflex-grid');
    const cells = [];
    const paint = () => {
      cells.forEach((c, i) => {
        c.className = i === activeIdx ? 'mg-reflex-cell lit' : 'mg-reflex-cell';
        c.textContent = i === activeIdx ? '★' : '';
      });
    };
    for (let i = 0; i < 9; i++) {
      const cell = el('button', 'mg-reflex-cell');
      cell.type = 'button';
      cell.addEventListener('click', () => {
        if (timeLeft <= 0) return;
        if (i === activeIdx) {
          score++;
          audioManager.playSfx('ui_click');
          let next = Math.floor(Math.random() * 9);
          if (next === activeIdx) next = (next + 1) % 9;
          activeIdx = next;
          paint();
          status.textContent = `Waktu: ${timeLeft} dtk · Skor: ${score}`;
        }
      });
      cells.push(cell);
      grid.appendChild(cell);
    }
    paint();
    body.appendChild(grid);

    timerId = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        clearInterval(timerId);
        timerId = null;
        const bonusCash = score >= 12 ? 20000 : (score >= 7 ? 10000 : 0);
        const bonusStats = score >= 5 ? { kerjaTim: score >= 12 ? 3 : 2, komunikasi: 1 } : {};
        body.replaceChildren();
        body.appendChild(el('div', 'mg-result-big', `Skor Arcade: ${score} Hit!`));
        body.appendChild(el('div', 'mg-result-sub', bonusCash > 0
          ? `Rekor keren! Hadiah tiket ${rp(bonusCash)} + bonus Kerja Tim!`
          : 'Main bagus! Coba lebih cepat lain kali.'));
        const done = el('button', 'mg-btn primary', 'Klaim & Lanjutkan');
        done.type = 'button';
        done.addEventListener('click', () => finish({ mode, skipped: false, score, total: 12, bonusCash, bonusStats, energyRefundRate: 0 }));
        body.appendChild(done);
      } else {
        status.textContent = `Waktu: ${timeLeft} dtk · Skor: ${score}`;
      }
    }, 1000);
  }

  // ── 4. TIMING BARBELL / STAMINA BAR ─────────────────────────────────────
  else {
    let rep = 0;
    let hits = 0;
    let pos = 0;
    let dir = 1;
    let stopped = false;

    const status = el('div', 'mg-pill', `Repetisi 1 / 3 · Tepat Sasaran: 0`);
    const track = el('div', 'mg-barbell-track');
    const zone = el('div', 'mg-barbell-zone');
    const needle = el('div', 'mg-barbell-needle');
    track.append(zone, needle);
    const feedback = el('div', 'mg-result-sub', 'Tekan tombol di bawah atau [SPASI] saat jarum masuk zona HIJAU!');
    const hitBtn = el('button', 'mg-btn primary', '💪 Angkat Sekarang!');
    hitBtn.type = 'button';

    body.append(status, track, feedback, hitBtn);

    const step = () => {
      if (stopped) return;
      const speed = 1.65 + rep * 0.45;
      pos += dir * speed;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
      needle.style.left = `${pos}%`;
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    const doLift = () => {
      if (stopped) return;
      const inZone = pos >= 36 && pos <= 64;
      if (inZone) {
        hits++;
        audioManager.playSfx('success');
        feedback.textContent = '✨ PERFECT! Form angkatan sempurna!';
      } else {
        audioManager.playSfx('ui_click');
        feedback.textContent = 'Agak meleset, atur napas untuk repetisi berikutnya!';
      }
      rep++;
      if (rep >= 3) {
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        const bonusStats = hits > 0 ? { kekuatan: hits + (hits === 3 ? 1 : 0) } : {};
        const energyRefundRate = hits >= 2 ? 0.25 : 0;
        body.replaceChildren();
        body.appendChild(el('div', 'mg-result-big', `Repetisi Sempurna: ${hits}/3`));
        body.appendChild(el('div', 'mg-result-sub', hits > 0
          ? `Bonus +${bonusStats.kekuatan} Kekuatan${energyRefundRate > 0 ? ' & hemat 25% energi!' : '!'}`
          : 'Latihan tetap berjalan normal.'));
        const done = el('button', 'mg-btn primary', 'Klaim & Lanjutkan');
        done.type = 'button';
        done.addEventListener('click', () => finish({ mode, skipped: false, score: hits, total: 3, bonusCash: 0, bonusStats, energyRefundRate }));
        body.appendChild(done);
      } else {
        status.textContent = `Repetisi ${rep + 1} / 3 · Tepat Sasaran: ${hits}`;
      }
    };

    hitBtn.addEventListener('click', doLift);
    const spaceKey = (e) => {
      if (e.code === 'Space' && !stopped) {
        e.preventDefault();
        doLift();
      }
    };
    window.addEventListener('keydown', spaceKey);
    const prevCleanup = activeCleanup;
    activeCleanup = () => {
      window.removeEventListener('keydown', spaceKey);
      if (prevCleanup) prevCleanup();
    };
  }

  host.appendChild(backdrop);
  activeBackdrop = backdrop;
  return backdrop;
}

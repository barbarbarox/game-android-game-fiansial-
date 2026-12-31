/**
 * academicsModal.js — Citampi-Styled Portal Akademik Universitas Barox (v24.0).
 * Supports 5 interactive modes/tabs:
 *   - 'overview' : Major selector, Semester 1–8, SKS progress bar, IPK, KHS history & scholarship tier
 *   - 'exam'     : Interactive 3-question UTS / UAS quiz + instant IPS/IPK & scholarship auto-upgrade
 *   - 'ukm'      : Join/switch 3 campus UKMs & run daily UKM session
 *   - 'skripsi'  : Semester 7–8 Skripsi progress guided by Prof. Darmawan
 *   - 'wisuda'   : Official Graduation Ceremony at Auditorium Universitas Barox
 */

import {
  CAMPUS_MAJORS, CAMPUS_UKMS, SEMESTER_SKS_TARGET, UTS_SKS_THRESHOLD, MAX_SEMESTER,
  WISUDA_GRANT_AMOUNT, getMajorById, getUkmById, normalizeAcademics, setCampusMajor,
  enrollUniversity, canTakeUts, canTakeUas, pickExamQuestions, completeUts,
  completeSemesterUas, joinCampusUkm, canPerformUkmActivity, recordUkmActivity,
  workOnSkripsi, checkWisudaEligibility, completeWisuda, getAcademicStatusSummary
} from '../domain/academics.js';
import { getCollegeTierById, normalizeCareer } from '../domain/career.js';
import { getNpcAffinity } from '../domain/affinity.js';
import { applyStatGain, formatStatGainTokens } from '../domain/characterStats.js';
import { addEntry, createIncomeEntry, getCash } from '../domain/ledger.js';
import { formatCalendarDate } from '../domain/clock.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { showTimeSkip } from './timeSkip.js';
import { audioManager } from '../game/audioManager.js';

let activeBackdrop = null;
let activeEscHandler = null;

export function closeAcademicsModal() {
  if (activeBackdrop && activeBackdrop.parentNode) {
    activeBackdrop.parentNode.removeChild(activeBackdrop);
  }
  activeBackdrop = null;
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

export function isAcademicsModalOpen() {
  return Boolean(activeBackdrop);
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

export function createAcademicsModal(container, store, options = {}) {
  closeAcademicsModal();
  const host = container || document.getElementById('ui-container') || document.body;
  let activeTab = options.initialTab || 'overview';
  let feedbackMsg = '';
  let feedbackTone = 'info';
  let activeExam = null; // { kind: 'uts'|'uas', questions: [], answers: {}, result: null }

  const backdrop = el('div', 'acad-backdrop');
  backdrop.id = 'academics-modal-backdrop';
  const card = el('div', 'acad-modal');
  backdrop.appendChild(card);

  const setNotice = (msg, tone = 'ok') => {
    feedbackMsg = msg;
    feedbackTone = tone;
  };

  const render = () => {
    card.innerHTML = '';
    const st = store?.getState() || {};
    const career = normalizeCareer(st.career);
    const acad = normalizeAcademics(st.academics, career);
    const summary = getAcademicStatusSummary(acad);
    const major = getMajorById(acad.majorId);
    const curTier = career.collegeTierId ? getCollegeTierById(career.collegeTierId) : null;

    // Header
    const header = el('div', 'acad-header');
    const titleWrap = el('div', 'acad-title-wrap');
    titleWrap.appendChild(el('div', 'acad-title', '🎓 Portal Akademik Universitas Barox'));
    titleWrap.appendChild(el('div', 'acad-subtitle', `${summary.badge}${curTier ? ` · ${curTier.name}` : ''}`));
    const closeBtn = el('button', 'acad-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Tutup Portal Akademik');
    closeBtn.addEventListener('click', closeAcademicsModal);
    header.append(titleWrap, closeBtn);
    card.appendChild(header);

    // Tabs
    const tabBar = el('div', 'acad-tabs');
    const tabs = [
      { id: 'overview', label: 'Ringkasan' },
      { id: 'exam', label: 'UTS / UAS' },
      { id: 'ukm', label: 'UKM Kampus' },
      { id: 'skripsi', label: 'Skripsi' },
      { id: 'wisuda', label: 'Wisuda' }
    ];
    for (const t of tabs) {
      const b = el('button', `acad-tab${activeTab === t.id ? ' active' : ''}`, t.label);
      b.type = 'button';
      b.addEventListener('click', () => {
        activeTab = t.id;
        feedbackMsg = '';
        render();
      });
      tabBar.appendChild(b);
    }
    card.appendChild(tabBar);

    if (feedbackMsg) {
      card.appendChild(el('div', `acad-banner ${feedbackTone}`, feedbackMsg));
    }

    const body = el('div', 'acad-body');
    card.appendChild(body);

    // ─── OVERVIEW TAB ───────────────────────────────────────────────────
    if (activeTab === 'overview') {
      const statsRow = el('div', 'acad-kpi-grid');
      const kpis = [
        { k: 'Semester', v: acad.graduated ? 'Lulus' : `${acad.semester} / ${MAX_SEMESTER}` },
        { k: 'SKS Aktif', v: `${acad.sksCurrentSemester} / ${SEMESTER_SKS_TARGET}` },
        { k: 'Total SKS', v: `${acad.sksTotal} SKS` },
        { k: 'IPK', v: acad.ipk > 0 ? acad.ipk.toFixed(2) : '—' }
      ];
      for (const item of kpis) {
        const box = el('div', 'acad-kpi');
        box.appendChild(el('div', 'acad-kpi-val', item.v));
        box.appendChild(el('div', 'acad-kpi-lbl', item.k));
        statsRow.appendChild(box);
      }
      body.appendChild(statsRow);

      // SKS progress bar
      const pct = Math.min(100, Math.round((acad.sksCurrentSemester / SEMESTER_SKS_TARGET) * 100));
      const progWrap = el('div', 'acad-card');
      progWrap.appendChild(el('div', 'acad-card-title', `Progres Semester ${acad.semester} — ${major.name} (${major.degreeSuffix})`));
      const bar = el('div', 'acad-progress-bar');
      const fill = el('div', 'acad-progress-fill');
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);
      progWrap.appendChild(bar);
      progWrap.appendChild(el('div', 'acad-hint', summary.nextHint));
      body.appendChild(progWrap);

      // Quick enroll helper if not yet enrolled
      if (!acad.enrolled) {
        const eCard = el('div', 'acad-card highlight');
        eCard.appendChild(el('div', 'acad-card-title', 'Belum Terdaftar Kuliah Aktif'));
        eCard.appendChild(el('div', 'acad-hint', 'Pilih jurusan lalu aktifkan status mahasiswa Universitas Barox! (Jika ingin cek jalur beasiswa & UKT, bisa juga di aplikasi Karier & Kos di HP).'));
        const isPostSma = st.lifeStage?.stage === 'post_sma';
        const btn = el('button', `acad-btn ${isPostSma ? 'primary' : 'locked'}`, isPostSma ? 'Aktifkan Mahasiswa Sekarang' : 'Lulus SMA Terlebih Dahulu');
        btn.type = 'button';
        btn.disabled = !isPostSma;
        btn.addEventListener('click', () => {
          const cur = store.getState();
          const nextAcad = enrollUniversity(cur.academics, cur.academics?.majorId);
          store.setState({ academics: nextAcad });
          setNotice(`Selamat! Kamu resmi terdaftar di Jurusan ${getMajorById(nextAcad.majorId).name}!`, 'ok');
          render();
        });
        eCard.appendChild(btn);
        body.appendChild(eCard);
      }

      // Major selector
      const majBox = el('div', 'acad-card');
      majBox.appendChild(el('div', 'acad-card-title', 'Program Studi / Jurusan'));
      const majList = el('div', 'acad-major-list');
      for (const m of CAMPUS_MAJORS) {
        const isSelected = acad.majorId === m.id;
        const mCard = el('div', `acad-major-item${isSelected ? ' selected' : ''}`);
        mCard.appendChild(el('strong', '', `${m.name} (${m.degreeSuffix})`));
        mCard.appendChild(el('div', 'acad-hint', m.faculty));
        mCard.appendChild(el('div', 'acad-hint', m.desc));
        const pickBtn = el('button', `acad-btn sm ${isSelected ? 'ok' : 'secondary'}`, isSelected ? 'Jurusan Aktif ✓' : 'Pilih Jurusan');
        pickBtn.type = 'button';
        pickBtn.disabled = isSelected || acad.graduated;
        pickBtn.addEventListener('click', () => {
          const cur = store.getState();
          store.setState({ academics: setCampusMajor(cur.academics, m.id) });
          setNotice(`Program studi diubah ke ${m.name} (${m.degreeSuffix}).`, 'ok');
          render();
        });
        mCard.appendChild(pickBtn);
        majList.appendChild(mCard);
      }
      majBox.appendChild(majList);
      body.appendChild(majBox);

      // KHS history
      if (acad.semesterHistory.length > 0) {
        const khsCard = el('div', 'acad-card');
        khsCard.appendChild(el('div', 'acad-card-title', 'Riwayat KHS (Kartu Hasil Studi)'));
        const grid = el('div', 'acad-khs-grid');
        for (const h of acad.semesterHistory) {
          const cell = el('div', 'acad-khs-pill', `Sem ${h.semester}: IPS ${h.ips.toFixed(2)} (${h.gradeLetter})`);
          grid.appendChild(cell);
        }
        khsCard.appendChild(grid);
        body.appendChild(khsCard);
      }
    }

    // ─── EXAM TAB (UTS / UAS) ───────────────────────────────────────────
    else if (activeTab === 'exam') {
      const utsCheck = canTakeUts(acad);
      const uasCheck = canTakeUas(acad);

      if (activeExam && !activeExam.result) {
        const qCard = el('div', 'acad-card highlight');
        qCard.appendChild(el('div', 'acad-card-title', activeExam.kind === 'uts'
          ? `📝 Ujian Tengah Semester (UTS) — Semester ${acad.semester}`
          : `📘 Ujian Akhir Semester (UAS) — Semester ${acad.semester}`));
        activeExam.questions.forEach((item, idx) => {
          const qWrap = el('div', 'acad-quiz-q');
          qWrap.appendChild(el('div', 'acad-quiz-title', `${idx + 1}. ${item.q}`));
          item.options.forEach((opt, oi) => {
            const label = el('label', `acad-quiz-opt${activeExam.answers[idx] === oi ? ' selected' : ''}`);
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = `exam_q_${idx}`;
            radio.checked = activeExam.answers[idx] === oi;
            radio.addEventListener('change', () => {
              activeExam.answers[idx] = oi;
              render();
            });
            label.append(radio, el('span', '', opt));
            qWrap.appendChild(label);
          });
          qCard.appendChild(qWrap);
        });
        const answeredAll = activeExam.questions.every((_, i) => typeof activeExam.answers[i] === 'number');
        const btnRow = el('div', 'acad-row');
        const submitBtn = el('button', `acad-btn ${answeredAll ? 'primary' : 'locked'}`, 'Kumpulkan Jawaban Ujian');
        submitBtn.type = 'button';
        submitBtn.disabled = !answeredAll;
        submitBtn.addEventListener('click', () => {
          const correctCount = activeExam.questions.reduce((acc, q, i) => acc + (activeExam.answers[i] === q.correct ? 1 : 0), 0);
          const cur = store.getState();
          const curCareer = normalizeCareer(cur.career);
          const examKind = activeExam.kind;

          closeAcademicsModal();
          showTimeSkip({
            title: examKind === 'uts' ? `Menyelesaikan UTS Semester ${acad.semester}` : `Menyelesaikan UAS Semester ${acad.semester}`,
            minutes: 90,
            mode: 'study',
            displayDurationMs: 1800,
            onComplete: () => {
              if (window.__LJ__) window.__LJ__.advanceTime(90, 'kuliah_kelas');
              const latest = store.getState();
              if (examKind === 'uts') {
                const res = completeUts(latest.academics, correctCount, activeExam.questions.length, latest.stats);
                const sRes = applyStatGain(latest.stats, { kecerdasan: 3, finansial: 1 }, latest.blessing, 0);
                store.setState({ academics: res.academics, stats: sRes.stats, blessing: sRes.blessingState || latest.blessing });
                emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
                audioManager.playSfx('success');
                createAcademicsModal(host, store, { initialTab: 'exam', _msg: `UTS Selesai! Skor ${res.score}/100 (${res.gradeLetter}) · Benar ${correctCount}/3. Lanjutkan hingga 18 SKS untuk UAS!` });
              } else {
                const res = completeSemesterUas(latest.academics, correctCount, activeExam.questions.length, latest.stats, curCareer.collegeTierId || 'reguler');
                const updates = { academics: res.academics };
                const sRes = applyStatGain(latest.stats, { kecerdasan: 4, komunikasi: 2, finansial: 2 }, latest.blessing, 0);
                updates.stats = sRes.stats;
                updates.blessing = sRes.blessingState || latest.blessing;
                let msg = `UAS Sem ${res.completedSemester} Lulus! IPS ${res.ips.toFixed(2)} (${res.gradeLetter}) · IPK ${res.ipk.toFixed(2)} · Benar ${correctCount}/3.`;
                if (res.scholarship?.upgraded) {
                  updates.career = { ...curCareer, collegeTierId: res.scholarship.newTierId, tuitionOverdue: false };
                  msg += ` 🎉 ${res.scholarship.reason}`;
                }
                if (res.skripsiUnlockedNow) {
                  msg += ' 📝 Skripsi Semester 7 kini TERBUKA di Perpustakaan!';
                }
                if (res.allSemestersDone) {
                  msg += ' 🎓 Seluruh 8 semester rampung! Selesaikan Skripsi 100% lalu menuju Wisuda!';
                }
                store.setState(updates);
                emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
                audioManager.playSfx('success');
                createAcademicsModal(host, store, { initialTab: 'overview', _msg: msg });
              }
            }
          });
        });
        const cancelBtn = el('button', 'acad-btn secondary', 'Batal');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', () => {
          activeExam = null;
          render();
        });
        btnRow.append(submitBtn, cancelBtn);
        qCard.appendChild(btnRow);
        body.appendChild(qCard);
      } else {
        const utsCard = el('div', 'acad-card');
        utsCard.appendChild(el('div', 'acad-card-title', `UTS Semester ${acad.semester} (Syarat: ${UTS_SKS_THRESHOLD} SKS)`));
        utsCard.appendChild(el('div', 'acad-hint', acad.utsDoneThisSemester
          ? `Sudah selesai dengan skor ${acad.utsScoreThisSemester}/100 ✓`
          : utsCheck.reason));
        const utsBtn = el('button', `acad-btn ${utsCheck.ok ? 'primary' : 'locked'}`, utsCheck.ok ? 'Mulai Ujian UTS' : 'Belum Siap');
        utsBtn.type = 'button';
        utsBtn.disabled = !utsCheck.ok;
        utsBtn.addEventListener('click', () => {
          activeExam = {
            kind: 'uts',
            questions: pickExamQuestions(acad.majorId, acad.semester, 'uts'),
            answers: {},
            result: null
          };
          render();
        });
        utsCard.appendChild(utsBtn);
        body.appendChild(utsCard);

        const uasCard = el('div', 'acad-card');
        uasCard.appendChild(el('div', 'acad-card-title', `UAS Semester ${acad.semester} (Syarat: UTS + ${SEMESTER_SKS_TARGET} SKS)`));
        uasCard.appendChild(el('div', 'acad-hint', uasCheck.reason));
        const uasBtn = el('button', `acad-btn ${uasCheck.ok ? 'primary' : 'locked'}`, uasCheck.ok ? 'Mulai Ujian UAS' : 'Belum Siap');
        uasBtn.type = 'button';
        uasBtn.disabled = !uasCheck.ok;
        uasBtn.addEventListener('click', () => {
          activeExam = {
            kind: 'uas',
            questions: pickExamQuestions(acad.majorId, acad.semester, 'uas'),
            answers: {},
            result: null
          };
          render();
        });
        uasCard.appendChild(uasBtn);
        body.appendChild(uasCard);
      }
    }

    // ─── UKM TAB ────────────────────────────────────────────────────────
    else if (activeTab === 'ukm') {
      const currentUkm = getUkmById(acad.ukmId);
      const actCheck = canPerformUkmActivity(acad, st.clock || {});
      body.appendChild(el('div', 'acad-hint', currentUkm
        ? `UKM Aktif: ${currentUkm.name} · Total sesi diikuti: ${acad.ukmSessionsCount}×`
        : 'Pilih salah satu UKM Universitas Barox untuk menambah relasi, skill & bonus IPS akhir semester!'));

      if (currentUkm) {
        const goCard = el('div', 'acad-card highlight');
        goCard.appendChild(el('div', 'acad-card-title', `✨ Kegiatan Harian: ${currentUkm.name}`));
        goCard.appendChild(el('div', 'acad-hint', actCheck.ok ? currentUkm.activityText : actCheck.reason));
        const runBtn = el('button', `acad-btn ${actCheck.ok ? 'primary' : 'locked'}`, actCheck.ok ? 'Ikut Kegiatan UKM Hari Ini' : 'Sudah Ikut Hari Ini');
        runBtn.type = 'button';
        runBtn.disabled = !actCheck.ok;
        runBtn.addEventListener('click', () => {
          closeAcademicsModal();
          showTimeSkip({
            title: `Kegiatan ${currentUkm.name}`,
            minutes: currentUkm.durationMinutes,
            displayDurationMs: 1400,
            onComplete: () => {
              if (window.__LJ__) window.__LJ__.advanceTime(currentUkm.durationMinutes, 'nongkrong_mahasiswa');
              const latest = store.getState();
              const rec = recordUkmActivity(latest.academics, latest.clock || {});
              const gains = { ...currentUkm.statGains };
              if (getNpcAffinity(latest.affinity, 'npc_alya').stage >= 5) {
                gains.komunikasi = (gains.komunikasi || 0) + 1;
              }
              const sRes = applyStatGain(latest.stats, gains, latest.blessing, 0);
              store.setState({ academics: rec.academics, stats: sRes.stats, blessing: sRes.blessingState || latest.blessing });
              emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
              const tokens = formatStatGainTokens(sRes.appliedGains).join(' · ');
              if (options.onFeedback) options.onFeedback(`${currentUkm.shortName}: ${tokens}`, 3800);
              audioManager.playSfx('success');
            }
          });
        });
        goCard.appendChild(runBtn);
        body.appendChild(goCard);
      }

      const list = el('div', 'acad-major-list');
      for (const u of CAMPUS_UKMS) {
        const joined = acad.ukmId === u.id;
        const uCard = el('div', `acad-major-item${joined ? ' selected' : ''}`);
        uCard.style.borderLeftColor = u.color;
        uCard.style.borderLeftWidth = '5px';
        uCard.appendChild(el('strong', '', u.name));
        uCard.appendChild(el('div', 'acad-hint', u.tagline));
        const b = el('button', `acad-btn sm ${joined ? 'ok' : 'secondary'}`, joined ? 'Sedang Bergabung ✓' : 'Gabung UKM Ini');
        b.type = 'button';
        b.disabled = joined;
        b.addEventListener('click', () => {
          const cur = store.getState();
          const jRes = joinCampusUkm(cur.academics, u.id);
          if (jRes.ok) {
            store.setState({ academics: jRes.academics });
            setNotice(`Resmi bergabung di ${u.name}!`, 'ok');
            render();
          }
        });
        uCard.appendChild(b);
        list.appendChild(uCard);
      }
      body.appendChild(list);
    }

    // ─── SKRIPSI TAB ────────────────────────────────────────────────────
    else if (activeTab === 'skripsi') {
      const sCard = el('div', 'acad-card');
      sCard.appendChild(el('div', 'acad-card-title', `📝 Skripsi — ${major.skripsiTopic}`));
      sCard.appendChild(el('div', 'acad-hint', `Dosen Pembimbing: Prof. Darmawan · Progres saat ini: ${acad.skripsiProgress}%`));
      const bar = el('div', 'acad-progress-bar');
      const fill = el('div', 'acad-progress-fill');
      fill.style.width = `${acad.skripsiProgress}%`;
      bar.appendChild(fill);
      sCard.appendChild(bar);

      const canWork = acad.enrolled && acad.semester >= 7 && acad.skripsiProgress < 100;
      const hintTxt = !acad.enrolled
        ? 'Aktifkan status mahasiswa terlebih dahulu.'
        : acad.semester < 7
          ? `Skripsi resmi dibuka mulai Semester 7 (kamu masih di Semester ${acad.semester}).`
          : acad.skripsiProgress >= 100
            ? 'Skripsi 100% rampung! Pastikan UAS Semester 8 selesai lalu menuju tab Wisuda!'
            : 'Kerjakan bimbingan & penulisan skripsi bersama Prof. Darmawan (+progres besar).';
      sCard.appendChild(el('div', 'acad-hint', hintTxt));
      const workBtn = el('button', `acad-btn ${canWork ? 'primary' : 'locked'}`, canWork ? 'Bimbingan & Tulis Skripsi' : (acad.skripsiProgress >= 100 ? 'Skripsi Rampung 100% ✓' : 'Belum Terbuka'));
      workBtn.type = 'button';
      workBtn.disabled = !canWork;
      workBtn.addEventListener('click', () => {
        closeAcademicsModal();
        showTimeSkip({
          title: 'Bimbingan & Penulisan Skripsi',
          minutes: 120,
          mode: 'study',
          displayDurationMs: 2000,
          onComplete: () => {
            if (window.__LJ__) window.__LJ__.advanceTime(120, 'riset_perpus');
            const latest = store.getState();
            const wRes = workOnSkripsi(latest.academics, latest.stats);
            if (wRes.ok) {
              const gains = { kecerdasan: 5, komunikasi: 2 };
              if (getNpcAffinity(latest.affinity, 'npc_prof_darmawan').stage >= 5) {
                gains.kecerdasan += 1;
              }
              const sRes = applyStatGain(latest.stats, gains, latest.blessing, 0);
              store.setState({ academics: wRes.academics, stats: sRes.stats, blessing: sRes.blessingState || latest.blessing });
              emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
              audioManager.playSfx('success');
              createAcademicsModal(host, store, {
                initialTab: 'skripsi',
                _msg: wRes.completedNow
                  ? 'Skripsi 100% SELESAI! Selamat, lanjutkan syarat Wisuda di Auditorium!'
                  : `Progres Skripsi +${wRes.gain}% (Total ${wRes.progress}%).`
              });
            }
          }
        });
      });
      sCard.appendChild(workBtn);
      body.appendChild(sCard);
    }

    // ─── WISUDA TAB ─────────────────────────────────────────────────────
    else if (activeTab === 'wisuda') {
      const wCheck = checkWisudaEligibility(acad);
      const wCard = el('div', `acad-card${wCheck.eligible ? ' highlight' : ''}`);
      wCard.appendChild(el('div', 'acad-card-title', '🎓 Prosesi Wisuda Sarjana Universitas Barox'));
      if (acad.graduated) {
        wCard.appendChild(el('div', 'acad-hint', `Gelar Resmi: ${major.name} (${acad.degreeSuffix})`));
        wCard.appendChild(el('div', 'acad-hint', `Predikat: ${acad.graduationPredicate} · IPK ${acad.ipk.toFixed(2)}`));
        wCard.appendChild(el('div', 'acad-hint', `Tanggal Wisuda: ${acad.graduatedDate || '—'} · Kehidupan Pasca-SMA tetap bebas berlanjut!`));
      } else {
        wCard.appendChild(el('div', 'acad-hint', wCheck.reason));
        wCard.appendChild(el('div', 'acad-hint', `Hadiah Kelulusan: Dana Hibah Alumni Rp${WISUDA_GRANT_AMOUNT.toLocaleString('id-ID')} + Bonus Permanen 5 Stat Utama + Gelar ${major.degreeSuffix}!`));
        const gBtn = el('button', `acad-btn ${wCheck.eligible ? 'primary' : 'locked'}`, wCheck.eligible ? '🎉 Mulai Prosesi Wisuda Sekarang!' : 'Syarat Belum Lengkap');
        gBtn.type = 'button';
        gBtn.disabled = !wCheck.eligible;
        gBtn.addEventListener('click', () => {
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, year: 2, timeOfDay: 600 };
          const dateLabel = formatCalendarDate(clk);
          const gRes = completeWisuda(cur.academics, dateLabel);
          const incEntry = createIncomeEntry(clk.day, clk.month, gRes.grantAmount, `Hibah Alumni Wisuda ${gRes.degreeSuffix}`, clk.timeOfDay);
          const lRes = addEntry(cur.ledger, incEntry);
          const sRes = applyStatGain(cur.stats, gRes.statBonus, null, 0);
          const updates = {
            academics: gRes.academics,
            stats: sRes.stats
          };
          if (!lRes.error) updates.ledger = lRes.ledger;
          store.setState(updates);
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(updates.ledger || cur.ledger) });
          emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
          audioManager.playSfx('success');
          setNotice(`SELAMAT WISUDA! Gelar ${gRes.degreeSuffix} (${gRes.predicate}) · +Rp${gRes.grantAmount.toLocaleString('id-ID')} masuk kas!`, 'ok');
          render();
        });
        wCard.appendChild(gBtn);
      }
      body.appendChild(wCard);
    }

    // Footer
    const footer = el('div', 'acad-footer');
    const doneBtn = el('button', 'acad-btn secondary', 'Tutup');
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', closeAcademicsModal);
    footer.appendChild(doneBtn);
    card.appendChild(footer);
  };

  if (options._msg) setNotice(options._msg, 'ok');
  render();

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAcademicsModal();
  });
  activeEscHandler = (e) => {
    if (e.key === 'Escape') closeAcademicsModal();
  };
  window.addEventListener('keydown', activeEscHandler);

  host.appendChild(backdrop);
  activeBackdrop = backdrop;
  return backdrop;
}

/**
 * graduationSummaryModal.js — Kartu Transisi & Rekap Akhir Tahun SMA (Life Journey v14.1).
 * Displayed right after Bab 3 (ch3_kelulusan) when transitioning cleanly from
 * Tahun 1 (SMA, 17 Thn) -> 1 Juli Tahun 2 (Pasca-SMA, 18 Thn).
 * Shows: Final SMA savings & cash, 6 SMA stat snapshot, top 3 closest NPCs,
 * and immediate scholarship & career readiness recommendation!
 * Anti-XSS: textContent only, zero innerHTML.
 */

import { getCash, getSavings } from '../domain/ledger.js';
import { STAT_DEFINITIONS, normalizeStats, getAverageStat } from '../domain/characterStats.js';
import { NPC_REGISTRY, normalizeAffinity, getAffinityStageInfo } from '../domain/affinity.js';
import { getBestCollegeTier, FULL_TIME_JOBS, meetsRequirements } from '../domain/career.js';
import { audioManager } from '../game/audioManager.js';

let activeGradBackdrop = null;

export function closeGraduationSummaryModal() {
  if (activeGradBackdrop) {
    activeGradBackdrop.remove();
    activeGradBackdrop = null;
  }
}

const rp = (n) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

/**
 * Show the SMA Graduation Transition & Year-1 Recap Card.
 * @param {HTMLElement} container
 * @param {object} state
 * @param {Function} [onContinue]
 */
export function showGraduationSummaryModal(container, state, onContinue = null) {
  closeGraduationSummaryModal();

  const charName = state?.character?.name || state?.playerName || 'Pemain';
  const cash = getCash(state?.ledger);
  const savings = getSavings(state?.ledger);
  const stats = normalizeStats(state?.stats);
  const avgStat = getAverageStat(stats);
  const aff = normalizeAffinity(state?.affinity);
  const bestCollege = getBestCollegeTier(stats);
  const unlockedJobs = FULL_TIME_JOBS.filter(j => meetsRequirements(stats, j.requirements).met);

  const topFriends = Object.values(NPC_REGISTRY)
    .map(npc => ({
      name: npc.name,
      role: npc.role,
      stage: aff[npc.id]?.stage || 3,
      xp: aff[npc.id]?.xp || 0
    }))
    .sort((a, b) => (b.stage * 100 + b.xp) - (a.stage * 100 + a.xp))
    .slice(0, 3);

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-grad-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Rekap Kelulusan SMA');
  activeGradBackdrop = backdrop;

  const panel = document.createElement('div');
  panel.className = 'lj-panel lj-grad-panel';
  panel.style.cssText = 'width:min(520px,93vw);max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,#FFFDF6 0%,#F7ECDA 100%);border:3px solid #7A4B26;border-radius:16px;padding:0;color:#3D2616;box-shadow:0 6px 0 #4D2D15,0 16px 42px rgba(0,0,0,0.48);';

  // Cinematic Transition Banner Header
  const header = document.createElement('div');
  header.style.cssText = 'padding:14px 16px;background:linear-gradient(180deg,#F5DFB6 0%,#E8C384 100%);border-bottom:2px solid #B58752;border-radius:13px 13px 0 0;text-align:center;';
  const kTag = document.createElement('div');
  kTag.style.cssText = 'display:inline-block;padding:2px 10px;border-radius:999px;background:#4D2D15;color:#FFE7AA;font-size:10px;font-weight:800;letter-spacing:0.5px;margin-bottom:5px;';
  kTag.textContent = 'BEBERAPA BULAN BERLALU · 1 JULI TAHUN 2';
  const title = document.createElement('h2');
  title.style.cssText = 'margin:0;font-size:17px;font-weight:900;color:#4D2D15;';
  title.textContent = `Selamat Lulus SMA, ${charName}! (Usia 18 Tahun)`;
  const sub = document.createElement('div');
  sub.style.cssText = 'font-size:11.5px;color:#6A4520;margin-top:3px;';
  sub.textContent = 'Rekap bekal akhir masa SMA Negeri 1 sebelum melangkah mandiri ke Pusat Kota';
  header.append(kTag, title, sub);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:10px;';

  // 1. Financial Provision Snapshot
  const finGrid = document.createElement('div');
  finGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:7px;';
  [
    ['Bekal Kas', rp(cash), '#FFF9E6', '#D4A039'],
    ['Tabungan SMA', rp(savings), '#EFF6FF', '#3B82F6'],
    ['Rata-Rata Stat', `${avgStat} / 100`, '#ECFBF0', '#2E8B57']
  ].forEach(([lbl, val, bg, bdr]) => {
    const cell = document.createElement('div');
    cell.style.cssText = `padding:8px;border-radius:10px;background:${bg};border:1.5px solid ${bdr};text-align:center;`;
    cell.append(
      Object.assign(document.createElement('div'), { style: 'font-size:10px;font-weight:700;color:#5D4023;', textContent: lbl }),
      Object.assign(document.createElement('strong'), { style: 'font-size:12.5px;color:#3D2616;', textContent: val })
    );
    finGrid.appendChild(cell);
  });
  body.appendChild(finGrid);

  // 2. 6 SMA Stats Compact Grid
  const statBox = document.createElement('div');
  statBox.style.cssText = 'padding:9px 11px;border-radius:12px;background:#FFFFFF;border:1.5px solid #D9C39E;';
  statBox.appendChild(Object.assign(document.createElement('div'), {
    style: 'font-size:11px;font-weight:900;color:#523217;margin-bottom:6px;',
    textContent: 'Profil Kemampuan Lulusan SMA'
  }));
  const sGrid = document.createElement('div');
  sGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:5px 12px;';
  STAT_DEFINITIONS.forEach(def => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;font-size:11px;color:#4D2D15;';
    row.append(
      Object.assign(document.createElement('span'), { textContent: def.label }),
      Object.assign(document.createElement('strong'), { textContent: `${stats[def.id] || 0}/100` })
    );
    sGrid.appendChild(row);
  });
  statBox.appendChild(sGrid);
  body.appendChild(statBox);

  // 3. Scholarship & Career Eligibility Preview
  const pathBox = document.createElement('div');
  pathBox.style.cssText = 'padding:9px 11px;border-radius:12px;background:#FFFFFF;border:1.5px solid #D9C39E;display:flex;flex-direction:column;gap:4px;font-size:11.5px;';
  pathBox.append(
    Object.assign(document.createElement('strong'), { style: 'font-size:11.5px;color:#523217;', textContent: 'Peluang Terbuka di Pusat Kota' }),
    Object.assign(document.createElement('div'), {
      textContent: `Jalur Kuliah Terbaik: ${bestCollege.name} (${bestCollege.monthlyTuition === 0 ? 'Gratis UKT' : `${rp(bestCollege.monthlyTuition)}/bln`})`
    }),
    Object.assign(document.createElement('div'), {
      textContent: `Lowongan Kerja Terbuka (${unlockedJobs.length}/${FULL_TIME_JOBS.length}): ${unlockedJobs.map(j => j.title).join(', ')}`
    })
  );
  body.appendChild(pathBox);

  // 4. Closest 3 Relationships
  const relBox = document.createElement('div');
  relBox.style.cssText = 'padding:9px 11px;border-radius:12px;background:#FFF8EA;border:1.5px solid #DFC28C;font-size:11px;color:#5A3918;';
  relBox.appendChild(Object.assign(document.createElement('strong'), {
    style: 'display:block;margin-bottom:4px;',
    textContent: 'Relasi Terdekat Selama Masa SMA'
  }));
  relBox.appendChild(Object.assign(document.createElement('div'), {
    textContent: topFriends.map(f => `${f.name} (Tahap ${f.stage} · ${getAffinityStageInfo(f.stage).label})`).join(' · ')
  }));
  body.appendChild(relBox);

  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'btn btn-primary';
  goBtn.style.cssText = 'width:100%;padding:10px;font-size:13px;font-weight:900;';
  goBtn.textContent = 'Mulai Babak Pasca-SMA & Pilih Karier / Kos';
  goBtn.addEventListener('click', () => {
    audioManager.playSfx('ui_click');
    closeGraduationSummaryModal();
    if (typeof onContinue === 'function') onContinue();
  });
  body.appendChild(goBtn);

  panel.appendChild(body);
  backdrop.appendChild(panel);
  (container || document.body).appendChild(backdrop);

  return backdrop;
}

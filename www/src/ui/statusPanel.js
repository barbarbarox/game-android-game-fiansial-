/**
 * statusPanel.js — Character Status, Age, 6 Skills, NPC Affinity (Relations),
 * and Post-SMA Career & Housing (Kos vs Apartemen) Modal (Life Journey v7).
 *
 * Shortcut keys: [C] opens Profile & Skills tab; [R] opens Relations (Keakraban) tab.
 * Anti-XSS: DOM creation + textContent only.
 */

import { STAT_DEFINITIONS, normalizeStats, getStatRank, getAverageStat, getEffectiveMaxEnergy } from '../domain/characterStats.js';
import { NPC_REGISTRY, normalizeAffinity, getAffinityStageInfo, XP_PER_STAGE, STORY_MILESTONE_STAGES } from '../domain/affinity.js';
import { formatNpcWhereabouts } from '../domain/npcSchedule.js';
import { normalizeBlessing } from '../domain/blessing.js';
import { normalizeLifeStage, getLifeStageLabel } from '../domain/lifeStage.js';
import { getHousingInfo, getPostSmaHousingOptions, normalizeHousing } from '../domain/housing.js';
import { COLLEGE_TIERS, FULL_TIME_JOBS, PART_TIME_JOBS, normalizeCareer, meetsRequirements, getBestCollegeTier } from '../domain/career.js';
import { getCash, getSavings, addEntry, createRentEntry } from '../domain/ledger.js';
import { ITEMS_MAP } from '../domain/itemsCatalog.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { createSvgIcon } from './icons.js';

let activeStatusBackdrop = null;

export function closeStatusModal() {
  if (activeStatusBackdrop) {
    activeStatusBackdrop.remove();
    activeStatusBackdrop = null;
  }
}

export function isStatusModalOpen() {
  return activeStatusBackdrop !== null;
}

const rp = (n) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

/**
 * Open Character Status, Skills, Relations & Post-SMA Career/Housing Modal.
 * @param {HTMLElement} container
 * @param {object} store
 * @param {'profil'|'relasi'|'karier'} [initialTab='profil']
 * @param {function} [onFeedback]
 */
export function createStatusModal(container, store, initialTab = 'profil', onFeedback = null) {
  closeStatusModal();

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop';
  activeStatusBackdrop = backdrop;

  const modal = document.createElement('div');
  modal.className = 'lj-panel lj-status-panel';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Status Karakter & Progres Kehidupan');

  // Header
  const header = document.createElement('div');
  header.className = 'panel-header';
  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Profil Karakter & Kemampuan';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closeStatusModal);
  header.appendChild(title);
  header.appendChild(closeBtn);
  modal.appendChild(header);

  // Tabs Bar (clean SVG icons, zero pure emojis)
  const tabsBar = document.createElement('div');
  tabsBar.className = 'lj-status-tabs';
  const tabDefs = [
    { id: 'profil', icon: 'profile', label: 'Profil & Kemampuan' },
    { id: 'relasi', icon: 'contacts', label: 'Keakraban NPC' },
    { id: 'karier', icon: 'career', label: 'Karier & Hunian' }
  ];

  let activeTab = initialTab;
  const tabButtons = new Map();
  const contentArea = document.createElement('div');
  contentArea.className = 'lj-status-content';

  tabDefs.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `lj-status-tab-btn ${t.id === activeTab ? 'active' : ''}`;
    btn.appendChild(createSvgIcon(t.icon, 14));
    const lbl = document.createElement('span');
    lbl.textContent = t.label;
    btn.appendChild(lbl);
    btn.addEventListener('click', () => {
      activeTab = t.id;
      tabButtons.forEach((b, id) => b.classList.toggle('active', id === activeTab));
      renderContent();
    });
    tabButtons.set(t.id, btn);
    tabsBar.appendChild(btn);
  });

  modal.appendChild(tabsBar);
  modal.appendChild(contentArea);

  function notify(msg) {
    if (onFeedback) onFeedback(msg);
  }

  function renderContent() {
    contentArea.replaceChildren();
    const state = store?.getState?.() || {};
    if (activeTab === 'profil') renderProfileTab(state);
    else if (activeTab === 'relasi') renderRelationsTab(state);
    else renderCareerHousingTab(state);
  }

  // ── TAB 1: PROFIL, IDENTITAS, UMUR & 6 KEMAMPUAN ──────────────────────────
  function renderProfileTab(state) {
    const char = state.character || {};
    const stats = normalizeStats(state.stats);
    const ls = normalizeLifeStage(state.lifeStage, state.clock);
    const housing = getHousingInfo(state.housing);
    const career = normalizeCareer(state.career);
    const blessing = normalizeBlessing(state.blessing);
    const isFemale = char.gender === 'f';

    const grid = document.createElement('div');
    grid.className = 'lj-profile-grid';

    // Left Card: Identity + Portrait + Age + Buffs
    const idCard = document.createElement('div');
    idCard.className = 'lj-id-card';

    const portraitWrap = document.createElement('div');
    portraitWrap.className = 'lj-id-portrait-wrap';
    const img = document.createElement('img');
    img.className = 'lj-id-portrait';
    img.src = isFemale ? 'assets/portraits/portrait_player_f.webp' : 'assets/portraits/portrait_player_m.webp';
    img.alt = char.name || 'Pemain';
    portraitWrap.appendChild(img);

    const nameEl = document.createElement('div');
    nameEl.className = 'lj-id-name';
    nameEl.textContent = char.name || 'Pemain';

    const stagePill = document.createElement('div');
    stagePill.className = `lj-id-stage-pill ${ls.stage === 'post_sma' ? 'post-sma' : ''}`;
    stagePill.textContent = getLifeStageLabel(ls, career);

    const infoList = document.createElement('div');
    infoList.className = 'lj-id-meta-list';
    const metaRows = [
      ['Umur', `${ls.age} Tahun`],
      ['Gender', isFemale ? 'Perempuan' : 'Laki-laki'],
      ['Orang Tua', 'Ayah & Ibu'],
      ['Hunian', housing.name],
      ['Energi Maks', `${getEffectiveMaxEnergy(stats, housing.id)}`],
      ['Rata-rata Stat', `${getAverageStat(stats)} / 100`]
    ];
    metaRows.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'lj-id-meta-row';
      const ks = document.createElement('span');
      ks.textContent = k;
      const vs = document.createElement('strong');
      vs.textContent = v;
      row.appendChild(ks);
      row.appendChild(vs);
      infoList.appendChild(row);
    });

    // Active Masjid Blessing Box
    const buffBox = document.createElement('div');
    buffBox.className = 'lj-buff-box';
    const buffHead = document.createElement('div');
    buffHead.className = 'lj-buff-head';
    buffHead.textContent = '✨ Berkah Masjid Aktif';
    const buffBody = document.createElement('div');
    buffBody.className = 'lj-buff-body';
    const activeBuffs = [];
    if (blessing.statBoostCharges > 0) {
      activeBuffs.push(`⚡ 2× Peningkatan Kemampuan (${blessing.statBoostCharges} percobaan tersisa)`);
    }
    if (blessing.pendingRezeki) {
      activeBuffs.push('🤲 Berkah Rezeki: Pulang ke Rumah untuk menerima rezeki dari Orang Tua');
    }
    buffBody.textContent = activeBuffs.length > 0
      ? activeBuffs.join(' · ')
      : 'Belum ada buff aktif. Kunjungi Masjid Al-Harmoni untuk berdoa!';
    buffBox.appendChild(buffHead);
    buffBox.appendChild(buffBody);

    idCard.appendChild(portraitWrap);
    idCard.appendChild(nameEl);
    idCard.appendChild(stagePill);
    idCard.appendChild(infoList);
    idCard.appendChild(buffBox);

    // Right Card: 6 Skills Progress Bars + Training Tips
    const skillsCard = document.createElement('div');
    skillsCard.className = 'lj-skills-card';

    const skHead = document.createElement('div');
    skHead.className = 'lj-section-heading';
    skHead.textContent = 'Kemampuan Karakter (Berpengaruh ke Tahap Pasca-SMA)';
    skillsCard.appendChild(skHead);

    STAT_DEFINITIONS.forEach(def => {
      const val = stats[def.id] ?? 15;
      const rk = getStatRank(val);

      const item = document.createElement('div');
      item.className = 'lj-skill-row';

      const topRow = document.createElement('div');
      topRow.className = 'lj-skill-top';

      const lbl = document.createElement('span');
      lbl.className = 'lj-skill-label';
      lbl.textContent = `${def.icon} ${def.label}`;

      const rightMeta = document.createElement('span');
      rightMeta.className = 'lj-skill-val';
      const rankBadge = document.createElement('span');
      rankBadge.className = 'lj-rank-badge';
      rankBadge.style.backgroundColor = rk.color;
      rankBadge.textContent = rk.rank;
      const numTxt = document.createElement('span');
      numTxt.textContent = ` ${val} / 100`;
      rightMeta.appendChild(rankBadge);
      rightMeta.appendChild(numTxt);

      topRow.appendChild(lbl);
      topRow.appendChild(rightMeta);

      const track = document.createElement('div');
      track.className = 'lj-skill-track';
      const fill = document.createElement('div');
      fill.className = 'lj-skill-fill';
      fill.style.width = `${Math.min(100, val)}%`;
      fill.style.backgroundColor = def.color;
      track.appendChild(fill);

      const desc = document.createElement('div');
      desc.className = 'lj-skill-desc';
      desc.textContent = def.description;

      item.appendChild(topRow);
      item.appendChild(track);
      item.appendChild(desc);
      skillsCard.appendChild(item);
    });

    grid.appendChild(idCard);
    grid.appendChild(skillsCard);
    contentArea.appendChild(grid);
  }

  // ── TAB 2: KEAKRABAN NPC (AFFINITY — DEFAULT STAGE 3) ────────────────────
  function renderRelationsTab(state) {
    const affinity = normalizeAffinity(state.affinity);

    const intro = document.createElement('p');
    intro.className = 'lj-rel-intro';
    intro.textContent = 'Semua karakter dimulai dari Tahap 3 (Kenalan). Tingkatkan keakraban dengan mengobrol rutin, memilih respons ramah, atau memberi item favorit saat berdialog!';
    contentArea.appendChild(intro);

    const grid = document.createElement('div');
    grid.className = 'lj-rel-grid';

    Object.values(NPC_REGISTRY).forEach(npc => {
      const data = affinity[npc.id] || { stage: 3, xp: 30, milestonesReached: [] };
      const stInfo = getAffinityStageInfo(data.stage);

      const card = document.createElement('div');
      card.className = 'lj-rel-card';

      const thumb = document.createElement('img');
      thumb.className = 'lj-rel-avatar';
      thumb.src = npc.portrait;
      thumb.alt = npc.name;

      const info = document.createElement('div');
      info.className = 'lj-rel-info';

      const row1 = document.createElement('div');
      row1.className = 'lj-rel-name-row';
      const nm = document.createElement('strong');
      nm.textContent = npc.name;
      const badge = document.createElement('span');
      badge.className = 'lj-rel-stage-badge';
      badge.style.backgroundColor = stInfo.color;
      badge.textContent = `♥ Tahap ${data.stage}`;
      row1.appendChild(nm);
      row1.appendChild(badge);

      const roleEl = document.createElement('div');
      roleEl.className = 'lj-rel-role';
      roleEl.textContent = `${npc.role} · ${stInfo.label}`;

      const barWrap = document.createElement('div');
      barWrap.className = 'lj-rel-bar-track';
      const barFill = document.createElement('div');
      barFill.className = 'lj-rel-bar-fill';
      barFill.style.width = `${Math.min(100, Math.round((data.xp / XP_PER_STAGE) * 100))}%`;
      barFill.style.backgroundColor = stInfo.color;
      barWrap.appendChild(barFill);

      const favLabels = (npc.favorites || []).slice(0, 2).map(id => ITEMS_MAP[id]?.label || id).join(', ');
      const metaEl = document.createElement('div');
      metaEl.className = 'lj-rel-fav';
      metaEl.textContent = `XP ${data.xp}/${XP_PER_STAGE} · Suka: ${favLabels}`;

      const locEl = document.createElement('div');
      locEl.className = 'lj-rel-location';
      locEl.textContent = formatNpcWhereabouts(npc.id, state.clock || {}, {
        tutorialActive: Boolean(state.tutorial?.active && !state.tutorial?.completed)
      });

      info.appendChild(row1);
      info.appendChild(roleEl);
      info.appendChild(barWrap);
      info.appendChild(metaEl);
      info.appendChild(locEl);

      // Show future character story milestone hint
      const nextMilestone = STORY_MILESTONE_STAGES.find(m => m > data.stage);
      const reachedMilestone = data.milestonesReached?.length > 0;
      const msEl = document.createElement('div');
      msEl.className = 'lj-rel-milestone';
      msEl.textContent = reachedMilestone
        ? '✨ Cerita Spesial Terbuka (Hadir di Update Story Berikutnya!)'
        : (nextMilestone ? `🔒 Event Cerita Karakter: Tahap ${nextMilestone}` : '★ Ikatan Maksimal!');
      info.appendChild(msEl);

      card.appendChild(thumb);
      card.appendChild(info);
      grid.appendChild(card);
    });

    contentArea.appendChild(grid);
  }

  // ── TAB 3: TAHAP PASCA-SMA — KULIAH/KERJA + SEWA KOS VS APARTEMEN ────────
  function renderCareerHousingTab(state) {
    const ls = normalizeLifeStage(state.lifeStage, state.clock);
    const stats = normalizeStats(state.stats);
    const housing = normalizeHousing(state.housing);
    const career = normalizeCareer(state.career);
    const cash = getCash(state.ledger);
    const savings = getSavings(state.ledger);

    // Status banner
    const banner = document.createElement('div');
    banner.className = `lj-lifestage-banner ${ls.stage === 'post_sma' ? 'unlocked' : 'locked'}`;
    if (ls.stage === 'sma') {
      banner.textContent = `🏫 Tahap Saat Ini: Kelas 12 SMA (Umur ${ls.age} Thn). Kumpulkan kemampuan & tabungan, lalu ikuti Ujian Kelulusan di SMA Negeri 1 untuk membuka Kuliah, Kerja, dan Sewa Kos/Apartemen!`;
    } else {
      banner.textContent = `🎓 Tahap Pasca-SMA Aktif (Umur ${ls.age} Thn) · Kas: ${rp(cash)} · Tabungan: ${rp(savings)}. Kamu dapat memilih jalur Kuliah (+ Kerja Sambilan) atau Bekerja, serta menyewa tempat tinggal!`;
    }
    contentArea.appendChild(banner);

    // 1. HOUSING SECTION (Kos vs Apartemen)
    const hHead = document.createElement('div');
    hHead.className = 'lj-section-heading';
    hHead.textContent = '🏠 Pilihan Sewa Tempat Tinggal (Pasca-SMA)';
    contentArea.appendChild(hHead);

    const hGrid = document.createElement('div');
    hGrid.className = 'lj-cards-3';
    getPostSmaHousingOptions().forEach(opt => {
      const isCurrent = housing.currentHousingId === opt.id;
      const card = document.createElement('div');
      card.className = `lj-option-card ${isCurrent ? 'active' : ''}`;

      const hTitle = document.createElement('div');
      hTitle.className = 'lj-opt-title';
      hTitle.textContent = `${opt.name}`;

      const hPrice = document.createElement('div');
      hPrice.className = 'lj-opt-price';
      hPrice.textContent = `${rp(opt.monthlyRent)} / bulan`;

      const hDesc = document.createElement('div');
      hDesc.className = 'lj-opt-desc';
      hDesc.textContent = opt.description;

      const ul = document.createElement('ul');
      ul.className = 'lj-opt-list';
      opt.facilities.forEach(f => {
        const li = document.createElement('li');
        li.textContent = `✓ ${f}`;
        ul.appendChild(li);
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-sm ${isCurrent ? 'btn-secondary' : 'btn-primary'}`;

      if (ls.stage !== 'post_sma') {
        btn.textContent = '🔒 Selesaikan SMA Dulu';
        btn.disabled = true;
      } else if (isCurrent) {
        btn.textContent = '✓ Hunian Aktif';
        btn.disabled = true;
      } else {
        btn.textContent = `Sewa (${rp(opt.monthlyRent)})`;
        btn.addEventListener('click', () => {
          const curSt = store.getState();
          const curCash = getCash(curSt.ledger);
          if (curCash < opt.monthlyRent) {
            notify(`Kas belum cukup untuk sewa ${opt.name} (butuh ${rp(opt.monthlyRent)}).`);
            return;
          }
          const clk = curSt.clock || {};
          const entry = createRentEntry(clk.day || 1, clk.month || 1, opt.monthlyRent, opt.name, clk.timeOfDay || 480);
          const res = addEntry(curSt.ledger, entry);
          if (res.error) {
            notify(res.error);
            return;
          }
          const nextMaxE = getEffectiveMaxEnergy(curSt.stats, opt.id);
          const nextEnergy = { ...(curSt.energy || { current: 100, max: 100 }), max: nextMaxE };
          store.setState({
            ledger: res.ledger,
            housing: { currentHousingId: opt.id, lastRentPaidMonth: clk.month || 1, rentOverdue: false },
            energy: nextEnergy
          });
          emit(DOMAIN_EVENTS.HOUSING_CHANGED, { housingId: opt.id });
          notify(`Berhasil menyewa ${opt.name}! Kamu kini bisa tinggal di dalamnya.`);
          renderContent();
        });
      }

      card.appendChild(hTitle);
      card.appendChild(hPrice);
      card.appendChild(hDesc);
      card.appendChild(ul);
      card.appendChild(btn);
      hGrid.appendChild(card);
    });
    contentArea.appendChild(hGrid);

    // 2. COLLEGE & PART-TIME SECTION
    const cHead = document.createElement('div');
    cHead.className = 'lj-section-heading';
    cHead.style.marginTop = '12px';
    cHead.textContent = '🎓 Jalur Kuliah (Universitas Harmoni) & Kerja Sambilan';
    contentArea.appendChild(cHead);

    const bestTier = getBestCollegeTier(stats);
    const colBox = document.createElement('div');
    colBox.className = `lj-option-card wide ${career.pathway === 'kuliah' ? 'active' : ''}`;
    const colInfo = document.createElement('div');
    colInfo.className = 'lj-opt-title';
    colInfo.textContent = `Kelayakan Kuliahmu Saat Ini: ${bestTier.name} (${bestTier.monthlyTuition === 0 ? 'GRATIS UKT' : `${rp(bestTier.monthlyTuition)}/bln`})`;
    const colDesc = document.createElement('div');
    colDesc.className = 'lj-opt-desc';
    colDesc.textContent = bestTier.description;

    const colBtn = document.createElement('button');
    colBtn.type = 'button';
    colBtn.className = 'btn btn-sm btn-primary';
    if (ls.stage !== 'post_sma') {
      colBtn.textContent = '🔒 Tersedia Setelah Lulus SMA';
      colBtn.disabled = true;
    } else if (career.pathway === 'kuliah') {
      colBtn.textContent = '✓ Sedang Menjalani Jalur Kuliah';
      colBtn.disabled = true;
    } else {
      colBtn.textContent = 'Pilih Jalur Kuliah';
      colBtn.addEventListener('click', () => {
        const curSt = store.getState();
        store.setState({
          lifeStage: { ...normalizeLifeStage(curSt.lifeStage, curSt.clock), pathway: 'kuliah' },
          career: { ...normalizeCareer(curSt.career), pathway: 'kuliah', collegeTierId: bestTier.id, jobId: null, jobTitle: null }
        });
        emit(DOMAIN_EVENTS.CAREER_CHANGED, { pathway: 'kuliah', collegeTierId: bestTier.id });
        notify(`Terdaftar di Universitas Harmoni (${bestTier.name})! Kamu juga bisa ambil Kerja Sambilan.`);
        renderContent();
      });
    }
    colBox.appendChild(colInfo);
    colBox.appendChild(colDesc);
    colBox.appendChild(colBtn);
    contentArea.appendChild(colBox);

    // Part-time jobs for students
    const ptGrid = document.createElement('div');
    ptGrid.className = 'lj-cards-2';
    PART_TIME_JOBS.forEach(job => {
      const reqCheck = meetsRequirements(stats, job.requirements);
      const isActive = career.partTimeJobId === job.id;
      const card = document.createElement('div');
      card.className = `lj-option-card ${isActive ? 'active' : ''}`;
      const jt = document.createElement('div');
      jt.className = 'lj-opt-title';
      jt.textContent = `${job.title} (${rp(job.shiftPay)}/shift)`;
      const jd = document.createElement('div');
      jd.className = 'lj-opt-desc';
      const reqStr = Object.entries(job.requirements).map(([k, v]) => `${k} ≥ ${v}`).join(', ') || 'Terbuka';
      jd.textContent = `${job.description} · Syarat: ${reqStr}`;
      const jb = document.createElement('button');
      jb.type = 'button';
      jb.className = 'btn btn-sm btn-secondary';
      if (ls.stage !== 'post_sma') {
        jb.textContent = '🔒 Pasca-SMA';
        jb.disabled = true;
      } else if (!reqCheck.met) {
        jb.textContent = 'Stat Belum Cukup';
        jb.disabled = true;
      } else if (isActive) {
        jb.textContent = '✓ Sambilan Aktif';
        jb.disabled = true;
      } else {
        jb.textContent = 'Ambil Kerja Sambilan';
        jb.addEventListener('click', () => {
          const curSt = store.getState();
          store.setState({
            career: { ...normalizeCareer(curSt.career), partTimeJobId: job.id, partTimeTitle: job.title }
          });
          notify(`Kerja sambilan diterima: ${job.title}! Lakukan shift di Gedung Kantor.`);
          renderContent();
        });
      }
      card.appendChild(jt);
      card.appendChild(jd);
      card.appendChild(jb);
      ptGrid.appendChild(card);
    });
    contentArea.appendChild(ptGrid);

    // 3. FULL-TIME CAREERS SECTION
    const fHead = document.createElement('div');
    fHead.className = 'lj-section-heading';
    fHead.style.marginTop = '12px';
    fHead.textContent = '💼 Jalur Bekerja Penuh Waktu (Gedung Perkantoran)';
    contentArea.appendChild(fHead);

    const ftGrid = document.createElement('div');
    ftGrid.className = 'lj-cards-2';
    FULL_TIME_JOBS.forEach(job => {
      const reqCheck = meetsRequirements(stats, job.requirements);
      const isActive = career.jobId === job.id;
      const card = document.createElement('div');
      card.className = `lj-option-card ${isActive ? 'active' : ''}`;
      const jt = document.createElement('div');
      jt.className = 'lj-opt-title';
      jt.textContent = `${job.title}`;
      const jp = document.createElement('div');
      jp.className = 'lj-opt-price';
      jp.textContent = `${rp(job.monthlySalary)}/bln (${rp(job.shiftPay)}/shift)`;
      const jd = document.createElement('div');
      jd.className = 'lj-opt-desc';
      const reqStr = Object.entries(job.requirements).map(([k, v]) => `${k} ≥ ${v}`).join(', ') || 'Terbuka Semua Lulusan';
      jd.textContent = `${job.description} · Syarat: ${reqStr}`;
      const jb = document.createElement('button');
      jb.type = 'button';
      jb.className = 'btn btn-sm btn-primary';
      if (ls.stage !== 'post_sma') {
        jb.textContent = '🔒 Pasca-SMA';
        jb.disabled = true;
      } else if (!reqCheck.met) {
        jb.textContent = 'Latih Stat Dulu';
        jb.disabled = true;
      } else if (isActive) {
        jb.textContent = '✓ Pekerjaan Aktif';
        jb.disabled = true;
      } else {
        jb.textContent = 'Lamar & Mulai Kerja';
        jb.addEventListener('click', () => {
          const curSt = store.getState();
          store.setState({
            lifeStage: { ...normalizeLifeStage(curSt.lifeStage, curSt.clock), pathway: 'kerja' },
            career: { ...normalizeCareer(curSt.career), pathway: 'kerja', jobId: job.id, jobTitle: job.title }
          });
          emit(DOMAIN_EVENTS.CAREER_CHANGED, { pathway: 'kerja', jobId: job.id });
          notify(`Selamat! Kamu diterima sebagai ${job.title}! Jalankan shift kerja di Gedung Kantor.`);
          renderContent();
        });
      }
      card.appendChild(jt);
      card.appendChild(jp);
      card.appendChild(jd);
      card.appendChild(jb);
      ftGrid.appendChild(card);
    });
    contentArea.appendChild(ftGrid);
  }

  renderContent();
  backdrop.appendChild(modal);
  container.appendChild(backdrop);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeStatusModal();
  });

  const escHandler = (e) => {
    if (e.key === 'Escape') {
      closeStatusModal();
      window.removeEventListener('keydown', escHandler);
    }
  };
  window.addEventListener('keydown', escHandler);

  return backdrop;
}

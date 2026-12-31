/**
 * masjidPanel.js — Masjid Kampung Prayer & Character Blessing Modal (Life Journey v14.0).
 * Allows choosing 1 daily prayer option:
 *  - Doa Kelancaran Ilmu & Ikhtiar -> 2x stat gain for next 3 training attempts!
 *  - Doa Kelancaran Rezeki (1x/7 hari) -> SMA: family blessing Rp30rb-Rp60rb at Home;
 *    Post-SMA: +20% work shift incentive bonus for next 2 shifts!
 *  - Doa Ketenangan Hati & Syukur -> +20 Energy & +2 Literasi Finansial!
 * Anti-XSS: textContent only.
 */

import { MASJID_BLESSING_OPTIONS, REZEKI_COOLDOWN_DAYS, normalizeBlessing, prayAtMasjid } from '../domain/blessing.js';
import { getAbsoluteDayKey } from '../domain/clock.js';
import { changeEnergy } from '../domain/energy.js';
import { applyStatGain } from '../domain/characterStats.js';
import { getExtraBlessingCharges } from '../domain/affinity.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';

let activeBackdrop = null;

export function closeMasjidModal() {
  if (activeBackdrop) {
    activeBackdrop.remove();
    activeBackdrop = null;
  }
}

export function createMasjidModal(container, store, onFeedback = null) {
  closeMasjidModal();

  const state = store.getState();
  const clock = state.clock || { day: 1, month: 1, year: 1 };
  const absDay = getAbsoluteDayKey(clock);
  const lifeStage = state.lifeStage?.stage || 'sma';
  const blessing = normalizeBlessing(state.blessing);
  const alreadyPrayedToday = blessing.lastPrayAbsDay === absDay
    || (blessing.lastPrayAbsDay === -999 && blessing.lastPrayDay === clock.day && blessing.lastPrayMonth === clock.month);
  const rezekiWaitDays = blessing.lastRezekiAbsDay >= 0
    ? Math.max(0, REZEKI_COOLDOWN_DAYS - (absDay - blessing.lastRezekiAbsDay))
    : 0;

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop';
  activeBackdrop = backdrop;

  const modal = document.createElement('div');
  modal.className = 'lj-panel lj-masjid-panel';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Masjid Kampung — Doa & Berkah');

  const header = document.createElement('div');
  header.className = 'panel-header';
  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Masjid Kampung — Doa & Berkah';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closeMasjidModal);
  header.appendChild(title);
  header.appendChild(closeBtn);
  modal.appendChild(header);

  const body = document.createElement('div');
  body.className = 'lj-masjid-body';

  const statusBanner = document.createElement('div');
  statusBanner.className = 'lj-masjid-status';
  if (alreadyPrayedToday) {
    statusBanner.textContent = 'Kamu sudah berdoa & menerima berkah hari ini. Kembalilah besok untuk memohon berkah baru.';
  } else {
    statusBanner.textContent = 'Pilih satu doa hari ini untuk menenangkan hati dan menguatkan ikhtiarmu:';
  }
  body.appendChild(statusBanner);

  // Active status pills
  const extraCharges = getExtraBlessingCharges(state.affinity);
  const maxCharges = 3 + extraCharges;
  const activeBar = document.createElement('div');
  activeBar.className = 'lj-masjid-active-bar';
  const b1 = document.createElement('span');
  b1.className = `lj-buff-pill ${blessing.statBoostCharges > 0 ? 'on' : ''}`;
  b1.textContent = `Boost 2× Stat: ${blessing.statBoostCharges}/${maxCharges} aktivitas`;
  const b2 = document.createElement('span');
  if (lifeStage === 'post_sma') {
    b2.className = `lj-buff-pill ${blessing.workBonusCharges > 0 ? 'on' : ''}`;
    b2.textContent = blessing.workBonusCharges > 0
      ? `Bonus Kerja +20%: ${blessing.workBonusCharges} shift`
      : 'Bonus Kerja +20%: Belum Aktif';
  } else {
    b2.className = `lj-buff-pill ${blessing.pendingRezeki ? 'on' : ''}`;
    b2.textContent = blessing.pendingRezeki
      ? 'Berkah Rezeki: Aktif (Pulang ke Rumah)'
      : (rezekiWaitDays > 0 ? `Doa Rezeki: ${rezekiWaitDays} hari lagi` : 'Berkah Rezeki: Siap');
  }
  activeBar.appendChild(b1);
  activeBar.appendChild(b2);
  body.appendChild(activeBar);

  const cardsWrap = document.createElement('div');
  cardsWrap.className = 'lj-masjid-cards';

  MASJID_BLESSING_OPTIONS.forEach(opt => {
    const card = document.createElement('div');
    card.className = 'lj-masjid-card';

    const top = document.createElement('div');
    top.className = 'lj-masjid-card-top';
    const ttl = document.createElement('strong');
    ttl.textContent = opt.title;
    const bdg = document.createElement('span');
    bdg.className = 'lj-masjid-badge';
    bdg.textContent = opt.badge;
    top.appendChild(ttl);
    top.appendChild(bdg);

    const desc = document.createElement('p');
    desc.className = 'lj-masjid-desc';
    desc.textContent = opt.description;

    const rezekiOnCooldown = opt.id === 'rezeki' && rezekiWaitDays > 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary btn-sm';
    btn.textContent = alreadyPrayedToday
      ? 'Sudah Berdoa Hari Ini'
      : (rezekiOnCooldown ? `Tersedia ${rezekiWaitDays} Hari Lagi` : 'Panjatkan Doa Ini');
    btn.disabled = alreadyPrayedToday || rezekiOnCooldown;

    btn.addEventListener('click', () => {
      const curSt = store.getState();
      const curClk = curSt.clock || { day: 1, month: 1, year: 1 };
      const curStage = curSt.lifeStage?.stage || 'sma';
      const res = prayAtMasjid(curSt.blessing, opt.id, curClk, curClk.month || 1, {
        lifeStage: curStage,
        extraCharges: getExtraBlessingCharges(curSt.affinity)
      });
      if (!res.ok) {
        if (onFeedback) onFeedback(res.message);
        return;
      }

      const updates = { blessing: res.blessing };
      if (res.energyRestore > 0 && curSt.energy) {
        const eRes = changeEnergy(curSt.energy, res.energyRestore);
        updates.energy = eRes.state;
        emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
      }
      if (res.statGains && Object.keys(res.statGains).length > 0) {
        const sRes = applyStatGain(curSt.stats, res.statGains, null, 0);
        updates.stats = sRes.stats;
        emit(DOMAIN_EVENTS.STATS_CHANGED, sRes.stats);
      }

      store.setState(updates);
      emit(DOMAIN_EVENTS.BLESSING_ACTIVATED, { optionId: opt.id, blessing: res.blessing });
      if (window.__LJ__?.advanceTime) {
        window.__LJ__.advanceTime(15, 'doa_masjid');
      }
      if (onFeedback) onFeedback(res.message);
      closeMasjidModal();
    });

    card.appendChild(top);
    card.appendChild(desc);
    card.appendChild(btn);
    cardsWrap.appendChild(card);
  });

  body.appendChild(cardsWrap);
  modal.appendChild(body);
  backdrop.appendChild(modal);
  container.appendChild(backdrop);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeMasjidModal();
  });

  const esc = (e) => {
    if (e.key === 'Escape') {
      closeMasjidModal();
      window.removeEventListener('keydown', esc);
    }
  };
  window.addEventListener('keydown', esc);

  return backdrop;
}

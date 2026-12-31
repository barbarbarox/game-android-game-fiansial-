/**
 * busStopModal.js — Halte Bus Trans-Harmoni Route Selector (Life Journey v8.0).
 * Connects Kampung Halaman (`town_hub`), Pusat Kota (`kota_pusat`), and Universitas Barox (`distrik_kampus`).
 * Clean pastel/modern transit card UI with zero pure emojis.
 */

import { getCash, addEntry, createExpenseEntry } from '../domain/ledger.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { showTimeSkip } from './timeSkip.js';
import { createSvgIcon } from './icons.js';
import { audioManager } from '../game/audioManager.js';

let activeBusBackdrop = null;

export function closeBusStopModal() {
  if (activeBusBackdrop) {
    activeBusBackdrop.remove();
    activeBusBackdrop = null;
  }
}

const BUS_FARE = 3000;
const TRAVEL_MINUTES = 15;

/**
 * Open Bus Stop Destination Selector.
 * @param {HTMLElement} container
 * @param {object} store
 * @param {'town_hub'|'kota_pusat'|'distrik_kampus'} originArea
 * @param {function} onTravelComplete - (targetMapId, targetSpawn) => void
 * @param {function} [onFeedback]
 */
export function openBusStopModal(container, store, originArea, onTravelComplete, onFeedback = null) {
  closeBusStopModal();

  const state = store?.getState?.() || {};
  const cash = getCash(state.ledger);
  const isPostSma = state.lifeStage?.stage === 'post_sma';
  const origin = originArea === 'kota_pusat'
    ? 'kota_pusat'
    : (originArea === 'distrik_kampus' ? 'distrik_kampus' : 'town_hub');

  const backdrop = document.createElement('div');
  backdrop.className = 'lj-modal-backdrop lj-bus-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Halte Bus Trans-Harmoni');
  activeBusBackdrop = backdrop;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeBusStopModal();
  });

  const modal = document.createElement('div');
  modal.className = 'lj-bus-modal';

  // Header
  const header = document.createElement('div');
  header.className = 'lj-bus-header';
  const titleWrap = document.createElement('div');
  titleWrap.className = 'lj-bus-title-wrap';
  const badge = document.createElement('span');
  badge.className = 'lj-bus-icon-badge';
  badge.appendChild(createSvgIcon('bus', 18));
  const titleText = document.createElement('div');
  const h2 = document.createElement('h3');
  h2.textContent = origin === 'town_hub'
    ? 'Halte Bus Kampung Halaman'
    : (origin === 'kota_pusat' ? 'Halte Bus Pusat Kota' : 'Halte Bus Universitas Barox');
  const sub = document.createElement('span');
  sub.textContent = origin === 'town_hub'
    ? 'Lokasi saat ini: Kampung Halaman (Suasana Kabupaten)'
    : (origin === 'kota_pusat'
      ? 'Lokasi saat ini: Pusat Kota (Metropolis, Karier & Hunian)'
      : 'Lokasi saat ini: Distrik Kampus Universitas Barox');
  titleText.appendChild(h2);
  titleText.appendChild(sub);
  titleWrap.appendChild(badge);
  titleWrap.appendChild(titleText);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'lj-bus-close';
  closeBtn.appendChild(createSvgIcon('close', 16));
  closeBtn.addEventListener('click', closeBusStopModal);
  header.appendChild(titleWrap);
  header.appendChild(closeBtn);
  modal.appendChild(header);

  const body = document.createElement('div');
  body.className = 'lj-bus-body';

  const fareFree = cash < BUS_FARE;
  const ALL_DESTINATIONS = {
    town_hub: {
      id: 'town_hub',
      name: 'Kampung Halaman',
      tag: 'Rute Aktif · 15 Menit',
      desc: 'Suasana kabupaten yang asri: Rumah Orang Tua, SMA Negeri 1, Masjid Kampung, Alun-Alun & Lapangan Bermain, Sungai, PKL, Mini Mart, Toko Kosmetik, SPBU, Gym & Game Center.',
      note: 'Pulang ke Kampung Halaman untuk bertemu keluarga, berdoa di Masjid, atau nostalgia bareng warga.',
      available: true,
      targetMap: 'town_hub',
      targetSpawn: 'from_bus'
    },
    kota_pusat: {
      id: 'kota_pusat',
      name: 'Pusat Kota',
      tag: 'Rute Aktif · 15 Menit',
      desc: 'Distrik metropolitan: Mall Ling, PT Barox Jaya, Menara Jaya, Hotel YTTA, Bioskop Barox, Bank Kota, Rumah Kos, Apartemen Studio, Deretan Ruko, & Taman Danau UMKM.',
      note: isPostSma
        ? 'Gedung Perkantoran PT Barox Jaya, Rumah Kos & Apartemen sudah terbuka!'
        : 'Bebas jalan-jalan menikmati kota & Taman Danau UMKM (pintu masuk kantor & hunian terbuka setelah lulus SMA).',
      available: true,
      targetMap: 'kota_pusat',
      targetSpawn: 'from_bus'
    },
    distrik_kampus: {
      id: 'distrik_kampus',
      name: 'Universitas Barox (Distrik Kampus)',
      tag: 'Rute Aktif · 15 Menit',
      desc: 'Kawasan kampus megah dengan gerbang UNIVERSITAS BAROX, Pos Satpam, Lahan Parkir Luas berkanopi, Taman Sungai Berbatu dengan 3 Jembatan & kawanan Angsa/Itik, Tugu Plaza Akademik, Perpustakaan, Fakultas Sains, Student Center & Auditorium!',
      note: isPostSma
        ? 'Kamu sudah lulus SMA — siap kuliah & jelajahi seluruh kawasan Universitas Barox!'
        : 'Bebas berkunjung jalan-jalan menikmati taman sungai angsa & lingkungan kampus (pintu kuliah Gedung Utama terbuka setelah lulus SMA).',
      available: true,
      targetMap: 'distrik_kampus',
      targetSpawn: 'from_bus'
    }
  };

  const routes = Object.values(ALL_DESTINATIONS).filter(r => r.id !== origin);

  routes.forEach(r => {
    const card = document.createElement('div');
    card.className = `lj-bus-route-card ${r.available ? '' : 'disabled'}`;

    const top = document.createElement('div');
    top.className = 'lj-bus-route-top';
    const nameEl = document.createElement('strong');
    nameEl.textContent = r.name;
    const tagEl = document.createElement('span');
    tagEl.className = `lj-bus-route-tag ${r.available ? 'active' : ''}`;
    tagEl.textContent = r.tag;
    top.appendChild(nameEl);
    top.appendChild(tagEl);

    const descEl = document.createElement('p');
    descEl.className = 'lj-bus-route-desc';
    descEl.textContent = r.desc;

    card.appendChild(top);
    card.appendChild(descEl);

    if (r.note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'lj-bus-route-note';
      noteEl.textContent = r.note;
      card.appendChild(noteEl);
    }

    const footer = document.createElement('div');
    footer.className = 'lj-bus-route-footer';

    const fareEl = document.createElement('span');
    fareEl.className = 'lj-bus-fare';
    fareEl.textContent = r.available
      ? (fareFree ? 'Tiket Pelajar Gratis (Kas Minim)' : `Ongkos Bus: Rp${BUS_FARE.toLocaleString('id-ID')}`)
      : 'Belum Beroperasi';

    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.className = r.available ? 'lj-bus-go-btn' : 'lj-bus-go-btn locked';
    goBtn.disabled = !r.available;
    goBtn.textContent = r.available ? 'Naik Bus Sekarang' : 'Segera Hadir';

    if (r.available) {
      goBtn.addEventListener('click', () => {
        audioManager.playSfx('bus_horn');
        closeBusStopModal();
        // Charge affordable Rp3.000 fare if player has enough cash (free student pass fallback if broke)
        if (!fareFree && store) {
          const cur = store.getState();
          const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
          const exp = createExpenseEntry(clk.day, clk.month, 'BEBAN_TRANSPORTASI', BUS_FARE, `Tiket Bus Trans-Harmoni ke ${r.name}`, clk.timeOfDay);
          const lRes = addEntry(cur.ledger, exp);
          if (!lRes.error) {
            store.setState({ ledger: lRes.ledger });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(lRes.ledger) });
          }
        }
        showTimeSkip({
          title: `Bus Trans-Harmoni menuju ${r.name}`,
          minutes: TRAVEL_MINUTES,
          costText: fareFree ? 'Kartu Pelajar (Gratis)' : `-Rp${BUS_FARE.toLocaleString('id-ID')}`,
          onComplete: () => {
            if (window.__LJ__) window.__LJ__.advanceTime(TRAVEL_MINUTES, 'travel');
            if (onTravelComplete) onTravelComplete(r.targetMap, r.targetSpawn);
            if (onFeedback) onFeedback(`Tiba di ${r.name}!`, 3200);
          }
        });
      });
    }

    footer.appendChild(fareEl);
    footer.appendChild(goBtn);
    card.appendChild(footer);
    body.appendChild(card);
  });

  modal.appendChild(body);
  backdrop.appendChild(modal);
  container.appendChild(backdrop);
}

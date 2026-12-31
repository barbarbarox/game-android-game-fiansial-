/**
 * equipmentShopModal.js — Citampi-Styled Modals for Fase 4 Services (Life Journey v25.0).
 * Unified UI handling:
 *   - 'equipment'  : Permanent Equipment Store (Laptop, Sepatu Lari, Payung, Buku Ekonomi, Helm)
 *   - 'bengkel'    : Bengkel Motor Jaya (Servis Rutin, Tune-Up Hemat BBM Lv.1/2, Nitrogen, Helm)
 *   - 'klinik'     : Klinik Kampung (Vitamin Harian, Pemulihan Energi, Cek Kesehatan)
 *   - 'warung'     : Warung Mbak Yanti (Gorengan, Nasi Telur Hemat, Paket Sembako Dapur)
 *   - 'umkm_booth' : Booth UMKM Taman Danau (Beli lokal + Sewa & Kelola Booth UMKM Mandiri!)
 *   - 'bank_kota'  : Bank Kota (Deposito Berjangka, Cicilan Edukatif 0% vs Bunga Tinggi, Skor Kredit)
 */

import {
  EQUIPMENT_CATALOG, BENGKEL_SERVICES, KLINIK_SERVICES, WARUNG_SEMBAKO_PACKS,
  normalizeEquipment, purchaseEquipment, canUseClinicService, applyClinicService,
  applyBengkelService, getMotorFuelEfficiencyMultiplier
} from '../domain/equipment.js';
import {
  UMKM_BOOTH_TYPES, UMKM_RENT_FEE, getUmkmBoothType, normalizeUmkm,
  rentUmkmBooth, canRunUmkmDay, runUmkmDailySession
} from '../domain/umkm.js';
import {
  DEPOSIT_PLANS, LOAN_PRODUCTS, normalizeBank, getCreditRatingLabel,
  getTotalDepositsValue, getTotalLoanRemaining, openDeposit, withdrawDeposit,
  takeLoan, repayLoan
} from '../domain/bank.js';
import { getCash, addEntry, createExpenseEntry, createIncomeEntry } from '../domain/ledger.js';
import { addItem, createInventory } from '../domain/inventory.js';
import { changeEnergy } from '../domain/energy.js';
import { applyStatGain, formatStatGainTokens } from '../domain/characterStats.js';
import { getWeatherForDate } from '../domain/weather.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { showTimeSkip } from './timeSkip.js';
import { audioManager } from '../game/audioManager.js';

let activeBackdrop = null;
let activeEscHandler = null;

export function closeServiceModal() {
  if (activeBackdrop && activeBackdrop.parentNode) {
    activeBackdrop.parentNode.removeChild(activeBackdrop);
  }
  activeBackdrop = null;
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler);
    activeEscHandler = null;
  }
}

export function isServiceModalOpen() {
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

export function openServiceModal(mode, store, options = {}) {
  closeServiceModal();
  const host = options.container || document.getElementById('ui-container') || document.body;
  const boothId = options.boothId || 'kopi';
  const onFeedback = options.onFeedback || (() => {});
  let notice = options.notice || '';
  let noticeTone = options.noticeTone || 'ok';
  let subTab = options.subTab || (mode === 'umkm_booth' ? 'beli' : 'main');

  const backdrop = el('div', 'acad-backdrop');
  const card = el('div', 'acad-modal');
  backdrop.appendChild(card);

  const setNotice = (msg, tone = 'ok') => {
    notice = msg;
    noticeTone = tone;
  };

  const payExpense = (amount, cat, desc) => {
    const cur = store.getState();
    if (getCash(cur.ledger) < amount) {
      setNotice(`Uang kas belum cukup! Butuh ${rp(amount)}.`, 'err');
      return null;
    }
    const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
    const res = addEntry(cur.ledger, createExpenseEntry(clk.day, clk.month, cat, amount, desc, clk.timeOfDay));
    if (res.error) {
      setNotice(res.error, 'err');
      return null;
    }
    return res.ledger;
  };

  const grantStats = (gains, updates) => {
    if (!gains || Object.keys(gains).length === 0) return '';
    const cur = store.getState();
    const res = applyStatGain(updates.stats || cur.stats, gains, null, 0);
    updates.stats = res.stats;
    return formatStatGainTokens(res.appliedGains).join(' · ');
  };

  const render = () => {
    card.replaceChildren();
    const st = store.getState() || {};
    const cash = getCash(st.ledger);
    const eq = normalizeEquipment(st.equipment);
    const umkm = normalizeUmkm(st.umkm);
    const bank = normalizeBank(st.bank);

    const titles = {
      equipment: { t: '🛒 Toko Peralatan & Perlengkapan', s: 'Investasi barang permanen untuk bonus belajar, hemat energi & BBM!' },
      bengkel: { t: '🔧 Bengkel Motor Jaya', s: `Efisiensi BBM saat ini: ${Math.round(getMotorFuelEfficiencyMultiplier(eq) * 100)}% (Lv.${eq.motorTuneLevel})` },
      klinik: { t: '🏥 Klinik Kesehatan Kampung', s: 'Vitamin harian, pemulihan energi & screening kesehatan.' },
      warung: { t: '🍜 Warung Mbak Yanti', s: 'Jajanan hangat murah & paket sembako masak rumah.' },
      umkm_booth: { t: `${getUmkmBoothType(boothId).icon} UMKM Taman Danau`, s: 'Jajan produk lokal atau sewa booth usaha mandiri harian!' },
      bank_kota: { t: '🏦 Bank Kota', s: `Deposito: ${rp(getTotalDepositsValue(bank))} · Sisa Cicilan: ${rp(getTotalLoanRemaining(bank))}` }
    };
    const head = titles[mode] || titles.equipment;

    const header = el('div', 'acad-header');
    const tw = el('div', 'acad-title-wrap');
    tw.appendChild(el('div', 'acad-title', head.t));
    tw.appendChild(el('div', 'acad-subtitle', `${head.s} · Kas: ${rp(cash)}`));
    const closeBtn = el('button', 'acad-close-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closeServiceModal);
    header.append(tw, closeBtn);
    card.appendChild(header);

    if (notice) {
      card.appendChild(el('div', `acad-banner${noticeTone === 'err' ? ' err' : ''}`, notice));
    }

    // Sub-tabs for UMKM Booth & Bank Kota
    if (mode === 'umkm_booth') {
      const tb = el('div', 'acad-tabs');
      for (const tab of [
        { id: 'beli', lbl: `Belanja ${getUmkmBoothType(boothId).name}` },
        { id: 'mandiri', lbl: '🏪 Kelola Booth UMKM Mandiri' }
      ]) {
        const b = el('button', `acad-tab${subTab === tab.id ? ' active' : ''}`, tab.lbl);
        b.type = 'button';
        b.addEventListener('click', () => { subTab = tab.id; notice = ''; render(); });
        tb.appendChild(b);
      }
      card.appendChild(tb);
    }

    const body = el('div', 'acad-body');
    card.appendChild(body);

    // ── EQUIPMENT STORE ─────────────────────────────────────────────────
    if (mode === 'equipment') {
      for (const item of EQUIPMENT_CATALOG) {
        const owned = eq.owned.includes(item.id);
        const row = el('div', `acad-card${owned ? ' highlight' : ''}`);
        row.appendChild(el('div', 'acad-card-title', `${item.icon} ${item.name} — ${rp(item.price)}`));
        row.appendChild(el('div', 'acad-hint', item.shortPerk));
        row.appendChild(el('div', 'acad-hint', item.desc));
        const b = el('button', `acad-btn sm ${owned ? 'ok' : 'primary'}`, owned ? 'Sudah Dimiliki ✓' : `Beli (${rp(item.price)})`);
        b.type = 'button';
        b.disabled = owned;
        b.addEventListener('click', () => {
          const nextLedger = payExpense(item.price, 'sekolah', `Beli Equipment: ${item.name}`);
          if (!nextLedger) { render(); return; }
          const pRes = purchaseEquipment(eq, item.id);
          if (pRes.ok) {
            store.setState({ ledger: nextLedger, equipment: pRes.equipment });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
            audioManager.playSfx('success');
            setNotice(`Mantap! ${item.name} aktif permanen: ${item.shortPerk}`, 'ok');
            onFeedback(`${item.icon} ${item.name} aktif!`, 3200);
          }
          render();
        });
        row.appendChild(b);
        body.appendChild(row);
      }
    }

    // ── BENGKEL MOTOR JAYA ──────────────────────────────────────────────
    else if (mode === 'bengkel') {
      for (const svc of BENGKEL_SERVICES) {
        const maxed = Boolean(svc.tuneLevel && eq.motorTuneLevel >= svc.tuneLevel);
        const row = el('div', `acad-card${maxed ? ' highlight' : ''}`);
        row.appendChild(el('div', 'acad-card-title', `🔧 ${svc.name} — ${rp(svc.price)}`));
        row.appendChild(el('div', 'acad-hint', svc.desc));
        const b = el('button', `acad-btn sm ${maxed ? 'ok' : 'primary'}`, maxed ? 'Sudah Terpasang ✓' : `Servis (${rp(svc.price)})`);
        b.type = 'button';
        b.disabled = maxed;
        b.addEventListener('click', () => {
          const nextLedger = payExpense(svc.price, 'transportasi', `Bengkel: ${svc.name}`);
          if (!nextLedger) { render(); return; }
          const bRes = applyBengkelService(eq, svc.id, st.clock || {});
          const updates = { ledger: nextLedger, equipment: bRes.equipment };
          if (svc.id === 'servis_rutin') updates.gasoline = Math.min(100, (st.gasoline ?? 100) + 15);
          if (svc.id === 'isi_angin_nitro') grantStats({ finansial: 1 }, updates);
          store.setState(updates);
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
          if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
          audioManager.playSfx('success');
          setNotice(`${svc.name} selesai! Efisiensi BBM motor kini ${Math.round(getMotorFuelEfficiencyMultiplier(bRes.equipment) * 100)}%.`, 'ok');
          render();
        });
        row.appendChild(b);
        body.appendChild(row);
      }
      // Also allow buying Helm SNI right at Bengkel!
      const helm = EQUIPMENT_CATALOG.find(e => e.id === 'helm_sni_hemat');
      if (helm) {
        const owned = eq.owned.includes(helm.id);
        const hCard = el('div', `acad-card${owned ? ' highlight' : ''}`);
        hCard.appendChild(el('div', 'acad-card-title', `${helm.icon} ${helm.name} — ${rp(helm.price)}`));
        hCard.appendChild(el('div', 'acad-hint', `${helm.shortPerk} · ${helm.desc}`));
        const hb = el('button', `acad-btn sm ${owned ? 'ok' : 'primary'}`, owned ? 'Sudah Dimiliki ✓' : `Beli Helm (${rp(helm.price)})`);
        hb.type = 'button';
        hb.disabled = owned;
        hb.addEventListener('click', () => {
          const nl = payExpense(helm.price, 'transportasi', `Beli ${helm.name}`);
          if (!nl) { render(); return; }
          const pRes = purchaseEquipment(eq, helm.id);
          store.setState({ ledger: nl, equipment: pRes.equipment });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
          audioManager.playSfx('success');
          setNotice(`${helm.name} terpasang permanen!`, 'ok');
          render();
        });
        hCard.appendChild(hb);
        body.appendChild(hCard);
      }
    }

    // ── KLINIK KAMPUNG ──────────────────────────────────────────────────
    else if (mode === 'klinik') {
      for (const svc of KLINIK_SERVICES) {
        const chk = canUseClinicService(eq, svc.id, st.clock || {});
        const row = el('div', 'acad-card');
        row.appendChild(el('div', 'acad-card-title', `🏥 ${svc.name} — ${rp(svc.price)}`));
        row.appendChild(el('div', 'acad-hint', svc.desc));
        const b = el('button', `acad-btn sm ${chk.ok ? 'primary' : 'locked'}`, chk.ok ? `Gunakan (${rp(svc.price)})` : 'Sudah Hari Ini');
        b.type = 'button';
        b.disabled = !chk.ok;
        b.addEventListener('click', () => {
          const nl = payExpense(svc.price, 'lainLain', `Klinik: ${svc.name}`);
          if (!nl) { render(); return; }
          const curE = st.energy || { current: 100, max: 100 };
          const deltaE = svc.energyFull ? curE.max : (svc.energyGain || 0);
          const eRes = changeEnergy(curE, deltaE);
          const updates = {
            ledger: nl,
            energy: eRes.state,
            equipment: applyClinicService(eq, svc.id, st.clock || {})
          };
          const tok = grantStats(svc.statGains, updates);
          store.setState(updates);
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
          emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
          if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
          audioManager.playSfx('success');
          setNotice(`${svc.name} selesai! Energi ${eRes.state.current}/${eRes.state.max}${tok ? ` · ${tok}` : ''}.`, 'ok');
          render();
        });
        row.appendChild(b);
        body.appendChild(row);
      }
    }

    // ── WARUNG MBAK YANTI ───────────────────────────────────────────────
    else if (mode === 'warung') {
      for (const pack of WARUNG_SEMBAKO_PACKS) {
        const row = el('div', 'acad-card');
        row.appendChild(el('div', 'acad-card-title', `🍜 ${pack.name} — ${rp(pack.price)}`));
        row.appendChild(el('div', 'acad-hint', pack.desc));
        const b = el('button', 'acad-btn sm primary', `Beli (${rp(pack.price)})`);
        b.type = 'button';
        b.addEventListener('click', () => {
          const nl = payExpense(pack.price, 'jajan', `Warung Yanti: ${pack.name}`);
          if (!nl) { render(); return; }
          const updates = { ledger: nl };
          if (pack.energyGain > 0) {
            const eRes = changeEnergy(st.energy || { current: 100, max: 100 }, pack.energyGain);
            updates.energy = eRes.state;
            emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
          }
          if (pack.givesItem) {
            const invRes = addItem(st.inventory || createInventory(5), pack.givesItem.id, pack.givesItem.count);
            if (invRes.ok) updates.inventory = invRes.inventory;
          }
          const tok = grantStats(pack.statGains, updates);
          store.setState(updates);
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
          if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
          audioManager.playSfx('success');
          setNotice(`Nikmat! ${pack.name} dibeli${tok ? ` · ${tok}` : ''}.`, 'ok');
          render();
        });
        row.appendChild(b);
        body.appendChild(row);
      }
    }

    // ── BOOTH UMKM TAMAN DANAU ──────────────────────────────────────────
    else if (mode === 'umkm_booth') {
      if (subTab === 'beli') {
        const booth = getUmkmBoothType(boothId);
        for (const item of booth.menu) {
          const row = el('div', 'acad-card');
          row.appendChild(el('div', 'acad-card-title', `${booth.icon} ${item.label} — ${rp(item.price)}`));
          row.appendChild(el('div', 'acad-hint', item.desc));
          const b = el('button', 'acad-btn sm primary', `Beli (${rp(item.price)})`);
          b.type = 'button';
          b.addEventListener('click', () => {
            const nl = payExpense(item.price, 'jajan', `UMKM ${booth.name}: ${item.label}`);
            if (!nl) { render(); return; }
            const updates = { ledger: nl };
            if (item.energy > 0) {
              const eRes = changeEnergy(st.energy || { current: 100, max: 100 }, item.energy);
              updates.energy = eRes.state;
              emit(DOMAIN_EVENTS.ENERGY_CHANGED, eRes.state);
            }
            const tok = grantStats(item.statGains, updates);
            store.setState(updates);
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
            if (updates.stats) emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
            audioManager.playSfx('success');
            setNotice(`Terima kasih sudah dukung UMKM lokal! ${item.label}${tok ? ` · ${tok}` : ''}.`, 'ok');
            render();
          });
          row.appendChild(b);
          body.appendChild(row);
        }
      } else {
        const kpi = el('div', 'acad-kpi-grid');
        for (const [val, lbl] of [
          [umkm.rented ? 'Aktif' : 'Belum', 'Status Booth'],
          [`${umkm.daysOperated}×`, 'Hari Jualan'],
          [rp(umkm.totalRevenue), 'Total Omzet'],
          [rp(umkm.totalProfit), 'Laba Bersih']
        ]) {
          const bx = el('div', 'acad-kpi');
          bx.appendChild(el('div', 'acad-kpi-val', val));
          bx.appendChild(el('div', 'acad-kpi-lbl', lbl));
          kpi.appendChild(bx);
        }
        body.appendChild(kpi);

        if (!umkm.rented) {
          const rc = el('div', 'acad-card highlight');
          rc.appendChild(el('div', 'acad-card-title', `Sewa Booth UMKM Mandiri (${rp(UMKM_RENT_FEE)} sekali daftar)`));
          rc.appendChild(el('div', 'acad-hint', 'Pilih konsep usaha! Modal & omzet harian mengikuti skill Komunikasi, Finansial, Penampilan, cuaca & ramai akhir pekan.'));
          const grid = el('div', 'acad-major-list');
          for (const bt of UMKM_BOOTH_TYPES) {
            const c = el('div', 'acad-major-item');
            c.appendChild(el('strong', '', `${bt.icon} ${bt.name}`));
            c.appendChild(el('div', 'acad-hint', `Modal harian ${rp(bt.baseCapital)} · Est. omzet ${rp(bt.baseRevenue)}+`));
            const btn = el('button', 'acad-btn sm primary', `Sewa (${rp(UMKM_RENT_FEE)})`);
            btn.type = 'button';
            btn.addEventListener('click', () => {
              const nl = payExpense(UMKM_RENT_FEE, 'lainLain', `Sewa Booth ${bt.name}`);
              if (!nl) { render(); return; }
              const r = rentUmkmBooth(umkm, bt.id);
              store.setState({ ledger: nl, umkm: r.umkm });
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
              audioManager.playSfx('success');
              setNotice(`Selamat berwirausaha! ${bt.name} resmi jadi booth mandirimu!`, 'ok');
              render();
            });
            c.appendChild(btn);
            grid.appendChild(c);
          }
          rc.appendChild(grid);
          body.appendChild(rc);
        } else {
          const spec = getUmkmBoothType(umkm.boothType);
          const chk = canRunUmkmDay(umkm, st.clock || {});
          const op = el('div', 'acad-card highlight');
          op.appendChild(el('div', 'acad-card-title', `${spec.icon} Kelola ${spec.name} Hari Ini`));
          op.appendChild(el('div', 'acad-hint', chk.ok
            ? `Modal bahan baku hari ini: ${rp(spec.baseCapital)} · Durasi jualan: 2 jam.`
            : chk.reason));
          const runBtn = el('button', `acad-btn ${chk.ok ? 'primary' : 'locked'}`, chk.ok ? `Buka Lapak Hari Ini (-${rp(spec.baseCapital)} modal)` : 'Sudah Buka Hari Ini');
          runBtn.type = 'button';
          runBtn.disabled = !chk.ok;
          runBtn.addEventListener('click', () => {
            if (getCash(store.getState().ledger) < spec.baseCapital) {
              setNotice(`Modal kas kurang! Butuh ${rp(spec.baseCapital)}.`, 'err');
              render();
              return;
            }
            closeServiceModal();
            showTimeSkip({
              title: `Jualan di ${spec.name}`,
              minutes: 120,
              costText: `Modal ${rp(spec.baseCapital)}`,
              displayDurationMs: 1400,
              onComplete: () => {
                if (window.__LJ__) window.__LJ__.advanceTime(120, 'kerja_sambilan');
                const latest = store.getState();
                const clk = latest.clock || { day: 1, month: 1, year: 1, timeOfDay: 720 };
                const w = getWeatherForDate(clk, latest.seed || 77);
                const sRes = runUmkmDailySession(latest.umkm, latest.stats, clk, w.id, (latest.seed || 7) + clk.day * 13);
                let nl = latest.ledger;
                const cap = addEntry(nl, createExpenseEntry(clk.day, clk.month, 'lainLain', sRes.capital, `Modal Bahan ${spec.name}`, clk.timeOfDay));
                if (!cap.error) nl = cap.ledger;
                const inc = addEntry(nl, createIncomeEntry(clk.day, clk.month, sRes.revenue, `Omzet ${spec.name}`, clk.timeOfDay));
                if (!inc.error) nl = inc.ledger;
                const updates = { ledger: nl, umkm: sRes.umkm };
                const tok = grantStats({ komunikasi: 2, finansial: 3 }, updates);
                store.setState(updates);
                emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
                emit(DOMAIN_EVENTS.STATS_CHANGED, updates.stats);
                audioManager.playSfx('success');
                openServiceModal('umkm_booth', store, {
                  boothId,
                  subTab: 'mandiri',
                  notice: `Omzet ${rp(sRes.revenue)} · Laba Bersih +${rp(sRes.profit)} (${sRes.weatherNote})${tok ? ` · ${tok}` : ''}!`,
                  onFeedback
                });
              }
            });
          });
          op.appendChild(runBtn);
          body.appendChild(op);
        }
      }
    }

    // ── BANK KOTA ───────────────────────────────────────────────────────
    else if (mode === 'bank_kota') {
      const rating = getCreditRatingLabel(bank.creditScore);
      const kpi = el('div', 'acad-kpi-grid');
      for (const [val, lbl] of [
        [rp(getTotalDepositsValue(bank)), 'Total Deposito'],
        [rp(getTotalLoanRemaining(bank)), 'Sisa Cicilan'],
        [`${bank.creditScore}/100`, 'Skor Kredit'],
        [rating.label, 'Kesehatan']
      ]) {
        const bx = el('div', 'acad-kpi');
        const vNode = el('div', 'acad-kpi-val', val);
        if (lbl === 'Kesehatan') vNode.style.color = rating.color;
        bx.appendChild(vNode);
        bx.appendChild(el('div', 'acad-kpi-lbl', lbl));
        kpi.appendChild(bx);
      }
      body.appendChild(kpi);

      // Deposito section
      const depCard = el('div', 'acad-card');
      depCard.appendChild(el('div', 'acad-card-title', '💰 Deposito Berjangka (Bunga Bulanan Tinggi)'));
      const dGrid = el('div', 'acad-major-list');
      for (const plan of DEPOSIT_PLANS) {
        const c = el('div', 'acad-major-item');
        c.appendChild(el('strong', '', `${plan.label} (${rp(plan.principal)})`));
        c.appendChild(el('div', 'acad-hint', plan.desc));
        const btn = el('button', 'acad-btn sm primary', `Buka Deposito`);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          const nl = payExpense(plan.principal, 'lainLain', `Setor ${plan.label}`);
          if (!nl) { render(); return; }
          const oRes = openDeposit(bank, plan.id, Date.now() % 10000);
          store.setState({ ledger: nl, bank: oRes.bank });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
          audioManager.playSfx('success');
          setNotice(`${plan.label} aktif! Bunga +${(plan.monthlyRate * 100).toFixed(1)}% otomatis bertambah tiap ganti bulan.`, 'ok');
          render();
        });
        c.appendChild(btn);
        dGrid.appendChild(c);
      }
      depCard.appendChild(dGrid);
      for (const d of bank.deposits) {
        const row = el('div', 'acad-row');
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.appendChild(el('span', 'acad-hint', `${d.label}: Pokok ${rp(d.principal)} + Bunga ${rp(d.accruedInterest)} (${d.monthsHeld} bln)`));
        const wb = el('button', 'acad-btn sm ok', 'Cairkan');
        wb.type = 'button';
        wb.addEventListener('click', () => {
          const wRes = withdrawDeposit(bank, d.id);
          if (!wRes.ok) return;
          const clk = st.clock || { day: 1, month: 1, timeOfDay: 480 };
          const inc = addEntry(st.ledger, createIncomeEntry(clk.day, clk.month, wRes.payout, `Cairkan ${d.label}`, clk.timeOfDay));
          if (!inc.error) {
            store.setState({ ledger: inc.ledger, bank: wRes.bank });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(inc.ledger) });
            audioManager.playSfx('success');
            setNotice(`Deposito dicairkan! +${rp(wRes.payout)} masuk kas.`, 'ok');
          }
          render();
        });
        row.appendChild(wb);
        depCard.appendChild(row);
      }
      body.appendChild(depCard);

      // Educational Loans section
      const loanCard = el('div', 'acad-card');
      loanCard.appendChild(el('div', 'acad-card-title', '📋 Simulasi Kredit & Cicilan Edukatif'));
      for (const prod of LOAN_PRODUCTS) {
        const item = el('div', `acad-major-item${prod.healthy ? '' : ' warn'}`);
        item.appendChild(el('strong', '', `${prod.label} — ${rp(prod.amount)}`));
        item.appendChild(el('div', 'acad-hint', prod.desc));
        const lb = el('button', `acad-btn sm ${prod.healthy ? 'primary' : 'amber'}`, prod.healthy ? 'Ajukan Cicilan 0%' : 'Coba Simulasi Bunga Tinggi');
        lb.type = 'button';
        lb.addEventListener('click', () => {
          const tRes = takeLoan(bank, prod.id, Date.now() % 10000);
          if (!tRes.ok) { setNotice(tRes.reason, 'err'); render(); return; }
          const clk = st.clock || { day: 1, month: 1, timeOfDay: 480 };
          const inc = addEntry(st.ledger, createIncomeEntry(clk.day, clk.month, prod.amount, `Cairkan ${prod.label}`, clk.timeOfDay));
          if (!inc.error) {
            store.setState({ ledger: inc.ledger, bank: tRes.bank });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(inc.ledger) });
            audioManager.playSfx(prod.healthy ? 'success' : 'ui_click');
            setNotice(prod.healthy
              ? `${prod.label} cair ${rp(prod.amount)}! Cicilan ${rp(tRes.loan.monthlyPayment)}/bln tanpa bunga.`
              : `⚠️ Simulasi aktif: terima ${rp(prod.amount)}, tapi total bayar ${rp(tRes.loan.totalDue)} (+${rp(tRes.totalInterest)} bunga!).`, prod.healthy ? 'ok' : 'err');
          }
          render();
        });
        item.appendChild(lb);
        loanCard.appendChild(item);
      }
      for (const l of bank.loans) {
        const row = el('div', 'acad-row');
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.appendChild(el('span', 'acad-hint', `${l.label}: Sisa ${rp(l.remaining)} (${rp(l.monthlyPayment)}/bln)`));
        const payAmt = Math.min(l.remaining, l.monthlyPayment);
        const pb = el('button', 'acad-btn sm ok', `Bayar (${rp(payAmt)})`);
        pb.type = 'button';
        pb.addEventListener('click', () => {
          const nl = payExpense(payAmt, 'lainLain', `Cicilan ${l.label}`);
          if (!nl) { render(); return; }
          const rRes = repayLoan(bank, l.id, payAmt);
          store.setState({ ledger: nl, bank: rRes.bank });
          emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nl) });
          audioManager.playSfx('success');
          setNotice(rRes.cleared ? `🎉 ${l.label} LUNAS! Skor kredit meningkat.` : `Cicilan ${rp(payAmt)} terbayar. Sisa ${rp(l.remaining - payAmt)}.`, 'ok');
          render();
        });
        row.appendChild(pb);
        loanCard.appendChild(row);
      }
      body.appendChild(loanCard);

      // Shortcut to Investasi app in smartphone
      const invBtn = el('button', 'acad-btn secondary', '📈 Buka Portofolio Investasi & Reksa Dana di HP');
      invBtn.type = 'button';
      invBtn.addEventListener('click', () => {
        closeServiceModal();
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'investasi' } }));
      });
      body.appendChild(invBtn);
    }

    const footer = el('div', 'acad-footer');
    const doneBtn = el('button', 'acad-btn secondary', 'Tutup');
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', closeServiceModal);
    footer.appendChild(doneBtn);
    card.appendChild(footer);
  };

  render();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeServiceModal();
  });
  activeEscHandler = (e) => {
    if (e.key === 'Escape') closeServiceModal();
  };
  window.addEventListener('keydown', activeEscHandler);
  host.appendChild(backdrop);
  activeBackdrop = backdrop;
  return backdrop;
}

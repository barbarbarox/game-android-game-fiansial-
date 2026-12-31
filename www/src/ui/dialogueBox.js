/**
 * dialogueBox.js — Anime Portrait Dialogue System with Affinity & Item Gifting (Life Journey v7).
 *
 * Features:
 *  - High-resolution Anime Portraits (384x512, smooth non-pixelated rendering).
 *  - Live NPC Affinity Stage badge ("♥ Tahap 3 · Kenalan · 30/100") in header.
 *  - "🎁 Beri Item" gift button right inside dialogue: pick any item from hotbar/backpack
 *    to gift to the NPC (+30 XP favorite, +15 XP normal, custom warm reaction!).
 *  - "💬 Ngobrol Santai" varied conversation pool + time-of-day greetings so NPCs feel alive!
 *  - Daily talk affinity (+10 XP) + Komunikasi (+2) reward (1x/NPC/day).
 *  - Anti-XSS: textContent only on dynamic data; fixed "Ayah" and "Ibu".
 */

import { getCash, addEntry, createExpenseEntry, createAllowanceEntry, createSalaryEntry } from '../domain/ledger.js';
import { saveGame } from '../state/persistence.js';
import { refuelPercent, refuelAmount } from '../domain/vehicle.js';
import { addItem } from '../domain/inventory.js';
import { ITEMS_MAP } from '../domain/itemsCatalog.js';
import {
  NPC_REGISTRY, resolveCanonicalNpcId, getNpcAffinity, getAffinityStageInfo,
  addAffinityPoints, listGiftableItems, giveItemToNPC, XP_PER_STAGE
} from '../domain/affinity.js';
import { applyStatGain, ACTIVITY_STAT_GAINS } from '../domain/characterStats.js';
import { getTimeOfDay, getDayOfWeek, getAbsoluteDayKey } from '../domain/clock.js';
import { canPerformActivity } from '../domain/energy.js';
import { showTimeSkip } from './timeSkip.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { audioManager } from '../game/audioManager.js';
import { createSvgIcon } from './icons.js';

let dialogueContainer = null;
let currentDialogue = null;
let currentNpcId = null;
let currentNode = null;
let activeSpeaker = 'npc';
let isTyping = false;
let typeInterval = null;
let currentChoices = [];
let selectedChoiceIndex = 0;
let onDialogueClose = null;
let variedChatCursor = 0;
let basePlayerPortraitSrc = '';
let baseNpcPortraitSrc = '';
let currentPlayerExpression = 'neutral';
let currentNpcExpression = 'neutral';
let dialogueTalkCounter = 0;

function getDialogueContext(state = {}) {
  const clock = state.clock || {};
  const mapId = state.currentMap || window.__LJ__?.getMapManager?.()?.currentMapId || 'home';
  const phase = getTimeOfDay(clock);
  const day = clock.day || 1;
  const month = clock.month || 1;
  const dayOfWeek = getDayOfWeek(clock);
  const isWeekend = dayOfWeek === 6 || dayOfWeek === 7;
  const absDayKey = getAbsoluteDayKey(clock);
  const lifeStage = state.lifeStage?.stage || 'sma';
  const allowanceClaimedThisMonth = Boolean(
    state.ledger?.entries?.some(e => (e.kind === 'allowance' || e.type === 'allowance') && (e.month || 1) === month)
  );
  const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue?.npcId || '');
  const aff = cid ? getNpcAffinity(state.affinity, cid) : { stage: 3, xp: 0 };
  const lastBekalAbsDay = state.flags?.lastBekalAbsDay ?? -999;
  const canClaimWeeklyBekal = lifeStage === 'post_sma' && (absDayKey - lastBekalAbsDay >= 7);
  const lastFreeCoachAbsDay = state.flags?.lastFreeCoachAbsDay ?? -999;
  const canFreeCoachSession = Boolean(state.flags?.tegar_heart5_done) && (absDayKey - lastFreeCoachAbsDay >= 7);
  const canWeekendHelp = isWeekend && (state.flags?.lastWeekendHelpAbsDay !== absDayKey);

  return {
    mapId,
    phase,
    day,
    month,
    dayOfWeek,
    isWeekend,
    absDayKey,
    allowanceClaimedThisMonth,
    allowanceDue: !allowanceClaimedThisMonth && lifeStage !== 'post_sma',
    lifeStage,
    pathway: state.lifeStage?.pathway || null,
    hasJob: Boolean(state.career?.jobId || state.career?.partTimeJobId),
    housingId: state.housing?.currentHousingId || state.housing?.currentId || 'rumah_ortu',
    rentOverdue: Boolean(state.housing?.rentOverdue),
    tuitionOverdue: Boolean(state.career?.tuitionOverdue),
    affinityStage: aff.stage || 3,
    canClaimWeeklyBekal,
    canFreeCoachSession,
    canWeekendHelp
  };
}

function matchesConditionRule(rule, ctx, state) {
  if (!rule || typeof rule !== 'object') return true;
  if (Array.isArray(rule.maps) && !rule.maps.includes(ctx.mapId)) return false;
  if (Array.isArray(rule.excludeMaps) && rule.excludeMaps.includes(ctx.mapId)) return false;
  if (Array.isArray(rule.times) && !rule.times.includes(ctx.phase)) return false;
  if (Array.isArray(rule.excludeTimes) && rule.excludeTimes.includes(ctx.phase)) return false;
  if (rule.lifeStage && rule.lifeStage !== ctx.lifeStage) return false;
  if (Array.isArray(rule.lifeStages) && !rule.lifeStages.includes(ctx.lifeStage)) return false;
  if (rule.pathway && rule.pathway !== ctx.pathway) return false;
  if (rule.hasJob === true && !ctx.hasJob) return false;
  if (rule.hasJob === false && ctx.hasJob) return false;
  if (rule.housing) {
    if (Array.isArray(rule.housing)) {
      if (!rule.housing.includes(ctx.housingId)) return false;
    } else if (rule.housing !== ctx.housingId) {
      return false;
    }
  }
  if (rule.rentOverdue === true && !ctx.rentOverdue) return false;
  if (rule.rentOverdue === false && ctx.rentOverdue) return false;
  if (rule.tuitionOverdue === true && !ctx.tuitionOverdue) return false;
  if (rule.canClaimWeeklyBekal === true && !ctx.canClaimWeeklyBekal) return false;
  if (rule.canFreeCoachSession === true && !ctx.canFreeCoachSession) return false;
  if (rule.canWeekendHelp === true && !ctx.canWeekendHelp) return false;
  if (typeof rule.minAffinityStage === 'number' && ctx.affinityStage < rule.minAffinityStage) return false;
  if (typeof rule.maxAffinityStage === 'number' && ctx.affinityStage > rule.maxAffinityStage) return false;
  if (rule.allowanceDue === true && !ctx.allowanceDue) return false;
  if (rule.allowanceDue === false && ctx.allowanceDue) return false;
  if (rule.weekend === true && !ctx.isWeekend) return false;
  if (rule.weekend === false && ctx.isWeekend) return false;
  if (rule.flag && !state.flags?.[rule.flag]) return false;
  if (rule.flagNot && state.flags?.[rule.flagNot]) return false;
  if (rule.flagEquals && state.flags?.[rule.flagEquals.key] !== rule.flagEquals.value) return false;
  return true;
}

function resolveStartNodeId(dialogue, state, overrideNodeId = null) {
  if (overrideNodeId && dialogue.nodes?.[overrideNodeId]) {
    return overrideNodeId;
  }
  const ctx = getDialogueContext(state);
  if (Array.isArray(dialogue.contextNodes)) {
    for (const entry of dialogue.contextNodes) {
      if (entry && entry.nodeId && dialogue.nodes?.[entry.nodeId] && matchesConditionRule(entry, ctx, state)) {
        return entry.nodeId;
      }
    }
  }
  return 'start';
}

const VALID_EXPRESSIONS = new Set(['neutral', 'happy', 'proud', 'surprised', 'thinking']);

function resolveExpressionSrc(baseSrc, expression = 'neutral') {
  if (!baseSrc) return '';
  const expr = VALID_EXPRESSIONS.has(expression) ? expression : 'neutral';
  const m = String(baseSrc).match(/portrait_([a-z0-9_]+)\.(png|webp)$/i);
  if (!m) return baseSrc;
  const ext = m[2].toLowerCase();
  return `assets/portraits/expressions/${m[1]}_${expr}.${ext}`;
}

function setPortraitExpression(side, expression = 'neutral') {
  const expr = VALID_EXPRESSIONS.has(expression) ? expression : 'neutral';
  const isPlayer = side === 'player';
  const baseSrc = isPlayer ? basePlayerPortraitSrc : baseNpcPortraitSrc;
  if (!baseSrc) return;

  const img = document.querySelector(isPlayer ? '#dlg-player-portrait .portrait-img' : '#dlg-npc-portrait .portrait-img');
  if (!img) return;

  const prev = isPlayer ? currentPlayerExpression : currentNpcExpression;
  if (isPlayer) currentPlayerExpression = expr;
  else currentNpcExpression = expr;

  const targetSrc = resolveExpressionSrc(baseSrc, expr);
  if (img.getAttribute('src') !== targetSrc) {
    img.onerror = () => {
      img.onerror = null;
      img.src = baseSrc;
    };
    img.src = targetSrc;
  }

  if (prev !== expr) {
    img.classList.remove('expr-pop');
    void img.offsetWidth;
    img.classList.add('expr-pop');
  }
}

function ensureDialogueDOM() {
  if (dialogueContainer) return dialogueContainer;

  dialogueContainer = document.createElement('div');
  dialogueContainer.id = 'dialogue-overlay';
  dialogueContainer.className = 'dialogue-overlay hidden';
  dialogueContainer.setAttribute('role', 'dialog');
  dialogueContainer.setAttribute('aria-modal', 'true');

  dialogueContainer.innerHTML = `
    <div class="dialogue-backdrop"></div>
    <div class="dialogue-stage">
      <div class="dialogue-portrait-wrap portrait-left" id="dlg-player-portrait">
        <div class="portrait-box anime-portrait-box">
          <div class="portrait-img-placeholder">PEMAIN</div>
          <img class="portrait-img anime-portrait-img hidden" src="" alt="Player Portrait" />
        </div>
      </div>
      <div class="dialogue-portrait-wrap portrait-right" id="dlg-npc-portrait">
        <div class="portrait-box anime-portrait-box">
          <div class="portrait-img-placeholder" id="dlg-npc-placeholder">NPC</div>
          <img class="portrait-img anime-portrait-img hidden" src="" alt="NPC Portrait" />
        </div>
      </div>
    </div>
    <div class="dialogue-box-container">
      <div class="dialogue-gift-drawer hidden" id="dlg-gift-drawer"></div>
      <div class="dialogue-choices-menu hidden" id="dlg-choices-menu"></div>
      <div class="dialogue-box" id="dlg-box">
        <div class="dialogue-top-strip">
          <div class="dialogue-nameplate" id="dlg-nameplate">NPC</div>
          <div class="dialogue-affinity-pill hidden" id="dlg-affinity-pill">Tahap 3 · Kenalan</div>
          <div class="dialogue-quick-actions" id="dlg-quick-actions">
            <button type="button" class="dlg-quick-btn" id="dlg-btn-chat" title="Ngobrol variasi topik">Ngobrol</button>
            <button type="button" class="dlg-quick-btn gift" id="dlg-btn-gift" title="Beri item dari tas untuk tingkatkan keakraban">Beri Item</button>
            <button type="button" class="dlg-quick-btn close" id="dlg-btn-close" title="Tutup dialog">✕</button>
          </div>
        </div>
        <div class="dialogue-content">
          <p class="dialogue-text" id="dlg-text"></p>
          <span class="dialogue-prompt-hint" id="dlg-prompt-hint">▼ [Spasi / Enter]</span>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(dialogueContainer);

  // Enhance quick action buttons with crisp vector SVG icons (zero pure emojis)
  const chatBtnEl = document.getElementById('dlg-btn-chat');
  const giftBtnEl = document.getElementById('dlg-btn-gift');
  if (chatBtnEl) {
    chatBtnEl.replaceChildren(createSvgIcon('chat', 13), Object.assign(document.createElement('span'), { textContent: 'Ngobrol' }));
  }
  if (giftBtnEl) {
    giftBtnEl.replaceChildren(createSvgIcon('gift', 13), Object.assign(document.createElement('span'), { textContent: 'Beri Item' }));
  }

  window.addEventListener('keydown', handleDialogueKeydown);
  const dlgBox = document.getElementById('dlg-box');
  dlgBox.addEventListener('click', (e) => {
    if (e.target.closest('.dialogue-quick-actions')) return;
    handleDialogueAdvance();
  });

  document.getElementById('dlg-btn-gift').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleGiftDrawer();
  });

  document.getElementById('dlg-btn-chat').addEventListener('click', (e) => {
    e.stopPropagation();
    triggerVariedChat();
  });

  document.getElementById('dlg-btn-close').addEventListener('click', (e) => {
    e.stopPropagation();
    closeDialogue();
  });

  return dialogueContainer;
}

function getStore() {
  return window.__LJ__?.getStore?.() || window.__GAME__?.registry?.get('store') || null;
}

function updateAffinityBadge() {
  const pill = document.getElementById('dlg-affinity-pill');
  if (!pill) return;
  const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue?.npcId || '');
  const meta = NPC_REGISTRY[cid];
  if (!meta) {
    pill.classList.add('hidden');
    return;
  }
  const st = getStore()?.getState?.() || {};
  const aff = getNpcAffinity(st.affinity, cid);
  const stageInfo = getAffinityStageInfo(aff.stage);
  pill.replaceChildren(
    createSvgIcon('contacts', 12),
    Object.assign(document.createElement('span'), { textContent: `Tahap ${aff.stage} · ${stageInfo.label} (${aff.xp}/${XP_PER_STAGE})` })
  );
  pill.style.borderColor = stageInfo.color;
  pill.classList.remove('hidden');
}

function triggerVariedChat() {
  const drawer = document.getElementById('dlg-gift-drawer');
  if (drawer) drawer.classList.add('hidden');

  const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue?.npcId || '');
  const store = getStore();
  const state = store?.getState?.() || {};
  const phase = getTimeOfDay(state.clock || {});

  const pool = [];
  if (currentDialogue?.timeGreetings?.[phase]) {
    const tg = currentDialogue.timeGreetings[phase];
    pool.push(typeof tg === 'string' ? { text: tg, expression: 'happy', playerExpression: 'happy' } : tg);
  }
  if (Array.isArray(currentDialogue?.variedChats)) {
    currentDialogue.variedChats.forEach((item, idx) => {
      if (typeof item === 'string') {
        const cycleExpr = ['happy', 'thinking', 'surprised', 'proud'][idx % 4];
        pool.push({ text: item, expression: cycleExpr, playerExpression: 'neutral' });
      } else if (item && item.text) {
        pool.push(item);
      }
    });
  }
  if (pool.length === 0) {
    pool.push(
      { text: 'Enak juga ya ngobrol sebentar kayak gini, {player}.', expression: 'happy', playerExpression: 'happy' },
      { text: 'Hari ini lumayan ramai juga di kampung. Kamu habis dari mana tadi?', expression: 'thinking', playerExpression: 'neutral' },
      { text: 'Kalau lagi penat, jangan dipaksa terus. Istirahat sebentar juga penting.', expression: 'proud', playerExpression: 'happy' }
    );
  }

  const picked = pool[variedChatCursor % pool.length];
  variedChatCursor++;

  // Award daily casual chat affinity (+7 XP) + Komunikasi (+1) once per NPC per day (distinct from greet!)
  let bonusSuffix = '';
  if (store && cid && NPC_REGISTRY[cid]) {
    const cur = store.getState();
    const affRes = addAffinityPoints(cur.affinity, cid, 7, cur.clock, 'chat');
    if (!affRes.capped && affRes.gained > 0) {
      const statRes = applyStatGain(cur.stats, { komunikasi: 1 }, null, 0);
      store.setState({ affinity: affRes.affinity, stats: statRes.stats });
      emit(DOMAIN_EVENTS.AFFINITY_CHANGED, { npcId: cid, ...affRes });
      emit(DOMAIN_EVENTS.STATS_CHANGED, statRes.stats);
      bonusSuffix = affRes.stageUp
        ? `  [Keakraban NAIK ke Tahap ${affRes.newStage}! · +1 Komunikasi]`
        : `  [+7 Keakraban · +1 Komunikasi]`;
      updateAffinityBadge();
    }
  }

  setPortraitExpression('npc', picked.expression || 'happy');
  setPortraitExpression('player', picked.playerExpression || 'happy');
  typeDirectLine(currentDialogue?.npcName || NPC_REGISTRY[cid]?.name || 'NPC', `${picked.text}${bonusSuffix}`);
}

function toggleGiftDrawer() {
  const drawer = document.getElementById('dlg-gift-drawer');
  if (!drawer) return;

  if (!drawer.classList.contains('hidden')) {
    drawer.classList.add('hidden');
    return;
  }

  const store = getStore();
  const state = store?.getState?.() || {};
  const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue?.npcId || '');
  const meta = NPC_REGISTRY[cid];

  drawer.replaceChildren();

  const header = document.createElement('div');
  header.className = 'dlg-gift-header';
  const title = document.createElement('span');
  title.textContent = `🎁 Pilih Item untuk Diberikan ke ${meta?.name || 'Karakter'}`;
  const closeX = document.createElement('button');
  closeX.type = 'button';
  closeX.className = 'dlg-gift-close';
  closeX.textContent = '✕';
  closeX.addEventListener('click', (e) => {
    e.stopPropagation();
    drawer.classList.add('hidden');
  });
  header.appendChild(title);
  header.appendChild(closeX);
  drawer.appendChild(header);

  const items = listGiftableItems(state.inventory, ITEMS_MAP);
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'dlg-gift-empty';
    empty.textContent = 'Tasmu sedang kosong. Beli makanan/minuman di Mini Mart atau Kantin dulu untuk dijadikan hadiah!';
    drawer.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'dlg-gift-list';
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dlg-gift-item-btn';

      const icon = document.createElement('img');
      icon.className = 'dlg-gift-icon';
      icon.src = `assets/items/${item.iconAsset}.png`;
      icon.alt = item.label;

      const lbl = document.createElement('span');
      lbl.className = 'dlg-gift-label';
      lbl.textContent = `${item.label} (×${item.count})`;

      btn.appendChild(icon);
      btn.appendChild(lbl);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!store || !cid) return;
        const cur = store.getState();
        const res = giveItemToNPC(cur.affinity, cur.inventory, cid, item.itemId, cur.clock, ITEMS_MAP);
        drawer.classList.add('hidden');
        if (!res.ok) {
          setPortraitExpression('npc', 'thinking');
          setPortraitExpression('player', 'surprised');
          typeDirectLine(meta?.name || 'NPC', res.reason);
          return;
        }
        store.setState({ affinity: res.affinity, inventory: res.inventory });
        audioManager.playSfx('affinity_up');
        updateAffinityBadge();
        // v7.5 Live emotional reaction! Favorite gift -> proud (^ ^ blushing!), normal -> happy!
        setPortraitExpression('npc', res.isFavorite || res.stageUp ? 'proud' : 'happy');
        setPortraitExpression('player', 'happy');
        const tag = res.isFavorite ? `★ FAVORIT! +${res.xpGained} ♥` : `+${res.xpGained} ♥`;
        const stageMsg = res.stageUp ? ` · NAIK KE TAHAP ${res.newStage}!` : '';
        typeDirectLine(meta?.name || 'NPC', `${res.reaction}  [${tag}${stageMsg}]`);
      });

      list.appendChild(btn);
    });
    drawer.appendChild(list);
  }

  drawer.classList.remove('hidden');
}

function setActiveSpeakerVisual(side = 'npc') {
  const playerWrap = document.getElementById('dlg-player-portrait');
  const npcWrap = document.getElementById('dlg-npc-portrait');
  if (!playerWrap || !npcWrap) return;
  if (side === 'player') {
    playerWrap.classList.add('speaker-active');
    playerWrap.classList.remove('speaker-inactive');
    npcWrap.classList.add('speaker-inactive');
    npcWrap.classList.remove('speaker-active');
  } else {
    npcWrap.classList.add('speaker-active');
    npcWrap.classList.remove('speaker-inactive');
    playerWrap.classList.add('speaker-inactive');
    playerWrap.classList.remove('speaker-active');
  }
}

function typeDirectLine(speakerName, rawText, speakerSide = 'npc') {
  const textEl = document.getElementById('dlg-text');
  const nameplate = document.getElementById('dlg-nameplate');
  const promptHint = document.getElementById('dlg-prompt-hint');
  if (!textEl || !nameplate) return;

  activeSpeaker = speakerSide;
  nameplate.textContent = speakerName;
  nameplate.className = speakerSide === 'player' ? 'dialogue-nameplate side-player' : 'dialogue-nameplate side-npc';
  setActiveSpeakerVisual(speakerSide);

  const fullText = substituteTokens(rawText);
  if (currentNode) currentNode._fullText = fullText;
  textEl.textContent = '';
  if (promptHint) promptHint.classList.add('hidden');
  isTyping = true;

  let idx = 0;
  clearInterval(typeInterval);
  typeInterval = setInterval(() => {
    if (idx < fullText.length) {
      textEl.textContent += fullText[idx];
      idx++;
    } else {
      clearInterval(typeInterval);
      isTyping = false;
      onTypingFinished();
    }
  }, 18);
}

function handleDialogueKeydown(e) {
  if (!currentDialogue || dialogueContainer.classList.contains('hidden')) return;

  if (e.key === 'Escape') {
    const drawer = document.getElementById('dlg-gift-drawer');
    if (drawer && !drawer.classList.contains('hidden')) {
      drawer.classList.add('hidden');
      return;
    }
    closeDialogue();
    return;
  }

  if (currentChoices.length > 0) {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      changeChoiceSelection(-1);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      changeChoiceSelection(1);
    } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      confirmSelectedChoice();
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      const idx = parseInt(e.key, 10) - 1;
      if (idx < currentChoices.length) {
        selectedChoiceIndex = idx;
        updateChoiceHighlight();
        confirmSelectedChoice();
      }
    }
  } else {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      handleDialogueAdvance();
    }
  }
}

function handleDialogueAdvance() {
  if (isTyping) {
    clearInterval(typeInterval);
    isTyping = false;
    const textEl = document.getElementById('dlg-text');
    textEl.textContent = currentNode?._fullText || '';
    onTypingFinished();
    return;
  }

  if (currentChoices.length > 0) return;

  if (currentNode && currentNode.next && currentDialogue.nodes[currentNode.next]) {
    displayNode(currentNode.next);
  } else {
    closeDialogue();
  }
}

function substituteTokens(text) {
  const store = getStore();
  const state = store?.getState?.() || {};
  const char = state.character || {};
  const month = state.clock?.month || 1;
  const day = state.clock?.day || 1;
  return String(text || '')
    .replace(/{player}/g, char.name || state.playerName || 'Pemain')
    .replace(/{ibu}/g, 'Ibu')
    .replace(/{ayah}/g, 'Ayah')
    .replace(/{month}/g, String(month))
    .replace(/{day}/g, String(day));
}

function displayNode(nodeId) {
  const node = currentDialogue.nodes[nodeId];
  if (!node) {
    closeDialogue();
    return;
  }

  currentNode = node;
  activeSpeaker = node.speaker || 'npc';

  const textEl = document.getElementById('dlg-text');
  const nameplate = document.getElementById('dlg-nameplate');
  const choicesMenu = document.getElementById('dlg-choices-menu');
  const promptHint = document.getElementById('dlg-prompt-hint');
  const drawer = document.getElementById('dlg-gift-drawer');
  if (drawer) drawer.classList.add('hidden');

  choicesMenu.classList.add('hidden');
  choicesMenu.replaceChildren();
  currentChoices = [];

  if (node.effects) {
    executeEffects(node.effects);
  }

  const store = getStore();
  const state = store?.getState?.() || {};
  const playerName = state.character?.name || state.playerName || 'Pemain';
  const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue.npcId || '');
  const npcName = NPC_REGISTRY[cid]?.name || currentDialogue.npcName || 'NPC';

  if (activeSpeaker === 'player') {
    nameplate.textContent = node.speakerName || playerName;
    nameplate.className = 'dialogue-nameplate side-player';
    setActiveSpeakerVisual('player');
  } else {
    nameplate.textContent = node.speakerName || npcName;
    nameplate.className = 'dialogue-nameplate side-npc';
    setActiveSpeakerVisual('npc');
  }

  // v7.5 Update facial expressions per dialogue node!
  const npcExpr = node.expression || (nodeId === 'start' ? 'happy' : 'neutral');
  const playerExpr = node.playerExpression || (activeSpeaker === 'player' ? 'happy' : 'neutral');
  setPortraitExpression('npc', npcExpr);
  setPortraitExpression('player', playerExpr);

  // Dynamic text variation + time greeting prefix on entry nodes!
  const ctx = getDialogueContext(state);
  let rawText = node.text || '';
  if (Array.isArray(node.textVariants) && node.textVariants.length > 0) {
    const vIdx = (ctx.day + dialogueTalkCounter + nodeId.length) % node.textVariants.length;
    rawText = node.textVariants[vIdx] || rawText;
  }
  const shouldPrependGreeting = (nodeId === 'start' || node.prependTimeGreeting === true) && !node.skipTimeGreeting;
  if (shouldPrependGreeting && currentDialogue.timeGreetings) {
    const tg = currentDialogue.timeGreetings[ctx.phase];
    const tgText = typeof tg === 'string' ? tg : tg?.text;
    if (tgText && !rawText.startsWith(tgText)) {
      rawText = `${tgText} ${rawText}`;
    }
  }

  const fullText = substituteTokens(rawText);
  currentNode._fullText = fullText;
  textEl.textContent = '';
  promptHint.classList.add('hidden');
  isTyping = true;

  let charIndex = 0;
  clearInterval(typeInterval);
  typeInterval = setInterval(() => {
    if (charIndex < fullText.length) {
      textEl.textContent += fullText[charIndex];
      charIndex++;
    } else {
      clearInterval(typeInterval);
      isTyping = false;
      onTypingFinished();
    }
  }, 20);
}

function onTypingFinished() {
  const promptHint = document.getElementById('dlg-prompt-hint');

  // Keep active speaker highlight strictly synced with the nameplate & text on screen!
  // (Fixes the bug where NPC portrait dimmed while NPC's name & question remained in the box.)
  setActiveSpeakerVisual(activeSpeaker === 'player' ? 'player' : 'npc');

  if (currentNode?.choices && currentNode.choices.length > 0) {
    renderChoices(currentNode.choices);
    promptHint.classList.add('hidden');
  } else {
    promptHint.classList.remove('hidden');
  }
}

function renderChoices(choices) {
  const choicesMenu = document.getElementById('dlg-choices-menu');
  choicesMenu.replaceChildren();
  currentChoices = [];
  selectedChoiceIndex = 0;

  const store = getStore();
  const state = store?.getState?.() || {};
  const cash = state.ledger ? getCash(state.ledger) : 0;
  const ctx = getDialogueContext(state);

  // Filter choices by contextual visibility (location, time of day, monthly allowance availability!)
  const visibleChoices = choices.filter(ch => matchesConditionRule(ch.showIf, ctx, state));

  visibleChoices.forEach((choice, idx) => {
    let disabled = false;
    let reason = '';

    if (Array.isArray(choice.effects) && choice.effects.some(e => e?.type === 'refuel') && (state.gasoline ?? 100) >= 100) {
      disabled = true;
      reason = '(Tangki bensin sudah penuh 100%)';
    } else if (Array.isArray(choice.effects) && choice.effects.some(e => e?.type === 'weekend_side_hustle') && !canPerformActivity(state.energy, 'kerja_sambilan', 90).canPerform) {
      disabled = true;
      reason = '(Energi habis — makan atau istirahat dulu)';
    } else if (choice.requires?.minCash && cash < choice.requires.minCash) {
      disabled = true;
      reason = choice.disabledReason || `(Kurang Rp${(choice.requires.minCash - cash).toLocaleString('id-ID')})`;
    } else if (choice.requires?.allowanceDue && !ctx.allowanceDue) {
      disabled = true;
      reason = choice.disabledReason || '(Uang saku bulan ini sudah diambil)';
    } else if (choice.requires?.flagNot && state.flags?.[choice.requires.flagNot]) {
      disabled = true;
      reason = choice.disabledReason || '(Sudah dilakukan)';
    } else if (choice.requires?.flag && !state.flags?.[choice.requires.flag]) {
      disabled = true;
      reason = choice.disabledReason || '(Belum tersedia)';
    }

    const btn = document.createElement('button');
    btn.className = `dialogue-choice-btn ${disabled ? 'disabled' : ''}`;
    btn.setAttribute('type', 'button');
    btn.setAttribute('tabindex', disabled ? '-1' : '0');

    const numBadge = document.createElement('span');
    numBadge.className = 'choice-number';
    numBadge.textContent = `${idx + 1}.`;

    const labelSpan = document.createElement('span');
    labelSpan.className = 'choice-label';
    labelSpan.textContent = substituteTokens(choice.text);

    btn.appendChild(numBadge);
    btn.appendChild(labelSpan);

    if (choice.badge && !disabled) {
      const badgeSpan = document.createElement('span');
      badgeSpan.className = 'choice-cost-badge';
      badgeSpan.style.cssText = 'margin-left:auto;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#F3E2BF;color:#6E4417;border:1px solid #CFA86A;white-space:nowrap;';
      badgeSpan.textContent = choice.badge;
      btn.appendChild(badgeSpan);
    }

    if (disabled && reason) {
      const reasonSpan = document.createElement('span');
      reasonSpan.className = 'choice-disabled-reason';
      reasonSpan.textContent = reason;
      btn.appendChild(reasonSpan);
    }

    if (!disabled) {
      btn.addEventListener('click', () => {
        selectedChoiceIndex = idx;
        confirmSelectedChoice();
      });
      btn.addEventListener('mouseenter', () => {
        selectedChoiceIndex = idx;
        updateChoiceHighlight();
      });
    }

    choicesMenu.appendChild(btn);
    currentChoices.push({ choice, element: btn, disabled });
  });

  const firstEnabled = currentChoices.findIndex(c => !c.disabled);
  selectedChoiceIndex = firstEnabled >= 0 ? firstEnabled : 0;
  updateChoiceHighlight();

  choicesMenu.classList.remove('hidden');
}

function updateChoiceHighlight() {
  currentChoices.forEach((c, idx) => {
    c.element.classList.toggle('selected', idx === selectedChoiceIndex && !c.disabled);
  });
}

function changeChoiceSelection(dir) {
  if (currentChoices.length === 0) return;
  let next = selectedChoiceIndex + dir;
  if (next < 0) next = currentChoices.length - 1;
  if (next >= currentChoices.length) next = 0;
  if (currentChoices[next].disabled) {
    next = (next + dir + currentChoices.length) % currentChoices.length;
  }
  selectedChoiceIndex = next;
  updateChoiceHighlight();
}

function executeEffects(effects = []) {
  if (!Array.isArray(effects)) return;

  const store = getStore();
  if (!store) return;
  let state = store.getState();
  const hasExplicitRefuel = effects.some(e => e && e.type === 'refuel');
  const isPaidOrActivityChoice = effects.some(e => e && (e.type === 'ledger_expense' || e.type === 'start_activity'));
  const absDayKey = getAbsoluteDayKey(state.clock || {});

  // Energy & daily tester guard BEFORE charging expenses on activity choices!
  const actEff = effects.find(e => e && e.type === 'start_activity');
  if (actEff?.activityId) {
    const actId = actEff.activityId;
    const minutes = actId === 'pelajaran_sekolah' ? 120 : (actId === 'main_game' || actId?.startsWith('gym_') ? 60 : 30);
    const eCheck = canPerformActivity(state.energy, actId, minutes);
    if (!eCheck.canPerform) {
      window.__LJ__?.scene?.showPromptFeedback?.(eCheck.reason || 'Energi terlalu rendah untuk aktivitas ini.', 3400);
      return;
    }
    if (actId === 'tester_skincare' && state.flags?.lastTesterAbsDay === absDayKey) {
      window.__LJ__?.scene?.showPromptFeedback?.('Kamu sudah coba tester skincare hari ini. Besok boleh coba lagi!', 3200);
      return;
    }
  }

  for (const eff of effects) {
    if (!eff || typeof eff !== 'object') continue;

    switch (eff.type) {
      case 'ledger_expense': {
        if (state.ledger) {
          const clock = state.clock || {};
          const entry = createExpenseEntry(
            clock.day || 1,
            clock.month || 1,
            eff.categoryId || 'lainLain',
            eff.amount || 0,
            eff.description || 'Pengeluaran',
            clock.timeOfDay || 360
          );
          const res = addEntry(state.ledger, entry);
          if (!res.error) {
            state = { ...state, ledger: res.ledger };
            store.setState({ ledger: res.ledger });
            emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(res.ledger) });
            window.__LJ__?.scene?._checkBudgetOverrunAlert?.(eff.categoryId || 'lainLain');
          }
        }
        break;
      }

      case 'grant_allowance': {
        if (state.ledger && state.lifeStage?.stage !== 'post_sma') {
          const clock = state.clock || {};
          const currentMonth = clock.month || 1;
          const alreadyGranted = state.ledger.entries?.some(e => (e.kind === 'allowance' || e.type === 'allowance') && e.month === currentMonth);
          if (!alreadyGranted) {
            const reduced = Boolean(state.flags?.family_crisis_reduced_allowance);
            const amt = reduced ? 850000 : 1000000;
            const entry = createAllowanceEntry(clock.day || 1, currentMonth, clock.timeOfDay || 360, amt);
            const res = addEntry(state.ledger, entry);
            if (!res.error) {
              const updatedMissions = (state.missions || []).map(m =>
                m.id === 'M1' ? { ...m, completed: true } : m
              );
              const nextFlags = reduced
                ? { ...(state.flags || {}), family_crisis_reduced_allowance: false }
                : state.flags;
              state = { ...state, ledger: res.ledger, missions: updatedMissions, flags: nextFlags };
              store.setState({ ledger: res.ledger, missions: updatedMissions, flags: nextFlags });
              emit(DOMAIN_EVENTS.ALLOWANCE_GRANTED, { amount: amt });
              emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(res.ledger) });
              if (reduced) {
                window.__LJ__?.scene?.showPromptFeedback?.('Uang saku bulan ini Rp850.000 — keluarga masih memulihkan tabungan perbaikan rumah.', 4500);
              }
            }
          }
        }
        break;
      }

      case 'claim_free_coach_session': {
        const nextFlags = { ...(state.flags || {}), lastFreeCoachAbsDay: absDayKey };
        state = { ...state, flags: nextFlags };
        store.setState({ flags: nextFlags });
        break;
      }

      case 'claim_weekly_bekal': {
        const lastBekal = state.flags?.lastBekalAbsDay ?? -999;
        if (state.lifeStage?.stage === 'post_sma' && (absDayKey - lastBekal >= 7)) {
          let inv = state.inventory;
          const r1 = addItem(inv, 'nasi_kuning', 2);
          if (r1.ok) inv = r1.inventory;
          const r2 = addItem(inv, 'pisang', 1);
          if (r2.ok) inv = r2.inventory;
          const nextFlags = { ...(state.flags || {}), lastBekalAbsDay: absDayKey };
          state = { ...state, inventory: inv, flags: nextFlags };
          store.setState({ inventory: inv, flags: nextFlags });
          window.__LJ__?.scene?.showPromptFeedback?.('Ibu membekali 2 Nasi Kuning & 1 Pisang masuk ke tasmu!', 3800);
        }
        break;
      }

      case 'refuel': {
        const pricePerPercent = state.config?.spbu?.pricePerPercent || 500;
        let res;
        if (eff.percent !== undefined) res = refuelPercent(state, eff.percent, pricePerPercent);
        else if (eff.amount !== undefined) res = refuelAmount(state, eff.amount, pricePerPercent);
        else res = refuelPercent(state, 100, pricePerPercent);
        if (res) {
          state = { ...state, gasoline: res.newGasoline };
          store.setState({ gasoline: res.newGasoline });
          emit(DOMAIN_EVENTS.REFUELED, { gasoline: res.newGasoline });
        }
        break;
      }

      case 'inventory_add':
      case 'add_item': {
        const res = addItem(state.inventory, eff.itemId, eff.count || 1);
        if (res.ok) {
          state = { ...state, inventory: res.inventory };
          store.setState({ inventory: res.inventory });
        }
        break;
      }

      case 'open_shop':
      case 'openShop': {
        const shopId = eff.shopId || eff.targetShop;
        if (shopId) {
          closeDialogue();
          document.dispatchEvent(new CustomEvent('lj:openShop', { detail: { shopId, category: eff.category } }));
        }
        break;
      }

      case 'open_masjid_prayer': {
        closeDialogue();
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'masjid' } }));
        break;
      }

      case 'add_affinity': {
        const cid = resolveCanonicalNpcId(eff.npcId || currentNpcId || currentDialogue?.npcId || '');
        if (cid && NPC_REGISTRY[cid]) {
          const source = isPaidOrActivityChoice ? 'activity' : 'choice';
          const res = addAffinityPoints(state.affinity, cid, eff.points ?? 6, state.clock, source);
          if (!res.capped && res.gained !== 0) {
            state = { ...state, affinity: res.affinity };
            store.setState({ affinity: res.affinity });
            emit(DOMAIN_EVENTS.AFFINITY_CHANGED, { npcId: cid, ...res });
            updateAffinityBadge();
          }
        }
        break;
      }

      case 'add_stats': {
        if (eff.gains) {
          const cid = resolveCanonicalNpcId(currentNpcId || currentDialogue?.npcId || 'npc');
          const capMap = { ...(state.flags?.freeChoiceStatDays || {}) };
          if (!isPaidOrActivityChoice && capMap[cid] === absDayKey) {
            break; // Anti-exploit: free dialogue stat gain capped at 1x per NPC per day
          }
          const res = applyStatGain(state.stats, eff.gains, isPaidOrActivityChoice ? state.blessing : null, 0);
          const nextFlags = !isPaidOrActivityChoice
            ? { ...(state.flags || {}), freeChoiceStatDays: { ...capMap, [cid]: absDayKey } }
            : state.flags;
          state = { ...state, stats: res.stats, blessing: res.blessingState, flags: nextFlags };
          store.setState({ stats: res.stats, blessing: res.blessingState, flags: nextFlags });
          emit(DOMAIN_EVENTS.STATS_CHANGED, res.stats);
        }
        break;
      }

      case 'start_activity': {
        const actId = eff.activityId;
        if (actId === 'tester_skincare') {
          const nextFlags = { ...(state.flags || {}), lastTesterAbsDay: absDayKey };
          state = { ...state, flags: nextFlags };
          store.setState({ flags: nextFlags });
        }
        if (actId === 'isi_bensin_motor' && !hasExplicitRefuel) {
          const res = refuelPercent(state, 40, state.config?.spbu?.pricePerPercent || 500);
          state = { ...state, gasoline: res.newGasoline };
          store.setState({ gasoline: res.newGasoline });
          emit(DOMAIN_EVENTS.REFUELED, { gasoline: res.newGasoline });
        }
        const isStudyAct = ['pelajaran_sekolah', 'ikut_pelajaran', 'belajar_mandiri', 'baca_buku', 'baca_perpus', 'baca_perpustakaan', 'kuliah_kelas', 'kuliah_sesi'].includes(actId);
        const minutes = actId === 'pelajaran_sekolah' ? 120 : (actId === 'main_game' || actId?.startsWith('gym_') ? 60 : 30);
        showTimeSkip({
          title: isStudyAct ? 'Sesi Belajar' : `Aktivitas: ${actId}`,
          minutes,
          mode: isStudyAct ? 'study' : 'default',
          displayDurationMs: isStudyAct ? 2800 : 1000,
          onComplete: () => {
            if (window.__LJ__) window.__LJ__.advanceTime(minutes, actId);
            emit(DOMAIN_EVENTS.ACTIVITY_COMPLETED, { activityId: actId });
          }
        });
        break;
      }

      case 'map_transition': {
        const mapMgr = window.__LJ__?.getMapManager?.();
        if (mapMgr && eff.targetMap) {
          mapMgr.transitionTo(eff.targetMap, eff.targetSpawn || 'default');
        }
        break;
      }

      case 'set_flag': {
        if (eff.flagKey) {
          const flags = { ...(state.flags || {}), [eff.flagKey]: eff.value ?? true };
          state = { ...state, flags };
          store.setState({ flags });
        }
        break;
      }

      case 'open_budget': {
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'budget' } }));
        break;
      }

      case 'open_karier': {
        closeDialogue();
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'karier' } }));
        break;
      }

      case 'open_academic_modal': {
        closeDialogue();
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'academics' } }));
        break;
      }

      case 'open_ukm_panel': {
        closeDialogue();
        document.dispatchEvent(new CustomEvent('lj:openPanel', { detail: { panel: 'ukm' } }));
        break;
      }

      case 'weekend_side_hustle': {
        const pay = Math.max(0, Math.round(Number(eff.amount) || 25000));
        const minutes = Math.max(30, Math.round(Number(eff.minutes) || 90));
        if (state.flags?.lastWeekendHelpAbsDay === absDayKey) {
          window.__LJ__?.scene?.showPromptFeedback?.('Kamu sudah ikut kerja bantu akhir pekan hari ini. Istirahat dulu ya!', 3400);
          break;
        }
        const eCheck = canPerformActivity(state.energy, 'kerja_sambilan', minutes);
        if (!eCheck.canPerform) {
          window.__LJ__?.scene?.showPromptFeedback?.(eCheck.reason || 'Energi terlalu rendah untuk kerja bantu akhir pekan.', 3400);
          break;
        }
        const nextFlags = { ...(state.flags || {}), lastWeekendHelpAbsDay: absDayKey };
        state = { ...state, flags: nextFlags };
        store.setState({ flags: nextFlags });

        const targetNpcId = resolveCanonicalNpcId(eff.npcId || currentNpcId || currentDialogue?.npcId || '');
        const statGains = eff.stats || { kerjaTim: 2, finansial: 1 };
        const affPts = Math.max(0, Number(eff.affinityPoints) || 6);
        const desc = eff.description || eff.title || 'Kerja bantu akhir pekan';

        showTimeSkip({
          title: eff.title || 'Kerja Bantu Akhir Pekan',
          minutes,
          costText: `+Rp${pay.toLocaleString('id-ID')}`,
          displayDurationMs: 1400,
          onComplete: () => {
            if (window.__LJ__?.advanceTime) {
              window.__LJ__.advanceTime(minutes, 'kerja_sambilan');
            }
            const fresh = store.getState();
            const clk = fresh.clock || {};
            let nextLedger = fresh.ledger;
            if (nextLedger && pay > 0) {
              const entry = createSalaryEntry(clk.day || 1, clk.month || 1, pay, desc, clk.timeOfDay || 480, true);
              const lRes = addEntry(nextLedger, entry);
              if (!lRes.error) nextLedger = lRes.ledger;
            }
            const statRes = applyStatGain(fresh.stats, statGains, fresh.blessing, 0);
            let nextAff = fresh.affinity;
            if (targetNpcId && NPC_REGISTRY[targetNpcId] && affPts > 0) {
              const aRes = addAffinityPoints(fresh.affinity, targetNpcId, affPts, clk, 'activity');
              if (!aRes.capped) {
                nextAff = aRes.affinity;
                emit(DOMAIN_EVENTS.AFFINITY_CHANGED, { npcId: targetNpcId, ...aRes });
              }
            }
            store.setState({
              ledger: nextLedger,
              stats: statRes.stats,
              blessing: statRes.blessingState,
              affinity: nextAff
            });
            if (nextLedger) emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
            emit(DOMAIN_EVENTS.STATS_CHANGED, statRes.stats);
            emit(DOMAIN_EVENTS.ACTIVITY_COMPLETED, { activityId: 'kerja_bantu_akhir_pekan' });
            updateAffinityBadge();
            saveGame(store.getState());
            const gainTags = Object.entries(statRes.appliedGains || {}).map(([k, v]) => `+${v} ${k}`).join(' · ');
            window.__LJ__?.scene?.showPromptFeedback?.(
              `Kerja bantu selesai! +Rp${pay.toLocaleString('id-ID')}${gainTags ? ' · ' + gainTags : ''}`,
              4200
            );
          }
        });
        break;
      }

      default:
        console.warn(`[Dialogue] Effect tipe tidak dikenal / tidak di-whitelist: ${eff.type}`);
    }
  }
}

function confirmSelectedChoice() {
  const chosen = currentChoices[selectedChoiceIndex];
  if (!chosen || chosen.disabled) return;

  const choice = chosen.choice;
  if (choice.effects) {
    executeEffects(choice.effects);
  }

  if (choice.next && currentDialogue.nodes[choice.next]) {
    displayNode(choice.next);
  } else {
    closeDialogue();
  }
}

export async function startDialogue(dialogueOrId, npcId = null, onClose = null, options = {}) {
  ensureDialogueDOM();

  let dialogue = dialogueOrId;
  if (typeof dialogueOrId === 'string') {
    try {
      const res = await fetch(`data/dialogues/${dialogueOrId}.json`);
      dialogue = await res.json();
    } catch (err) {
      console.error(`[Dialogue] Gagal memuat dialog: ${dialogueOrId}`, err);
      return false;
    }
  }

  if (!dialogue || !dialogue.nodes || !dialogue.nodes.start) {
    console.error('[Dialogue] Format data dialog tidak valid (harus punya nodes.start)');
    return false;
  }

  currentDialogue = dialogue;
  currentNpcId = resolveCanonicalNpcId(npcId || dialogue.npcId || '');
  onDialogueClose = onClose;
  dialogueTalkCounter++;

  // Award small daily greet XP (+3) when starting conversation (distinct from 'chat' Ngobrol button!)
  const store = getStore();
  if (store && currentNpcId && NPC_REGISTRY[currentNpcId]) {
    const cur = store.getState();
    const affRes = addAffinityPoints(cur.affinity, currentNpcId, 3, cur.clock, 'greet');
    if (!affRes.capped && affRes.gained > 0) {
      store.setState({ affinity: affRes.affinity });
      emit(DOMAIN_EVENTS.AFFINITY_CHANGED, { npcId: currentNpcId, ...affRes });
    }
  }

  emit(DOMAIN_EVENTS.DIALOGUE_OPENED, {
    dialogueId: typeof dialogueOrId === 'string' ? dialogueOrId : (dialogue?.id || ''),
    npcId: currentNpcId || ''
  });

  const hotbar = document.getElementById('hud-hotbar');
  if (hotbar) hotbar.style.display = 'none';

  const npcPlaceholder = document.getElementById('dlg-npc-placeholder');
  const meta = NPC_REGISTRY[currentNpcId];
  if (npcPlaceholder) {
    npcPlaceholder.textContent = (meta?.name || dialogue.npcName || npcId || 'NPC').toUpperCase();
  }

  // Player Anime Portrait (v7.5 expression-aware)
  const playerImg = document.querySelector('#dlg-player-portrait .portrait-img');
  const playerPlaceholder = document.querySelector('#dlg-player-portrait .portrait-img-placeholder');
  const state = store?.getState?.() || {};
  const isFemale = state.character?.gender === 'f' || state.character?.gender === 'female';
  const playerPortraitSrc = isFemale ? 'assets/portraits/portrait_player_f.webp' : 'assets/portraits/portrait_player_m.webp';
  basePlayerPortraitSrc = playerPortraitSrc;
  currentPlayerExpression = 'neutral';
  if (playerImg) {
    playerImg.src = resolveExpressionSrc(playerPortraitSrc, 'neutral');
    playerImg.classList.remove('hidden');
    if (playerPlaceholder) playerPlaceholder.classList.add('hidden');
  }

  // Restore normal two-portrait & quick-action controls (in case previous was a solo/box-only dialogue)
  const playerWrap = document.getElementById('dlg-player-portrait');
  if (playerWrap) playerWrap.classList.remove('hidden');
  const npcWrap = document.getElementById('dlg-npc-portrait');
  if (npcWrap) npcWrap.classList.remove('hidden');
  const chatBtn = document.getElementById('dlg-btn-chat');
  const giftBtn = document.getElementById('dlg-btn-gift');
  if (chatBtn) chatBtn.classList.remove('hidden');
  if (giftBtn) giftBtn.classList.remove('hidden');

  // NPC Anime Portrait (always canonical v7 anime portrait + v7.5 expressions!)
  const npcImg = document.querySelector('#dlg-npc-portrait .portrait-img');
  const portraitSrc = meta?.portrait || dialogue.portrait;
  baseNpcPortraitSrc = portraitSrc || '';
  currentNpcExpression = 'neutral';
  if (portraitSrc && npcImg) {
    npcImg.src = resolveExpressionSrc(portraitSrc, 'neutral');
    npcImg.classList.remove('hidden');
    if (npcPlaceholder) npcPlaceholder.classList.add('hidden');
  } else {
    if (npcImg) npcImg.classList.add('hidden');
    if (npcPlaceholder) npcPlaceholder.classList.remove('hidden');
  }

  updateAffinityBadge();

  dialogueContainer.classList.remove('hidden');
  dialogueContainer.classList.add('visible');

  const entryNodeId = resolveStartNodeId(dialogue, state, options?.startNodeOverride || null);
  displayNode(entryNodeId);
  return true;
}

export function closeDialogue() {
  clearInterval(typeInterval);
  isTyping = false;
  currentDialogue = null;
  currentNpcId = null;
  currentNode = null;
  currentChoices = [];

  const drawer = document.getElementById('dlg-gift-drawer');
  if (drawer) drawer.classList.add('hidden');

  const playerWrap = document.getElementById('dlg-player-portrait');
  if (playerWrap) playerWrap.classList.remove('hidden');
  const npcWrap = document.getElementById('dlg-npc-portrait');
  if (npcWrap) npcWrap.classList.remove('hidden');
  const chatBtn = document.getElementById('dlg-btn-chat');
  const giftBtn = document.getElementById('dlg-btn-gift');
  if (chatBtn) chatBtn.classList.remove('hidden');
  if (giftBtn) giftBtn.classList.remove('hidden');

  if (dialogueContainer) {
    dialogueContainer.classList.remove('visible');
    dialogueContainer.classList.add('hidden');
  }

  const hotbar = document.getElementById('hud-hotbar');
  if (hotbar) hotbar.style.display = 'flex';

  if (onDialogueClose) {
    const cb = onDialogueClose;
    onDialogueClose = null;
    cb();
  }
}

/**
 * Show a solo internal Player monologue (e.g. when checking on sleeping parents at 22:00-05:00).
 * Displays ONLY the player's anime portrait without waking or displaying an NPC portrait.
 * @param {string|string[]} lines
 * @param {{ expression?: string, onClose?: Function }} [options]
 */
export function showPlayerMonologue(lines, options = {}) {
  ensureDialogueDOM();
  const list = Array.isArray(lines) ? lines.filter(Boolean) : [String(lines || '')].filter(Boolean);
  if (list.length === 0) return false;

  const expr = options.expression || 'thinking';
  const nodes = {};
  list.forEach((line, i) => {
    const id = i === 0 ? 'start' : `line_${i}`;
    nodes[id] = {
      id,
      speaker: 'player',
      text: line,
      playerExpression: expr,
      skipTimeGreeting: true,
      next: i + 1 < list.length ? `line_${i + 1}` : null
    };
  });

  currentDialogue = {
    id: '__player_monologue__',
    npcId: '',
    npcName: '',
    nodes
  };
  currentNpcId = '';
  onDialogueClose = options.onClose || null;

  const hotbar = document.getElementById('hud-hotbar');
  if (hotbar) hotbar.style.display = 'none';

  // Spotlight ONLY player portrait; hide NPC portrait, affinity pill, chat & gift controls
  const playerWrap = document.getElementById('dlg-player-portrait');
  if (playerWrap) playerWrap.classList.remove('hidden');
  const npcWrap = document.getElementById('dlg-npc-portrait');
  if (npcWrap) npcWrap.classList.add('hidden');
  const pill = document.getElementById('dlg-affinity-pill');
  if (pill) pill.classList.add('hidden');
  const chatBtn = document.getElementById('dlg-btn-chat');
  const giftBtn = document.getElementById('dlg-btn-gift');
  if (chatBtn) chatBtn.classList.add('hidden');
  if (giftBtn) giftBtn.classList.add('hidden');

  const store = getStore();
  const state = store?.getState?.() || {};
  const isFemale = state.character?.gender === 'f' || state.character?.gender === 'female';
  const playerPortraitSrc = isFemale ? 'assets/portraits/portrait_player_f.webp' : 'assets/portraits/portrait_player_m.webp';
  basePlayerPortraitSrc = playerPortraitSrc;
  baseNpcPortraitSrc = '';
  currentPlayerExpression = 'neutral';

  const playerImg = document.querySelector('#dlg-player-portrait .portrait-img');
  const playerPlaceholder = document.querySelector('#dlg-player-portrait .portrait-img-placeholder');
  if (playerImg) {
    playerImg.src = resolveExpressionSrc(playerPortraitSrc, expr);
    playerImg.classList.remove('hidden');
    if (playerPlaceholder) playerPlaceholder.classList.add('hidden');
  }

  dialogueContainer.classList.remove('hidden');
  dialogueContainer.classList.add('visible');

  displayNode('start');
  return true;
}

/**
 * Show a flowing, choice-less quick dialogue (v18.0):
 *  - Street Greetings with walking canonical NPCs (`showNpcPortrait: true`)
 *  - Shared Bench exchanges with known NPCs (`showNpcPortrait: true`)
 *  - Shared Bench exchanges with unknown/decorative citizens (`showNpcPortrait: false`,
 *    showing ONLY the clean dialogue box with ZERO NPC/portrait clutter!).
 */
export function showQuickDialogue(options = {}) {
  ensureDialogueDOM();
  const rawLines = Array.isArray(options.lines) ? options.lines.filter(l => l && l.text) : [];
  if (rawLines.length === 0) {
    if (typeof options.onClose === 'function') options.onClose();
    return false;
  }

  const showNpcPortrait = options.showNpcPortrait !== false;
  const cid = resolveCanonicalNpcId(options.npcId || '');
  const meta = cid ? NPC_REGISTRY[cid] : null;
  const resolvedNpcName = options.npcName || meta?.name || 'Warga';

  const nodes = {};
  rawLines.forEach((line, i) => {
    const id = i === 0 ? 'start' : `qline_${i}`;
    nodes[id] = {
      id,
      speaker: line.speaker || 'npc',
      speakerName: line.speakerName || (line.speaker === 'player' ? undefined : resolvedNpcName),
      text: line.text,
      expression: line.expression || 'happy',
      playerExpression: line.playerExpression || 'happy',
      skipTimeGreeting: true,
      next: i + 1 < rawLines.length ? `qline_${i + 1}` : null
    };
  });

  currentDialogue = {
    id: '__quick_dialogue__',
    npcId: showNpcPortrait ? cid : '',
    npcName: resolvedNpcName,
    nodes
  };
  currentNpcId = showNpcPortrait ? cid : '';
  onDialogueClose = typeof options.onClose === 'function' ? options.onClose : null;

  const hotbar = document.getElementById('hud-hotbar');
  if (hotbar) hotbar.style.display = 'none';

  const playerWrap = document.getElementById('dlg-player-portrait');
  const npcWrap = document.getElementById('dlg-npc-portrait');
  const pill = document.getElementById('dlg-affinity-pill');
  const chatBtn = document.getElementById('dlg-btn-chat');
  const giftBtn = document.getElementById('dlg-btn-gift');

  if (chatBtn) chatBtn.classList.add('hidden');
  if (giftBtn) giftBtn.classList.add('hidden');

  const store = getStore();
  const state = store?.getState?.() || {};
  const isFemale = state.character?.gender === 'f' || state.character?.gender === 'female';
  const playerPortraitSrc = isFemale ? 'assets/portraits/portrait_player_f.webp' : 'assets/portraits/portrait_player_m.webp';

  if (showNpcPortrait && meta?.portrait) {
    if (playerWrap) playerWrap.classList.remove('hidden');
    if (npcWrap) npcWrap.classList.remove('hidden');
    basePlayerPortraitSrc = playerPortraitSrc;
    baseNpcPortraitSrc = meta.portrait;
    currentPlayerExpression = 'neutral';
    currentNpcExpression = 'neutral';

    const playerImg = document.querySelector('#dlg-player-portrait .portrait-img');
    const playerPlaceholder = document.querySelector('#dlg-player-portrait .portrait-img-placeholder');
    if (playerImg) {
      playerImg.src = resolveExpressionSrc(playerPortraitSrc, 'happy');
      playerImg.classList.remove('hidden');
      if (playerPlaceholder) playerPlaceholder.classList.add('hidden');
    }

    const npcImg = document.querySelector('#dlg-npc-portrait .portrait-img');
    const npcPlaceholder = document.querySelector('#dlg-npc-portrait .portrait-img-placeholder');
    if (npcImg) {
      npcImg.src = resolveExpressionSrc(meta.portrait, 'happy');
      npcImg.classList.remove('hidden');
      if (npcPlaceholder) npcPlaceholder.classList.add('hidden');
    }
    updateAffinityBadge();
  } else {
    // Unknown / Decorative Citizen NPC: clean dialogue box ONLY (ZERO portraits!)
    if (playerWrap) playerWrap.classList.add('hidden');
    if (npcWrap) npcWrap.classList.add('hidden');
    if (pill) pill.classList.add('hidden');
    basePlayerPortraitSrc = '';
    baseNpcPortraitSrc = '';
  }

  dialogueContainer.classList.remove('hidden');
  dialogueContainer.classList.add('visible');

  displayNode('start');
  return true;
}

export function getDialogueState() {
  if (isTyping) {
    clearInterval(typeInterval);
    isTyping = false;
    const textEl = document.getElementById('dlg-text');
    if (textEl) textEl.textContent = currentNode?._fullText || '';
    onTypingFinished();
  }
  return {
    active: Boolean(currentDialogue),
    currentNodeId: currentNode?.id || null,
    speaker: activeSpeaker,
    npcExpression: currentNpcExpression,
    playerExpression: currentPlayerExpression,
    currentText: currentNode?._fullText || '',
    choices: currentChoices.map(c => ({
      text: substituteTokens(c.choice.text),
      disabled: c.disabled,
      selected: c.element.classList.contains('selected')
    }))
  };
}

export function chooseOption(index) {
  if (isTyping) {
    clearInterval(typeInterval);
    isTyping = false;
    const textEl = document.getElementById('dlg-text');
    if (textEl) textEl.textContent = currentNode?._fullText || '';
    onTypingFinished();
  }
  if (index >= 0 && index < currentChoices.length) {
    selectedChoiceIndex = index;
    confirmSelectedChoice();
    return true;
  }
  return false;
}

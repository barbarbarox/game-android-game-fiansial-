/**
 * storyCutscene.js — Full-Screen 16:9 Anime Visual Novel Story Engine (Life Journey v7).
 *
 * Features:
 *  - Full 16:9 anime CG backdrop filling the entire game viewport (960x540), NOT pixel art.
 *  - Supports 2-4+ illustrations across 6-15+ dialogue beats (image only crossfades
 *    when the scene beat changes logically, keeping faces 100% consistent!).
 *  - Smooth Ken Burns slow zoom/pan motion & crossfade transitions.
 *  - Typewriter dialogue with click/Space/Enter skip/advance, branching choices with
 *    real stat & affinity rewards, dialogue history log, and Skip button.
 *  - Anti-XSS: textContent only, zero innerHTML on dynamic data.
 */

import { applyStatGain, formatStatGainTokens } from '../domain/characterStats.js';
import { addAffinityPoints } from '../domain/affinity.js';
import { markChapterSeen } from '../domain/story.js';
import { getHousingInfo } from '../domain/housing.js';
import {
  addEntry, createExpenseEntry, createIncomeEntry, createSavingsWithdrawEntry,
  getCash, getSavings
} from '../domain/ledger.js';
import { emit, DOMAIN_EVENTS } from '../domain/events.js';
import { audioManager } from '../game/audioManager.js';
import { createSvgIcon } from './icons.js';

let activeOverlay = null;
let keyHandler = null;

export function isStoryCutsceneOpen() {
  return activeOverlay !== null;
}

export function closeStoryCutscene() {
  document.body.classList.remove('lj-story-active');
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  if (activeOverlay) {
    activeOverlay.remove();
    activeOverlay = null;
  }
}

function subTokens(text, state) {
  const char = state?.character || {};
  const name = char.name || state?.playerName || 'Pemain';
  return String(text || '')
    .replace(/{player}/g, name)
    .replace(/{ibu}/g, 'Ibu')
    .replace(/{ayah}/g, 'Ayah');
}

function resolveGenderImage(template, state) {
  const g = (state?.character?.gender === 'f' || state?.gender === 'f') ? 'f' : 'm';
  return String(template || '').replace(/{gender}/g, g);
}

function attachStoryFallback(imgEl, resolvedSrc) {
  imgEl.onerror = () => {
    imgEl.onerror = null;
    // Graceful fallback to _m variant if a gender variant ever fails to load (supports .png & .webp)
    if (/_f\.(png|webp)$/i.test(resolvedSrc)) {
      imgEl.src = resolvedSrc.replace(/_f\.(png|webp)$/i, '_m.$1');
    }
  };
}

/**
 * Play a 16:9 Anime Story Chapter from a JSON file path or chapter object.
 * @param {string|object} chapterOrFile - e.g. 'data/stories/ch0_prolog.json'
 * @param {object} store - game store (optional in MainMenu replay mode)
 * @param {function} [onComplete]
 * @param {{ replayMode?: boolean }} [opts]
 */
export async function playStoryChapter(chapterOrFile, store, onComplete = null, opts = {}) {
  closeStoryCutscene();

  let chapter = chapterOrFile;
  if (typeof chapterOrFile === 'string') {
    try {
      const res = await fetch(chapterOrFile);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      chapter = await res.json();
    } catch (err) {
      console.error('[StoryCutscene] Gagal memuat chapter:', chapterOrFile, err);
      if (onComplete) onComplete();
      return false;
    }
  }

  if (!chapter || !Array.isArray(chapter.beats) || chapter.beats.length === 0) {
    if (onComplete) onComplete();
    return false;
  }

  const state = store?.getState?.() || {};
  emit(DOMAIN_EVENTS.STORY_STARTED, { chapterId: chapter.id });
  const prevTrackId = audioManager._currentTrackId || audioManager._pendingTrackId;
  if (chapter.bgm) {
    audioManager.playTrack(chapter.bgm);
  }

  // Mount inside #game-wrapper so it fills exact 16:9 game viewport cleanly
  const host = document.getElementById('game-wrapper') || document.body;

  const overlay = document.createElement('div');
  overlay.className = 'lj-story-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', chapter.title || 'Cerita');
  activeOverlay = overlay;
  document.body.classList.add('lj-story-active');

  // Dual CG image layers for seamless crossfade without black flash
  const stage = document.createElement('div');
  stage.className = 'lj-story-stage';
  const imgA = document.createElement('img');
  imgA.className = 'lj-story-cg active';
  imgA.alt = chapter.title || 'Ilustrasi Cerita';
  const imgB = document.createElement('img');
  imgB.className = 'lj-story-cg';
  imgB.alt = chapter.title || 'Ilustrasi Cerita';
  const vignette = document.createElement('div');
  vignette.className = 'lj-story-vignette';
  stage.appendChild(imgA);
  stage.appendChild(imgB);
  stage.appendChild(vignette);

  // Top cinematic bar (Chapter badge + Log + Skip)
  const topBar = document.createElement('div');
  topBar.className = 'lj-story-topbar';

  const chapBadge = document.createElement('div');
  chapBadge.className = 'lj-story-chapter-badge';
  const numSpan = document.createElement('span');
  numSpan.className = 'lj-story-chapter-num';
  numSpan.textContent = chapter.number || 'CERITA';
  const titleSpan = document.createElement('span');
  titleSpan.className = 'lj-story-chapter-title';
  titleSpan.textContent = chapter.title || '';
  chapBadge.appendChild(numSpan);
  chapBadge.appendChild(titleSpan);

  const controls = document.createElement('div');
  controls.className = 'lj-story-controls';

  const progressPill = document.createElement('span');
  progressPill.className = 'lj-story-progress';
  progressPill.textContent = `1 / ${chapter.beats.length}`;

  const logBtn = document.createElement('button');
  logBtn.type = 'button';
  logBtn.className = 'lj-story-ctrl-btn';
  logBtn.textContent = 'Riwayat';

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'lj-story-ctrl-btn skip';
  skipBtn.appendChild(Object.assign(document.createElement('span'), { textContent: 'Lewati' }));
  skipBtn.appendChild(createSvgIcon('skip', 12));

  controls.appendChild(progressPill);
  controls.appendChild(logBtn);
  controls.appendChild(skipBtn);
  topBar.appendChild(chapBadge);
  topBar.appendChild(controls);

  // Toast area for stat / affinity gains during story choices
  const rewardToast = document.createElement('div');
  rewardToast.className = 'lj-story-reward-toast hidden';

  // Choices container (above dialogue box)
  const choicesWrap = document.createElement('div');
  choicesWrap.className = 'lj-story-choices hidden';

  // Bottom Visual Novel dialogue box
  const boxWrap = document.createElement('div');
  boxWrap.className = 'lj-story-box-wrap';

  const nameplate = document.createElement('div');
  nameplate.className = 'lj-story-nameplate';

  const textBox = document.createElement('div');
  textBox.className = 'lj-story-textbox';

  const textEl = document.createElement('p');
  textEl.className = 'lj-story-text';

  const hintEl = document.createElement('span');
  hintEl.className = 'lj-story-hint';
  hintEl.textContent = '▼ Klik / Spasi';

  textBox.appendChild(textEl);
  textBox.appendChild(hintEl);
  boxWrap.appendChild(nameplate);
  boxWrap.appendChild(textBox);

  // History Log Drawer (hidden by default)
  const logModal = document.createElement('div');
  logModal.className = 'lj-story-log-modal hidden';
  const logHeader = document.createElement('div');
  logHeader.className = 'lj-story-log-header';
  const logTitle = document.createElement('span');
  logTitle.textContent = 'Riwayat Dialog';
  const logClose = document.createElement('button');
  logClose.type = 'button';
  logClose.className = 'lj-story-ctrl-btn';
  logClose.textContent = 'Tutup';
  logHeader.appendChild(logTitle);
  logHeader.appendChild(logClose);
  const logList = document.createElement('div');
  logList.className = 'lj-story-log-list';
  logModal.appendChild(logHeader);
  logModal.appendChild(logList);

  overlay.appendChild(stage);
  overlay.appendChild(topBar);
  overlay.appendChild(rewardToast);
  overlay.appendChild(choicesWrap);
  overlay.appendChild(boxWrap);
  overlay.appendChild(logModal);
  host.appendChild(overlay);

  // Playback state
  let beatIdx = 0;
  let activeImgLayer = 'A';
  let currentSrc = '';
  let isTyping = false;
  let typeTimer = null;
  let fullLine = '';
  let waitingForChoice = false;
  let pendingReply = null;
  const historyLog = [];

  function finishChapter() {
    clearInterval(typeTimer);
    let completionSummary = [];
    if (store && !opts.replayMode) {
      const cur = store.getState();
      const nextStory = markChapterSeen(cur.story, chapter.id);
      let nextStats = cur.stats;
      let nextBlessing = cur.blessing;
      let nextAffinity = cur.affinity;
      let nextLedger = cur.ledger;
      let nextFlags = { ...(cur.flags || {}) };
      let nextEnergy = cur.energy;

      if (chapter.completionRewards) {
        if (chapter.completionRewards.stats) {
          const housing = getHousingInfo(cur.housing);
          const res = applyStatGain(cur.stats, chapter.completionRewards.stats, cur.blessing, housing.statBonusRate || 0);
          nextStats = res.stats;
          nextBlessing = res.blessingState;
          completionSummary.push(...formatStatGainTokens(res.appliedGains));
        }
        if (chapter.completionRewards.affinity) {
          const day = cur.clock?.day || 1;
          for (const [npcId, pts] of Object.entries(chapter.completionRewards.affinity)) {
            const aRes = addAffinityPoints(nextAffinity, npcId, pts, day, 'story_intro');
            nextAffinity = aRes.affinity;
          }
          completionSummary.push('Keakraban Naik!');
        }
        if (chapter.completionRewards.income && chapter.completionRewards.income.amount > 0) {
          const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
          const inc = chapter.completionRewards.income;
          const lRes = addEntry(nextLedger, createIncomeEntry(clk.day, clk.month, inc.amount, inc.description || 'Bonus Cerita', clk.timeOfDay));
          if (!lRes.error) {
            nextLedger = lRes.ledger;
            completionSummary.push(`+Rp${inc.amount.toLocaleString('id-ID')}`);
          }
        }
        if (chapter.completionRewards.maxEnergyBonus > 0 && nextEnergy) {
          const bonus = chapter.completionRewards.maxEnergyBonus;
          nextEnergy = {
            ...nextEnergy,
            max: (nextEnergy.max || 100) + bonus,
            current: Math.min((nextEnergy.max || 100) + bonus, (nextEnergy.current || 100) + bonus)
          };
          completionSummary.push(`+${bonus} Maks Energi`);
        }
        if (chapter.completionRewards.flag && chapter.completionRewards.flag.key) {
          nextFlags[chapter.completionRewards.flag.key] = chapter.completionRewards.flag.value ?? true;
        }
      }

      store.setState({
        story: nextStory,
        stats: nextStats,
        blessing: nextBlessing,
        affinity: nextAffinity,
        ledger: nextLedger,
        flags: nextFlags,
        energy: nextEnergy
      });
      if (chapter.completionRewards?.stats) {
        emit(DOMAIN_EVENTS.STATS_CHANGED, nextStats);
      }
      if (nextLedger !== cur.ledger) {
        emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
      }
      if (nextEnergy !== cur.energy) {
        emit(DOMAIN_EVENTS.ENERGY_CHANGED, nextEnergy);
      }
    }
    emit(DOMAIN_EVENTS.STORY_COMPLETED, { chapterId: chapter.id, rewards: completionSummary });
    closeStoryCutscene();
    if (chapter.bgm && prevTrackId && prevTrackId !== chapter.bgm) {
      audioManager.playTrack(prevTrackId);
    }
    if (onComplete) onComplete(completionSummary);
  }

  function showRewardToast(msg) {
    if (!msg) return;
    rewardToast.textContent = msg;
    rewardToast.classList.remove('hidden');
    setTimeout(() => {
      if (rewardToast) rewardToast.classList.add('hidden');
    }, 2800);
  }

  function swapImage(newSrc, cameraAnim) {
    if (!newSrc || newSrc === currentSrc) return;
    currentSrc = newSrc;

    const incoming = activeImgLayer === 'A' ? imgB : imgA;
    const outgoing = activeImgLayer === 'A' ? imgA : imgB;

    attachStoryFallback(incoming, newSrc);
    incoming.src = `${newSrc}?v=85`;
    incoming.className = `lj-story-cg ${cameraAnim || 'zoom_in_slow'}`;
    // Trigger CSS crossfade cleanly
    requestAnimationFrame(() => {
      incoming.classList.add('active');
      outgoing.classList.remove('active');
    });
    activeImgLayer = activeImgLayer === 'A' ? 'B' : 'A';
  }

  function typeText(speakerName, speakerType, rawText, choices = null) {
    const st = store?.getState?.() || state;
    const resolvedSpeaker = subTokens(speakerName || '', st);
    const resolvedText = subTokens(rawText || '', st);

    fullLine = resolvedText;
    historyLog.push({ speaker: resolvedSpeaker, text: resolvedText });

    if (speakerType === 'narrator' || resolvedSpeaker === 'Narator') {
      nameplate.classList.add('hidden');
      textEl.classList.add('narrator');
    } else {
      nameplate.classList.remove('hidden');
      textEl.classList.remove('narrator');
      nameplate.textContent = resolvedSpeaker;
      nameplate.className = `lj-story-nameplate ${speakerType === 'player' ? 'is-player' : 'is-npc'}`;
    }

    choicesWrap.classList.add('hidden');
    choicesWrap.replaceChildren();
    waitingForChoice = false;
    hintEl.classList.add('hidden');
    textEl.textContent = '';
    isTyping = true;

    let i = 0;
    clearInterval(typeTimer);
    typeTimer = setInterval(() => {
      if (i < fullLine.length) {
        textEl.textContent += fullLine[i];
        i++;
      } else {
        clearInterval(typeTimer);
        isTyping = false;
        onLineDone(choices);
      }
    }, 20);
  }

  function evaluateChoiceGate(ch) {
    if (opts.replayMode) return { disabled: false, reason: '' };
    const st = store?.getState?.() || state;
    if (ch.requireStat && ch.requireStat.stat) {
      const curVal = st.stats?.[ch.requireStat.stat] ?? 0;
      if (curVal < (ch.requireStat.min || 0)) {
        const label = ch.requireStat.label || ch.requireStat.stat;
        return { disabled: true, reason: `Butuh ${label} ≥ ${ch.requireStat.min} (saat ini ${curVal})` };
      }
    }
    if (typeof ch.requireSavings === 'number' && ch.requireSavings > 0) {
      const sav = getSavings(st.ledger);
      if (sav < ch.requireSavings) {
        return { disabled: true, reason: `Butuh Tabungan ≥ Rp${ch.requireSavings.toLocaleString('id-ID')}` };
      }
    }
    if (typeof ch.requireCash === 'number' && ch.requireCash > 0) {
      const cash = getCash(st.ledger);
      if (cash < ch.requireCash) {
        return { disabled: true, reason: `Butuh Kas ≥ Rp${ch.requireCash.toLocaleString('id-ID')}` };
      }
    }
    return { disabled: false, reason: '' };
  }

  function onLineDone(choices) {
    if (Array.isArray(choices) && choices.length > 0) {
      waitingForChoice = true;
      choicesWrap.replaceChildren();
      choices.forEach((ch, idx) => {
        const gate = evaluateChoiceGate(ch);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lj-story-choice-btn${gate.disabled ? ' is-locked' : ''}`;
        btn.disabled = gate.disabled;
        const baseLabel = `${idx + 1}. ${subTokens(ch.text, store?.getState?.() || state)}`;
        btn.textContent = gate.disabled ? `${baseLabel}  [${gate.reason}]` : baseLabel;
        if (gate.disabled) {
          btn.style.opacity = '0.58';
          btn.style.cursor = 'not-allowed';
        } else {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            audioManager.playSfx('ui_click');
            selectChoice(ch);
          });
        }
        choicesWrap.appendChild(btn);
      });
      choicesWrap.classList.remove('hidden');
    } else {
      hintEl.classList.remove('hidden');
    }
  }

  function selectChoice(choice) {
    waitingForChoice = false;
    choicesWrap.classList.add('hidden');
    choicesWrap.replaceChildren();

    // Apply real stat, affinity, ledger & narrative flag rewards if playing (not gallery replay)
    if (store && !opts.replayMode && choice.effects) {
      const cur = store.getState();
      const clk = cur.clock || { day: 1, month: 1, timeOfDay: 480 };
      const toastParts = [];
      let nextStats = cur.stats;
      let nextBlessing = cur.blessing;
      let nextAffinity = cur.affinity;
      let nextLedger = cur.ledger;
      let nextFlags = { ...(cur.flags || {}) };

      if (choice.effects.savingsWithdraw && choice.effects.savingsWithdraw.amount > 0) {
        const amt = choice.effects.savingsWithdraw.amount;
        const wd = addEntry(nextLedger, createSavingsWithdrawEntry(clk.day, clk.month, amt, clk.timeOfDay));
        if (!wd.error) {
          nextLedger = wd.ledger;
          const exp = addEntry(nextLedger, createExpenseEntry(
            clk.day, clk.month,
            choice.effects.savingsWithdraw.categoryId || 'lainLain',
            amt,
            choice.effects.savingsWithdraw.description || 'Dana Darurat dari Tabungan',
            clk.timeOfDay
          ));
          if (!exp.error) {
            nextLedger = exp.ledger;
            toastParts.push(`Dana Darurat Rp${amt.toLocaleString('id-ID')}`);
          }
        }
      }

      if (choice.effects.expense && choice.effects.expense.amount > 0) {
        const amt = choice.effects.expense.amount;
        const exp = addEntry(nextLedger, createExpenseEntry(
          clk.day, clk.month,
          choice.effects.expense.categoryId || 'lainLain',
          amt,
          choice.effects.expense.description || 'Pengeluaran Cerita',
          clk.timeOfDay
        ));
        if (!exp.error) {
          nextLedger = exp.ledger;
          toastParts.push(`-Rp${amt.toLocaleString('id-ID')}`);
        }
      }

      if (choice.effects.income && choice.effects.income.amount > 0) {
        const amt = choice.effects.income.amount;
        const inc = addEntry(nextLedger, createIncomeEntry(
          clk.day, clk.month,
          amt,
          choice.effects.income.description || 'Bonus Cerita',
          clk.timeOfDay
        ));
        if (!inc.error) {
          nextLedger = inc.ledger;
          toastParts.push(`+Rp${amt.toLocaleString('id-ID')}`);
        }
      }

      if (choice.effects.flag && choice.effects.flag.key) {
        nextFlags[choice.effects.flag.key] = choice.effects.flag.value ?? true;
      }
      if (choice.effects.flags && typeof choice.effects.flags === 'object') {
        for (const [fk, fv] of Object.entries(choice.effects.flags)) {
          nextFlags[fk] = fv;
        }
      }

      if (choice.effects.stats) {
        const housing = getHousingInfo(cur.housing);
        const res = applyStatGain(cur.stats, choice.effects.stats, cur.blessing, housing.statBonusRate || 0);
        nextStats = res.stats;
        nextBlessing = res.blessingState;
        toastParts.push(...formatStatGainTokens(res.appliedGains));
      }

      if (choice.effects.affinity) {
        for (const [npcId, pts] of Object.entries(choice.effects.affinity)) {
          const aRes = addAffinityPoints(nextAffinity, npcId, pts, cur.clock, 'story');
          nextAffinity = aRes.affinity;
        }
        audioManager.playSfx('affinity_up');
        toastParts.push('Hubungan Berubah');
      }

      store.setState({
        stats: nextStats,
        blessing: nextBlessing,
        affinity: nextAffinity,
        ledger: nextLedger,
        flags: nextFlags
      });
      emit(DOMAIN_EVENTS.STATS_CHANGED, nextStats);
      if (nextLedger !== cur.ledger) {
        emit(DOMAIN_EVENTS.CASH_CHANGED, { cash: getCash(nextLedger) });
        emit(DOMAIN_EVENTS.SAVINGS_CHANGED, { savings: getSavings(nextLedger) });
      }
      if (toastParts.length > 0) {
        showRewardToast(toastParts.join(' · '));
      }
    }

    if (choice.reply) {
      pendingReply = null;
      typeText(choice.reply.speaker || 'NPC', 'npc', choice.reply.text, null);
    } else {
      beatIdx++;
      showBeat(beatIdx);
    }
  }

  function showBeat(idx) {
    // Skip conditional beats whose flag conditions do not match
    while (idx < chapter.beats.length) {
      const candidate = chapter.beats[idx];
      const curFlags = (store?.getState?.() || state)?.flags || {};
      if (candidate?.ifFlag && !curFlags[candidate.ifFlag]) {
        idx++;
        continue;
      }
      if (candidate?.ifNotFlag && curFlags[candidate.ifNotFlag]) {
        idx++;
        continue;
      }
      if (candidate?.ifFlagEquals && curFlags[candidate.ifFlagEquals.key] !== candidate.ifFlagEquals.value) {
        idx++;
        continue;
      }
      break;
    }
    beatIdx = idx;
    if (idx >= chapter.beats.length) {
      finishChapter();
      return;
    }
    const beat = chapter.beats[idx];
    const st = store?.getState?.() || state;
    progressPill.textContent = `${idx + 1} / ${chapter.beats.length}`;

    if (beat.image) {
      const imgPath = resolveGenderImage(beat.image, st);
      if (!currentSrc) {
        currentSrc = imgPath;
        attachStoryFallback(imgA, imgPath);
        imgA.src = `${imgPath}?v=100`;
        imgA.className = `lj-story-cg active ${beat.camera || 'zoom_in_slow'}`;
      } else {
        swapImage(imgPath, beat.camera);
      }
    }

    typeText(beat.speaker, beat.speakerType || 'npc', beat.text, beat.choices || null);
  }

  function advance() {
    if (!logModal.classList.contains('hidden')) return;
    if (isTyping) {
      clearInterval(typeTimer);
      isTyping = false;
      textEl.textContent = fullLine;
      const beat = chapter.beats[beatIdx];
      // Check if we're currently typing the beat itself (not a post-choice reply)
      const isBeatText = subTokens(beat?.text || '', store?.getState?.() || state) === fullLine;
      onLineDone(isBeatText ? beat?.choices : null);
      return;
    }
    if (waitingForChoice) return;
    beatIdx++;
    showBeat(beatIdx);
  }

  // Event bindings
  textBox.addEventListener('click', advance);
  stage.addEventListener('click', advance);

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    finishChapter();
  });

  logBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    logList.replaceChildren();
    historyLog.forEach(item => {
      const row = document.createElement('div');
      row.className = 'lj-story-log-row';
      const sp = document.createElement('strong');
      sp.textContent = item.speaker ? `${item.speaker}: ` : '';
      const tx = document.createElement('span');
      tx.textContent = item.text;
      row.appendChild(sp);
      row.appendChild(tx);
      logList.appendChild(row);
    });
    logModal.classList.remove('hidden');
  });

  logClose.addEventListener('click', (e) => {
    e.stopPropagation();
    logModal.classList.add('hidden');
  });

  keyHandler = (e) => {
    if (!activeOverlay) return;
    if (e.key === 'Escape') {
      if (!logModal.classList.contains('hidden')) {
        logModal.classList.add('hidden');
      }
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      advance();
    }
  };
  window.addEventListener('keydown', keyHandler);

  // Start beat 0!
  showBeat(0);
  return true;
}

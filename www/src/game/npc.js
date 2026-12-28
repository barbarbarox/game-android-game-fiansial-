/**
 * npc.js — NPC Manager for Life Journey (v13.0).
 * Spawns NPCs at layout positions, renders animated pixel speech bubbles (`• • •`)
 * over interactive NPCs (NO floating text nameplates!), renders sleeping parents
 * tucked in their master bed with animated `Zzz` sleep bubbles (22:00-05:00),
 * and triggers either regular NPC dialogues or warm solo Player monologues.
 */

import { createNPCDialog, closeNPCDialog, isNPCDialogOpen } from '../ui/npcDialog.js';
import { startDialogue, showPlayerMonologue } from '../ui/dialogueBox.js';

const SLEEPING_PARENT_MONOLOGUES = {
  npc_ibu: [
    {
      expression: 'thinking',
      lines: [
        'Ibu sudah tertidur pulas... Seharian ini Ibu capek banget ngurus rumah sama masak buat kita.',
        'Aku nggak boleh ganggu dulu, biar Ibu istirahat dengan tenang.'
      ]
    },
    {
      expression: 'happy',
      lines: [
        'Ibu kelihatan nyenyak banget tidurnya. Lampu kamar nggak usah aku utak-atik deh.',
        'Semoga mimpi indah ya, Bu... Besok pagi aku bantu beres-beres rumah.'
      ]
    },
    {
      expression: 'thinking',
      lines: [
        'Ssst... Ibu lagi tidur lelap. Suara napasnya tenang sekali.',
        'Aku jalan pelan-pelan aja keluar kamar biar Ibu nggak kebangun.'
      ]
    },
    {
      expression: 'thinking',
      lines: [
        'Orang tuaku sedang tertidur pulas, aku tidak boleh mengganggunya.',
        'Sudah malam juga, lebih baik aku segera istirahat di kamarku.'
      ]
    },
    {
      expression: 'happy',
      lines: [
        'Wajah Ibu kelihatan damai sekali waktu tidur. Terima kasih ya Bu sudah selalu menjaga keluarga ini.'
      ]
    }
  ],
  npc_ayah: [
    {
      expression: 'thinking',
      lines: [
        'Ayah kelihatan lelah sekali... Seharian tadi kerja keras di kantor demi keluarga.',
        'Biar Ayah tidur nyenyak dulu, besok pagi baru ngobrol lagi.'
      ]
    },
    {
      expression: 'happy',
      lines: [
        'Ayah sudah tertidur pulas, sampai ngorok halus gitu... Pasti capek banget hari ini.',
        'Aku nggak boleh ganggu, semoga besok badan Ayah segar lagi.'
      ]
    },
    {
      expression: 'thinking',
      lines: [
        'Orang tuaku sedang tertidur. Aku harus pelan-pelan biar nggak bikin mereka terbangun.',
        'Suatu hari nanti aku juga pengin bikin Ayah dan Ibu bangga.'
      ]
    },
    {
      expression: 'thinking',
      lines: [
        'Ayah kelihatan capek banget sampai langsung pulas jam segini.',
        'Aku tutup pintunya pelan-pelan aja biar kamar tetap tenang.'
      ]
    },
    {
      expression: 'proud',
      lines: [
        'Melihat Ayah tidur pulas gini bikin aku makin semangat belajar dan nabung supaya bisa mandiri nanti.'
      ]
    }
  ]
};

export class NPCManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {object[]} npcDefs - from layout.npcs
   */
  constructor(scene, npcDefs) {
    this.scene = scene;
    this.npcs = [];
    this.activeNpc = null;
    this._sharedParentBedSprite = null;
    this._monologueCursor = { npc_ibu: 0, npc_ayah: 0 };

    for (const def of (npcDefs || [])) {
      this._spawnNPC(def);
    }
  }

  setNPCs(npcDefs) {
    if (this._sharedParentBedSprite && this._sharedParentBedSprite.destroy) {
      this._sharedParentBedSprite.destroy();
    }
    this._sharedParentBedSprite = null;

    for (const npc of this.npcs) {
      if (npc.shadow && npc.shadow.destroy) npc.shadow.destroy();
      if (npc.body && npc.body.destroy) npc.body.destroy();
      if (npc.label && npc.label.destroy) npc.label.destroy();
      if (npc.bubble && npc.bubble.destroy) npc.bubble.destroy();
      if (npc.promptBubble && npc.promptBubble.destroy) npc.promptBubble.destroy();
    }
    this.npcs = [];
    this.activeNpc = null;

    for (const def of (npcDefs || [])) {
      this._spawnNPC(def);
    }
  }

  _resolveAnimatedTexture(def) {
    const scene = this.scene;
    const id = def.id;
    const assetId = def.assetId;

    // 1. Always prefer the individual 6-frame Stardew x Citampi animated spritesheet!
    const idMap = {
      npc_ibu: 'npc_ibu',
      npc_ayah: 'npc_ayah',
      npc_budi: 'npc_budi',
      npc_teman: 'npc_budi',
      npc_siti: 'npc_siti',
      npc_rani: 'npc_siti',
      npc_sri: 'npc_penjual_kantin',
      npc_kantin: 'npc_penjual_kantin',
      npc_penjual: 'npc_penjual_kantin',
      npc_penjual_kantin: 'npc_penjual_kantin',
      npc_kasir_mini: 'npc_kasir_minimarket',
      npc_kasir_minimarket: 'npc_kasir_minimarket',
      npc_kasir: 'npc_kasir_minimarket',
      npc_mbak_maya: 'npc_penjaga_kosmetik',
      npc_cindy: 'npc_penjaga_kosmetik',
      npc_penjaga_kosmetik: 'npc_penjaga_kosmetik',
      npc_petugas_spbu: 'npc_petugas_spbu',
      npc_doni: 'npc_petugas_spbu',
      npc_bang_dodi: 'npc_petugas_spbu',
      npc_pak_anto: 'npc_pak_anto',
      npc_coach_tegar: 'npc_coach_tegar',
      npc_ustadz_farhan: 'npc_ustadz_farhan',
      npc_riko: 'npc_penjaga_game',
      npc_penjaga_game: 'npc_penjaga_game',
      npc_operator_game: 'npc_penjaga_game',
      npc_bu_ratna: 'npc_bu_ratna',
      npc_ratna: 'npc_bu_ratna',
      npc_pak_hendra: 'npc_pak_hendra',
      npc_hendra: 'npc_pak_hendra',
      npc_kak_nadia: 'npc_kak_nadia',
      npc_nadia: 'npc_kak_nadia',
    };

    const isLegacyMultiSheet = assetId === 'npc_sheet_family' || assetId === 'npc_sheet_friends' || assetId === 'npc_sheet_vendors';
    if (assetId && !isLegacyMultiSheet && scene.textures.exists(assetId)) {
      return { textureKey: assetId, frame: 0 };
    }

    const mapped = idMap[id];
    if (mapped && scene.textures.exists(mapped)) {
      return { textureKey: mapped, frame: 0 };
    }

    if (id && scene.textures.exists(id)) {
      return { textureKey: id, frame: 0 };
    }

    if (assetId && scene.textures.exists(assetId)) {
      let frame = def.frame ?? 0;
      if (assetId === 'npc_sheet_family') {
        frame = id === 'npc_ayah' ? 1 : 0;
      } else if (assetId === 'npc_sheet_friends') {
        frame = (id === 'npc_siti' || id === 'npc_rani') ? 1 : 0;
      } else if (assetId === 'npc_sheet_vendors') {
        if (['npc_kasir_mini', 'npc_kasir_minimarket', 'npc_kasir'].includes(id)) frame = 1;
        else if (['npc_mbak_maya', 'npc_cindy', 'npc_penjaga_kosmetik'].includes(id)) frame = 2;
        else if (['npc_bang_dodi', 'npc_doni', 'npc_petugas_spbu', 'npc_pak_anto'].includes(id)) frame = 3;
        else if (['npc_operator_game', 'npc_riko', 'npc_penjaga_game'].includes(id)) frame = 4;
        else frame = 0;
      }
      return { textureKey: assetId, frame };
    }

    return { textureKey: null, frame: 0 };
  }

  _spawnNPC(def) {
    const scene = this.scene;
    const ts = 32;
    const x = def.x * ts + ts / 2;
    const y = def.y * ts + ts / 2;

    // ── SPECIAL CASE: Sleeping Parents (Ibu & Ayah tucked into master bed, 22:00–05:00) ──
    if (def.sleeping) {
      if (!this._sharedParentBedSprite && scene.textures.exists('furn_kasur_ortu_tidur')) {
        // Exact 1:1 alignment over `fur_kasur_ortu` (x: 12.5, y: 2, w: 3, h: 3.5 -> center 14.0*32, bottom 5.5*32)
        const bedSprite = scene.add.image(14.0 * ts, 5.5 * ts, 'furn_kasur_ortu_tidur');
        bedSprite.setOrigin(0.5, 1.0);
        bedSprite.setDepth(5.5 * ts + 1); // 177 -> cleanly above empty bed (176), behind player below bed!
        this._sharedParentBedSprite = bedSprite;
      }

      // Animated pixel Zzz sleep bubble right above Ibu (left pillow) or Ayah (right pillow)
      const bx = (def.bedSide === 'right' ? 14.85 : 13.15) * ts;
      const by = 2.55 * ts;
      let bubble = null;
      if (scene.textures.exists('ui_bubble_sleep')) {
        bubble = scene.add.sprite(bx, by, 'ui_bubble_sleep', 0);
        bubble.setOrigin(0.5, 1.0);
        bubble.setDepth(650);
      }

      // Subtle compact [E] indicator right above sleep bubble when standing near the bed
      const promptBubble = scene.add.container(bx, by - 30);
      promptBubble.setDepth(1500);
      promptBubble.setVisible(false);
      const pBg = scene.add.rectangle(0, 0, 26, 16, 0xFFF8E6, 0.96);
      pBg.setStrokeStyle(1.5, 0x4A250C);
      const pTxt = scene.add.text(0, 0, 'E', {
        font: 'bold 9px "Pixelify Sans", monospace',
        fill: '#4A250C',
      }).setOrigin(0.5);
      promptBubble.add([pBg, pTxt]);

      this.npcs.push({
        def,
        body: null,
        shadow: null,
        label: null,
        bubble,
        bubbleType: 'sleep',
        bubbleBaseY: by,
        bubblePhaseMs: def.bedSide === 'right' ? 520 : 0,
        promptBubble,
        x,
        y,
        sleeping: true,
        interactRadius: 74,
        inRange: false,
        autoOpened: false,
        idleState: null,
      });
      return;
    }

    // Grounded Stardew-style soft drop shadow
    const shadow = scene.add.ellipse(x, y + 3, 24, 10, 0x160E0A, 0.44);
    shadow.setStrokeStyle(1, 0x0B0705, 0.22);
    shadow.setDepth(y + 13);

    // NPC Sprite or Figure Container
    let body;
    const { textureKey, frame } = this._resolveAnimatedTexture(def);
    let hasIdleAnim = false;
    let totalFrames = 1;

    if (textureKey) {
      const tex = scene.textures.get(textureKey);
      totalFrames = tex ? Math.max(1, tex.frameTotal - 1) : 1;
      const isChibi6 = totalFrames >= 6 && !textureKey.startsWith('npc_sheet_');
      body = scene.add.sprite(x, isChibi6 ? y + 3 : y + 4, textureKey, frame);
      body.setOrigin(0.5, isChibi6 ? 1.0 : 0.95);
      body.setDepth(y + 14);
      hasIdleAnim = totalFrames >= 4 && !textureKey.startsWith('npc_sheet_');
    } else {
      body = scene.add.container(x, y);
      body.setDepth(y + 14);
      const torso = scene.add.rectangle(0, 0, 18, 26, def.color ?? 0xC9A27A);
      const head = scene.add.circle(0, -18, 8, def.color ?? 0xC9A27A);
      const outline = scene.add.rectangle(0, 0, 20, 28);
      outline.setStrokeStyle(1, 0x121A2E);
      body.add([torso, head, outline]);
    }

    const nowMs = scene.time?.now || 0;
    const isChibi6 = totalFrames >= 6 && Boolean(textureKey) && !textureKey.startsWith('npc_sheet_');
    const idleState = {
      hasIdleAnim,
      isChibi6,
      breathPeriodMs: 1350 + Math.random() * 420,
      breathOffsetMs: Math.random() * 1800,
      nextBlinkAt: nowMs + 1200 + Math.random() * 2200,
      blinkUntil: 0,
      doubleBlinkAt: 0,
      nextGestureAt: nowMs + 3200 + Math.random() * 4200,
      gestureUntil: 0,
      gestureFrame: 3,
      lastFrame: frame,
    };

    if (def.decorative) {
      // Ambient background pixel character (animated breathing + blinking, NO bubble, non-interactive)
      if (body && def.flipX && typeof body.setFlipX === 'function') {
        body.setFlipX(true);
      }
      this.npcs.push({
        def,
        body,
        shadow,
        label: null,
        bubble: null,
        promptBubble: null,
        x,
        y,
        decorative: true,
        inRange: false,
        autoOpened: false,
        idleState,
      });
      return;
    }

    // v13.0 Animated Pixel Speech Bubble (`• • •`) above interactive NPCs — NO text nameplate!
    const bubbleBaseY = y - (isChibi6 ? 58 : 62);
    let bubble = null;
    if (scene.textures.exists('ui_bubble_chat')) {
      bubble = scene.add.sprite(x + 2, bubbleBaseY, 'ui_bubble_chat', 0);
      bubble.setOrigin(0.5, 1.0);
      bubble.setDepth(650);
    }

    // Compact pixel `[E]` key badge right above the speech bubble when player approaches
    const promptOffsetY = bubbleBaseY - 30;
    const promptBubble = scene.add.container(x + 2, promptOffsetY);
    promptBubble.setDepth(1500);
    promptBubble.setVisible(false);

    const promptBg = scene.add.rectangle(0, 0, 26, 16, 0xFFF8E6, 0.96);
    promptBg.setStrokeStyle(1.5, 0x4A250C);
    const promptText = scene.add.text(0, 0, 'E', {
      font: 'bold 9px "Pixelify Sans", monospace',
      fill: '#4A250C',
    }).setOrigin(0.5);
    promptBubble.add([promptBg, promptText]);

    scene.tweens.add({
      targets: promptBubble,
      y: promptOffsetY - 3,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.npcs.push({
      def,
      body,
      shadow,
      label: null,
      bubble,
      bubbleType: 'chat',
      bubbleBaseY,
      bubblePhaseMs: Math.floor(Math.random() * 1200),
      promptBubble,
      x,
      y,
      sleeping: false,
      interactRadius: 54,
      inRange: false,
      autoOpened: false,
      idleState,
    });
  }

  _updateBubbleAnim(npc, time) {
    if (!npc.bubble || !npc.bubble.active) return;
    const isSleep = npc.bubbleType === 'sleep';
    const stepMs = isSleep ? 420 : 320;
    const t = time + (npc.bubblePhaseMs || 0);
    const frameIdx = Math.floor(t / stepMs) % 4;
    if (npc.bubble._lastBubbleFrame !== frameIdx) {
      npc.bubble._lastBubbleFrame = frameIdx;
      npc.bubble.setFrame(frameIdx);
    }
    // Gentle vertical hover bob (slower & dreamier for Zzz sleep bubbles)
    const bobPeriod = isSleep ? 2100 : 1450;
    const bobAmp = isSleep ? 2.6 : 1.8;
    npc.bubble.y = npc.bubbleBaseY + Math.sin((t / bobPeriod) * Math.PI * 2) * bobAmp;
    const targetScale = npc.inRange ? 1.16 : 1.0;
    if (npc.bubble.scaleX !== targetScale) {
      npc.bubble.setScale(targetScale);
    }
  }

  _updateNpcIdle(npc, time) {
    // Animate speech (...) or sleep (Zzz) pixel bubble for all interactive & sleeping NPCs
    this._updateBubbleAnim(npc, time);

    const st = npc.idleState;
    if (!st || !st.hasIdleAnim || !npc.body || typeof npc.body.setFrame !== 'function') return;

    // Trigger natural, clearly visible anime blink (245ms) + occasional cute double-blink every ~2.1 - 4.1s
    if (st.doubleBlinkAt > 0 && time >= st.doubleBlinkAt) {
      st.blinkUntil = time + 210;
      st.doubleBlinkAt = 0;
    } else if (time >= st.nextBlinkAt) {
      const isDouble = Math.random() < 0.30;
      const dur = isDouble ? 210 : 245;
      st.blinkUntil = time + dur;
      st.doubleBlinkAt = isDouble ? (time + dur + 135) : 0;
      st.nextBlinkAt = time + 2100 + Math.random() * 2000;
    }

    // Trigger lively idle micro-gesture (nod [3] or natural sideways glance [5]) every ~4.2 - 7.8s
    if (time >= st.nextGestureAt) {
      st.gestureUntil = time + 820 + Math.random() * 440;
      st.nextGestureAt = time + 4200 + Math.random() * 3600;
      st.gestureFrame = (st.isChibi6 && Math.random() < 0.5) ? 5 : 3;
    }

    // Smooth continuous grounded ribcage breathing curve (desynchronized per NPC!)
    const phase = ((time + st.breathOffsetMs) % st.breathPeriodMs) / st.breathPeriodMs;
    const breathWave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);

    let nextFrame = 0;
    if (st.isChibi6 && npc.inRange && !npc.decorative) {
      nextFrame = 4; // Warm happy smiling eyes (^ ^) when player walks up!
    } else if (time < st.blinkUntil) {
      nextFrame = 2; // Crisp closed-eyelash anime blink
    } else if (time < st.gestureUntil) {
      nextFrame = st.gestureFrame || 3; // Warm nod or subtle sideways glance
    } else {
      nextFrame = breathWave >= 0.48 ? 1 : 0; // Crisp 2px pixel inhale chest/head lift!
    }

    if (nextFrame !== st.lastFrame) {
      st.lastFrame = nextFrame;
      npc.body.setFrame(nextFrame);
    }

    // Smooth grounded squash-and-stretch breathing (anchored at feet)
    const boost = nextFrame === 4 ? 1.15 : 1.0;
    const sx = 1.012 - breathWave * 0.026 * boost;
    const sy = 0.992 + breathWave * 0.042 * boost;
    npc.body.setScale(sx, sy);
    if (npc.shadow && typeof npc.shadow.setScale === 'function') {
      npc.shadow.setScale(1.02 - breathWave * 0.09, 1.0);
    }
  }

  /**
   * Called every frame in World.update
   * @param {number} time
   * @param {object} player - PlayerController
   */
  update(time, player) {
    if (!player) return;

    // Gentle peaceful breathing rise-and-fall on the shared sleeping parents bed sprite!
    if (this._sharedParentBedSprite && this._sharedParentBedSprite.active) {
      const sleepWave = 0.5 - 0.5 * Math.cos((time / 2400) * Math.PI * 2);
      this._sharedParentBedSprite.setScale(1.0, 1.0 + sleepWave * 0.018);
    }

    const px = player.x;
    const py = player.y;
    const uiContainer = document.getElementById('ui-container') || document.body;

    for (const npc of this.npcs) {
      this._updateNpcIdle(npc, time);

      if (npc.decorative) continue;
      const dx = px - npc.x;
      const dy = py - npc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const inRange = dist < (npc.interactRadius || 54);

      if (inRange) {
        if (!npc.inRange) {
          npc.inRange = true;
          if (npc.promptBubble) npc.promptBubble.setVisible(true);
        }

        const keyEDown = this.scene.keyE && Phaser.Input.Keyboard.JustDown(this.scene.keyE);
        const keySpaceDown = this.scene.keySpace && Phaser.Input.Keyboard.JustDown(this.scene.keySpace);

        if ((keyEDown || keySpaceDown) && !isNPCDialogOpen()) {
          this.openDialog(npc, uiContainer);
        }
      } else {
        if (npc.inRange) {
          npc.inRange = false;
          if (npc.promptBubble) npc.promptBubble.setVisible(false);

          if (this.activeNpc === npc) {
            closeNPCDialog();
            this.activeNpc = null;
          }
        }
      }
    }
  }

  /**
   * Look up an active NPC by ID and open its dialogue (or sleeping monologue).
   * Used by World.js._triggerCurrentInteraction for both Keyboard & Android Touch!
   */
  openDialogById(npcId) {
    const npc = this.npcs.find(n => !n.decorative && n.def?.id === npcId);
    if (!npc) return false;
    const uiContainer = document.getElementById('ui-container') || document.body;
    this.openDialog(npc, uiContainer);
    return true;
  }

  _resolveDialogId(npcDef) {
    if (npcDef.dialogId) return npcDef.dialogId;
    const id = npcDef.id;
    if (id === 'npc_ibu') return 'dia_ibu_home';
    if (id === 'npc_ayah') return 'dia_ayah_home';
    if (id === 'npc_budi' || id === 'npc_teman') return 'dia_budi_school';
    if (id === 'npc_sri' || id === 'npc_kantin' || id === 'npc_penjual') return 'dia_sri_kantin';
    if (id === 'npc_kasir_mini' || id === 'npc_kasir_minimarket' || id === 'npc_kasir') return 'dia_maya_minimarket';
    if (id === 'npc_mbak_maya' || id === 'npc_cindy' || id === 'npc_penjaga_kosmetik') return 'dia_cindy_kosmetik';
    if (id === 'npc_bang_dodi' || id === 'npc_doni' || id === 'npc_petugas_spbu') return 'dia_doni_spbu';
    if (id === 'npc_pak_anto') return 'dia_pak_anto_hub';
    if (id === 'npc_operator_game' || id === 'npc_riko' || id === 'npc_penjaga_game') return 'dia_riko_game';
    if (id === 'npc_rani' || id === 'npc_siti') return 'dia_rani_game';
    if (id === 'npc_coach_tegar') return 'dia_coach_gym';
    if (id === 'npc_ustadz_farhan') return 'dia_ustadz_masjid';
    if (id === 'npc_bu_ratna' || id === 'npc_ratna') return 'dia_ratna_kos';
    if (id === 'npc_pak_hendra' || id === 'npc_hendra') return 'dia_hendra_kantor';
    if (id === 'npc_kak_nadia' || id === 'npc_nadia') return 'dia_nadia_kampus';
    return null;
  }

  openDialog(npc, container) {
    this.activeNpc = npc;

    // v13.0 Sleeping Parents -> warm solo Player monologue (does NOT wake parents!)
    if (npc?.sleeping || npc?.def?.sleeping) {
      const id = npc.def?.id || 'npc_ibu';
      const pool = SLEEPING_PARENT_MONOLOGUES[id] || SLEEPING_PARENT_MONOLOGUES.npc_ibu;
      const idx = this._monologueCursor[id] || 0;
      const picked = pool[idx % pool.length];
      this._monologueCursor[id] = idx + 1;
      showPlayerMonologue(picked.lines, {
        expression: picked.expression || 'thinking',
        onClose: () => { this.activeNpc = null; }
      });
      return;
    }

    // Charming Stardew-style friendly micro-hop when greeted
    if (npc?.body && this.scene?.tweens) {
      const baseY = npc.y + (npc.idleState?.isChibi6 ? 3 : 4);
      this.scene.tweens.killTweensOf(npc.body);
      npc.body.y = baseY;
      this.scene.tweens.add({
        targets: npc.body,
        y: baseY - 3,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => { if (npc.body) npc.body.y = baseY; },
      });
    }

    const dialogId = this._resolveDialogId(npc.def);
    if (dialogId) {
      startDialogue(dialogId, npc.def.id, () => {
        this.activeNpc = null;
      });
      return;
    }

    createNPCDialog(
      container,
      npc.def,
      () => {},
      () => {
        this.activeNpc = null;
      }
    );
  }
}

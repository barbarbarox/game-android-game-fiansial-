/**
 * npc.js — NPC Manager for Life Journey.
 * Spawns NPCs at layout positions, handles proximity detection,
 * floating interaction prompts, and triggers the NPC interaction choices dialog.
 */

import { createNPCDialog, closeNPCDialog, isNPCDialogOpen } from '../ui/npcDialog.js';
import { startDialogue, closeDialogue } from '../ui/dialogueBox.js';

export class NPCManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {object[]} npcDefs - from layout.npcs
   */
  constructor(scene, npcDefs) {
    this.scene = scene;
    this.npcs = [];
    this.activeNpc = null;

    for (const def of (npcDefs || [])) {
      this._spawnNPC(def);
    }
  }

  setNPCs(npcDefs) {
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

    // 1. Always prefer the individual 4-frame Stardew x Citampi animated spritesheet!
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

    // Individual assetId (e.g. npc_siswa_1, npc_warga_bapak_peci, npc_budi) takes top priority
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

    // Legacy multi-NPC spritesheet fallback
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

    // Grounded Stardew-style soft drop shadow (crisp grounding on both asphalt & bright interior tiles)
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
      // 4-frame legacy OR 6-frame v12.2 Chibi Anime Pixel idle spritesheet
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

    // Desynchronized per-NPC idle breathing, blink, nod/glance & happy-greet timers!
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
      // Ambient background pixel character (animated breathing + blinking, no nameplate, non-interactive)
      if (body && def.flipX && typeof body.setFlipX === 'function') {
        body.setFlipX(true);
      }
      this.npcs.push({
        def,
        body,
        shadow,
        label: null,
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

    // Name label — Diletakkan di atas kepala karakter (Rule 73 §6: validasi bentrok nama pemain vs NPC)
    const store = scene.game.registry.get('store');
    const playerName = store?.getState()?.character?.name;
    let displayName = def.name || def.id || 'NPC';
    if (playerName && displayName.trim().toLowerCase() === playerName.trim().toLowerCase()) {
      displayName = def.altName || `${displayName} (NPC)`;
    }

    const labelOffsetY = isChibi6 ? 59 : 64;
    const promptOffsetY = isChibi6 ? 80 : 88;
    const label = scene.add.text(x, y - labelOffsetY, displayName, {
      font: 'bold 10px "Pixelify Sans", sans-serif',
      fill: '#FBF6EA',
      backgroundColor: '#3B200E',
      padding: { x: 6, y: 2 },
    });
    label.setOrigin(0.5, 1);
    label.setDepth(600);

    // Floating interaction prompt bubble — Melayang di atas label nama
    const promptBubble = scene.add.container(x, y - promptOffsetY);
    promptBubble.setDepth(1500);
    promptBubble.setVisible(false);

    const promptBg = scene.add.rectangle(0, 0, 96, 20, 0xFFF8E6, 0.96);
    promptBg.setStrokeStyle(2, 0x5E3418);
    const promptText = scene.add.text(0, 0, '[E] Bicara', {
      font: 'bold 10px "Pixelify Sans", sans-serif',
      fill: '#4A250C',
    }).setOrigin(0.5);
    promptBubble.add([promptBg, promptText]);

    // Subtle floating tween for prompt
    scene.tweens.add({
      targets: promptBubble,
      y: y - (promptOffsetY + 4),
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.npcs.push({
      def,
      body,
      shadow,
      label,
      promptBubble,
      x,
      y,
      inRange: false,
      autoOpened: false,
      idleState,
    });
  }

  _updateNpcIdle(npc, time) {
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
    const breathWave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // 0..1 smooth rise & fall

    let nextFrame = 0;
    if (st.isChibi6 && npc.inRange && !npc.decorative) {
      // Warm happy smiling eyes (^ ^) when player walks up to greet this NPC!
      nextFrame = 4;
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

    // Smooth grounded squash-and-stretch breathing (anchored at feet -> visibly alive on mobile & web!)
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

    const px = player.x;
    const py = player.y;
    const uiContainer = document.getElementById('ui-container') || document.body;

    for (const npc of this.npcs) {
      // Animate idle breathing, blinking & micro-gestures for ALL NPCs (main + school + ambient citizens!)
      this._updateNpcIdle(npc, time);

      if (npc.decorative) continue;
      const dx = px - npc.x;
      const dy = py - npc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const inRange = dist < 54;

      if (inRange) {
        if (!npc.inRange) {
          npc.inRange = true;
          npc.promptBubble.setVisible(true);
        }

        // Buka dialog HANYA jika pemain menekan tombol interaksi [E] atau [Space]
        const keyEDown = this.scene.keyE && Phaser.Input.Keyboard.JustDown(this.scene.keyE);
        const keySpaceDown = this.scene.keySpace && Phaser.Input.Keyboard.JustDown(this.scene.keySpace);

        if ((keyEDown || keySpaceDown) && !isNPCDialogOpen()) {
          this.openDialog(npc, uiContainer);
        }
      } else {
        if (npc.inRange) {
          npc.inRange = false;
          npc.promptBubble.setVisible(false);

          // Jika pemain menjauh (keluar dari jangkauan), tutup dialog otomatis bila aktif untuk NPC ini
          if (this.activeNpc === npc) {
            closeNPCDialog();
            this.activeNpc = null;
          }
        }
      }
    }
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

    // Charming Stardew-style friendly micro-hop when greeted
    if (npc?.body && this.scene?.tweens) {
      const baseY = npc.y + 4;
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

    // Use Rule 71 Dialogue Box with Character Portraits for all NPCs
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
      (choiceId) => {
        // Choice selected
      },
      () => {
        // Closed
        this.activeNpc = null;
      }
    );
  }
}

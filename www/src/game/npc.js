/**
 * npc.js — Living World NPC Manager for Life Journey (v18.0).
 *
 * Features:
 *  - Natural NPC Commuting on exterior maps (town_hub & kota_pusat):
 *    Both canonical interactive NPCs & time-scheduled decorative citizens arrive by
 *    walking smoothly out of logical building doors, behind buildings, or map-edge
 *    streets, and depart by walking cleanly back into doors/edges (zero pop-in/out!).
 *  - Crisp Walking & Seated Animations via companion 144x64 Action Sheets (`<id>_act`).
 *  - Flowing, Choice-less Street Greetings when player greets a commuting canonical NPC
 *    (pauses walk, plays tailored anime-portrait greeting, resumes walking on close!).
 *  - Outdoor Bench Sitting for ALL NPCs (both decorative & canonical) with live occupant
 *    tracking so Player shared-bench dialogues know exactly who sits beside them!
 *  - Animated pixel speech (`• • •`) & sleeping (`Zzz`) bubbles + sleeping parents monologue.
 */

import { createNPCDialog, closeNPCDialog, isNPCDialogOpen } from '../ui/npcDialog.js';
import { startDialogue, showPlayerMonologue, showQuickDialogue } from '../ui/dialogueBox.js';
import { buildStreetGreeting, buildCampusPeerDialogue } from '../domain/livingWorldDialogues.js';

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

/**
 * Logical street-edge, alley & building-door entry/exit portals per exterior map
 * so commuting NPCs ALWAYS arrive from and depart into realistic places!
 */
const EXTERIOR_PORTALS = {
  town_hub: [
    { x: 1.2, y: 13.4, kind: 'edge' },
    { x: 58.6, y: 13.4, kind: 'edge' },
    { x: 1.5, y: 26.2, kind: 'edge' },
    { x: 58.6, y: 37.4, kind: 'edge' },
    { x: 7.2, y: 10.8, kind: 'door' },
    { x: 17.2, y: 11.2, kind: 'door' },
    { x: 25.3, y: 11.2, kind: 'door' },
    { x: 31.8, y: 11.0, kind: 'door' },
    { x: 38.5, y: 11.0, kind: 'door' },
    { x: 47.4, y: 11.2, kind: 'door' },
    { x: 54.6, y: 12.6, kind: 'bus' },
    { x: 6.4, y: 25.4, kind: 'door' },
    { x: 15.2, y: 25.4, kind: 'door' },
    { x: 53.2, y: 21.2, kind: 'door' },
    { x: 40.4, y: 36.8, kind: 'door' },
    { x: 50.8, y: 36.8, kind: 'door' }
  ],
  kota_pusat: [
    { x: 1.4, y: 30.8, kind: 'edge' },
    { x: 94.4, y: 30.8, kind: 'edge' },
    { x: 94.4, y: 52.8, kind: 'edge' },
    { x: 28.0, y: 12.2, kind: 'alley' },
    { x: 51.5, y: 12.2, kind: 'alley' },
    { x: 16.0, y: 17.6, kind: 'door' },
    { x: 36.0, y: 18.6, kind: 'door' },
    { x: 45.0, y: 18.6, kind: 'door' },
    { x: 63.0, y: 17.8, kind: 'door' },
    { x: 88.2, y: 18.2, kind: 'door' },
    { x: 14.0, y: 30.8, kind: 'bus' },
    { x: 43.0, y: 38.0, kind: 'door' },
    { x: 38.5, y: 48.0, kind: 'door' },
    { x: 56.5, y: 48.0, kind: 'door' },
    { x: 72.2, y: 48.2, kind: 'door' },
    { x: 88.2, y: 48.2, kind: 'door' },
    { x: 4.5, y: 39.8, kind: 'park_gate' }
  ],
  distrik_kampus: [
    { x: 2.0, y: 62.5, kind: 'edge' },
    { x: 94.0, y: 62.5, kind: 'edge' },
    { x: 20.5, y: 62.5, kind: 'bus' },
    { x: 48.0, y: 62.5, kind: 'gate' },
    { x: 10.5, y: 23.4, kind: 'door' },
    { x: 27.5, y: 23.4, kind: 'door' },
    { x: 48.0, y: 23.4, kind: 'door' },
    { x: 68.5, y: 23.4, kind: 'door' },
    { x: 85.5, y: 23.4, kind: 'door' },
    { x: 20.5, y: 35.4, kind: 'bridge' },
    { x: 48.0, y: 35.4, kind: 'bridge' },
    { x: 75.5, y: 35.4, kind: 'bridge' }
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
    this._greetingCursor = 0;
    this._currentLayout = null;
    this._outdoorBenches = [];

    for (const def of (npcDefs || [])) {
      this._spawnNPC(def, { initialLoad: true });
    }
  }

  _destroyNpcVisuals(npc) {
    if (!npc) return;
    if (npc.shadow && npc.shadow.destroy) npc.shadow.destroy();
    if (npc.body && npc.body.destroy) npc.body.destroy();
    if (npc.umbrella && npc.umbrella.destroy) npc.umbrella.destroy();
    if (npc.label && npc.label.destroy) npc.label.destroy();
    if (npc.bubble && npc.bubble.destroy) npc.bubble.destroy();
    if (npc.promptBubble && npc.promptBubble.destroy) npc.promptBubble.destroy();
  }

  setNPCs(npcDefs, layout = null, outdoorBenches = []) {
    this._currentLayout = layout || this._currentLayout;
    this._outdoorBenches = Array.isArray(outdoorBenches) ? outdoorBenches : [];

    if (this._sharedParentBedSprite && this._sharedParentBedSprite.destroy) {
      this._sharedParentBedSprite.destroy();
    }
    this._sharedParentBedSprite = null;

    for (const npc of this.npcs) {
      this._destroyNpcVisuals(npc);
    }
    this.npcs = [];
    this.activeNpc = null;

    const isExterior = this._isExteriorMap();
    for (const def of (npcDefs || [])) {
      const npc = this._spawnNPC(def, { initialLoad: true });
      // On initial exterior map load, seat nearby NPCs cleanly onto free outdoor benches!
      if (npc && isExterior && !npc.sleeping && this._outdoorBenches.length > 0) {
        const seat = this._findBestBenchForPosition(npc.x, npc.y, def.id, true);
        if (seat) {
          this._seatNpcOnBench(npc, seat.bench, seat.slotIdx);
        }
      }
    }
  }

  /**
   * Smart schedule diffing (v18.0):
   * On exterior maps (town_hub & kota_pusat), newly arriving NPCs walk in smoothly
   * from their nearest logical door / alley / map-edge portal, relocated NPCs walk
   * to their new spot, and departing NPCs walk out to a door / alley / map edge
   * instead of abruptly vanishing!
   */
  syncNPCs(nextDefs, layout = null, outdoorBenches = null) {
    if (layout) this._currentLayout = layout;
    if (Array.isArray(outdoorBenches)) this._outdoorBenches = outdoorBenches;

    if (!this._isExteriorMap()) {
      this.setNPCs(nextDefs, this._currentLayout, this._outdoorBenches);
      return;
    }

    const ts = 32;
    const nextById = new Map();
    for (const d of (nextDefs || [])) {
      if (d?.id) nextById.set(d.id, d);
    }

    // 1. Reconcile existing NPCs (keep, relocate smoothly, or send walking away!)
    const activeIds = new Set();
    for (const npc of this.npcs) {
      const id = npc.def?.id;
      if (!id) continue;
      const nextDef = nextById.get(id);

      if (nextDef) {
        activeIds.add(id);
        const destX = nextDef.x * ts + ts / 2;
        const destY = nextDef.y * ts + ts / 2;
        const wasLeaving = npc.commuteState === 'leaving';
        const distMoved = Math.hypot((npc.destX ?? npc.x) - destX, (npc.destY ?? npc.y) - destY);

        npc.def = nextDef;
        if (wasLeaving || distMoved > 28) {
          // Walk smoothly to updated destination (standing up from bench first if seated!)
          this._unseatNpc(npc);
          const seatPlan = this._findBestBenchForPosition(destX, destY, id, false);
          const finalX = seatPlan ? seatPlan.slot.x : destX;
          const finalY = seatPlan ? seatPlan.slot.y : destY;
          npc.pendingBenchSeat = seatPlan || null;
          npc.destX = finalX;
          npc.destY = finalY;
          npc.commuteState = 'moving';
          npc.waypoints = this._buildSidewalkWaypoints(npc.x, npc.y, finalX, finalY);
          npc.waypointIdx = 0;
        }
      } else if (npc.commuteState !== 'leaving') {
        // Departing NPC: stand up if seated, walk cleanly out to nearest logical door / alley / edge!
        this._unseatNpc(npc);
        npc.pendingBenchSeat = null;
        const portal = this._pickLogicalPortal(npc.x, npc.y);
        npc.destX = portal.x;
        npc.destY = portal.y;
        npc.commuteState = 'leaving';
        npc.waypoints = this._buildSidewalkWaypoints(npc.x, npc.y, portal.x, portal.y);
        npc.waypointIdx = 0;
      }
    }

    // 2. Spawn newly arriving NPCs at their nearest logical door / alley / map-edge portal & walk in!
    for (const [id, def] of nextById.entries()) {
      if (activeIds.has(id)) continue;
      const targetX = def.x * ts + ts / 2;
      const targetY = def.y * ts + ts / 2;
      const portal = this._pickLogicalPortal(targetX, targetY);
      const seatPlan = this._findBestBenchForPosition(targetX, targetY, id, false);
      const finalX = seatPlan ? seatPlan.slot.x : targetX;
      const finalY = seatPlan ? seatPlan.slot.y : targetY;

      const npc = this._spawnNPC(def, {
        initialLoad: false,
        startX: portal.x,
        startY: portal.y
      });
      if (npc) {
        npc.commuteState = 'entering';
        npc.pendingBenchSeat = seatPlan || null;
        npc.destX = finalX;
        npc.destY = finalY;
        npc.waypoints = this._buildSidewalkWaypoints(portal.x, portal.y, finalX, finalY);
        npc.waypointIdx = 0;
        if (npc.body) npc.body.setAlpha(0.2);
        if (npc.shadow) npc.shadow.setAlpha(0.15);
      }
    }
  }

  _isExteriorMap() {
    const id = this._currentLayout?.id || this.scene?._mapManager?.currentMapId || '';
    return this._currentLayout?.type !== 'interior' && (id === 'town_hub' || id === 'kota_pusat' || id === 'distrik_kampus');
  }

  _pickLogicalPortal(refX, refY) {
    const mapId = this._currentLayout?.id || this.scene?._mapManager?.currentMapId || 'town_hub';
    const ts = 32;
    const pool = (EXTERIOR_PORTALS[mapId] || []).map(p => ({ x: p.x * ts, y: p.y * ts, kind: p.kind }));

    // Filter portals that are reasonably separated (90..480px) so the walk looks genuinely visible & natural!
    let best = null;
    let bestScore = Infinity;
    for (const p of pool) {
      const d = Math.hypot(p.x - refX, p.y - refY);
      const penalty = d < 85 ? (220 - d) : (d > 480 ? (d - 420) * 1.3 : 0);
      const score = d + penalty;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (best) return best;
    return { x: Math.max(32, refX - 180), y: refY, kind: 'edge' };
  }

  _buildSidewalkWaypoints(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    if (dx < 26 || dy < 26) {
      return [{ x: toX, y: toY }];
    }
    // Crisp L-shaped sidewalk turn (horizontal boulevard first, then vertical approach)
    return [
      { x: toX, y: fromY },
      { x: toX, y: toY }
    ];
  }

  /**
   * Check whether an outdoor bench lies nearby (`<= 215px`) with an empty seat slot.
   * Limits NPC occupancy to AT MOST 1 NPC per 2-seat bench so the player ALWAYS has
   * a free seat right next to them for Shared Bench sitting & dialogue!
   */
  _findBestBenchForPosition(px, py, npcId = '', preferSitBias = false) {
    if (!this._outdoorBenches || this._outdoorBenches.length === 0) return null;
    const maxRadius = preferSitBias ? 215 : 190;
    let best = null;
    let bestDist = maxRadius;

    for (const b of this._outdoorBenches) {
      // Skip if any NPC already occupies or is walking to sit on this bench (leave 1 seat free for Player!)
      const takenCount = this.npcs.filter(n =>
        n.def?.id !== npcId &&
        ((n.seatedBench && n.seatedBench.id === b.id) || (n.pendingBenchSeat && n.pendingBenchSeat.bench.id === b.id))
      ).length;
      if (takenCount >= 1) continue;

      const d = Math.hypot(b.x - px, b.y - py);
      if (d < bestDist) {
        bestDist = d;
        // Pick seat 0 by default so player naturally takes seat 1 beside them
        best = { bench: b, slotIdx: 0, slot: b.slots[0] };
      }
    }
    return best;
  }

  _seatNpcOnBench(npc, bench, slotIdx = 0) {
    if (!npc || !bench || !bench.slots?.[slotIdx]) return;
    const slot = bench.slots[slotIdx];
    npc.seatedBench = bench;
    npc.seatedSlotIdx = slotIdx;
    npc.x = slot.x;
    npc.y = slot.y;

    // v18.1 True Multi-Angle NPC Seated Poses (10-frame 480x64 action sheet):
    //   Frame 7 = Sit Front (down), Frame 8 = Sit Side-Right (flipX for left), Frame 9 = Sit Back (up)
    const facing = bench.facing || 'down';
    let sitFrame = 7;
    let flipX = false;
    if (facing === 'right') { sitFrame = 8; flipX = false; }
    else if (facing === 'left') { sitFrame = 8; flipX = true; }
    else if (facing === 'up') { sitFrame = 9; flipX = false; }

    const actKey = npc.actionTextureKey;
    if (npc.body && actKey && this.scene.textures.exists(actKey)) {
      const tex = this.scene.textures.get(actKey);
      const total = tex ? Math.max(1, tex.frameTotal - 1) : 3;
      const safeFrame = total >= 10 ? sitFrame : Math.min(2, total - 1);
      npc.body.setTexture(actKey, safeFrame);
      npc.body.setFlipX(flipX);
      npc.body.setOrigin(0.5, 1.0);
    }
    if (npc.body) {
      npc.body.setPosition(slot.x, slot.y);
      npc.body.setDepth(slot.depth ?? (slot.y + 4));
      npc.body.setAlpha(1);
    }
    if (npc.shadow) {
      npc.shadow.setPosition(slot.x, slot.y + 1);
      npc.shadow.setDepth((slot.depth ?? slot.y) - 2);
      npc.shadow.setAlpha(0.22);
    }
    this._syncNpcBubblesPosition(npc);
  }

  _unseatNpc(npc) {
    if (!npc || !npc.seatedBench) return;
    const stand = npc.seatedBench.standPos || { x: npc.x, y: npc.y + 14 };
    npc.seatedBench = null;
    npc.seatedSlotIdx = -1;
    npc.x = stand.x;
    npc.y = stand.y;
    if (npc.body && npc.baseTextureKey && this.scene.textures.exists(npc.baseTextureKey)) {
      npc.body.setTexture(npc.baseTextureKey, 0);
      npc.body.setFlipX(false);
    }
    if (npc.shadow) npc.shadow.setAlpha(0.44);
    this._syncNpcPositionVisuals(npc);
  }

  /**
   * Return all NPCs currently seated on a given outdoor bench ID.
   */
  getBenchOccupants(benchId) {
    if (!benchId) return [];
    return this.npcs.filter(n => n.seatedBench && n.seatedBench.id === benchId);
  }

  /**
   * Return live interactive NPCs with their real-time pixel coordinates
   * (so walking canonical NPCs can be greeted anywhere along their street path!).
   */
  getLiveInteractiveNPCs() {
    const out = [];
    for (const n of this.npcs) {
      if (n.decorative || !n.def) continue;
      out.push({
        ...n.def,
        pixelX: n.x,
        pixelY: n.y,
        sleeping: Boolean(n.sleeping),
        commuting: Boolean(n.commuteState),
        seated: Boolean(n.seatedBench)
      });
    }
    return out;
  }

  _resolveAnimatedTexture(def) {
    const scene = this.scene;
    const id = def.id;
    const assetId = def.assetId;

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
      npc_prof_darmawan: 'npc_prof_darmawan',
      npc_darmawan: 'npc_prof_darmawan',
      npc_alya: 'npc_alya',
      npc_pak_slamet: 'npc_satpam_kampus',
      npc_slamet: 'npc_satpam_kampus',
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

  _spawnNPC(def, opts = {}) {
    const scene = this.scene;
    const ts = 32;
    const destX = def.x * ts + ts / 2;
    const destY = def.y * ts + ts / 2;
    const x = opts.startX ?? destX;
    const y = opts.startY ?? destY;

    // ── SPECIAL CASE: Sleeping Parents (Ibu & Ayah tucked into master bed, 22:00–05:00) ──
    if (def.sleeping) {
      if (!this._sharedParentBedSprite && scene.textures.exists('furn_kasur_ortu_tidur')) {
        const bedSprite = scene.add.image(14.0 * ts, 5.5 * ts, 'furn_kasur_ortu_tidur');
        bedSprite.setOrigin(0.5, 1.0);
        bedSprite.setDepth(5.5 * ts + 1);
        this._sharedParentBedSprite = bedSprite;
      }

      const bx = (def.bedSide === 'right' ? 14.85 : 13.15) * ts;
      const by = 2.55 * ts;
      let bubble = null;
      if (scene.textures.exists('ui_bubble_sleep')) {
        bubble = scene.add.sprite(bx, by, 'ui_bubble_sleep', 0);
        bubble.setOrigin(0.5, 1.0);
        bubble.setDepth(650);
      }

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

      const entry = {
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
        destX: x,
        destY: y,
        sleeping: true,
        interactRadius: 74,
        inRange: false,
        autoOpened: false,
        idleState: null,
        commuteState: null,
        seatedBench: null
      };
      this.npcs.push(entry);
      return entry;
    }

    // Grounded Stardew-style soft drop shadow
    const shadow = scene.add.ellipse(x, y + 3, 24, 10, 0x160E0A, 0.44);
    shadow.setStrokeStyle(1, 0x0B0705, 0.22);
    shadow.setDepth(y + 13);

    // NPC Sprite or Fallback Container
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

    const actionTextureKey = (textureKey && scene.textures.exists(`${textureKey}_act`))
      ? `${textureKey}_act`
      : null;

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
      if (body && def.flipX && typeof body.setFlipX === 'function') {
        body.setFlipX(true);
      }
      const entry = {
        def,
        body,
        shadow,
        baseTextureKey: textureKey,
        actionTextureKey,
        label: null,
        bubble: null,
        promptBubble: null,
        x,
        y,
        destX,
        destY,
        decorative: true,
        inRange: false,
        autoOpened: false,
        idleState,
        commuteState: null,
        waypoints: [],
        waypointIdx: 0,
        walkSpeed: 44 + Math.random() * 12,
        walkAnimTimer: 0,
        walkStep: 0,
        pausedForGreeting: false,
        seatedBench: null,
        seatedSlotIdx: -1,
        pendingBenchSeat: null
      };
      this.npcs.push(entry);
      return entry;
    }

    // Animated Pixel Speech Bubble (`• • •`) above interactive NPCs — NO text nameplate!
    const bubbleOffsetY = isChibi6 ? 58 : 62;
    const bubbleBaseY = y - bubbleOffsetY;
    let bubble = null;
    if (scene.textures.exists('ui_bubble_chat')) {
      bubble = scene.add.sprite(x + 2, bubbleBaseY, 'ui_bubble_chat', 0);
      bubble.setOrigin(0.5, 1.0);
      bubble.setDepth(650);
    }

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

    const entry = {
      def,
      body,
      shadow,
      baseTextureKey: textureKey,
      actionTextureKey,
      label: null,
      bubble,
      bubbleType: 'chat',
      bubbleOffsetY,
      bubbleBaseY,
      bubblePhaseMs: Math.floor(Math.random() * 1200),
      promptBubble,
      x,
      y,
      destX,
      destY,
      sleeping: false,
      interactRadius: 54,
      inRange: false,
      autoOpened: false,
      idleState,
      commuteState: null,
      waypoints: [],
      waypointIdx: 0,
      walkSpeed: 48 + Math.random() * 8,
      walkAnimTimer: 0,
      walkStep: 0,
      pausedForGreeting: false,
      seatedBench: null,
      seatedSlotIdx: -1,
      pendingBenchSeat: null
    };
    this.npcs.push(entry);
    return entry;
  }

  _syncNpcBubblesPosition(npc) {
    if (!npc) return;
    const bOff = npc.bubbleOffsetY || 58;
    npc.bubbleBaseY = npc.y - bOff;
    if (npc.bubble && npc.bubble.active) {
      npc.bubble.x = npc.x + 2;
    }
    if (npc.promptBubble && npc.promptBubble.active) {
      npc.promptBubble.x = npc.x + 2;
      npc.promptBubble.y = npc.bubbleBaseY - 30;
    }
  }

  _syncNpcPositionVisuals(npc) {
    if (!npc) return;
    const isChibi6 = Boolean(npc.idleState?.isChibi6);
    if (npc.body && npc.body.active) {
      npc.body.setPosition(npc.x, isChibi6 ? npc.y + 3 : npc.y + 4);
      npc.body.setDepth(npc.y + 14);
    }
    if (npc.shadow && npc.shadow.active) {
      npc.shadow.setPosition(npc.x, npc.y + 3);
      npc.shadow.setDepth(npc.y + 13);
    }
    this._syncNpcBubblesPosition(npc);
  }

  /**
   * Advance walking animation & movement for a commuting NPC (entering, relocating, or leaving).
   * Returns `true` if the NPC finished leaving and should be removed from `this.npcs`.
   */
  _updateNpcCommute(npc, dtMs, time) {
    if (!npc.commuteState) return false;
    if (npc.pausedForGreeting) {
      // Freeze walk & show natural standing idle while greeting player on the street!
      if (npc.body && npc.baseTextureKey && npc.body.texture?.key !== npc.baseTextureKey && this.scene.textures.exists(npc.baseTextureKey)) {
        npc.body.setTexture(npc.baseTextureKey, 0);
      }
      this._updateNpcIdle(npc, time);
      return false;
    }

    const wp = npc.waypoints?.[npc.waypointIdx];
    if (!wp) {
      return this._finishNpcCommute(npc);
    }

    const dx = wp.x - npc.x;
    const dy = wp.y - npc.y;
    const dist = Math.hypot(dx, dy);
    const step = (npc.walkSpeed || 48) * (dtMs / 1000);

    if (dist <= Math.max(3, step * 1.15)) {
      npc.x = wp.x;
      npc.y = wp.y;
      npc.waypointIdx++;
      this._syncNpcPositionVisuals(npc);
      if (npc.waypointIdx >= npc.waypoints.length) {
        return this._finishNpcCommute(npc);
      }
    } else {
      npc.x += (dx / dist) * step;
      npc.y += (dy / dist) * step;
      this._syncNpcPositionVisuals(npc);

      // v18.1 True 4-Direction Walking Animation (ZERO crab-walking!):
      //   10-frame action sheet: 0/1=WalkDown, 2/3=WalkUp, 4/5/6=WalkSideRight (flipX for Left!)
      npc.walkAnimTimer = (npc.walkAnimTimer || 0) + dtMs;
      if (npc.walkAnimTimer >= 145) {
        npc.walkAnimTimer = 0;
        npc.walkStep = ((npc.walkStep || 0) + 1) % 4;
      }

      const isHorizontal = Math.abs(dx) >= Math.abs(dy);
      if (npc.body && npc.actionTextureKey && this.scene.textures.exists(npc.actionTextureKey)) {
        const step = npc.walkStep || 0;
        if (isHorizontal) {
          // Strict 90-degree side profile walking left or right!
          const sideFrames = [4, 5, 6, 5];
          const fr = sideFrames[step];
          if (npc.body.texture?.key !== npc.actionTextureKey || Number(npc.body.frame?.name) !== fr) {
            npc.body.setTexture(npc.actionTextureKey, fr);
          }
          if (typeof npc.body.setFlipX === 'function') {
            npc.body.setFlipX(dx < 0);
          }
        } else if (dy < 0) {
          // Walking UP/NORTH (back of head & outfit)
          const upFrames = [2, 3, 2, 3];
          const fr = upFrames[step];
          if (npc.body.texture?.key !== npc.actionTextureKey || Number(npc.body.frame?.name) !== fr) {
            npc.body.setTexture(npc.actionTextureKey, fr);
          }
          if (typeof npc.body.setFlipX === 'function') {
            npc.body.setFlipX(false);
          }
        } else {
          // Walking DOWN/SOUTH (front stride -> neutral -> opposite stride -> neutral)
          if (typeof npc.body.setFlipX === 'function') {
            npc.body.setFlipX(false);
          }
          if (step === 0 || step === 2) {
            const fr = step === 0 ? 0 : 1;
            if (npc.body.texture?.key !== npc.actionTextureKey || Number(npc.body.frame?.name) !== fr) {
              npc.body.setTexture(npc.actionTextureKey, fr);
            }
          } else if (npc.baseTextureKey && this.scene.textures.exists(npc.baseTextureKey)) {
            if (npc.body.texture?.key !== npc.baseTextureKey || Number(npc.body.frame?.name) !== 0) {
              npc.body.setTexture(npc.baseTextureKey, 0);
            }
          }
        }
      }
      if (npc.body) npc.body.setScale(1, 1);
    }

    // Smooth fade-in on arrival out of door/edge, smooth fade-out entering door/edge!
    if (npc.body) {
      if (npc.commuteState === 'entering' && npc.body.alpha < 1) {
        const na = Math.min(1, npc.body.alpha + dtMs / 420);
        npc.body.setAlpha(na);
        if (npc.shadow) npc.shadow.setAlpha(0.44 * na);
      } else if (npc.commuteState === 'leaving') {
        const distEnd = Math.hypot((npc.destX ?? npc.x) - npc.x, (npc.destY ?? npc.y) - npc.y);
        if (distEnd < 32) {
          const na = Math.max(0.08, distEnd / 32);
          npc.body.setAlpha(na);
          if (npc.shadow) npc.shadow.setAlpha(0.44 * na);
        }
      }
    }

    this._updateBubbleAnim(npc, time);
    return false;
  }

  _finishNpcCommute(npc) {
    if (npc.commuteState === 'leaving') {
      this._destroyNpcVisuals(npc);
      return true; // remove from array
    }

    // Arrived at scheduled destination!
    npc.commuteState = null;
    npc.waypoints = [];
    npc.waypointIdx = 0;
    if (npc.body) npc.body.setAlpha(1);
    if (npc.shadow) npc.shadow.setAlpha(0.44);

    if (npc.pendingBenchSeat) {
      const { bench, slotIdx } = npc.pendingBenchSeat;
      npc.pendingBenchSeat = null;
      this._seatNpcOnBench(npc, bench, slotIdx);
    } else if (npc.body && npc.baseTextureKey && this.scene.textures.exists(npc.baseTextureKey)) {
      npc.body.setTexture(npc.baseTextureKey, 0);
      npc.body.setFlipX(Boolean(npc.def?.flipX));
      this._syncNpcPositionVisuals(npc);
    }
    return false;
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
    const bobPeriod = isSleep ? 2100 : 1450;
    const bobAmp = isSleep ? 2.6 : 1.8;
    npc.bubble.y = npc.bubbleBaseY + Math.sin((t / bobPeriod) * Math.PI * 2) * bobAmp;
    const targetScale = npc.inRange ? 1.16 : 1.0;
    if (npc.bubble.scaleX !== targetScale) {
      npc.bubble.setScale(targetScale);
    }
  }

  _updateNpcIdle(npc, time) {
    this._updateBubbleAnim(npc, time);

    const st = npc.idleState;
    if (!st || !npc.body) return;

    // Gentle peaceful breathing wave while seated on an outdoor bench!
    if (npc.seatedBench) {
      const phase = ((time + st.breathOffsetMs) % (st.breathPeriodMs * 1.15)) / (st.breathPeriodMs * 1.15);
      const breathWave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
      npc.body.setScale(1.006 - breathWave * 0.014, 0.996 + breathWave * 0.024);
      return;
    }

    if (!st.hasIdleAnim || typeof npc.body.setFrame !== 'function') return;

    // Ensure standing idle texture is active
    if (npc.baseTextureKey && npc.body.texture?.key !== npc.baseTextureKey && this.scene.textures.exists(npc.baseTextureKey)) {
      npc.body.setTexture(npc.baseTextureKey, 0);
      st.lastFrame = -1;
    }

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

    if (time >= st.nextGestureAt) {
      st.gestureUntil = time + 820 + Math.random() * 440;
      st.nextGestureAt = time + 4200 + Math.random() * 3600;
      st.gestureFrame = (st.isChibi6 && Math.random() < 0.5) ? 5 : 3;
    }

    const phase = ((time + st.breathOffsetMs) % st.breathPeriodMs) / st.breathPeriodMs;
    const breathWave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);

    let nextFrame = 0;
    if (st.isChibi6 && npc.inRange && !npc.decorative) {
      nextFrame = 4;
    } else if (time < st.blinkUntil) {
      nextFrame = 2;
    } else if (time < st.gestureUntil) {
      nextFrame = st.gestureFrame || 3;
    } else {
      nextFrame = breathWave >= 0.48 ? 1 : 0;
    }

    if (nextFrame !== st.lastFrame) {
      st.lastFrame = nextFrame;
      npc.body.setFrame(nextFrame);
    }

    const boost = nextFrame === 4 ? 1.15 : 1.0;
    const sx = 1.012 - breathWave * 0.026 * boost;
    const sy = 0.992 + breathWave * 0.042 * boost;
    npc.body.setScale(sx, sy);
    if (npc.shadow && typeof npc.shadow.setScale === 'function') {
      npc.shadow.setScale(1.02 - breathWave * 0.09, 1.0);
    }
  }

  _updateNpcUmbrella(npc, showUmbrella) {
    if (!npc || npc.sleeping || !this._isExteriorMap()) {
      if (npc?.umbrella) npc.umbrella.setVisible(false);
      return;
    }
    if (!showUmbrella) {
      if (npc.umbrella) npc.umbrella.setVisible(false);
      return;
    }
    if (!npc.umbrella && this.scene?.add) {
      const palette = [0x3B82F6, 0xEC4899, 0x10B981, 0xF59E0B, 0x8B5CF6, 0x0EA5E9];
      const seedStr = String(npc.def?.id || '');
      let hash = 0;
      for (let i = 0; i < seedStr.length; i++) hash = (hash + seedStr.charCodeAt(i)) % palette.length;
      const color = palette[hash];
      const g = this.scene.add.graphics();
      g.fillStyle(0x4A2C16, 1);
      g.fillRect(-1, -18, 2, 19);
      g.fillStyle(color, 0.96);
      g.fillEllipse(0, -16, 30, 12);
      g.fillStyle(0xFFFFFF, 0.28);
      g.fillEllipse(-4, -19, 10, 4);
      g.lineStyle(1.5, 0x1F2937, 0.72);
      g.strokeEllipse(0, -16, 30, 12);
      npc.umbrella = g;
    }
    if (npc.umbrella) {
      npc.umbrella.setVisible(true);
      npc.umbrella.setPosition(npc.x, npc.y - (npc.seatedBench ? 24 : 30));
      npc.umbrella.setDepth(npc.y + 22);
    }
  }

  /**
   * Called every frame in World.update
   * @param {number} time
   * @param {object} player - PlayerController
   * @param {number} [delta=16]
   * @param {object} [weather=null]
   */
  update(time, player, delta = 16, weather = null) {
    if (!player) return;
    const dtMs = Math.min(Math.max(delta || 16, 0), 100);
    const showUmbrella = Boolean(weather?.isRainy && this._isExteriorMap());

    if (this._sharedParentBedSprite && this._sharedParentBedSprite.active) {
      const sleepWave = 0.5 - 0.5 * Math.cos((time / 2400) * Math.PI * 2);
      this._sharedParentBedSprite.setScale(1.0, 1.0 + sleepWave * 0.018);
    }

    const px = player.x;
    const py = player.y;
    const uiContainer = document.getElementById('ui-container') || document.body;

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];

      if (npc.commuteState) {
        const shouldRemove = this._updateNpcCommute(npc, dtMs, time);
        if (shouldRemove) {
          this.npcs.splice(i, 1);
          continue;
        }
      } else {
        this._updateNpcIdle(npc, time);
      }

      this._updateNpcUmbrella(npc, showUmbrella);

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

        if ((keyEDown || keySpaceDown) && !isNPCDialogOpen() && !player.isSitting) {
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
    if (id === 'npc_prof_darmawan' || id === 'npc_darmawan') return 'dia_prof_darmawan';
    if (id === 'npc_alya') return 'dia_alya_kampus';
    if (id === 'npc_pak_slamet' || id === 'npc_slamet') return 'dia_pak_slamet';
    return null;
  }

  openDialog(npc, container) {
    this.activeNpc = npc;

    // 1. Sleeping Parents -> warm solo Player monologue (does NOT wake parents!)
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

    // 2. v18.0 Commuting / Walking Canonical NPC -> flowing choice-less Street Greeting, then resume walking!
    if (npc?.commuteState) {
      npc.pausedForGreeting = true;
      if (npc.body && this.scene?._player && typeof npc.body.setFlipX === 'function') {
        npc.body.setFlipX(this.scene._player.x < npc.x);
      }
      const greeting = buildStreetGreeting(npc.def?.id, npc.def?.name, this._greetingCursor++);
      showQuickDialogue({
        ...greeting,
        onClose: () => {
          npc.pausedForGreeting = false;
          this.activeNpc = null;
        }
      });
      return;
    }

    // 2b. v24.0 Interactive Peer Campus Students (colorful & hijab students — portraitless warm chat!)
    if (npc?.def?.interactivePeer) {
      if (npc?.body && !npc.seatedBench && this.scene?.tweens) {
        const baseY = npc.y + (npc.idleState?.isChibi6 ? 3 : 4);
        this.scene.tweens.killTweensOf(npc.body);
        npc.body.y = baseY;
        this.scene.tweens.add({
          targets: npc.body,
          y: baseY - 3,
          duration: 100,
          yoyo: true,
          ease: 'Quad.easeOut',
          onComplete: () => { if (npc.body) npc.body.y = baseY; },
        });
      }
      const peerChat = buildCampusPeerDialogue(npc.def, this._greetingCursor++);
      showQuickDialogue({
        ...peerChat,
        onClose: () => {
          this.activeNpc = null;
        }
      });
      return;
    }

    // 3. Charming Stardew-style friendly micro-hop when greeted (skip hop if seated on bench!)
    if (npc?.body && !npc.seatedBench && this.scene?.tweens) {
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
      () => { },
      () => {
        this.activeNpc = null;
      }
    );
  }
}

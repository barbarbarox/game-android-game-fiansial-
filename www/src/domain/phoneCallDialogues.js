/**
 * phoneCallDialogues.js — Personalized Indonesian NPC Phone Call Engine (Life Journey v19.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Behavior:
 *  - Player chooses any unlocked canonical NPC inside the HarmoniOS "Telepon" app.
 *  - Between 22:00 and 04:59 (jam 10 malam ke atas): call rings unanswered -> returns
 *    a natural solo player line ("Nggak diangkat, dia lagi tidur mungkin...") tailored per NPC.
 *  - Between 05:00 and 21:59: looks up the NPC's LIVE real-time whereabouts via `getNpcLocation`
 *    and builds a charismatic, personality-rich Indonesian phone conversation asking where they are!
 *  - Special awareness:
 *      * If player is in the SAME map/building as the NPC -> playful reaction ("Lah kita kan lagi satu tempat!").
 *      * If NPC is currently off-map resting at home -> warm answer explaining they're resting at home.
 *      * If NPC hasn't been met yet (`NPC_INTRO_GATES`, e.g. Budi/Rani before School) -> `callable: false`.
 */

import { NPC_REGISTRY } from './affinity.js';
import { getNpcLocation, NPC_INTRO_GATES, MAP_LABELS } from './npcSchedule.js';

export const PHONE_SLEEP_START_MIN = 22 * 60; // 22:00 (jam 10 malam)
export const PHONE_WAKE_MIN = 5 * 60;         // 05:00 pagi

/**
 * Determine whether the given in-game clock falls inside sleeping / do-not-disturb hours (22:00 – 04:59).
 */
export function isPhoneSleepHour(clock = {}) {
  const rawMin = clock.timeOfDay ?? (clock.gameMinutes ?? 480);
  const minuteOfDay = ((Math.floor(rawMin) % 1440) + 1440) % 1440;
  return minuteOfDay >= PHONE_SLEEP_START_MIN || minuteOfDay < PHONE_WAKE_MIN;
}

/**
 * Check if a canonical NPC's phone number is already unlocked in the player's contacts.
 */
export function canCallNpc(npcId, state = {}) {
  const meta = NPC_REGISTRY[npcId];
  if (!meta) return { ok: false, reason: 'Kontak tidak ditemukan.' };

  const isPostSma = state?.lifeStage?.stage === 'post_sma';
  const seen = state?.story?.seenChapters || [];
  const gate = NPC_INTRO_GATES[npcId];
  if (!isPostSma && gate && !seen.includes(gate.chapterId)) {
    return {
      ok: false,
      locked: true,
      reason: 'Belum punya nomornya — kenalan dulu di SMA Negeri 1!'
    };
  }
  return { ok: true, locked: false, reason: '' };
}

/**
 * Personality profiles for ALL 15 canonical NPCs!
 * Each profile defines:
 *  - ask: Player's natural opening question in-character ("Assalamualaikum Bud! Lu di mana sekarang?")
 *  - replyAt: (placeLabel, activity) => NPC's lively, non-robotic answer giving exact live location!
 *  - replySameMap: (placeLabel) => playful answer when player is literally in the same map/room!
 *  - replyHomeRest: () => answer when NPC is currently off-map resting at home (before 22:00)
 *  - closePlayer: Player's natural wrap-up line
 *  - noAnswerSleep: Solo player monologue when calling at >= 22:00 ("Nggak diangkat, lagi tidur mungkin...")
 */
const PHONE_PROFILES = {
  npc_budi: {
    ask: 'Assalamualaikum Bud! Lu lagi di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam bro! Gue lagi di ${place} nih, lagi ${act.toLowerCase()}. Lu mau nyusul ke sini?`,
    replySameMap: (place) => `Lah kocak lu {player}, gue kan juga lagi di ${place} sekarang! Coba tengok sekitar deh, hahaha!`,
    replyHomeRest: () => 'Waalaikumsalam {player}! Gue udah di rumah nih lagi rebahan santai. Besok ketemu lagi ya bro!',
    closePlayer: 'Oke siap Bud, mantap! Makasih infonya ya, nanti gue samperin.',
    noAnswerSleep: 'Tut... tut... Nggak diangkat nih. Udah jam 10 malam lebih, si Budi pasti udah molor duluan...'
  },
  npc_rani: {
    ask: 'Halo Ran! Kamu lagi di mana sekarang?',
    replyAt: (place, act) => `Hai {player}! Aku sekarang lagi di ${place}, kebetulan lagi ${act.toLowerCase()}. Ada apa nih, mau ketemu?`,
    replySameMap: (place) => `Eh {player}, aku juga lagi di ${place} lho sekarang! Cari aja aku di sekitar sini, hehe.`,
    replyHomeRest: () => 'Hai {player}! Aku udah pulang ke rumah nih buat istirahat dan beres-beres. Besok kita ngobrol lagi ya!',
    closePlayer: 'Oke Ran, makasih banyak ya! Nanti aku mampir ke sana kalau sempat.',
    noAnswerSleep: 'Tut... tut... Nggak diangkat, Rani lagi tidur mungkin karena udah malam banget.'
  },
  npc_ibu: {
    ask: 'Assalamualaikum Bu, ini {player}. Ibu lagi di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam Nak! Ibu lagi di ${place} nih, lagi ${act.toLowerCase()}. Kamu sendiri udah makan belum, Nak?`,
    replySameMap: (place) => `Lho Nak, Ibu kan lagi di ${place} sama kamu juga sekarang! Sini samperin Ibu langsung aja, hehe.`,
    replyHomeRest: () => 'Waalaikumsalam Nak, Ibu lagi istirahat sebentar di rumah. Hati-hati ya kamu di luar.',
    closePlayer: 'Iya Bu, makasih ya. Aku jaga diri kok, nanti aku pulang!',
    noAnswerSleep: 'Nggak diangkat... Udah jam 10 malam lebih, Ibu pasti udah tidur pulas. Nggak usah diganggu deh.'
  },
  npc_ayah: {
    ask: 'Assalamualaikum Yah! Ayah lagi di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam {player}. Ayah sekarang lagi di ${place}, lagi ${act.toLowerCase()}. Ada keperluan apa, Nak?`,
    replySameMap: (place) => `Haha, Ayah kan juga lagi di ${place}, {player}. Langsung ngobrol aja yuk, nggak usah pakai pulsa!`,
    replyHomeRest: () => 'Waalaikumsalam Nak, Ayah lagi santai di rumah. Jangan lupa atur waktu dan keuanganmu baik-baik ya.',
    closePlayer: 'Cuma mau cek kabar Ayah aja kok. Semangat terus ya, Yah!',
    noAnswerSleep: 'Nggak diangkat... Ayah pasti udah tidur karena capek seharian. Besok pagi aja baru ngobrol lagi.'
  },
  npc_pak_anto: {
    ask: 'Halo Pak Anto! Bapak lagi bertugas di mana sekarang?',
    replyAt: (place, act) => `Halo {player}! Bapak lagi di ${place} nih, lagi ${act.toLowerCase()}. Lingkungan aman terkendali!`,
    replySameMap: (place) => `Wah, Bapak juga lagi di ${place} nih, Nak! Coba jalan sedikit pasti ketemu Bapak di sekitar sini.`,
    replyHomeRest: () => 'Halo {player}, Bapak lagi istirahat sebentar sebelum lanjut ronda nanti. Tetap waspada di jalan ya!',
    closePlayer: 'Siap Pak Anto! Terima kasih banyak ya Pak, sehat selalu!',
    noAnswerSleep: 'Tut... tut... Nggak diangkat nih. Pak Anto mungkin lagi istirahat tidur atau HP-nya di-silent.'
  },
  npc_coach_tegar: {
    ask: 'Halo Coach Tegar! Lagi di mana nih sekarang, Coach?',
    replyAt: (place, act) => `Yo {player}! Coach lagi di ${place} sekarang, lagi ${act.toLowerCase()}! Mau latihan bareng? Gas ke sini!`,
    replySameMap: (place) => `Wahaha bro, Coach juga ada di ${place} nih! Lihat sekitar, jangan cuma lihat layar HP terus!`,
    replyHomeRest: () => 'Yo {player}! Coach lagi recovery di rumah nih biar otot besok fresh lagi. Jangan lupa minum air putih!',
    closePlayer: 'Siap Coach! OTW jaga stamina, makasih ya Coach!',
    noAnswerSleep: 'Nggak diangkat... Coach Tegar disiplin banget soal jam tidur, jam segini pasti udah tidur biar recovery maksimal!'
  },
  npc_ustadz_farhan: {
    ask: 'Assalamualaikum Ustadz Farhan, mohon maaf mengganggu. Ustadz sedang di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam warahmatullah, {player}. Alhamdulillah saya sedang di ${place}, sedang ${act.toLowerCase()}. Silakan mampir bila senggang.`,
    replySameMap: (place) => `Waalaikumsalam {player}, kebetulan saya juga berada di ${place} sekarang. Mari langsung bertemu saja ya.`,
    replyHomeRest: () => 'Waalaikumsalam {player}, saya sedang istirahat di kediaman. InsyaAllah besok bertemu lagi di Masjid.',
    closePlayer: 'Baik Ustadz, terima kasih banyak. Wassalamualaikum.',
    noAnswerSleep: 'Nggak diangkat... Sudah malam banget, Ustadz Farhan pasti sedang beristirahat tidur.'
  },
  npc_sri: {
    ask: 'Halo Bu Sri! Ibu lagi di mana sekarang?',
    replyAt: (place, act) => `Eh {player}! Ibu lagi di ${place} nih, lagi ${act.toLowerCase()}. Laper ya? Mampir sini dong!`,
    replySameMap: (place) => `Lho {player}, Ibu kan ada di ${place} juga! Sini langsung ke depan Ibu aja, hehe.`,
    replyHomeRest: () => 'Halo Nak, kantin sudah tutup jadi Ibu lagi istirahat di rumah buat belanja besok pagi.',
    closePlayer: 'Hehe iya Bu Sri, makasih infonya! Sehat-sehat terus ya Bu!',
    noAnswerSleep: 'Tut... tut... Nggak diangkat, Bu Sri pasti udah tidur karena besok subuh harus siapin bahan kantin.'
  },
  npc_kasir_mini: {
    ask: 'Halo Bang Rian! Lagi di mana sekarang?',
    replyAt: (place, act) => `Halo {player}! Gue lagi shift di ${place} nih, lagi ${act.toLowerCase()}. Butuh camilan atau minuman dingin?`,
    replySameMap: (place) => `Waduh {player}, lu lagi di ${place} juga kan? Sini aja langsung ke meja kasir, haha!`,
    replyHomeRest: () => 'Halo {player}! Shift gue udah kelar nih, lagi santai di rumah. Besok pagi baru buka lagi ya!',
    closePlayer: 'Oke siap Bang Rian! Nanti gue mampir kalau butuh belanja.',
    noAnswerSleep: 'Nggak diangkat... Udah lewat jam 10 malam, Rian pasti udah pulang dan lagi tidur sekarang.'
  },
  npc_mbak_maya: {
    ask: 'Halo Mbak Maya! Mbak lagi di mana sekarang?',
    replyAt: (place, act) => `Hai {player}! Mbak lagi di ${place} nih, lagi ${act.toLowerCase()}. Mau mampir cek skincare atau perawatan?`,
    replySameMap: (place) => `Eh {player}, kita lagi sama-sama di ${place} lho! Sini langsung ngobrol aja yuk!`,
    replyHomeRest: () => 'Hai {player}! Butik sudah tutup nih, Mbak lagi beauty rest di rumah. Besok mampir ya!',
    closePlayer: 'Siap Mbak Maya! Makasih ya, nanti aku mampir!',
    noAnswerSleep: 'Nggak diangkat... Mbak Maya pasti udah tidur biar kulit tetap fresh, udah jam 10 malam lebih soalnya.'
  },
  npc_bang_dodi: {
    ask: 'Halo Bang Dodi! Lagi stand by di mana sekarang, Bang?',
    replyAt: (place, act) => `Siap {player}! Abang lagi di ${place} nih, lagi ${act.toLowerCase()}. Bensin motor aman nggak tuh?`,
    replySameMap: (place) => `Haha, Abang kan ada di ${place} juga bro! Coba lirik area pompa, Abang di sini kok!`,
    replyHomeRest: () => 'Halo {player}, Abang lagi off-shift istirahat di rumah nih. Besok pagi ketemu di SPBU ya!',
    closePlayer: 'Aman Bang Dodi! Makasih ya Bang, semangat kerjanya!',
    noAnswerSleep: 'Tut... tut... Nggak diangkat nih. Bang Dodi kayaknya lagi tidur atau istirahat malam.'
  },
  npc_operator_game: {
    ask: 'Halo Kak Riko! Lagi di mana nih sekarang?',
    replyAt: (place, act) => `Yo {player}! Gue lagi di ${place}, lagi ${act.toLowerCase()}. Mesin arcade lagi seger-segernya nih, mau mampir?`,
    replySameMap: (place) => `Woi {player}, gue di ${place} juga nih! Samperin konter aja langsung, haha!`,
    replyHomeRest: () => 'Yo {player}, Pixel Arena belum buka / udah tutup nih, gue lagi istirahat di rumah. Besok mampir ya!',
    closePlayer: 'Siap Kak Riko! Makasih ya, nanti aku main kalau waktu & anggaran aman!',
    noAnswerSleep: 'Nggak diangkat... Jam 10 malam lebih, Kak Riko udah tutup arcade dan lagi tidur mungkin.'
  },
  npc_bu_ratna: {
    ask: 'Assalamualaikum Bu Ratna! Ibu sedang di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam {player}! Ibu sedang di ${place} nih, lagi ${act.toLowerCase()}. Ada hal yang mau ditanyakan soal hunian?`,
    replySameMap: (place) => `Lho {player}, Ibu juga sedang di ${place} sekarang! Mari langsung bertemu saja, Nak.`,
    replyHomeRest: () => 'Waalaikumsalam {player}, Ibu sedang istirahat di rumah sekarang. Besok pagi baru keliling kos & apartemen lagi.',
    closePlayer: 'Baik Bu Ratna, terima kasih banyak infonya!',
    noAnswerSleep: 'Nggak diangkat... Sudah malam banget, Bu Ratna pasti sedang tidur istirahat.'
  },
  npc_pak_hendra: {
    ask: 'Halo Pak Hendra, selamat menyapa. Bapak sedang berada di mana sekarang?',
    replyAt: (place, act) => `Halo {player}. Saya sedang di ${place}, saat ini sedang ${act.toLowerCase()}. Kalau ada urusan karier atau shift kerja, silakan mampir.`,
    replySameMap: (place) => `Halo {player}, kebetulan saya juga sedang di ${place} sekarang. Silakan langsung hampiri saya ya.`,
    replyHomeRest: () => 'Halo {player}, saya sudah di rumah beristirahat selepas jam kerja. Kita lanjut diskusi di hari kerja ya.',
    closePlayer: 'Baik Pak Hendra, terima kasih waktunya!',
    noAnswerSleep: 'Tut... tut... Nggak diangkat. Sudah lewat jam 10 malam, Pak Hendra pasti sudah tidur istirahat.'
  },
  npc_kak_nadia: {
    ask: 'Halo Kak Nadia! Kakak lagi di mana sekarang?',
    replyAt: (place, act) => `Hai {player}! Aku lagi di ${place} nih, lagi ${act.toLowerCase()}. Mau diskusi soal kuliah atau belajar bareng?`,
    replySameMap: (place) => `Eh {player}, aku juga lagi di ${place} sekarang lho! Yuk langsung ngobrol di sini aja!`,
    replyHomeRest: () => 'Hai {player}! Aku udah balik ke kos buat istirahat & baca jurnal santai. Besok ketemu di kampus ya!',
    closePlayer: 'Siap Kak Nadia! Makasih banyak ya, semangat terus!',
    noAnswerSleep: 'Nggak diangkat... Sudah lewat jam 10 malam, Kak Nadia mungkin sudah tidur.'
  },
  npc_prof_darmawan: {
    ask: 'Assalamualaikum Prof. Darmawan, mohon maaf mengganggu. Prof sedang berada di mana saat ini?',
    replyAt: (place, act) => `Waalaikumsalam, {player}. Saya sedang di ${place}, sedang ${act.toLowerCase()}. Silakan datang jika ada yang ingin didiskusikan soal kuliah atau skripsi.`,
    replySameMap: (place) => `Oh {player}, kebetulan saya juga sedang di ${place} sekarang. Silakan langsung hampiri saya ya.`,
    replyHomeRest: () => 'Waalaikumsalam {player}, saya sedang beristirahat di rumah. Kita bimbingan lagi di kampus besok ya.',
    closePlayer: 'Baik Prof, terima kasih banyak atas waktunya. Wassalamualaikum.',
    noAnswerSleep: 'Tidak diangkat... Sudah lewat pukul 22:00, Prof. Darmawan pasti sedang beristirahat.'
  },
  npc_alya: {
    ask: 'Halooo Alya! Kamu lagi di mana nih sekarang?',
    replyAt: (place, act) => `Hai {player}!! Aku lagi di ${place} nih, lagi ${act.toLowerCase()}! Yuk nyusul ke sini biar seru!`,
    replySameMap: (place) => `Loh {player}, aku kan lagi di ${place} juga! Cari aja rambut pink yang paling nyala, haha!`,
    replyHomeRest: () => 'Hai {player}! Aku udah di kos nih lagi rebahan habis rapat UKM. Besok ngumpul lagi di Student Center ya!',
    closePlayer: 'Sip Alya! Semangat terus ya, nanti aku samperin!',
    noAnswerSleep: 'Tut... tut... Nggak diangkat nih. Kayaknya Alya udah tidur pulas habis sibuk seharian ngurus UKM.'
  },
  npc_pak_slamet: {
    ask: 'Assalamualaikum Pak Slamet! Bapak lagi jaga di mana sekarang?',
    replyAt: (place, act) => `Waalaikumsalam, {player}! Bapak selalu stand by di ${place}, lagi ${act.toLowerCase()}. Kampus aman terkendali!`,
    replySameMap: (place) => `Wahaha {player}, Bapak ada di dekat gerbang ${place} ini! Sini mampir ngobrol sebentar!`,
    replyHomeRest: () => 'Waalaikumsalam {player}, kebetulan Bapak sedang jeda sebentar. Nanti balik lagi ke pos gerbang!',
    closePlayer: 'Siap Pak Slamet! Sehat selalu ya Pak, makasih banyak!',
    noAnswerSleep: 'Nggak diangkat... Mungkin Pak Slamet lagi keliling cek kunci gedung atau istirahat sebentar di pos.'
  }
};

/**
 * Build the complete live phone call dialogue payload for a canonical NPC!
 *
 * Returns:
 *  - `{ answered: false, lines: [...], showNpcPortrait: false, npcId, npcName }` when >= 22:00 / < 05:00
 *  - `{ answered: true, lines: [...], showNpcPortrait: true, npcId, npcName, location }` when awake (05:00..21:59)
 */
export function buildPhoneCallDialogue(npcId, state = {}, options = {}) {
  const meta = NPC_REGISTRY[npcId];
  const npcName = meta?.name || 'Teman';
  const clock = state?.clock || { day: 1, month: 1, year: 1, timeOfDay: 480 };
  const currentMapId = state?.currentMap || options.currentMapId || 'home';
  const profile = PHONE_PROFILES[npcId] || {
    ask: `Halo ${npcName}! Lagi di mana sekarang?`,
    replyAt: (place, act) => `Halo {player}! Aku lagi di ${place}, lagi ${act.toLowerCase()}.`,
    replySameMap: (place) => `Eh {player}, aku juga lagi di ${place} sekarang!`,
    replyHomeRest: () => 'Halo {player}, aku lagi istirahat di rumah nih.',
    closePlayer: `Oke siap ${npcName}, makasih infonya ya!`,
    noAnswerSleep: `Nggak diangkat... ${npcName} lagi tidur mungkin karena sudah jam 10 malam lebih.`
  };

  // 1. Night / Sleeping Hours (>= 22:00 or < 05:00) -> Unanswered!
  if (isPhoneSleepHour(clock)) {
    return {
      answered: false,
      sleeping: true,
      npcId,
      npcName,
      showNpcPortrait: false,
      lines: [
        {
          speaker: 'player',
          text: profile.noAnswerSleep,
          playerExpression: 'thinking'
        }
      ]
    };
  }

  // 2. Awake Hours (05:00–21:59) -> Look up LIVE single-source-of-truth NPC schedule!
  const loc = getNpcLocation(npcId, clock, {
    tutorialActive: Boolean(state?.tutorial?.active && !state?.tutorial?.completed),
    tutorialStepId: options.tutorialStepId || '',
    seenChapters: state?.story?.seenChapters || [],
    lifeStage: state?.lifeStage?.stage || 'sma'
  });

  // Also check if NPC is marked sleeping in their schedule slot (safety guard)
  if (loc?.sleeping) {
    return {
      answered: false,
      sleeping: true,
      npcId,
      npcName,
      showNpcPortrait: false,
      lines: [
        {
          speaker: 'player',
          text: profile.noAnswerSleep,
          playerExpression: 'thinking'
        }
      ]
    };
  }

  let npcReply = '';
  if (!loc) {
    npcReply = profile.replyHomeRest();
  } else if (loc.mapId === currentMapId) {
    npcReply = profile.replySameMap(loc.mapLabel || MAP_LABELS[loc.mapId] || loc.mapId);
  } else {
    const placeLabel = loc.mapLabel || MAP_LABELS[loc.mapId] || loc.mapId;
    const actText = loc.activity || 'beraktivitas';
    npcReply = profile.replyAt(placeLabel, actText);
  }

  return {
    answered: true,
    sleeping: false,
    npcId,
    npcName,
    location: loc,
    showNpcPortrait: true,
    lines: [
      {
        speaker: 'player',
        text: profile.ask,
        playerExpression: 'happy',
        expression: 'neutral'
      },
      {
        speaker: 'npc',
        speakerName: `${npcName} (Telepon)`,
        text: npcReply,
        expression: 'happy',
        playerExpression: 'happy'
      },
      {
        speaker: 'player',
        text: profile.closePlayer,
        playerExpression: 'happy',
        expression: 'happy'
      }
    ]
  };
}

/**
 * livingWorldDialogues.js — Natural Indonesian Street Greetings & Shared Bench Dialogues (v18.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Covers:
 *  1. Flowing, choice-less Street Greetings when player bumps into a commuting canonical NPC.
 *  2. Warm character-specific Shared Bench Dialogues (WITH anime portrait) for known NPCs.
 *  3. Portraitless Shared Bench Dialogues (dialogue box ONLY, NO NPC portrait) for
 *     unknown/decorative citizens, dynamically tailored by citizen persona (Mas/Mbak/Pak/Bu/Nek/Bang/Dek).
 */

/**
 * Resolve friendly Indonesian honorific & nameplate for any decorative ambient citizen assetId/id.
 */
export function getCitizenPersona(citizenId = '', assetId = '') {
  const key = `${citizenId} ${assetId}`.toLowerCase();
  if (key.includes('nenek')) return { call: 'Nek', label: 'Nenek Warga' };
  if (key.includes('ojol')) return { call: 'Bang', label: 'Abang Ojol' };
  if (key.includes('bapak')) return { call: 'Pak', label: 'Bapak Warga' };
  if (key.includes('ibu')) return { call: 'Bu', label: 'Ibu Warga' };
  if (key.includes('anak')) return { call: 'Dek', label: 'Anak Kampung' };
  if (key.includes('hijab') || key.includes('cewek') || key.includes('wanita') || key.includes('mahasiswi') || key.includes('gym_wanita') || key.includes('siswa_2') || key.includes('siswa_4') || key.includes('siswa_6')) {
    return { call: 'Mbak', label: 'Warga' };
  }
  return { call: 'Mas', label: 'Warga' };
}

/**
 * Portraitless shared-bench dialogue when sitting next to an unknown/decorative citizen.
 * Returns { lines, showNpcPortrait: false, npcName }.
 */
export function buildStrangerBenchDialogue(citizenDef = {}, seed = 0) {
  const persona = getCitizenPersona(citizenDef.id, citizenDef.assetId);
  const c = persona.call;
  const variants = [
    [
      { speaker: 'player', text: `Permisi ${c}, kursi sebelahnya kosong kan?` },
      { speaker: 'npc', speakerName: persona.label, text: 'Oh iya kosong kok, silakan duduk aja santai!' }
    ],
    [
      { speaker: 'player', text: `Boleh numpang duduk di sini, ${c}?` },
      { speaker: 'npc', speakerName: persona.label, text: 'Boleh banget, monggo! Lumayan adem buat istirahat bentar.' }
    ],
    [
      { speaker: 'player', text: `Maaf ${c}, bangku sebelahnya lagi dipakai nggak ya?` },
      { speaker: 'npc', speakerName: persona.label, text: 'Enggak kok, kosong dari tadi. Sini duduk aja!' }
    ],
    [
      { speaker: 'player', text: `Permisi ${c}, ikut duduk sebentar ya.` },
      { speaker: 'npc', speakerName: persona.label, text: 'Silakan, silakan. Nyantai aja sambil lihat suasana sekitar.' }
    ]
  ];
  const idx = Math.abs(Math.floor(seed)) % variants.length;
  return {
    lines: variants[idx],
    npcName: persona.label,
    showNpcPortrait: false
  };
}

/**
 * Character-specific shared-bench dialogues for known canonical NPCs (WITH anime portrait!).
 */
const KNOWN_BENCH_LINES = {
  npc_budi: [
    [
      { speaker: 'player', text: 'Bud, sebelahnya kosong kan?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Yoi, kosong melompong! Sini duduk, lumayan buat ngaso bentar.', expression: 'happy', playerExpression: 'happy' }
    ],
    [
      { speaker: 'player', text: 'Eh Bud, numpang duduk di sebelah ya!', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Gas aja kali, kayak sama siapa aja. Enak nih anginnya sepoi-sepoi.', expression: 'proud', playerExpression: 'happy' }
    ]
  ],
  npc_rani: [
    [
      { speaker: 'player', text: 'Ran, kursi sebelahnya kosong ya?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Kosong kok, {player}! Sini duduk aja, suasananya lagi enak banget.', expression: 'happy', playerExpression: 'happy' }
    ],
    [
      { speaker: 'player', text: 'Boleh ikut duduk di sini, Ran?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Boleh banget dong! Lumayan istirahat kaki sebentar sambil ngobrol ringan.', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_pak_anto: [
    [
      { speaker: 'player', text: 'Permisi Pak Anto, boleh ikut duduk di sebelahnya?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Eh {player}, silakan duduk! Bapak juga lagi istirahat bentar habis keliling.', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_coach_tegar: [
    [
      { speaker: 'player', text: 'Coach, sebelahnya kosong ya? Ikut duduk bentar dong!', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Mantap, sini duduk! Recovery sejenak itu bagian dari latihan juga, bro!', expression: 'proud', playerExpression: 'happy' }
    ]
  ],
  npc_bu_ratna: [
    [
      { speaker: 'player', text: 'Permisi Bu Ratna, boleh numpang duduk di sebelahnya?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Oh silakan, {player}! Kebetulan Ibu lagi cari angin sebentar di luar.', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_pak_hendra: [
    [
      { speaker: 'player', text: 'Permisi Pak Hendra, bangku sebelahnya kosong?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Kosong, silakan duduk {player}. Sekali-kali lepas pandang dari layar kantor memang perlu.', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_kak_nadia: [
    [
      { speaker: 'player', text: 'Kak Nadia, boleh ikut duduk di sebelahnya?', playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: 'Sini-sini, kosong kok! Enak banget ya duduk santai di luar sambil rehat pikiran.', expression: 'happy', playerExpression: 'happy' }
    ]
  ]
};

export function buildKnownNpcBenchDialogue(npcId, npcName = 'Teman', seed = 0) {
  const pool = KNOWN_BENCH_LINES[npcId];
  if (pool && pool.length > 0) {
    const lines = pool[Math.abs(Math.floor(seed)) % pool.length];
    return { lines, npcId, npcName, showNpcPortrait: true };
  }
  return {
    lines: [
      { speaker: 'player', text: `Permisi ${npcName}, kursi sebelahnya kosong kan?`, playerExpression: 'happy', expression: 'happy' },
      { speaker: 'npc', text: `Kosong kok, {player}! Sini duduk santai bareng.`, expression: 'happy', playerExpression: 'happy' }
    ],
    npcId,
    npcName,
    showNpcPortrait: true
  };
}

/**
 * Flowing, choice-less Street Greetings when player interacts with a canonical NPC
 * who is currently WALKING / COMMUTING to or from their scheduled location!
 */
export const STREET_GREETINGS = {
  npc_budi: [
    [
      { speaker: 'npc', text: 'Eh {player}! Kebetulan ketemu di jalan. Gue lagi buru-buru ke tujuan dulu nih, nanti ngobrol lagi ya!', expression: 'happy', playerExpression: 'happy' },
      { speaker: 'player', text: 'Siap Bud, hati-hati di jalan!', playerExpression: 'happy', expression: 'happy' }
    ],
    [
      { speaker: 'npc', text: 'Woi {player}! Lagi jalan santai juga? Gue duluan ke sana ya, nanti nyusul aja kalau senggang!', expression: 'proud', playerExpression: 'happy' }
    ]
  ],
  npc_rani: [
    [
      { speaker: 'npc', text: 'Hai {player}! Lagi di jalan juga ternyata. Aku mau cepat sampai dulu ya, nanti kita ngobrol santai lagi!', expression: 'happy', playerExpression: 'happy' },
      { speaker: 'player', text: 'Oke Ran, hati-hati ya!', playerExpression: 'happy', expression: 'happy' }
    ],
    [
      { speaker: 'npc', text: 'Eh ketemu {player}! Semangat buat aktivitas hari ini ya, aku lanjut jalan dulu!', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_pak_anto: [
    [
      { speaker: 'npc', text: 'Eh {player}! Bapak lagi jalan keliling cek keamanan kampung. Hati-hati di jalan ya, Nak!', expression: 'happy', playerExpression: 'happy' },
      { speaker: 'player', text: 'Siap Pak Anto, terima kasih ya Pak!', playerExpression: 'happy', expression: 'happy' }
    ],
    [
      { speaker: 'npc', text: 'Pagi-siang-sore kampung harus tetap aman! Bapak lanjut jalan patroli dulu ya, {player}.', expression: 'proud', playerExpression: 'happy' }
    ]
  ],
  npc_coach_tegar: [
    [
      { speaker: 'npc', text: 'Wih {player}! Jangan lupa jaga postur pas jalan—itu latihan ringan juga! Coach lanjut ke lokasi dulu ya!', expression: 'proud', playerExpression: 'happy' },
      { speaker: 'player', text: 'Siap Coach, semangat terus!', playerExpression: 'happy', expression: 'proud' }
    ]
  ],
  npc_bu_ratna: [
    [
      { speaker: 'npc', text: 'Halo {player}! Ibu lagi mau cek bangunan sebelah dulu ya, nanti kalau butuh apa-apa mampir aja.', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_pak_hendra: [
    [
      { speaker: 'npc', text: 'Halo {player}, ketemu di luar kantor nih. Saya lagi jalan menuju lokasi dulu, sukses selalu ya!', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_kak_nadia: [
    [
      { speaker: 'npc', text: 'Hai {player}! Lagi melangkah cepat biar nggak telat agenda nih. Nanti kalau ketemu lagi kita diskusi santai ya!', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_ibu: [
    [
      { speaker: 'npc', text: 'Eh {player}, Ibu lagi mau jalan sebentar ya Nak. Jangan lupa makan tepat waktu!', expression: 'happy', playerExpression: 'happy' }
    ]
  ],
  npc_ayah: [
    [
      { speaker: 'npc', text: 'Ayah jalan dulu ya, {player}. Tetap semangat dan jaga diri baik-baik!', expression: 'proud', playerExpression: 'happy' }
    ]
  ],
  npc_ustadz_farhan: [
    [
      { speaker: 'npc', text: 'Assalamualaikum {player}, semoga harimu penuh berkah. Saya lanjut melangkah dulu ya.', expression: 'happy', playerExpression: 'happy' }
    ]
  ]
};

export function buildStreetGreeting(npcId, npcName = 'Teman', seed = 0) {
  const pool = STREET_GREETINGS[npcId];
  if (pool && pool.length > 0) {
    const lines = pool[Math.abs(Math.floor(seed)) % pool.length];
    return { lines, npcId, npcName, showNpcPortrait: true };
  }
  return {
    lines: [
      { speaker: 'npc', text: `Hai {player}! Lagi jalan menuju tujuan dulu nih, nanti kita ngobrol lagi ya!`, expression: 'happy', playerExpression: 'happy' }
    ],
    npcId,
    npcName,
    showNpcPortrait: true
  };
}

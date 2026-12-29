/**
 * activityMoments.js — Interactive Activity Micro-Moments (Life Journey v14.0).
 * Pure domain module (zero DOM / Phaser dependencies).
 *
 * Breaks up time-skip monotony with short, witty, human Indonesian micro-vignettes
 * right after study, work, gym, or arcade sessions. Zero wiki-speak, zero lecturing.
 */

export const ACTIVITY_MOMENTS = {
  study: [
    {
      id: 'study_catatan_teman',
      title: 'Catatan Fotokopian Tipis',
      prompt: 'Tengah jam pelajaran, teman sebangkumu bisik-bisik pinjam catatan rumus karena bukunya ketinggalan di rumah.',
      choices: [
        {
          id: 'pinjamkan',
          label: 'Pinjamkan & bantu jelaskan singkat',
          badge: '-4 Energi · Komunikasi',
          energyDelta: -4,
          stats: { komunikasi: 2, kerjaTim: 1 },
          affinity: { npcId: 'npc_budi', points: 5 },
          reaction: 'Dia langsung mengangguk lega. Waktu menjelaskan ulang, ternyata rumusnya malah makin nempel di kepalamu sendiri.'
        },
        {
          id: 'fokus_sendiri',
          label: 'Foto halamannya, lalu lanjut fokus',
          badge: 'Kecerdasan',
          energyDelta: 0,
          stats: { kecerdasan: 2 },
          reaction: 'Cepat dan praktis. Kamu sempat merapikan dua bab tambahan sebelum bel istirahat berbunyi.'
        }
      ]
    },
    {
      id: 'study_kuis_dadakan',
      title: 'Kuis Dadakan Sebelum Bel',
      prompt: 'Sepuluh menit sebelum bubar, guru melempar satu soal bonus di papan tulis. Satu kelas mendadak hening melihat meja masing-masing.',
      choices: [
        {
          id: 'maju_papan',
          label: 'Angkat tangan & coba kerjakan di depan',
          badge: '-5 Energi · Berani',
          energyDelta: -5,
          stats: { kecerdasan: 2, komunikasi: 2 },
          reaction: 'Tangan sempat sedikit gemetar pegang spidol, tapi hasil akhirnya pas. Seisi kelas ikut lega karena jam pelajaran langsung ditutup.'
        },
        {
          id: 'hitung_di_buku',
          label: 'Kerjakan tenang di buku catatan sendiri',
          badge: 'Fokus',
          energyDelta: 0,
          stats: { kecerdasan: 2 },
          reaction: 'Begitu jawabannya dibahas, coretanmu ternyata cocok. Lumayan buat modal ulangan minggu depan.'
        }
      ]
    },
    {
      id: 'study_perpus_hujan',
      title: 'Pojok Buku Lama',
      prompt: 'Di sela rak buku, kamu menemukan majalah ekonomi lama yang halamannya penuh coretan stabilo alumni tahun lalu.',
      choices: [
        {
          id: 'baca_teliti',
          label: 'Baca bagian studi kasus usaha kecilnya',
          badge: '-3 Energi · Finansial',
          energyDelta: -3,
          stats: { finansial: 2, kecerdasan: 1 },
          reaction: 'Isinya jauh lebih membumi daripada buku teori—ternyata banyak warung tumbang bukan karena sepi, tapi karena uang pribadi dan modal tercampur.'
        },
        {
          id: 'salin_ringkas',
          label: 'Catat poin pentingnya di HP lalu istirahat',
          badge: '+4 Energi',
          energyDelta: 4,
          stats: { kecerdasan: 1 },
          reaction: 'Mata terasa lebih segar setelah rehat lima menit sambil menyandarkan punggung ke rak kayu.'
        }
      ]
    },
    {
      id: 'study_patungan_print',
      title: 'Patungan Cetak Ringkasan',
      prompt: 'Rani mengajak patungan Rp5.000 buat fotokopi ringkasan soal ujian dari kakak tingkat biar belajar lebih terarah.',
      choices: [
        {
          id: 'ikut_patungan',
          label: 'Ikut patungan',
          badge: '-Rp5.000 · Kecerdasan',
          cashDelta: -5000,
          categoryId: 'sekolah',
          description: 'Patungan fotokopi ringkasan ujian',
          stats: { kecerdasan: 3 },
          affinity: { npcId: 'npc_rani', points: 6 },
          reaction: 'Ringkasannya rapi banget—ada tanda soal mana yang sering bikin anak kelas 12 kecele.'
        },
        {
          id: 'rangkum_sendiri',
          label: 'Rangkum sendiri pakai buku catatan',
          badge: 'Hemat · -4 Energi',
          energyDelta: -4,
          stats: { kecerdasan: 2, finansial: 1 },
          reaction: 'Agak pegal nulis tangan, tapi uang Rp5.000 aman dan kamu hafal letak tiap rumus di bukumu.'
        }
      ]
    },
    {
      id: 'study_kasus_darurat',
      title: 'Studi Kasus Akhir Bulan',
      prompt: 'Di sesi diskusi kelas, guru bertanya: kalau punya sisa Rp500.000 di akhir bulan, langkah paling aman buat anak muda itu ditaruh di mana?',
      choices: [
        {
          id: 'jawab_darurat',
          label: 'Jawab: simpan terpisah sebagai dana darurat dulu',
          badge: 'Finansial · Kecerdasan',
          energyDelta: -2,
          stats: { finansial: 2, kecerdasan: 2 },
          affinity: { npcId: 'npc_rani', points: 5 },
          reaction: 'Rani langsung mengangguk setuju dari bangku depan. Guru menambahkan bahwa rasa aman dari simpanan darurat bikin keputusan lain jauh lebih jernih.'
        },
        {
          id: 'jawab_modal_kecil',
          label: 'Jawab: sebagian ditabung, sisanya buat beli buku latihan',
          badge: 'Komunikasi · Kecerdasan',
          energyDelta: -2,
          stats: { kecerdasan: 2, komunikasi: 2 },
          reaction: 'Jawabanmu memancing diskusi seru sekelas tentang bedanya belanja konsumtif dan belanja yang menaikkan kemampuan diri.'
        }
      ]
    }
  ],

  work: [
    {
      id: 'work_jam_sibuk',
      title: 'Antrean Mendadak Memanjang',
      prompt: 'Lima belas menit menjelang pergantian shift, rombongan pelanggan datang bersamaan dan rekan sebelahmu mulai kewalahan.',
      choices: [
        {
          id: 'bantu_backup',
          label: 'Bantu bagi tugas sampai antrean reda',
          badge: '-6 Energi · Bonus Tip',
          energyDelta: -6,
          cashDelta: 15000,
          description: 'Tip lembur jam sibuk',
          stats: { kerjaTim: 2, komunikasi: 1 },
          reaction: 'Keringat sempat menetes, tapi antrean beres tanpa ada yang komplain. Rekanmu tersenyum lega dan menyelipkan bagian uang tip.'
        },
        {
          id: 'jaga_pos_sendiri',
          label: 'Pertahankan ritme di pos sendiri biar rapi',
          badge: 'Stabil',
          energyDelta: 0,
          stats: { finansial: 1, kerjaTim: 1 },
          reaction: 'Catatan transaksi di posmu bersih tanpa satu pun salah hitung saat serah terima shift.'
        }
      ]
    },
    {
      id: 'work_kopi_rekan',
      title: 'Tawaran Kopi Sachet & Gorengan',
      prompt: 'Di ruang istirahat belakang, seorang senior menawarkan kopi sachet hangat sambil curhat soal cara mengatur gaji bulanan pertamanya dulu.',
      choices: [
        {
          id: 'dengarkan_curhat',
          label: 'Duduk sebentar & dengarkan ceritanya',
          badge: '+5 Energi · Komunikasi',
          energyDelta: 5,
          stats: { komunikasi: 2, finansial: 1 },
          reaction: 'Ternyata hampir semua orang pernah kaget saat pertama kali harus bayar sewa dan listrik sendiri. Obrolannya bikin beban di bahu terasa lebih ringan.'
        },
        {
          id: 'rapikan_meja',
          label: 'Sambil bereskan berkas yang tersisa',
          badge: 'Kecerdasan',
          energyDelta: -2,
          stats: { kecerdasan: 2 },
          reaction: 'Berkas esok pagi sudah tersusun urut; kerjaan besok dijamin jauh lebih mulus.'
        }
      ]
    },
    {
      id: 'work_selisih_nota',
      title: 'Selisih Kecil di Nota',
      prompt: 'Saat mengecek ulang daftar transaksi, kamu menemukan selisih catat Rp10.000 yang hampir luput dari laporan harian.',
      choices: [
        {
          id: 'lacak_sampai_ketemu',
          label: 'Telusuri struk satu per satu sampai ketemu',
          badge: '-5 Energi · Finansial',
          energyDelta: -5,
          stats: { finansial: 3, kecerdasan: 1 },
          affinity: { npcId: 'npc_pak_hendra', points: 6 },
          reaction: 'Ketemu—hanya salah ketik satu angka di baris tengah. Atasan sempat melirik dan mengangguk singkat tanda puas.'
        },
        {
          id: 'tandai_catatan',
          label: 'Tandai dengan memo untuk dicek bareng',
          badge: 'Kerja Tim',
          energyDelta: 0,
          stats: { kerjaTim: 2 },
          reaction: 'Jujur dan transparan. Tim pagi langsung tahu baris mana yang perlu dicocokkan ulang.'
        }
      ]
    },
    {
      id: 'work_pelanggan_bingung',
      title: 'Pelanggan Lansia Kebingungan',
      prompt: 'Seorang bapak tua terlihat ragu-ragu membaca papan layanan karena tulisannya terlalu kecil.',
      choices: [
        {
          id: 'pandu_sabar',
          label: 'Hampiri & jelaskan pelan-pelan',
          badge: '-3 Energi · Ramah',
          energyDelta: -3,
          stats: { komunikasi: 3 },
          reaction: 'Bapak itu mengucapkan terima kasih berkali-kali sebelum pulang. Suasana kerja hari ini mendadak terasa jauh lebih hangat.'
        },
        {
          id: 'tunjukkan_brosur',
          label: 'Berikan brosur huruf besar dari meja depan',
          badge: 'Praktis',
          energyDelta: 0,
          stats: { komunikasi: 1, kerjaTim: 1 },
          reaction: 'Cepat tertolong dan antrean di belakangnya tetap bergerak lancar.'
        }
      ]
    },
    {
      id: 'work_revisi_mepet',
      title: 'Revisi Mendadak Sebelum Pulang',
      prompt: 'Tiga puluh menit menjelang jam pulang, atasan meminta pengecekan ulang satu tabel angka yang besok pagi mau dipresentasikan.',
      choices: [
        {
          id: 'lembur_singkat',
          label: 'Tuntaskan lembur singkat sampai rapi',
          badge: '-6 Energi · +Rp35.000',
          energyDelta: -6,
          cashDelta: 35000,
          description: 'Insentif lembur revisi laporan',
          stats: { finansial: 2, kerjaTim: 2 },
          affinity: { npcId: 'npc_pak_hendra', points: 6 },
          reaction: 'Agak menghela napas panjang, tapi begitu tabelnya beres, Pak Hendra mengangguk pelan dan langsung mencairkan insentif lembur.'
        },
        {
          id: 'susun_prioritas',
          label: 'Tandai bagian krusialnya untuk diselesaikan pagi besok',
          badge: 'Jaga Energi · Finansial',
          energyDelta: 0,
          stats: { finansial: 2, komunikasi: 1 },
          reaction: 'Kamu menjelaskan batas waktunya dengan sopan. Tenaga tersimpan dan catatan rapi siap lanjut esok hari.'
        }
      ]
    }
  ],

  gym: [
    {
      id: 'gym_rep_terakhir',
      title: 'Dua Repetisi Terakhir',
      prompt: 'Lengan sudah terasa panas dan napas mulai pendek, tapi tinggal dua repetisi lagi sebelum set terakhir selesai.',
      choices: [
        {
          id: 'dorong_tuntas',
          label: 'Tarik napas & tuntaskan dengan teknik benar',
          badge: '-5 Energi · Kekuatan',
          energyDelta: -5,
          stats: { kekuatan: 3 },
          affinity: { npcId: 'npc_coach_tegar', points: 5 },
          reaction: 'Tuntas! Otot memang pegal, tapi rasa puas waktu menaruh beban kembali ke rak tidak tergantikan.'
        },
        {
          id: 'atur_napas',
          label: 'Turunkan beban sedikit & jaga postur',
          badge: 'Aman · Penampilan',
          energyDelta: -1,
          stats: { kekuatan: 1, penampilan: 2 },
          reaction: 'Postur bahu tetap tegap dan tidak ada cedera. Latihan besok masih bisa jalan mulus.'
        }
      ]
    },
    {
      id: 'gym_spotting_member',
      title: 'Diminta Jadi Spotter Sebentar',
      prompt: 'Pengunjung di sebelahmu melambaikan tangan, minta tolong jaga keseimbangan barbel sebentar untuk satu set.',
      choices: [
        {
          id: 'bantu_spot',
          label: 'Bantu jaga & kasih aba-aba napas',
          badge: '-3 Energi · Kerja Tim',
          energyDelta: -3,
          stats: { kerjaTim: 2, komunikasi: 2 },
          reaction: 'Selesai set, kalian sempat tukar cerita soal rutinitas pagi. Ternyata suasana gym jadi makin akrab kalau saling sapa.'
        },
        {
          id: 'panggil_coach',
          label: 'Panggilkan Coach Tegar biar makin aman',
          badge: 'Aman',
          energyDelta: 0,
          stats: { komunikasi: 1, kekuatan: 1 },
          reaction: 'Coach Tegar langsung sigap mengawasi, dan kamu bisa lanjut peregangan tanpa terburu-buru.'
        }
      ]
    },
    {
      id: 'gym_peregangan',
      title: 'Pendinginan Setelah Keringatan',
      prompt: 'Latihan inti selesai. Di sudut matras masih kosong dan angin kipas terasa sejuk banget.',
      choices: [
        {
          id: 'stretching_penuh',
          label: 'Luangkan 10 menit peregangan penuh',
          badge: '+6 Energi · Penampilan',
          energyDelta: 6,
          stats: { penampilan: 2, kekuatan: 1 },
          reaction: 'Bahu yang tadinya kaku langsung terasa enteng. Besok pagi badan nggak bakal terlalu kaget.'
        },
        {
          id: 'plank_bonus',
          label: 'Tambah plank 60 detik sebelum pulang',
          badge: '-4 Energi · Kekuatan',
          energyDelta: -4,
          stats: { kekuatan: 2, penampilan: 1 },
          reaction: 'Perut bergetar di detik terakhir, tapi berhasil bertahan sampai hitungan habis!'
        }
      ]
    },
    {
      id: 'gym_air_mineral',
      title: 'Tenggorokan Kering di Akhir Sesi',
      prompt: 'Keringat bercucuran setelah sesi latihan. Di kulkas depan ada minuman isotonik dingin seharga Rp8.000, atau dispenser air putih gratis.',
      choices: [
        {
          id: 'air_dispenser',
          label: 'Isi ulang air putih dingin dari dispenser',
          badge: 'Gratis · +5 Energi',
          energyDelta: 5,
          stats: { finansial: 1, kekuatan: 1 },
          reaction: 'Segar dan gratis. Ternyata air putih dingin saja sudah cukup banget buat balikin tenaga.'
        },
        {
          id: 'beli_isotonik',
          label: 'Beli minuman isotonik dingin',
          badge: '-Rp8.000 · +12 Energi',
          cashDelta: -8000,
          categoryId: 'gym',
          description: 'Minuman isotonik setelah gym',
          energyDelta: 12,
          stats: { kekuatan: 1 },
          reaction: 'Langsung plong sampai tenggorokan! Tenaga terasa cepat kembali.'
        }
      ]
    },
    {
      id: 'gym_tantangan_coach',
      title: 'Tantangan Satu Set Ekstra',
      prompt: 'Coach Tegar melirik dari sisi matras sambil tersenyum lebar—menantangmu menambah satu set terakhir dengan tempo lambat.',
      choices: [
        {
          id: 'terima_tantangan',
          label: 'Terima tantangan dengan napas terkontrol',
          badge: '-5 Energi · Kekuatan',
          energyDelta: -5,
          stats: { kekuatan: 3, kerjaTim: 1 },
          affinity: { npcId: 'npc_coach_tegar', points: 6 },
          reaction: 'Lengan serasa kebakar, tapi tepukan mantap Coach Tegar di bahumu bikin senyum tak bisa disembunyikan.'
        },
        {
          id: 'cukup_porsi',
          label: 'Cukup sesuai porsi hari ini biar tidak cedera',
          badge: 'Aman · Penampilan',
          energyDelta: 2,
          stats: { kekuatan: 1, penampilan: 1 },
          reaction: 'Coach justru mengacungkan jempol—tahu batas badan sendiri itu bagian paling penting dari latihan jangka panjang.'
        }
      ]
    }
  ],

  arcade: [
    {
      id: 'arcade_mabar_kompak',
      title: 'Ronde Penentu 10 Detik Terakhir',
      prompt: 'Layar arcade menyala merah—skor timmu tinggal selisih dua poin di sepuluh detik terakhir ronde!',
      choices: [
        {
          id: 'umpan_teman',
          label: 'Umpan cepat ke posisi teman yang kosong',
          badge: 'Kerja Tim',
          energyDelta: -2,
          stats: { kerjaTim: 3, komunikasi: 1 },
          affinity: { npcId: 'npc_budi', points: 5 },
          reaction: 'Gol di detik terakhir! Beberapa anak yang nonton di belakang langsung ikut bersorak.'
        },
        {
          id: 'terobos_sendiri',
          label: 'Baca pola lawan & selesaikan sendiri',
          badge: 'Kecerdasan',
          energyDelta: -3,
          stats: { kecerdasan: 2, kerjaTim: 1 },
          reaction: 'Timing tombolnya pas banget. Layar menampilkan rekor skor baru hari ini!'
        }
      ]
    },
    {
      id: 'arcade_tombol_macet',
      title: 'Anak Kecil Kesulitan di Mesin Sebelah',
      prompt: 'Seorang anak SD di mesin sebelah tampak kebingungan memahami arah tombol di level pertamanya.',
      choices: [
        {
          id: 'ajarkan_sebentar',
          label: 'Bantu arahkan pelan-pelan dua menit',
          badge: 'Komunikasi',
          energyDelta: -2,
          stats: { komunikasi: 3 },
          affinity: { npcId: 'npc_operator_game', points: 5 },
          reaction: 'Begitu karakternya berhasil lompat, senyum anak itu langsung lebar banget. Kak Riko dari meja kasir ikut mengacungkan jempol.'
        },
        {
          id: 'kasih_semangat',
          label: 'Tepuk bahu & kasih semangat singkat',
          badge: '+3 Energi',
          energyDelta: 3,
          stats: { komunikasi: 1 },
          reaction: 'Dia mengangguk mantap dan langsung mencoba lagi. Mood-mu ikut naik melihatnya.'
        }
      ]
    },
    {
      id: 'arcade_rematch',
      title: 'Tantangan Rematch Gratis',
      prompt: 'Lawan tandingmu barusan ketagihan dan mengajak satu ronde tanding cepat pakai koin cadangannya.',
      choices: [
        {
          id: 'terima_rematch',
          label: 'Terima tantangan—seru-seruan sekalian',
          badge: '-5 Energi · Kerja Tim',
          energyDelta: -5,
          stats: { kerjaTim: 2, komunikasi: 2 },
          reaction: 'Pertandingan berlangsung sengit sambil ketawa bareng. Lumayan buat melepas penat tanpa keluar biaya tambahan.'
        },
        {
          id: 'cukup_hari_ini',
          label: 'Cukup dulu, tahu batas waktu main',
          badge: '+5 Energi · Disiplin',
          energyDelta: 5,
          stats: { finansial: 2 },
          reaction: 'Pulang tepat waktu pas hati lagi senang, tanpa kebablasan sampai sore.'
        }
      ]
    },
    {
      id: 'arcade_es_teh',
      title: 'Tenggorokan Kering Habis Teriak',
      prompt: 'Selesai main, tenggorokan agak serak karena ikut heboh bersorak di ronde penutup.',
      choices: [
        {
          id: 'beli_es_teh',
          label: 'Beli es teh tawar dingin di konter',
          badge: '-Rp5.000 · +8 Energi',
          cashDelta: -5000,
          categoryId: 'jajan',
          description: 'Es teh di Pixel Arena',
          energyDelta: 8,
          stats: { komunikasi: 1 },
          reaction: 'Es batu gemericik di gelas bikin kepala langsung adem lagi.'
        },
        {
          id: 'tahan_sampai_rumah',
          label: 'Minum nanti di rumah saja biar irit',
          badge: 'Hemat',
          energyDelta: 0,
          stats: { finansial: 1 },
          reaction: 'Dompet tetap utuh sesuai rencana anggaran minggu ini.'
        }
      ]
    },
    {
      id: 'arcade_strategi_tim',
      title: 'Pola Bos Terakhir',
      prompt: 'Di babak bos terakhir, timmu sempat kalah dua kali berturut-turut dan suasana mulai sedikit tegang.',
      choices: [
        {
          id: 'atur_formasi',
          label: 'Tenangkan tim & bagi peran serang-bertahan',
          badge: '-3 Energi · Kerja Tim',
          energyDelta: -3,
          stats: { kerjaTim: 3, komunikasi: 2 },
          affinity: { npcId: 'npc_rani', points: 5 },
          reaction: 'Begitu ada yang ambil komando tenang, gerakan semua orang jadi rapi. Bos tumbang di percobaan ketiga!'
        },
        {
          id: 'cari_celah_pola',
          label: 'Amati jeda serangan bos & beri aba-aba',
          badge: 'Kecerdasan',
          energyDelta: -2,
          stats: { kecerdasan: 2, kerjaTim: 1 },
          reaction: 'Ternyata tiap tiga serangan ada jeda dua detik. Kemenangan terasa jauh lebih manis waktu menang pakai kepala dingin.'
        }
      ]
    }
  ]
};

export function mapActivityToMomentCategory(activityId = '') {
  const id = String(activityId || '');
  if (['pelajaran_sekolah', 'ikut_pelajaran', 'baca_buku', 'baca_perpus', 'baca_perpustakaan', 'belajar_mandiri', 'kuliah_kelas', 'kuliah_sesi'].includes(id)) {
    return 'study';
  }
  if (id.startsWith('gym_')) return 'gym';
  if (id === 'main_game' || id === 'game_arcade') return 'arcade';
  if (id === 'kerja_penuh' || id === 'kerja_sambilan' || id.startsWith('job_') || id.startsWith('part_')) {
    return 'work';
  }
  return null;
}

/**
 * Pick a fresh micro-moment for an activity category.
 * @param {string} activityId
 * @param {string[]} [seenIds]
 * @param {number} [randomValue]
 */
export function pickActivityMoment(activityId, seenIds = [], randomValue = Math.random()) {
  const cat = mapActivityToMomentCategory(activityId);
  if (!cat) return null;
  const pool = ACTIVITY_MOMENTS[cat] || [];
  if (pool.length === 0) return null;

  const seenSet = new Set(Array.isArray(seenIds) ? seenIds : []);
  const unseen = pool.filter(m => !seenSet.has(m.id));
  const candidates = unseen.length > 0 ? unseen : pool;
  const idx = Math.floor(Math.max(0, Math.min(0.9999, Number(randomValue) || 0)) * candidates.length);
  return candidates[idx] || candidates[0];
}

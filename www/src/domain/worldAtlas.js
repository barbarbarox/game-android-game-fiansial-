/**
 * worldAtlas.js — Complete World Map Atlas & Building Directory (Life Journey v8.0).
 * Powers the Harmoni Maps app inside the HarmoniOS Smartphone, covering both
 * Kawasan Awal (`town_hub`) and Pusat Kota Harmoni (`kota_pusat`).
 */

export const WORLD_AREAS = {
  town_hub: {
    id: 'town_hub',
    name: 'Kampung Halaman',
    subtitle: 'Suasana Kabupaten · Rumah, SMA, Ruko, Alun-Alun, Sungai & PKL',
    busInfo: 'Halte Bus di ujung Timur Kampung Halaman menuju Pusat Kota.',
    widthTiles: 60,
    heightTiles: 40,
    roads: [
      { x: 0, y: 12.3, w: 60, h: 2.6 },
      { x: 20.4, y: 0, w: 2.0, h: 27.6 },
      { x: 38.4, y: 14.4, w: 2.4, h: 13.0 },
      { x: 44.8, y: 14.4, w: 2.0, h: 24.0 },
      { x: 1.0, y: 36.8, w: 58.2, h: 2.4 }
    ],
    parks: [
      { x: 22.6, y: 15.2, w: 15.6, h: 12.4 },
      { x: 1.0, y: 15.2, w: 19.0, h: 10.6 },
      { x: 41.8, y: 0, w: 2.0, h: 30.6 },
      { x: 0, y: 28.7, w: 43.8, h: 1.9 }
    ],
    buildings: [
      {
        id: 'school',
        name: 'SMA Negeri 1',
        short: 'SMA',
        category: 'Pendidikan',
        color: '#3B82F6',
        x: 7.2, y: 8.8,
        hours: '07:00 – 17:00 (Sen–Jum)',
        access: 'Terbuka',
        desc: 'Sekolah tempat kamu menempuh kelas 12. Ikuti pelajaran kelas (+6 Kecerdasan, +3 Komunikasi, +3 Kerja Tim), baca buku di Perpustakaan (+5 Kecerdasan), jajan di Kantin Bu Sri, dan ikuti Ujian Kelulusan SMA.'
      },
      {
        id: 'home',
        name: 'Rumah Orang Tua',
        short: 'Rumah',
        category: 'Hunian',
        color: '#10B981',
        x: 6.4, y: 24.0,
        hours: '24 Jam',
        access: 'Terbuka',
        desc: 'Rumah hangat keluargamu di Kampung Halaman, berdampingan dengan rumah tetangga dan Pos Kamling. Ambil uang saku bulanan dari Ibu, makan gratis, menabung di Celengan Ayam, dan istirahat tidur.'
      },
      {
        id: 'masjid',
        name: 'Masjid Kampung',
        short: 'Masjid',
        category: 'Ibadah & Boost',
        color: '#059669',
        x: 15.2, y: 24.0,
        hours: '04:00 – 22:00',
        access: 'Terbuka',
        desc: 'Masjid teduh Kampung Halaman bersama Ustadz Farhan. Pilih Doa Kelancaran Ilmu (boost 2x stat selama 3 aktivitas latihan), Doa Rezeki Keluarga (pemasukan tambahan saat pulang ke rumah), atau sedekah.'
      },
      {
        id: 'alun_alun',
        name: 'Alun-Alun & Lapangan Bermain',
        short: 'Lapangan',
        category: 'Taman & PKL',
        color: '#22C55E',
        decorative: true,
        x: 30.4, y: 21.6,
        hours: '24 Jam',
        access: 'Terbuka',
        desc: 'Jantung Kampung Halaman! Dilengkapi lapangan sepak bola berumput hijau, taman bermain anak (perosotan & ayunan), serta deretan tenda PKL (Gerobak Es Krim, Bakso, Martabak & Angkringan Sore).'
      },
      {
        id: 'minimarket',
        name: 'Mini Mart Kampung',
        short: 'Mart',
        category: 'Belanja',
        color: '#0EA5E9',
        x: 31.8, y: 8.8,
        hours: '07:00 – 22:00',
        access: 'Terbuka',
        desc: 'Belanja camilan, minuman, alat tulis, atau fotokopi catatan bersama Rian. Makanan & minuman yang dibeli bisa dimakan untuk mengisi energi atau diberikan sebagai hadiah ke NPC.'
      },
      {
        id: 'toko_kosmetik',
        name: 'Toko Cantik Kosmetik',
        short: 'Cantik',
        category: 'Perawatan',
        color: '#EC4899',
        x: 38.5, y: 8.8,
        hours: '09:00 – 20:00',
        access: 'Terbuka',
        desc: 'Butik perawatan diri milik Mbak Maya. Lakukan perawatan di meja cermin atau beli skincare ramah pelajar untuk meningkatkan stat Penampilan (+5).'
      },
      {
        id: 'spbu',
        name: 'SPBU Kampung',
        short: 'SPBU',
        category: 'Transport',
        color: '#EF4444',
        x: 53.2, y: 19.6,
        hours: '06:00 – 23:00',
        access: 'Terbuka',
        desc: 'Isi bensin motormu bersama Bang Dodi di sisi timur jembatan sungai serta cek angin ban gratis agar perjalanan keliling kampung tetap lancar.'
      },
      {
        id: 'gym',
        name: 'Gym Kebugaran',
        short: 'Gym',
        category: 'Latihan Fisik',
        color: '#F59E0B',
        x: 40.4, y: 35.0,
        hours: '06:00 – 21:00',
        access: 'Terbuka',
        desc: 'Pusat kebugaran bersama Coach Tegar di seberang selatan Sungai Kampung. Latihan beban & kardio untuk meningkatkan Kekuatan dan kapasitas Energi maksimum harian.'
      },
      {
        id: 'game_center',
        name: 'Pixel Arena Game Center',
        short: 'Arcade',
        category: 'Hiburan & Tim',
        color: '#8B5CF6',
        x: 50.8, y: 35.0,
        hours: '10:00 – 22:00',
        access: 'Terbuka',
        desc: 'Arena arcade & esports bersama Kak Riko. Bermain co-op secara terkendali meningkatkan Kerja Tim, Komunikasi, sekaligus Kecerdasan.'
      },
      {
        id: 'kos_kampung',
        name: 'Deretan Kos & Rumah Warga',
        short: 'Warga',
        category: 'Permukiman',
        color: '#D97706',
        decorative: true,
        x: 16.8, y: 35.0,
        hours: 'Suasana Kampung',
        access: 'Landmark',
        desc: 'Deretan rumah warga, kos-kosan kampung, warung kelontong, klinik, laundry, bengkel motor, dan Pos Kamling yang terhubung lewat 4 jembatan kayu.'
      },
      {
        id: 'halte_awal',
        name: 'Halte Bus Kampung Halaman',
        short: 'Halte',
        category: 'Transit Bus',
        color: '#2563EB',
        x: 55.4, y: 12.6,
        hours: '24 Jam',
        access: 'Transit',
        desc: 'Halte bus di ujung timur Kampung Halaman (seberang Jembatan Timur). Naik Bus (Rp3.000 / 15 menit) untuk menuju Pusat Kota.'
      }
    ]
  },

  kota_pusat: {
    id: 'kota_pusat',
    name: 'Pusat Kota',
    subtitle: 'Distrik Kampus, Karier, Plaza & Hunian Mandiri (Pasca-SMA)',
    busInfo: 'Halte Bus di ujung Barat kembali ke Kampung Halaman.',
    widthTiles: 72,
    heightTiles: 54,
    roads: [
      { x: 0, y: 21.0, w: 72, h: 2.8 },
      { x: 0, y: 37.2, w: 72, h: 1.8 },
      { x: 20.5, y: 21.0, w: 3.0, h: 33.0 },
      { x: 48.5, y: 21.0, w: 3.0, h: 33.0 }
    ],
    parks: [
      { x: 0, y: 0, w: 72, h: 11.2 },
      { x: 30.6, y: 25.6, w: 10.8, h: 9.4 },
      { x: 67.6, y: 39.2, w: 4.4, h: 12.4 }
    ],
    buildings: [
      {
        id: 'halte_kota',
        name: 'Halte Bus Pusat Kota',
        short: 'Halte',
        category: 'Transit Bus',
        color: '#2563EB',
        x: 4.2, y: 20.1,
        hours: '24 Jam',
        access: 'Transit',
        desc: 'Halte utama Pusat Kota di depan boulevard utama. Naik bus dari sini untuk kembali ke Kampung Halaman (Rumah, SMA, Masjid & sekitarnya).'
      },
      {
        id: 'kampus',
        name: 'Universitas Harmoni',
        short: 'Kampus',
        category: 'Kuliah (Pasca-SMA)',
        color: '#3B82F6',
        postSmaOnly: true,
        x: 8.2, y: 12.5,
        hours: '07:00 – 20:00',
        access: 'Pasca-SMA',
        desc: 'Kampus bergengsi di teras barat Pusat Kota. Setelah lulus SMA, daftar kuliah (tersedia jalur Beasiswa Penuh!) sambil tetap bisa mengambil kerja sambilan.'
      },
      {
        id: 'obj_dekor_hotel',
        name: 'Hotel Kota',
        short: 'Hotel',
        category: 'Landmark Kota',
        color: '#DC2626',
        decorative: true,
        x: 19.5, y: 12.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Hotel butik 5 lantai bata merah klasik di boulevard utara Pusat Kota.'
      },
      {
        id: 'obj_dekor_mall',
        name: 'Grand Plaza Mall',
        short: 'Plaza',
        category: 'Landmark Kota',
        color: '#EC4899',
        decorative: true,
        x: 32.0, y: 12.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Pusat perbelanjaan megah 3 lantai dengan kubah kaca di jantung teras atas Pusat Kota.'
      },
      {
        id: 'obj_dekor_bioskop',
        name: 'Bioskop Kota',
        short: 'Bioskop',
        category: 'Landmark Kota',
        color: '#7C3AED',
        decorative: true,
        x: 44.2, y: 12.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Gedung bioskop ikonik Pusat Kota dengan deretan poster film yang sedang tayang.'
      },
      {
        id: 'kantor',
        name: 'Gedung Perkantoran',
        short: 'Kantor',
        category: 'Karier (Pasca-SMA)',
        color: '#0EA5E9',
        postSmaOnly: true,
        x: 54.8, y: 12.5,
        hours: '08:00 – 21:00',
        access: 'Pasca-SMA',
        desc: 'Menara perkantoran 5 lantai pusat bisnis & karier profesional. Pilih pekerjaan penuh waktu atau sambilan sesuai stat kemampuanmu selama SMA.'
      },
      {
        id: 'obj_dekor_menara',
        name: 'Menara Kaca Kota',
        short: 'Menara',
        category: 'Landmark Kota',
        color: '#64748B',
        decorative: true,
        x: 64.6, y: 12.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Menara pencakar langit 6 lantai berkaca biru yang menghiasi cakrawala timur Pusat Kota.'
      },
      {
        id: 'obj_dekor_kafe',
        name: 'Kopi Kota Café',
        short: 'Kafe',
        category: 'Landmark Kota',
        color: '#D97706',
        decorative: true,
        x: 27.1, y: 33.0,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Kedai kopi modern estetik di tepi Taman Air Mancur, diapit deretan ruko kuliner dan niaga.'
      },
      {
        id: 'obj_dekor_taman_air',
        name: 'Taman Air Mancur Kota',
        short: 'Taman',
        category: 'Landmark Kota',
        color: '#06B6D4',
        decorative: true,
        x: 36.0, y: 31.0,
        hours: 'Ruang Terbuka',
        access: 'Landmark',
        desc: 'Alun-alun air mancur dua tingkat yang sejuk di jantung Pusat Kota, tempat santai mahasiswa dan pekerja kota.'
      },
      {
        id: 'hunian_kos',
        name: 'Rumah Kos Kota',
        short: 'Kos',
        category: 'Hunian Sewa (Pasca-SMA)',
        color: '#10B981',
        postSmaOnly: true,
        x: 6.6, y: 49.0,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Hunian sewa ekonomis 3 lantai (mulai Rp500.000/bulan) untuk mahasiswa atau pekerja pemula.'
      },
      {
        id: 'obj_dekor_bank',
        name: 'Bank Kota',
        short: 'Bank',
        category: 'Landmark Kota',
        color: '#475569',
        decorative: true,
        x: 28.4, y: 49.0,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Gedung perbankan megah berkolom marmer dengan bilik ATM di distrik selatan Pusat Kota.'
      },
      {
        id: 'apartemen',
        name: 'Apartemen Studio',
        short: 'Apt',
        category: 'Hunian Premium (Pasca-SMA)',
        color: '#8B5CF6',
        postSmaOnly: true,
        x: 56.4, y: 49.0,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Apartemen modern 4 lantai berfasilitas lengkap (Rp2.300.000/bulan): kapasitas energi ekstra (+15), bonus stat +15%, dapur pribadi, dan bonus Penampilan pagi.'
      }
    ]
  }
};

/**
 * Determine which exterior area ('town_hub' | 'kota_pusat') a given mapId belongs to.
 */
export function resolveAreaForMap(mapId) {
  if (['kota_pusat', 'kampus', 'kantor', 'hunian_kos', 'apartemen'].includes(mapId)) {
    return 'kota_pusat';
  }
  return 'town_hub';
}

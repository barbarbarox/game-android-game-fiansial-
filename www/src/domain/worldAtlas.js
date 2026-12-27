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
    subtitle: 'Distrik Kampus, Karier & Hunian Mandiri (Pasca-SMA)',
    busInfo: 'Halte Bus di ujung Barat kembali ke Kampung Halaman.',
    widthTiles: 48,
    heightTiles: 32,
    roads: [
      { x: 0, y: 14, w: 48, h: 2 },
      { x: 15, y: 0, w: 2, h: 32 },
      { x: 31, y: 0, w: 2, h: 32 }
    ],
    parks: [
      { x: 2, y: 2, w: 12, h: 10 },
      { x: 18, y: 19, w: 12, h: 10 },
      { x: 34, y: 19, w: 12, h: 10 }
    ],
    buildings: [
      {
        id: 'halte_kota',
        name: 'Halte Bus Pusat Kota',
        short: 'Halte',
        category: 'Transit Bus',
        color: '#2563EB',
        x: 4.2, y: 13.5,
        hours: '24 Jam',
        access: 'Transit',
        desc: 'Halte utama Pusat Kota Harmoni. Naik Bus Trans-Harmoni dari sini untuk kembali ke Kawasan Awal (Rumah, SMA, Masjid & sekitarnya).'
      },
      {
        id: 'kampus',
        name: 'Universitas Harmoni',
        short: 'Kampus',
        category: 'Kuliah (Pasca-SMA)',
        color: '#3B82F6',
        postSmaOnly: true,
        x: 8.0, y: 7.5,
        hours: '07:00 – 20:00',
        access: 'Pasca-SMA',
        desc: 'Kampus bergengsi Kota Harmoni. Setelah lulus SMA, daftar kuliah (tersedia jalur Beasiswa Penuh berbasis stat Kecerdasan!) sambil tetap bisa mengambil kerja sambilan.'
      },
      {
        id: 'kantor',
        name: 'Gedung Perkantoran Harmoni',
        short: 'Kantor',
        category: 'Karier (Pasca-SMA)',
        color: '#0EA5E9',
        postSmaOnly: true,
        x: 38.0, y: 6.0,
        hours: '08:00 – 21:00',
        access: 'Pasca-SMA',
        desc: 'Pusat bisnis & karier profesional. Pilih pekerjaan penuh waktu atau sambilan sesuai stat kemampuanmu selama SMA, raih gaji shift, dan terus naikkan skill saat bekerja.'
      },
      {
        id: 'hunian_kos',
        name: 'Rumah Kos Harmoni',
        short: 'Kos',
        category: 'Hunian Sewa (Pasca-SMA)',
        color: '#10B981',
        postSmaOnly: true,
        x: 8.0, y: 24.5,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Hunian sewa ekonomis (mulai Rp500.000/bulan) untuk mahasiswa atau pekerja pemula. Tersedia kamar Sederhana & Eksklusif AC dengan bonus produktivitas.'
      },
      {
        id: 'apartemen',
        name: 'Apartemen Studio Harmoni',
        short: 'Apt',
        category: 'Hunian Premium (Pasca-SMA)',
        color: '#8B5CF6',
        postSmaOnly: true,
        x: 40.0, y: 24.5,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Apartemen modern berfasilitas lengkap (Rp2.300.000/bulan): kapasitas energi ekstra (+15), bonus stat +15%, dapur pribadi, dan bonus kesegaran Penampilan tiap bangun tidur.'
      },
      {
        id: 'obj_dekor_mall',
        name: 'Harmoni Plaza Mall',
        short: 'Plaza',
        category: 'Landmark Kota',
        color: '#EC4899',
        decorative: true,
        x: 23.8, y: 7.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Pusat perbelanjaan modern ikonik di tengah boulevard Pusat Kota Harmoni yang menghidupkan suasana metropolitan.'
      },
      {
        id: 'obj_dekor_taman_air',
        name: 'Taman Air Mancur Kota',
        short: 'Taman',
        category: 'Landmark Kota',
        color: '#06B6D4',
        decorative: true,
        x: 23.8, y: 21.2,
        hours: 'Ruang Terbuka',
        access: 'Landmark',
        desc: 'Alun-alun air mancur sejuk di jantung Pusat Kota, tempat bersantai favorit mahasiswa dan warga kota saat sore maupun malam hari.'
      },
      {
        id: 'obj_dekor_kafe',
        name: 'Kopi Harmoni Café',
        short: 'Kafe',
        category: 'Landmark Kota',
        color: '#D97706',
        decorative: true,
        x: 20.6, y: 27.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Kedai kopi modern estetik di tepi Taman Air Mancur, menambah nuansa hidup di kawasan Pusat Kota.'
      },
      {
        id: 'obj_dekor_bank',
        name: 'Bank Harmoni',
        short: 'Bank',
        category: 'Landmark Kota',
        color: '#475569',
        decorative: true,
        x: 27.6, y: 27.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Gedung perbankan utama pusat distrik finansial Kota Harmoni.'
      },
      {
        id: 'obj_dekor_menara',
        name: 'Menara Bisnis Harmoni',
        short: 'Menara',
        category: 'Landmark Kota',
        color: '#64748B',
        decorative: true,
        x: 42.5, y: 11.2,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Menara perkantoran bertingkat kaca yang memperindah cakrawala timur Pusat Kota Harmoni.'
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

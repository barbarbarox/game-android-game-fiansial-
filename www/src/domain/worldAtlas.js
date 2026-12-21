/**
 * worldAtlas.js — Complete World Map Atlas & Building Directory (Life Journey v8.0).
 * Powers the Harmoni Maps app inside the HarmoniOS Smartphone, covering both
 * Kawasan Awal (`town_hub`) and Pusat Kota Harmoni (`kota_pusat`).
 */

export const WORLD_AREAS = {
  town_hub: {
    id: 'town_hub',
    name: 'Kawasan Awal',
    subtitle: 'Kota Harmoni Lama · Area SMA & Keluarga',
    busInfo: 'Halte Bus di ujung Timur menuju Pusat Kota Harmoni.',
    widthTiles: 46,
    heightTiles: 32,
    roads: [
      { x: 0, y: 15, w: 46, h: 2 },
      { x: 20, y: 0, w: 2, h: 32 }
    ],
    parks: [
      { x: 1, y: 20, w: 18, h: 9 },
      { x: 2, y: 3, w: 16, h: 10 }
    ],
    buildings: [
      {
        id: 'school',
        name: 'SMA Negeri 1',
        short: 'SMA',
        category: 'Pendidikan',
        color: '#3B82F6',
        x: 9.5, y: 8.5,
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
        x: 5.8, y: 24.5,
        hours: '24 Jam',
        access: 'Terbuka',
        desc: 'Tempat tinggal utamamu selama SMA. Ambil uang saku bulanan dari Ibu, makan gratis di meja makan, simpan tabungan di Celengan Ayam, susun anggaran di meja belajar, dan istirahat tidur.'
      },
      {
        id: 'masjid',
        name: 'Masjid Al-Harmoni',
        short: 'Masjid',
        category: 'Ibadah & Boost',
        color: '#059669',
        x: 15.0, y: 24.5,
        hours: '04:00 – 22:00',
        access: 'Terbuka',
        desc: 'Tempat ibadah teduh bersama Ustadz Farhan. Pilih Doa Kelancaran Ilmu (boost 2x stat selama 3 aktivitas latihan), Doa Rezeki Keluarga (pemasukan tambahan saat pulang ke rumah), atau sedekah.'
      },
      {
        id: 'minimarket',
        name: 'Mini Mart Harmoni',
        short: 'Mart',
        category: 'Belanja',
        color: '#0EA5E9',
        x: 27.0, y: 8.5,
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
        x: 35.2, y: 8.5,
        hours: '09:00 – 20:00',
        access: 'Terbuka',
        desc: 'Butik perawatan diri milik Mbak Maya. Lakukan perawatan di meja cermin atau beli skincare ramah pelajar untuk meningkatkan stat Penampilan (+5).'
      },
      {
        id: 'spbu',
        name: 'SPBU Harmoni',
        short: 'SPBU',
        category: 'Transport',
        color: '#EF4444',
        x: 27.5, y: 21.2,
        hours: '06:00 – 23:00',
        access: 'Terbuka',
        desc: 'Isi bensin motormu bersama Bang Dodi (pilih nominal atau full tank) serta cek angin ban gratis agar perjalanan keliling kota tetap lancar.'
      },
      {
        id: 'gym',
        name: 'Gym Harmoni',
        short: 'Gym',
        category: 'Latihan Fisik',
        color: '#F59E0B',
        x: 26.8, y: 28.0,
        hours: '06:00 – 21:00',
        access: 'Terbuka',
        desc: 'Pusat kebugaran bersama Coach Tegar. Latihan beban, kardio treadmill, atau sesi privat untuk meningkatkan Kekuatan (memperbesar kapasitas Energi maksimum harian!).'
      },
      {
        id: 'game_center',
        name: 'Pixel Arena Game Center',
        short: 'Arcade',
        category: 'Hiburan & Tim',
        color: '#8B5CF6',
        x: 35.5, y: 28.0,
        hours: '10:00 – 22:00',
        access: 'Terbuka',
        desc: 'Arena arcade & esports bersama Kak Riko. Bermain co-op secara terkendali meningkatkan Kerja Tim, Komunikasi, sekaligus Kecerdasan.'
      },
      {
        id: 'halte_awal',
        name: 'Halte Bus Trans-Harmoni',
        short: 'Halte',
        category: 'Transit Bus',
        color: '#2563EB',
        x: 41.8, y: 14.5,
        hours: '24 Jam',
        access: 'Transit',
        desc: 'Halte bus di ujung timur Kawasan Awal. Naik Bus Trans-Harmoni (Rp3.000 / 15 menit) untuk menuju Pusat Kota Harmoni.'
      }
    ]
  },

  kota_pusat: {
    id: 'kota_pusat',
    name: 'Pusat Kota',
    subtitle: 'Pusat Kota Harmoni · Distrik Kampus, Karier & Hunian',
    busInfo: 'Halte Bus di ujung Barat kembali ke Kawasan Awal.',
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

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
    subtitle: 'Metropolis Citampi · Mall Ling, PT Barox Jaya, Hotel, Bioskop, Ruko & Taman Danau UMKM',
    busInfo: 'Halte Bus Pusat Kota menghubungkan ke Kampung Halaman serta Shuttle Universitas Harmoni.',
    widthTiles: 118,
    heightTiles: 78,
    roads: [
      { x: 0, y: 25.5, w: 118, h: 3.3 },
      { x: 33.8, y: 25.5, w: 3.0, h: 48.7 },
      { x: 66.0, y: 25.5, w: 3.0, h: 48.7 },
      { x: 33.8, y: 39.2, w: 84.2, h: 2.4 },
      { x: 33.8, y: 71.0, w: 84.2, h: 2.8 }
    ],
    parks: [
      { x: 0, y: 41.5, w: 33.8, h: 36.5 },
      { x: 37.5, y: 42.2, w: 28.0, h: 10.8 },
      { x: 86.6, y: 42.6, w: 13.0, h: 6.8 }
    ],
    buildings: [
      {
        id: 'halte_kota',
        name: 'Halte Bus Pusat Kota',
        short: 'Halte',
        category: 'Transit Bus',
        color: '#2563EB',
        x: 12.2, y: 30.8,
        hours: '24 Jam',
        access: 'Transit',
        desc: 'Halte utama Pusat Kota di boulevard barat. Naik bus dari sini untuk kembali ke Kampung Halaman atau menuju Shuttle Universitas Harmoni.'
      },
      {
        id: 'obj_dekor_mall',
        name: 'Mall Ling',
        short: 'Mall',
        category: 'Landmark Megah',
        color: '#EC4899',
        decorative: true,
        x: 19.0, y: 17.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Pusat perbelanjaan megah berlantai 4 di barat laut Pusat Kota lengkap dengan atrium kaca eskalator, ATM, dan lahan parkir berpagar tersendiri.'
      },
      {
        id: 'obj_dekor_kafe',
        name: 'Deretan Ruko Kuliner & Kopi Kota',
        short: 'Kuliner',
        category: 'Ruko & Kuliner',
        color: '#D97706',
        decorative: true,
        x: 44.5, y: 18.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Teras bertingkat dengan tangga batu granit yang memisahkan Mall Ling & PT Barox Jaya: Kopi Kota, Bakery, Ramen, dan Warung Resto.'
      },
      {
        id: 'kantor',
        name: 'PT Barox Jaya (Perkantoran)',
        short: 'Kantor',
        category: 'Karier (Pasca-SMA)',
        color: '#0EA5E9',
        postSmaOnly: true,
        x: 69.0, y: 18.5,
        hours: '08:00 – 21:00',
        access: 'Pasca-SMA',
        desc: 'Menara perkantoran megah PT Barox Jaya dengan lahan parkir khusus berpagar. Pilih pekerjaan penuh waktu atau sambilan sesuai stat kemampuanmu.'
      },
      {
        id: 'obj_dekor_menara',
        name: 'Menara Jaya (Pencakar Langit)',
        short: 'Menara',
        category: 'Landmark Megah',
        color: '#64748B',
        decorative: true,
        x: 108.0, y: 19.5,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Gedung pencakar langit 6 lantai berkaca biru di ujung timur laut kota, dilengkapi area parkir eksekutif berpagar.'
      },
      {
        id: 'obj_taman_danau_umkm',
        name: 'Taman Danau & Kawasan UMKM',
        short: 'Danau',
        category: 'Taman & UMKM',
        color: '#10B981',
        decorative: true,
        x: 16.4, y: 54.0,
        hours: '24 Jam',
        access: 'Ruang Terbuka',
        desc: 'Sudut barat daya yang asri: Danau Harmoni berair biru alami dengan dermaga kayu, gazebo, padang rumput, jalan setapak berlampu, deretan booth UMKM (Kopi, Jajanan, Kriya), dan penjual es krim keliling yang sesekali lewat!'
      },
      {
        id: 'obj_dekor_taman_air',
        name: 'Taman Air Mancur Harmoni',
        short: 'Taman',
        category: 'Ruang Terbuka',
        color: '#06B6D4',
        decorative: true,
        x: 51.5, y: 49.5,
        hours: '24 Jam',
        access: 'Landmark',
        desc: 'Plaza air mancur sejuk berhiaskan pohon tabebuya pink di jantung Pusat Kota, tepat di utara Rumah Kos & Apartemen.'
      },
      {
        id: 'hunian_kos',
        name: 'Rumah Kos Harmoni',
        short: 'Kos',
        category: 'Hunian Sewa (Pasca-SMA)',
        color: '#10B981',
        postSmaOnly: true,
        x: 44.0, y: 68.5,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Hunian sewa ekonomis 3 lantai (mulai Rp500.000/bulan) untuk mahasiswa atau pekerja pemula di kawasan selatan Pusat Kota.'
      },
      {
        id: 'apartemen',
        name: 'Apartemen Studio Harmoni',
        short: 'Apt',
        category: 'Hunian Premium (Pasca-SMA)',
        color: '#8B5CF6',
        postSmaOnly: true,
        x: 58.5, y: 68.5,
        hours: '24 Jam',
        access: 'Pasca-SMA',
        desc: 'Apartemen modern 4 lantai berfasilitas lengkap (Rp2.300.000/bulan): kapasitas energi ekstra (+15), bonus stat +15%, dapur pribadi, dan bonus Penampilan pagi.'
      },
      {
        id: 'obj_dekor_hotel',
        name: 'Hotel YTTA',
        short: 'Hotel',
        category: 'Landmark Megah',
        color: '#DC2626',
        decorative: true,
        x: 77.5, y: 65.2,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Hotel megah 4 lantai bata hangat di distrik selatan-timur dengan halaman parkir khusus dan pos penjaga berpagar.'
      },
      {
        id: 'obj_dekor_bank',
        name: 'Bank Kota Harmoni',
        short: 'Bank',
        category: 'Landmark Kota',
        color: '#475569',
        decorative: true,
        x: 93.2, y: 65.2,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Gedung perbankan berkolom marmer dan bilik ATM yang memisahkan Hotel YTTA dengan Bioskop Barox.'
      },
      {
        id: 'obj_dekor_bioskop',
        name: 'Bioskop Barox',
        short: 'Bioskop',
        category: 'Landmark Megah',
        color: '#7C3AED',
        decorative: true,
        x: 108.5, y: 65.2,
        hours: 'Pajangan Kota',
        access: 'Landmark',
        desc: 'Bioskop megah Pusat Kota di ujung tenggara dengan papan neon NOW SHOWING dan halaman parkir khusus.'
      },
      {
        id: 'kampus',
        name: 'Shuttle Universitas Harmoni',
        short: 'Kampus',
        category: 'Kuliah (Pasca-SMA)',
        color: '#3B82F6',
        postSmaOnly: true,
        x: 12.2, y: 31.8,
        hours: '07:00 – 20:00',
        access: 'Via Bus Halte',
        desc: 'Universitas berada di distrik khusus terpisah! Gunakan Shuttle Bus dari Halte Bus Pusat Kota (atau Kampung Halaman) untuk menuju kampus setelah lulus SMA.'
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

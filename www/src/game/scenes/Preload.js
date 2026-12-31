/**
 * Preload.js — Preload scene for Life Journey.
 * Loads all assets and configs, showing an animated loading bar.
 */

import { loadAssets, createPlaceholders } from '../assetLoader.js';
import { audioManager } from '../audioManager.js';

export class Preload extends Phaser.Scene {
  constructor() {
    super({ key: 'Preload' });
  }

  preload() {
    // Drive the animated Kampung Halaman pixel-skyline boot loader directly!
    if (typeof window.__LJ_SET_LOAD_PROGRESS__ === 'function') {
      window.__LJ_SET_LOAD_PROGRESS__(0.08, 'Menyiapkan Kampung Halaman...');
    }

    this.load.on('progress', (value) => {
      if (typeof window.__LJ_SET_LOAD_PROGRESS__ === 'function') {
        window.__LJ_SET_LOAD_PROGRESS__(value, 'Memuat peta & karakter...');
      }
    });

    this.load.on('complete', () => {
      if (typeof window.__LJ_SET_LOAD_PROGRESS__ === 'function') {
        window.__LJ_SET_LOAD_PROGRESS__(1, 'Siap berpetualang!');
      }
    });

    // Bright Sunlit Pixel-Art Main Menu Background (Stardew x Citampi)
    this.load.image('bg_main_menu', 'assets/backgrounds/bg_main_menu.webp');

    // Load JSON data
    this.load.json('phase1config', 'data/phase1.config.json');
    this.load.json('tutorialPhase1', 'data/tutorial.phase1.json');
    this.load.json('itemsData', 'data/items.phase1.json');
    this.load.json('eventsData', 'data/events.phase1.json');
    this.load.json('activitiesData', 'data/activities.phase1.json');
    this.load.json('mapsIndex', 'data/maps/index.json');
    this.load.json('townLayout', 'data/maps/town_hub.layout.json');
    this.load.json('layout_town_hub', 'data/maps/town_hub.layout.json');
    this.load.json('layout_kota_pusat', 'data/maps/kota_pusat.layout.json');
    this.load.json('layout_distrik_kampus', 'data/maps/distrik_kampus.layout.json');
    this.load.json('layout_home', 'data/maps/home.layout.json');
    this.load.json('layout_school', 'data/maps/school.layout.json');
    this.load.json('layout_minimarket', 'data/maps/minimarket.layout.json');
    this.load.json('layout_toko_kosmetik', 'data/maps/toko_kosmetik.layout.json');
    this.load.json('layout_spbu', 'data/maps/spbu.layout.json');
    this.load.json('layout_game_center', 'data/maps/game_center.layout.json');
    // v7 New Maps
    this.load.json('layout_gym', 'data/maps/gym.layout.json');
    this.load.json('layout_masjid', 'data/maps/masjid.layout.json');
    this.load.json('layout_hunian_kos', 'data/maps/hunian_kos.layout.json');
    this.load.json('layout_apartemen', 'data/maps/apartemen.layout.json');
    this.load.json('layout_kampus', 'data/maps/kampus.layout.json');
    this.load.json('layout_kampus_perpus', 'data/maps/kampus_perpus.layout.json');
    this.load.json('layout_kampus_kantin', 'data/maps/kampus_kantin.layout.json');
    this.load.json('layout_kampus_fakultas', 'data/maps/kampus_fakultas.layout.json');
    this.load.json('layout_kampus_auditorium', 'data/maps/kampus_auditorium.layout.json');
    this.load.json('layout_kantor', 'data/maps/kantor.layout.json');
    this.load.json('credits', 'assets/credits.json');
    this.load.json('palette', 'assets/palette.json');

    // v7 New Exterior Buildings
    this.load.image('bld_masjid', 'assets/buildings/bld_masjid.png');
    this.load.image('bld_gym', 'assets/buildings/bld_gym.png');
    this.load.image('bld_kampus', 'assets/buildings/bld_kampus.png');
    this.load.image('bld_kantor', 'assets/buildings/bld_kantor.png');
    this.load.image('bld_hunian_kos', 'assets/buildings/bld_hunian_kos.png');
    this.load.image('bld_apartemen', 'assets/buildings/bld_apartemen.png');
    // v10.5 Kampung Halaman (Kabupaten) Buildings, PKL & Playground Assets (terrain plate lazy-loaded per district in MapManager v21.0!)
    this.load.image('bld_rumah_tetangga_1', 'assets/buildings/bld_rumah_tetangga_1.png');
    this.load.image('bld_rumah_tetangga_2', 'assets/buildings/bld_rumah_tetangga_2.png');
    this.load.image('bld_rumah_tetangga_3', 'assets/buildings/bld_rumah_tetangga_3.png');
    this.load.image('bld_kos_kampung', 'assets/buildings/bld_kos_kampung.png');
    this.load.image('bld_warung_kelontong', 'assets/buildings/bld_warung_kelontong.png');
    this.load.image('bld_pos_kamling', 'assets/buildings/bld_pos_kamling.png');
    // v11.0 Citampi-Grade Neighborhood Buildings & Indonesian Street Micro-Details
    this.load.image('bld_ruko_laundry', 'assets/buildings/bld_ruko_laundry.png');
    this.load.image('bld_bengkel_motor', 'assets/buildings/bld_bengkel_motor.png');
    this.load.image('bld_klinik_kampung', 'assets/buildings/bld_klinik_kampung.png');
    this.load.image('bld_rumah_pagar_toren', 'assets/buildings/bld_rumah_pagar_toren.png');
    this.load.image('prop_tiang_listrik', 'assets/props/prop_tiang_listrik.png');
    this.load.image('prop_tong_sampah_kaleng', 'assets/props/prop_tong_sampah_kaleng.png');
    this.load.image('prop_ban_bekas', 'assets/props/prop_ban_bekas.png');
    this.load.image('prop_pohon_kelapa', 'assets/props/prop_pohon_kelapa.png');
    this.load.image('prop_tenda_pkl_oranye', 'assets/props/prop_tenda_pkl_oranye.png');
    this.load.image('prop_tenda_pkl_hijau', 'assets/props/prop_tenda_pkl_hijau.png');
    this.load.image('prop_tenda_pkl_biru', 'assets/props/prop_tenda_pkl_biru.png');
    this.load.image('prop_gerobak_martabak', 'assets/props/prop_gerobak_martabak.png');
    this.load.image('prop_pagar_kayu_panjang', 'assets/props/prop_pagar_kayu_panjang.png');
    this.load.image('prop_rumput_semak', 'assets/props/prop_rumput_semak.png');
    this.load.image('prop_jamur_merah', 'assets/props/prop_jamur_merah.png');
    this.load.image('prop_cone_jalan', 'assets/props/prop_cone_jalan.png');
    this.load.image('prop_gerobak_eskrim', 'assets/props/prop_gerobak_eskrim.png');
    this.load.image('prop_pkl_bakso', 'assets/props/prop_pkl_bakso.png');
    this.load.image('prop_pkl_angkringan', 'assets/props/prop_pkl_angkringan.png');
    this.load.image('prop_perosotan_ayunan', 'assets/props/prop_perosotan_ayunan.png');
    this.load.image('prop_jungkat_jungkit', 'assets/props/prop_jungkat_jungkit.png');
    this.load.image('prop_kuda_per', 'assets/props/prop_kuda_per.png');
    this.load.image('prop_gawang_kiri', 'assets/props/prop_gawang_kiri.png');
    this.load.image('prop_gawang_kanan', 'assets/props/prop_gawang_kanan.png');
    // v8, v16 & v17.0 Metropolitan Downtown Landmarks, Orthographic Citampi Ruko/Houses, Lakeside UMKM & Parking Props
    // (v21.0 VRAM optimization: removed 22 dead/unused legacy plates & superseded block sprites; active terrain plates lazy-loaded per district!)
    this.load.image('bld_kampus_perpus', 'assets/buildings/bld_kampus_perpus.png');
    this.load.image('bld_kampus_kantin', 'assets/buildings/bld_kampus_kantin.png');
    this.load.image('bld_dekor_bank', 'assets/buildings/bld_dekor_bank.png');
    this.load.image('bld_dekor_mall', 'assets/buildings/bld_dekor_mall.png');
    this.load.image('bld_dekor_menara', 'assets/buildings/bld_dekor_menara.png');
    this.load.image('bld_dekor_taman_air', 'assets/buildings/bld_dekor_taman_air.png');
    this.load.image('bld_dekor_bioskop', 'assets/buildings/bld_dekor_bioskop.png');
    this.load.image('bld_dekor_hotel', 'assets/buildings/bld_dekor_hotel.png');
    this.load.image('bld_blok_ruko_mahasiswa', 'assets/buildings/bld_blok_ruko_mahasiswa.png');
    // v17.1 19 Individual Orthographic Shophouses (each fades independently behind player!)
    for (const rk of [
      'bld_ruko_kopi', 'bld_ruko_bakery', 'bld_ruko_ramen', 'bld_ruko_resto',
      'bld_ruko_indomart', 'bld_ruko_apotek', 'bld_ruko_buku', 'bld_ruko_butik',
      'bld_ruko_her_1', 'bld_ruko_her_2', 'bld_ruko_her_3', 'bld_ruko_her_4',
      'bld_ruko_war_1', 'bld_ruko_war_2', 'bld_ruko_war_3', 'bld_ruko_war_4',
      'bld_ruko_barber', 'bld_ruko_tech', 'bld_ruko_creative'
    ]) {
      this.load.image(rk, `assets/buildings/${rk}.png`);
    }
    this.load.image('bld_rumah_minimalis_1', 'assets/buildings/bld_rumah_minimalis_1.png');
    this.load.image('bld_rumah_minimalis_2', 'assets/buildings/bld_rumah_minimalis_2.png');
    this.load.image('bld_rumah_minimalis_3', 'assets/buildings/bld_rumah_minimalis_3.png');
    this.load.image('bld_rumah_minimalis_4', 'assets/buildings/bld_rumah_minimalis_4.png');
    this.load.image('bld_rumah_minimalis_5', 'assets/buildings/bld_rumah_minimalis_5.png');
    this.load.image('bld_rumah_minimalis_6', 'assets/buildings/bld_rumah_minimalis_6.png');
    this.load.image('bld_cluster_minimalis_1', 'assets/buildings/bld_cluster_minimalis_1.png');
    this.load.image('bld_cluster_minimalis_2', 'assets/buildings/bld_cluster_minimalis_2.png');
    this.load.image('bld_cluster_warga_1', 'assets/buildings/bld_cluster_warga_1.png');
    this.load.image('bld_cluster_warga_2', 'assets/buildings/bld_cluster_warga_2.png');
    this.load.image('prop_tangga_trotoar', 'assets/props/prop_tangga_trotoar.png');
    this.load.image('prop_planter_kota', 'assets/props/prop_planter_kota.png');
    this.load.image('prop_lampu_lalu_lintas', 'assets/props/prop_lampu_lalu_lintas.png');
    this.load.image('prop_vending_machine', 'assets/props/prop_vending_machine.png');
    this.load.image('prop_papan_iklan_kota', 'assets/props/prop_papan_iklan_kota.png');
    this.load.image('prop_pohon_kota', 'assets/props/prop_pohon_kota.png');
    this.load.image('prop_bangku_kota', 'assets/props/prop_bangku_kota.png');
    this.load.image('prop_bangku_kota_kanan', 'assets/props/prop_bangku_kota_kanan.png');
    this.load.image('prop_bangku_kota_kiri', 'assets/props/prop_bangku_kota_kiri.png');
    this.load.image('prop_bangku_kota_belakang', 'assets/props/prop_bangku_kota_belakang.png');
    this.load.image('prop_tiang_listrik_kota', 'assets/props/prop_tiang_listrik_kota.png');
    this.load.image('prop_pagar_taman_kota', 'assets/props/prop_pagar_taman_kota.png');
    this.load.image('prop_bollard_kota', 'assets/props/prop_bollard_kota.png');
    // v17.0 Lakeside Park, UMKM Bazaar, Parking Fences, Top-Down Parked Cars & Random Ice-Cream Vendor
    this.load.image('prop_lampu_taman_klasik', 'assets/props/prop_lampu_taman_klasik.png');
    this.load.image('prop_lampu_taman_ganda', 'assets/props/prop_lampu_taman_ganda.png');
    this.load.image('prop_bangku_danau', 'assets/props/prop_bangku_danau.png');
    this.load.image('prop_bangku_danau_kanan', 'assets/props/prop_bangku_danau_kanan.png');
    this.load.image('prop_bangku_danau_kiri', 'assets/props/prop_bangku_danau_kiri.png');
    this.load.image('prop_bangku_danau_belakang', 'assets/props/prop_bangku_danau_belakang.png');
    this.load.image('prop_rak_sepeda_kota', 'assets/props/prop_rak_sepeda_kota.png');
    this.load.image('prop_peta_kota_sign', 'assets/props/prop_peta_kota_sign.png');
    this.load.image('prop_pagar_sambung', 'assets/props/prop_pagar_sambung.png');
    this.load.image('prop_planter_sudut', 'assets/props/prop_planter_sudut.png');
    this.load.image('prop_pagar_danau', 'assets/props/prop_pagar_danau.png');
    this.load.image('prop_plang_taman', 'assets/props/prop_plang_taman.png');
    this.load.image('prop_pohon_rindang_danau', 'assets/props/prop_pohon_rindang_danau.png');
    this.load.image('prop_pohon_tabebuya', 'assets/props/prop_pohon_tabebuya.png');
    this.load.image('prop_taman_bunga_batu', 'assets/props/prop_taman_bunga_batu.png');
    this.load.image('prop_teratai_danau', 'assets/props/prop_teratai_danau.png');
    this.load.image('prop_batu_alang_danau', 'assets/props/prop_batu_alang_danau.png');
    this.load.image('prop_tong_pilah_kota', 'assets/props/prop_tong_pilah_kota.png');
    this.load.image('prop_rambu_sepeda_kota', 'assets/props/prop_rambu_sepeda_kota.png');
    this.load.image('prop_umkm_kopi', 'assets/props/prop_umkm_kopi.png');
    this.load.image('prop_umkm_kuliner', 'assets/props/prop_umkm_kuliner.png');
    this.load.image('prop_umkm_kriya', 'assets/props/prop_umkm_kriya.png');
    this.load.image('prop_gerbang_taman', 'assets/props/prop_gerbang_taman.png');
    this.load.image('prop_dermaga_danau', 'assets/props/prop_dermaga_danau.png');
    this.load.image('prop_gazebo_danau', 'assets/props/prop_gazebo_danau.png');
    this.load.image('prop_pos_parkir', 'assets/props/prop_pos_parkir.png');
    this.load.image('prop_pagar_parkir_h', 'assets/props/prop_pagar_parkir_h.png');
    this.load.image('prop_pagar_parkir_v', 'assets/props/prop_pagar_parkir_v.png');
    this.load.image('prop_mobil_topdown_1', 'assets/props/prop_mobil_topdown_1.png');
    this.load.image('prop_mobil_topdown_2', 'assets/props/prop_mobil_topdown_2.png');
    this.load.image('prop_mobil_topdown_3', 'assets/props/prop_mobil_topdown_3.png');
    this.load.spritesheet('npc_penjual_eskrim', 'assets/characters/npc_penjual_eskrim.png', { frameWidth: 64, frameHeight: 64 });
    // v8 Vehicles, Bus Stop & Urban Street Props
    this.load.image('prop_mobil_sedan_merah', 'assets/props/prop_mobil_sedan_merah.png');
    this.load.image('prop_mobil_suv_biru', 'assets/props/prop_mobil_suv_biru.png');
    this.load.image('prop_mobil_putih', 'assets/props/prop_mobil_putih.png');
    this.load.image('prop_motor_merah', 'assets/props/prop_motor_merah.png');
    this.load.image('prop_motor_biru', 'assets/props/prop_motor_biru.png');
    this.load.image('prop_motor_hitam', 'assets/props/prop_motor_hitam.png');
    this.load.image('prop_bus_kota', 'assets/props/prop_bus_kota.png');
    this.load.image('prop_halte_bus', 'assets/props/prop_halte_bus.png');
    this.load.image('prop_papan_parkir', 'assets/props/prop_papan_parkir.png');
    this.load.image('prop_pot_bunga', 'assets/props/prop_pot_bunga.png');
    this.load.image('prop_lampu_jalan_kota', 'assets/props/prop_lampu_jalan_kota.png');
    this.load.image('prop_lampu_taman_hias', 'assets/props/prop_lampu_taman_hias.png');
    this.load.image('prop_lampu_pilar_masjid', 'assets/props/prop_lampu_pilar_masjid.png');
    this.load.image('prop_lampu_hias_gantung', 'assets/props/prop_lampu_hias_gantung.png');
    this.load.image('prop_pagar_kayu_h', 'assets/props/prop_pagar_kayu_h.png');
    this.load.image('prop_kotak_surat', 'assets/props/prop_kotak_surat.png');
    this.load.image('prop_bunga_taman', 'assets/props/prop_bunga_taman.png');
    this.load.image('prop_semak_lampu', 'assets/props/prop_semak_lampu.png');
    this.load.image('prop_gazebo_taman', 'assets/props/prop_gazebo_taman.png');
    this.load.image('prop_bangku_taman_hias', 'assets/props/prop_bangku_taman_hias.png');
    this.load.image('prop_tree_bunga', 'assets/props/prop_tree_bunga.png');
    this.load.image('prop_tiang_bendera', 'assets/props/prop_tiang_bendera.png');
    this.load.image('prop_papan_sekolah', 'assets/props/prop_papan_sekolah.png');
    this.load.image('prop_pagar_sekolah', 'assets/props/prop_pagar_sekolah.png');
    // v20.0 Distrik Kampus — Universitas Barox Buildings, Gate, Stone Walls, Bridges & River Wildlife
    // (terrain_plate_kampus_v20 is lazy-loaded on demand in MapManager v21.0 to save ~28 MB GPU VRAM!)
    this.load.image('bld_kampus_fakultas', 'assets/buildings/bld_kampus_fakultas.png');
    this.load.image('bld_kampus_auditorium', 'assets/buildings/bld_kampus_auditorium.png');
    this.load.image('prop_gerbang_unibarox', 'assets/props/prop_gerbang_unibarox.png');
    this.load.image('prop_pos_satpam_kampus', 'assets/props/prop_pos_satpam_kampus.png');
    this.load.image('prop_pagar_batu_h', 'assets/props/prop_pagar_batu_h.png');
    this.load.image('prop_pagar_batu_v', 'assets/props/prop_pagar_batu_v.png');
    this.load.image('prop_pagar_batu_sudut', 'assets/props/prop_pagar_batu_sudut.png');
    this.load.image('prop_pagar_sungai_batu', 'assets/props/prop_pagar_sungai_batu.png');
    this.load.image('prop_jembatan_kampus_utama', 'assets/props/prop_jembatan_kampus_utama.png');
    this.load.image('prop_jembatan_kayu_batu', 'assets/props/prop_jembatan_kayu_batu.png');
    this.load.image('prop_pergola_kayu', 'assets/props/prop_pergola_kayu.png');
    this.load.image('prop_tugu_unibarox', 'assets/props/prop_tugu_unibarox.png');
    this.load.image('prop_kanopi_parkir', 'assets/props/prop_kanopi_parkir.png');
    this.load.image('prop_mading_kampus', 'assets/props/prop_mading_kampus.png');
    this.load.image('prop_batu_sungai_1', 'assets/props/prop_batu_sungai_1.png');
    this.load.image('prop_batu_sungai_2', 'assets/props/prop_batu_sungai_2.png');
    this.load.image('prop_planter_kampus', 'assets/props/prop_planter_kampus.png');
    this.load.spritesheet('critter_angsa', 'assets/props/critter_angsa.png', { frameWidth: 40, frameHeight: 36 });
    this.load.spritesheet('critter_itik', 'assets/props/critter_itik.png', { frameWidth: 32, frameHeight: 28 });
    // v12.9 Living World Ambient Critters (Kampung Cats & Multi-Color Butterflies)
    this.load.spritesheet('critter_cat_oren', 'assets/props/critter_cat_oren.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('critter_cat_calico', 'assets/props/critter_cat_calico.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('critter_butterflies', 'assets/props/critter_butterflies.png', { frameWidth: 16, frameHeight: 16 });
    // v13.0 Animated Pixel Speech Bubble (...), Sleep Bubble (Zzz) & Sleeping Parents Master Bed
    this.load.spritesheet('ui_bubble_chat', 'assets/ui/ui_bubble_chat.png', { frameWidth: 28, frameHeight: 24 });
    this.load.spritesheet('ui_bubble_sleep', 'assets/ui/ui_bubble_sleep.png', { frameWidth: 28, frameHeight: 24 });
    this.load.image('furn_kasur_ortu_tidur', 'assets/furniture/home/furn_kasur_ortu_tidur.png');
    // v13.1 Seamless Citampi x Stardew Minimarket Tile Floor
    this.load.image('floor_minimarket_tile', 'assets/tiles/floor_minimarket_tile.png');

    // Load E4 furniture and portraits
    this.load.image('furn_kasur_single', 'assets/furniture/kamar_pemain/furn_kasur_single.png');
    this.load.image('furn_meja_belajar', 'assets/furniture/kamar_pemain/furn_meja_belajar.png');
    this.load.image('furn_kursi_belajar', 'assets/furniture/kamar_pemain/furn_kursi_belajar.png');
    this.load.image('furn_lemari_pakaian', 'assets/furniture/kamar_pemain/furn_lemari_pakaian.png');
    this.load.image('furn_rak_buku', 'assets/furniture/kamar_pemain/furn_rak_buku.png');
    this.load.image('furn_nakas_lampu', 'assets/furniture/kamar_pemain/furn_nakas_lampu.png');

    // Home Furniture (Living Room, Kitchen, Bedrooms, Bathroom)
    const homeFurnitureList = [
      ['furn_kasur_besar', 'assets/furniture/home/furn_kasur_besar.png'],
      ['furn_lemari_besar', 'assets/furniture/home/furn_lemari_besar.png'],
      ['furn_meja_rias', 'assets/furniture/home/furn_meja_rias.png'],
      ['furn_kipas_berdiri', 'assets/furniture/home/furn_kipas_berdiri.png'],
      ['furn_sofa_3dudukan', 'assets/furniture/home/furn_sofa_3dudukan.png'],
      ['furn_sofa_3dudukan_back', 'assets/furniture/home/furn_sofa_3dudukan_back.png'],
      ['furn_sofa_single', 'assets/furniture/home/furn_sofa_single.png'],
      ['furn_meja_tamu', 'assets/furniture/home/furn_meja_tamu.png'],
      ['furn_tv_dan_rak', 'assets/furniture/home/furn_tv_dan_rak.png'],
      ['furn_rak_pajangan', 'assets/furniture/home/furn_rak_pajangan.png'],
      ['furn_karpet_tamu', 'assets/furniture/home/furn_karpet_tamu.png'],
      ['furn_kompor_counter', 'assets/furniture/home/furn_kompor_counter.png'],
      ['furn_kulkas', 'assets/furniture/home/furn_kulkas.png'],
      ['furn_meja_makan', 'assets/furniture/home/furn_meja_makan.png'],
      ['furn_kursi_makan', 'assets/furniture/home/furn_kursi_makan.png'],
      ['furn_kursi_makan_kiri', 'assets/furniture/home/furn_kursi_makan_kiri.png'],
      ['furn_kursi_makan_kanan', 'assets/furniture/home/furn_kursi_makan_kanan.png'],
      ['furn_kursi_makan_depan', 'assets/furniture/home/furn_kursi_makan_depan.png'],
      ['furn_rak_piring', 'assets/furniture/home/furn_rak_piring.png'],
      ['furn_wastafel_dapur', 'assets/furniture/home/furn_wastafel_dapur.png'],
      ['furn_bak_mandi', 'assets/furniture/home/furn_bak_mandi.png'],
      ['furn_toilet', 'assets/furniture/home/furn_toilet.png'],
      ['furn_wastafel_cermin', 'assets/furniture/home/furn_wastafel_cermin.png'],
      ['furn_rak_handuk', 'assets/furniture/home/furn_rak_handuk.png'],
      ['furn_ember', 'assets/furniture/home/furn_ember.png'],
      ['furn_pintu_kamar', 'assets/furniture/home/furn_pintu_kamar.png'],
      ['furn_pintu_depan', 'assets/furniture/home/furn_pintu_depan.png'],
      ['furn_jendela', 'assets/furniture/home/furn_jendela.png'],
      ['furn_jendela_dapur_v6', 'assets/furniture/home/furn_rak_piring.png'],
      ['furn_rak_piring_dinding_v6', 'assets/furniture/home/furn_rak_piring_dinding_v6.png'],
      ['furn_rak_bumbu_dapur', 'assets/furniture/home/furn_rak_bumbu_dapur.png'],
      ['furn_meja_makan_panjang', 'assets/furniture/home/furn_meja_makan_panjang.png'],
      ['furn_kursi_makan_atas', 'assets/furniture/home/furn_kursi_makan_atas.png'],
      ['furn_kursi_makan_bawah', 'assets/furniture/home/furn_kursi_makan_bawah.png'],
      ['furn_kursi_makan_kiri_ortho', 'assets/furniture/home/furn_kursi_makan_kiri_ortho.png'],
      ['furn_kursi_makan_kanan_ortho', 'assets/furniture/home/furn_kursi_makan_kanan_ortho.png'],
      ['furn_karpet_makan', 'assets/furniture/home/furn_karpet_makan.png'],
      ['furn_dispenser_galon', 'assets/furniture/home/furn_dispenser_galon.png'],
      ['furn_kabinet_ricecooker', 'assets/furniture/home/furn_kabinet_ricecooker.png'],
      ['furn_tempat_sampah', 'assets/furniture/home/furn_tempat_sampah.png'],
      ['furn_keset_dapur', 'assets/furniture/home/furn_keset_dapur.png'],
      ['furn_tanaman_dapur', 'assets/furniture/home/furn_tanaman_dapur.png'],
      ['furn_bak_mandi_v6', 'assets/furniture/home/furn_bak_mandi.png'],
      ['furn_ember_v6', 'assets/furniture/home/furn_ember.png'],
      ['furn_toilet_v6', 'assets/furniture/home/furn_toilet.png'],
      ['furn_rak_handuk_v6', 'assets/furniture/home/furn_rak_handuk.png'],
      ['furn_wastafel_cermin_v6', 'assets/furniture/home/furn_wastafel_cermin.png'],
      ['furn_kursi_makan_kiri_v6', 'assets/furniture/home/furn_kursi_makan_kiri.png'],
      ['furn_kursi_makan_kanan_v6', 'assets/furniture/home/furn_kursi_makan_kanan.png'],
      ['furn_jam_dinding', 'assets/furniture/home/furn_jam_dinding.png'],
      ['furn_bingkai_kosong', 'assets/furniture/home/furn_bingkai_kosong.png']
    ];
    for (const [key, path] of homeFurnitureList) {
      this.load.image(key, path);
      this.load.image(`${key}_v4`, path);
    }

    // Load Furniture (both base key and _v4 key for seamless compatibility)
    const furnitureFiles = [
      // School
      ['furn_meja_siswa_kursi', 'assets/furniture/school/furn_meja_siswa_kursi.png'],
      ['furn_meja_guru', 'assets/furniture/school/furn_meja_guru.png'],
      ['furn_kursi_guru', 'assets/furniture/school/furn_kursi_guru.png'],
      ['furn_meja_siswa', 'assets/furniture/school/furn_meja_siswa.png'],
      ['furn_kursi_siswa', 'assets/furniture/school/furn_kursi_siswa.png'],
      ['furn_papan_tulis', 'assets/furniture/school/furn_papan_tulis.png'],
      ['furn_lemari_kelas', 'assets/furniture/school/furn_lemari_kelas.png'],
      ['furn_rak_buku_kelas', 'assets/furniture/school/furn_rak_buku_kelas.png'],
      ['furn_tempat_sampah_kelas', 'assets/furniture/school/furn_tempat_sampah_kelas.png'],
      ['furn_tempat_sampah', 'assets/furniture/school/furn_tempat_sampah.png'],
      ['furn_counter_kantin', 'assets/furniture/school/furn_counter_kantin.png'],
      ['furn_counter_kantin_etalase', 'assets/furniture/school/furn_counter_kantin_etalase.png'],
      ['furn_meja_kantin', 'assets/furniture/school/furn_meja_kantin.png'],
      ['furn_meja_kantin_panjang', 'assets/furniture/school/furn_meja_kantin_panjang.png'],
      ['furn_bangku_kantin', 'assets/furniture/school/furn_bangku_kantin.png'],
      ['furn_kulkas_minuman', 'assets/furniture/school/furn_kulkas_minuman.png'],
      ['furn_dispenser_galon', 'assets/furniture/school/furn_dispenser_galon.png'],
      ['furn_rak_snack', 'assets/furniture/school/furn_rak_snack.png'],
      ['furn_rak_buku_perpus', 'assets/furniture/school/furn_rak_buku_perpus.png'],
      ['furn_meja_baca', 'assets/furniture/school/furn_meja_baca.png'],
      ['furn_kursi_baca', 'assets/furniture/school/furn_kursi_baca.png'],
      ['furn_counter_pustakawan', 'assets/furniture/school/furn_counter_pustakawan.png'],
      ['furn_komputer_meja', 'assets/furniture/school/furn_komputer_meja.png'],
      ['furn_bangku_tunggu', 'assets/furniture/school/furn_bangku_tunggu.png'],
      ['furn_papan_pengumuman', 'assets/furniture/school/furn_papan_pengumuman.png'],
      ['furn_papan_info', 'assets/furniture/school/furn_papan_info.png'],
      ['furn_papan_menu_kosong', 'assets/furniture/school/furn_papan_menu_kosong.png'],
      ['furn_rak_piala', 'assets/furniture/school/furn_rak_piala.png'],
      ['furn_wastafel_cuci_tangan', 'assets/furniture/school/furn_wastafel_cuci_tangan.png'],
      ['furn_vas_tanaman', 'assets/furniture/school/furn_vas_tanaman.png'],
      ['furn_poster_kosong', 'assets/furniture/school/furn_poster_kosong.png'],

      // Minimarket (v13.1 Citampi x Stardew Full Overhaul — 18 AI Pixel Assets!)
      ['furn_kasir_counter', 'assets/furniture/minimarket/furn_kasir_counter.png'],
      ['furn_rak_gondola', 'assets/furniture/minimarket/furn_rak_gondola.png'],
      ['furn_rak_gondola_sembako', 'assets/furniture/minimarket/furn_rak_gondola_sembako.png'],
      ['furn_freezer_eskrim', 'assets/furniture/minimarket/furn_freezer_eskrim.png'],
      ['furn_mesin_kopi_mini', 'assets/furniture/minimarket/furn_mesin_kopi_mini.png'],
      ['furn_kulkas_minuman_besar', 'assets/furniture/minimarket/furn_kulkas_minuman_besar.png'],
      ['furn_rak_alat_tulis', 'assets/furniture/minimarket/furn_rak_alat_tulis.png'],
      ['furn_mesin_fotokopi', 'assets/furniture/minimarket/furn_mesin_fotokopi.png'],
      ['furn_keranjang_belanja', 'assets/furniture/minimarket/furn_keranjang_belanja.png'],
      ['furn_rak_roti', 'assets/furniture/minimarket/furn_rak_roti.png'],
      ['furn_rak_mie_instan', 'assets/furniture/minimarket/furn_rak_mie_instan.png'],
      ['furn_rak_dinding_snack', 'assets/furniture/minimarket/furn_rak_dinding_snack.png'],
      ['furn_etalase_makanan_siap_saji', 'assets/furniture/minimarket/furn_etalase_makanan_siap_saji.png'],
      ['furn_galon_tumpuk', 'assets/furniture/minimarket/furn_galon_tumpuk.png'],
      ['furn_tempat_sampah_mini', 'assets/furniture/minimarket/furn_tempat_sampah_mini.png'],
      ['furn_atm_mini', 'assets/furniture/minimarket/furn_atm_mini.png'],
      ['furn_poster_promo_mini', 'assets/furniture/minimarket/furn_poster_promo_mini.png'],
      ['furn_keset_minimarket', 'assets/furniture/minimarket/furn_keset_minimarket.png'],

      // Cosmetics (v9.2 Bright Pastel Boutique)
      ['furn_etalase_kaca', 'assets/furniture/kosmetik/furn_etalase_kaca.png'],
      ['furn_kasir_kecil', 'assets/furniture/kosmetik/furn_kasir_kecil.png'],
      ['furn_meja_cermin', 'assets/furniture/kosmetik/furn_meja_cermin.png'],
      ['furn_kursi_cermin', 'assets/furniture/kosmetik/furn_kursi_cermin.png'],
      ['furn_rak_dinding_kosmetik', 'assets/furniture/kosmetik/furn_rak_dinding_kosmetik.png'],
      ['furn_kursi_tunggu', 'assets/furniture/kosmetik/furn_kursi_tunggu.png'],
      ['furn_sofa_tunggu', 'assets/furniture/kosmetik/furn_sofa_tunggu.png'],
      ['furn_tanaman_pot', 'assets/furniture/kosmetik/furn_tanaman_pot.png'],
      ['furn_poster_kosmetik', 'assets/furniture/kosmetik/furn_poster_kosmetik.png'],
      ['furn_jendela_kosmetik', 'assets/furniture/kosmetik/furn_jendela_kosmetik.png'],

      // SPBU (v9.1 Bright Modern Indonesian Station — 21 Assets!)
      ['furn_dispenser_bbm', 'assets/furniture/spbu/furn_dispenser_bbm.png'],
      ['furn_kiosk_spbu', 'assets/furniture/spbu/furn_kiosk_spbu.png'],
      ['furn_rak_oli', 'assets/furniture/spbu/furn_rak_oli.png'],
      ['furn_bangku_spbu', 'assets/furniture/spbu/furn_bangku_spbu.png'],
      ['furn_kompresor_angin', 'assets/furniture/spbu/furn_kompresor_angin.png'],
      ['furn_tong_pemadam', 'assets/furniture/spbu/furn_tong_pemadam.png'],
      ['furn_tiang_kanopi', 'assets/furniture/spbu/furn_tiang_kanopi.png'],
      ['furn_tempat_sampah_spbu', 'assets/furniture/spbu/furn_tempat_sampah.png'],
      ['furn_papan_harga_bbm', 'assets/furniture/spbu/furn_papan_harga_bbm.png'],
      ['furn_kulkas_spbu', 'assets/furniture/spbu/furn_kulkas_spbu.png'],
      ['furn_rak_snack_spbu', 'assets/furniture/spbu/furn_rak_snack_spbu.png'],
      ['furn_rambu_keselamatan', 'assets/furniture/spbu/furn_rambu_keselamatan.png'],
      ['furn_papan_spbu_header', 'assets/furniture/spbu/furn_papan_spbu_header.png'],
      ['furn_cone_spbu', 'assets/furniture/spbu/furn_cone_spbu.png'],
      ['furn_bak_pasir_spbu', 'assets/furniture/spbu/furn_bak_pasir_spbu.png'],
      ['furn_meja_kopi_spbu', 'assets/furniture/spbu/furn_meja_kopi_spbu.png'],
      ['furn_tanaman_spbu', 'assets/furniture/spbu/furn_tanaman_spbu.png'],
      ['furn_wastafel_spbu', 'assets/furniture/spbu/furn_wastafel_spbu.png'],
      ['furn_jendela_spbu', 'assets/furniture/spbu/furn_jendela_spbu.png'],
      ['furn_motor_antre_spbu', 'assets/furniture/spbu/furn_motor_antre_spbu.png'],
      ['furn_papan_nitrogen', 'assets/furniture/spbu/furn_papan_nitrogen.png'],

      // Game Center (v9.2 Bright Retro-Pop Arcade & Gaming Cafe — 20 Assets!)
      ['furn_arcade_a', 'assets/furniture/game_center/furn_arcade_a.png'],
      ['furn_arcade_b', 'assets/furniture/game_center/furn_arcade_b.png'],
      ['furn_arcade_racing', 'assets/furniture/game_center/furn_arcade_racing.png'],
      ['furn_dance_pad', 'assets/furniture/game_center/furn_dance_pad.png'],
      ['furn_mesin_capit', 'assets/furniture/game_center/furn_mesin_capit.png'],
      ['furn_counter_kafe', 'assets/furniture/game_center/furn_counter_kafe.png'],
      ['furn_meja_kafe', 'assets/furniture/game_center/furn_meja_kafe.png'],
      ['furn_kursi_kafe', 'assets/furniture/game_center/furn_kursi_kafe.png'],
      ['furn_tv_besar', 'assets/furniture/game_center/furn_tv_besar.png'],
      ['furn_sofa_nonton', 'assets/furniture/game_center/furn_sofa_nonton.png'],
      ['furn_pc_gaming', 'assets/furniture/game_center/furn_pc_gaming.png'],
      ['furn_etalase_hadiah', 'assets/furniture/game_center/furn_etalase_hadiah.png'],
      ['furn_mesin_tukar_koin', 'assets/furniture/game_center/furn_mesin_tukar_koin.png'],
      ['furn_banner_arcade', 'assets/furniture/game_center/furn_banner_arcade.png'],
      ['furn_jendela_arcade', 'assets/furniture/game_center/furn_jendela_arcade.png'],
      ['furn_poster_arcade', 'assets/furniture/game_center/furn_poster_arcade.png'],
      ['furn_rak_piala_arcade', 'assets/furniture/game_center/furn_rak_piala_arcade.png'],
      ['furn_kulkas_boba', 'assets/furniture/game_center/furn_kulkas_boba.png'],
      ['furn_karpet_masuk_arcade', 'assets/furniture/game_center/furn_karpet_masuk_arcade.png'],
      ['furn_tanaman_arcade', 'assets/furniture/game_center/furn_tanaman_arcade.png'],

      // v9.1 Gym Kampung (Sunlit Modern Citampi x Stardew Studio — 20 Assets!)
      ['furn_treadmill', 'assets/furniture/gym/furn_treadmill.png'],
      ['furn_bench_press', 'assets/furniture/gym/furn_bench_press.png'],
      ['furn_rak_dumbbell', 'assets/furniture/gym/furn_rak_dumbbell.png'],
      ['furn_matras_gym', 'assets/furniture/gym/furn_matras_gym.png'],
      ['furn_loker_gym', 'assets/furniture/gym/furn_loker_gym.png'],
      ['furn_resepsionis_gym', 'assets/furniture/gym/furn_resepsionis_gym.png'],
      ['furn_sepeda_statis', 'assets/furniture/gym/furn_sepeda_statis.png'],
      ['furn_samsak_tinju', 'assets/furniture/gym/furn_samsak_tinju.png'],
      ['furn_pullup_rack', 'assets/furniture/gym/furn_pullup_rack.png'],
      ['furn_bola_yoga', 'assets/furniture/gym/furn_bola_yoga.png'],
      ['furn_cermin_gym', 'assets/furniture/gym/furn_cermin_gym.png'],
      ['furn_jendela_gym', 'assets/furniture/gym/furn_jendela_gym.png'],
      ['furn_poster_gym', 'assets/furniture/gym/furn_poster_gym.png'],
      ['furn_jam_gym', 'assets/furniture/gym/furn_jam_gym.png'],
      ['furn_kulkas_protein', 'assets/furniture/gym/furn_kulkas_protein.png'],
      ['furn_bangku_loker', 'assets/furniture/gym/furn_bangku_loker.png'],
      ['furn_speaker_gym', 'assets/furniture/gym/furn_speaker_gym.png'],
      ['furn_tanaman_gym', 'assets/furniture/gym/furn_tanaman_gym.png'],
      ['furn_timbangan_gym', 'assets/furniture/gym/furn_timbangan_gym.png'],
      ['furn_karpet_masuk_gym', 'assets/furniture/gym/furn_karpet_masuk_gym.png'],

      // v7/v9.5 Masjid Kampung
      ['furn_karpet_sajadah', 'assets/furniture/masjid/furn_karpet_sajadah.png'],
      ['furn_mimbar', 'assets/furniture/masjid/furn_mimbar.png'],
      ['furn_rak_alquran', 'assets/furniture/masjid/furn_rak_alquran.png'],
      ['furn_jam_shalat', 'assets/furniture/masjid/furn_jam_shalat.png'],
      ['furn_kotak_amal', 'assets/furniture/masjid/furn_kotak_amal.png'],
      ['furn_jendela_masjid', 'assets/furniture/masjid/furn_jendela_masjid.png'],
      ['furn_kaligrafi_masjid', 'assets/furniture/masjid/furn_kaligrafi_masjid.png'],

      // v7/v9.5 Post-SMA: Kos, Apartemen, Kampus, Kantor
      ['furn_ac_dinding', 'assets/furniture/hunian/furn_ac_dinding.png'],
      ['furn_kasur_apartemen', 'assets/furniture/hunian/furn_kasur_apartemen.png'],
      ['furn_meja_kerja_modern', 'assets/furniture/hunian/furn_meja_kerja_modern.png'],
      ['furn_papan_aturan_kos', 'assets/furniture/hunian/furn_papan_aturan_kos.png'],
      ['furn_podium_kuliah', 'assets/furniture/kampus/furn_podium_kuliah.png'],
      ['furn_proyektor_kampus', 'assets/furniture/kampus/furn_proyektor_kampus.png'],
      // v24.0 Universitas Barox Expanded Interiors (Perpus, Kantin, Fakultas & Auditorium)
      ['furn_rak_buku_tinggi_kampus', 'assets/furniture/kampus/furn_rak_buku_tinggi_kampus.png'],
      ['furn_meja_riset_laptop', 'assets/furniture/kampus/furn_meja_riset_laptop.png'],
      ['furn_meja_lab_sains', 'assets/furniture/kampus/furn_meja_lab_sains.png'],
      ['furn_server_rak_lab', 'assets/furniture/kampus/furn_server_rak_lab.png'],
      ['furn_booth_kantin_kampus', 'assets/furniture/kampus/furn_booth_kantin_kampus.png'],
      ['furn_papan_ukm_kampus', 'assets/furniture/kampus/furn_papan_ukm_kampus.png'],
      ['furn_sofa_lounge_kampus', 'assets/furniture/kampus/furn_sofa_lounge_kampus.png'],
      ['furn_koperasi_buku', 'assets/furniture/kampus/furn_koperasi_buku.png'],
      ['furn_panggung_auditorium', 'assets/furniture/kampus/furn_panggung_auditorium.png'],
      ['furn_kursi_auditorium_row', 'assets/furniture/kampus/furn_kursi_auditorium_row.png'],
      ['furn_layar_auditorium', 'assets/furniture/kampus/furn_layar_auditorium.png'],
      ['furn_spanduk_wisuda', 'assets/furniture/kampus/furn_spanduk_wisuda.png'],
      ['furn_meja_kantor_pc', 'assets/furniture/kantor/furn_meja_kantor_pc.png'],
      ['furn_jendela_kantor', 'assets/furniture/kantor/furn_jendela_kantor.png'],
      ['furn_rak_arsip_kantor', 'assets/furniture/kantor/furn_rak_arsip_kantor.png'],
      ['furn_mesin_kopi_kantor', 'assets/furniture/kantor/furn_mesin_kopi_kantor.png'],
      ['furn_tanaman_kantor', 'assets/furniture/kantor/furn_tanaman_kantor.png'],
    ];

    for (const [key, path] of furnitureFiles) {
      this.load.image(key, path);
      this.load.image(`${key}_v4`, path);
    }

    // 16 Consumable Item Icons (AI-Generated Pixel Art)
    this.load.image('item_air_mineral', 'assets/items/item_air_mineral.png');
    this.load.image('item_teh_kemasan', 'assets/items/item_teh_kemasan.png');
    this.load.image('item_jus_kotak', 'assets/items/item_jus_kotak.png');
    this.load.image('item_susu_kotak', 'assets/items/item_susu_kotak.png');
    this.load.image('item_isotonik', 'assets/items/item_isotonik.png');
    this.load.image('item_pisang', 'assets/items/item_pisang.png');
    this.load.image('item_roti_isi', 'assets/items/item_roti_isi.png');
    this.load.image('item_keripik', 'assets/items/item_keripik.png');
    this.load.image('item_coklat_batang', 'assets/items/item_coklat_batang.png');
    this.load.image('item_gorengan', 'assets/items/item_gorengan.png');
    this.load.image('item_mie_cup', 'assets/items/item_mie_cup.png');
    this.load.image('item_es_teh', 'assets/items/item_es_teh.png');
    this.load.image('item_nasi_kuning', 'assets/items/item_nasi_kuning.png');
    this.load.image('item_nasi_goreng', 'assets/items/item_nasi_goreng.png');
    this.load.image('item_mie_goreng', 'assets/items/item_mie_goreng.png');
    this.load.image('item_bakso', 'assets/items/item_bakso.png');

    // v12.1 Anime Chibi Pixel Player 6x4 (24-frame 48x64), v18.0 Sitting (3-frame 48x64) & 3x2 Rider (64x64)
    this.load.spritesheet('char_player_m_casual', 'assets/characters/char_player_m_casual.png', { frameWidth: 48, frameHeight: 64 });
    this.load.spritesheet('char_player_f_casual', 'assets/characters/char_player_f_casual.png', { frameWidth: 48, frameHeight: 64 });
    this.load.spritesheet('char_player_m_sit', 'assets/characters/char_player_m_sit.png', { frameWidth: 48, frameHeight: 64 });
    this.load.spritesheet('char_player_f_sit', 'assets/characters/char_player_f_sit.png', { frameWidth: 48, frameHeight: 64 });
    this.load.spritesheet('char_rider_m', 'assets/characters/char_rider_m.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('char_rider_f', 'assets/characters/char_rider_f.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('icon_motor', 'assets/icons/icon_motor.png');
    this.load.image('prop_motor_parkir', 'assets/props/prop_motor_biru.png');

    // v12.5 100% ALL 32 NPC Spritesheets Unified in Anime Chibi Pixel 6-Frame (288x64 -> 6 x 48x64)!
    const npcChibiCfg = { frameWidth: 48, frameHeight: 64 };
    this.load.spritesheet('npc_ibu', 'assets/npcs/npc_ibu.png', npcChibiCfg);
    this.load.spritesheet('npc_ayah', 'assets/npcs/npc_ayah.png', npcChibiCfg);
    this.load.spritesheet('npc_budi', 'assets/npcs/npc_budi.png', npcChibiCfg);
    this.load.spritesheet('npc_budi_v6', 'assets/npcs/npc_budi_v6.png', npcChibiCfg);
    this.load.spritesheet('npc_siti', 'assets/npcs/npc_siti.png', npcChibiCfg);
    this.load.spritesheet('npc_penjual_kantin', 'assets/npcs/npc_penjual_kantin.png', npcChibiCfg);
    this.load.spritesheet('npc_kasir_minimarket', 'assets/npcs/npc_kasir_minimarket.png', npcChibiCfg);
    this.load.spritesheet('npc_penjaga_kosmetik', 'assets/npcs/npc_penjaga_kosmetik.png', npcChibiCfg);
    this.load.spritesheet('npc_petugas_spbu', 'assets/npcs/npc_petugas_spbu.png', npcChibiCfg);
    this.load.spritesheet('npc_penjaga_game', 'assets/npcs/npc_penjaga_game.png', npcChibiCfg);
    this.load.spritesheet('npc_pak_anto', 'assets/npcs/npc_pak_anto.png', npcChibiCfg);
    this.load.spritesheet('npc_coach_tegar', 'assets/npcs/npc_coach_tegar.png', npcChibiCfg);
    this.load.spritesheet('npc_ustadz_farhan', 'assets/npcs/npc_ustadz_farhan.png', npcChibiCfg);
    this.load.spritesheet('npc_bu_ratna', 'assets/npcs/npc_bu_ratna.png', npcChibiCfg);
    this.load.spritesheet('npc_pak_hendra', 'assets/npcs/npc_pak_hendra.png', npcChibiCfg);
    this.load.spritesheet('npc_kak_nadia', 'assets/npcs/npc_kak_nadia.png', npcChibiCfg);
    // Ambient decorative school students (6-frame Anime Chibi Pixel)
    this.load.spritesheet('npc_siswa_1', 'assets/npcs/npc_siswa_1.png', npcChibiCfg);
    this.load.spritesheet('npc_siswa_2', 'assets/npcs/npc_siswa_2.png', npcChibiCfg);
    this.load.spritesheet('npc_siswa_3', 'assets/npcs/npc_siswa_3.png', npcChibiCfg);
    this.load.spritesheet('npc_siswa_4', 'assets/npcs/npc_siswa_4.png', npcChibiCfg);
    this.load.spritesheet('npc_siswa_5', 'assets/npcs/npc_siswa_5.png', npcChibiCfg);
    this.load.spritesheet('npc_siswa_6', 'assets/npcs/npc_siswa_6.png', npcChibiCfg);
    // Time-Scheduled Ambient Citizen NPCs (6-frame Anime Chibi Pixel)
    this.load.spritesheet('npc_warga_bapak_peci', 'assets/npcs/npc_warga_bapak_peci.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_ibu_mukena', 'assets/npcs/npc_warga_ibu_mukena.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_pemuda_koko', 'assets/npcs/npc_warga_pemuda_koko.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_ibu_belanja', 'assets/npcs/npc_warga_ibu_belanja.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_bapak_belanja', 'assets/npcs/npc_warga_bapak_belanja.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_gym_pria', 'assets/npcs/npc_warga_gym_pria.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_gym_wanita', 'assets/npcs/npc_warga_gym_wanita.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_remaja_gamer', 'assets/npcs/npc_warga_remaja_gamer.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_mahasiswi', 'assets/npcs/npc_warga_mahasiswi.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_pekerja', 'assets/npcs/npc_warga_pekerja.png', npcChibiCfg);
    // v12.11 8 New Diverse Non-Interactive Ambient Citizen NPCs (6-frame Anime Chibi Pixel)
    this.load.spritesheet('npc_warga_pemuda_trendy', 'assets/npcs/npc_warga_pemuda_trendy.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_hijab_pastel', 'assets/npcs/npc_warga_hijab_pastel.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_anak_kampung', 'assets/npcs/npc_warga_anak_kampung.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_cewek_sporty', 'assets/npcs/npc_warga_cewek_sporty.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_nenek', 'assets/npcs/npc_warga_nenek.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_ojol', 'assets/npcs/npc_warga_ojol.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_musisi_indie', 'assets/npcs/npc_warga_musisi_indie.png', npcChibiCfg);
    this.load.spritesheet('npc_warga_wanita_karier', 'assets/npcs/npc_warga_wanita_karier.png', npcChibiCfg);
    this.load.spritesheet('npc_satpam_kampus', 'assets/npcs/npc_satpam_kampus.png', npcChibiCfg);
    // v24.0 Universitas Barox Interactive NPCs (Prof. Darmawan, Alya Pink Hair & 6 Colorful/Hijab Students!)
    this.load.spritesheet('npc_prof_darmawan', 'assets/npcs/npc_prof_darmawan.png', npcChibiCfg);
    this.load.spritesheet('npc_alya', 'assets/npcs/npc_alya.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_blonde', 'assets/npcs/npc_mhs_blonde.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_silver', 'assets/npcs/npc_mhs_silver.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_hijab_mint', 'assets/npcs/npc_mhs_hijab_mint.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_hijab_rose', 'assets/npcs/npc_mhs_hijab_rose.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_redhead', 'assets/npcs/npc_mhs_redhead.png', npcChibiCfg);
    this.load.spritesheet('npc_mhs_blueboy', 'assets/npcs/npc_mhs_blueboy.png', npcChibiCfg);

    // v18.0/v24.0 Companion NPC Action Sheets (4-direction Walk + 3-angle Sit — 480x64)
    const npcActionKeys = [
      'npc_ibu', 'npc_ayah', 'npc_budi', 'npc_budi_v6', 'npc_siti',
      'npc_penjual_kantin', 'npc_kasir_minimarket', 'npc_penjaga_kosmetik',
      'npc_petugas_spbu', 'npc_penjaga_game', 'npc_pak_anto', 'npc_coach_tegar',
      'npc_ustadz_farhan', 'npc_bu_ratna', 'npc_pak_hendra', 'npc_kak_nadia',
      'npc_siswa_1', 'npc_siswa_2', 'npc_siswa_3', 'npc_siswa_4', 'npc_siswa_5', 'npc_siswa_6',
      'npc_warga_bapak_peci', 'npc_warga_ibu_mukena', 'npc_warga_pemuda_koko',
      'npc_warga_ibu_belanja', 'npc_warga_bapak_belanja', 'npc_warga_gym_pria',
      'npc_warga_gym_wanita', 'npc_warga_remaja_gamer', 'npc_warga_mahasiswi',
      'npc_warga_pekerja', 'npc_warga_pemuda_trendy', 'npc_warga_hijab_pastel',
      'npc_warga_anak_kampung', 'npc_warga_cewek_sporty', 'npc_warga_nenek',
      'npc_warga_ojol', 'npc_warga_musisi_indie', 'npc_warga_wanita_karier',
      'npc_satpam_kampus', 'npc_prof_darmawan', 'npc_alya',
      'npc_mhs_blonde', 'npc_mhs_silver', 'npc_mhs_hijab_mint',
      'npc_mhs_hijab_rose', 'npc_mhs_redhead', 'npc_mhs_blueboy'
    ];
    for (const nk of npcActionKeys) {
      this.load.spritesheet(`${nk}_act`, `assets/npcs/actions/${nk}_act.png`, npcChibiCfg);
    }

    // Retrieve asset manifest loaded in Boot scene (skip audio, DOM-only portraits & dead legacy terrains/props from WebGL VRAM!)
    const manifest = this.cache.json.get('assetManifest');
    const skipLegacy = new Set([
      'terrain_plate_hub', 'terrain_plate_hub_v7', 'terrain_plate_hub_v8',
      'terrain_plate_kota_v8', 'terrain_plate_kota_v16', 'terrain_plate_v1',
      'bld_game_center_v4', 'prop_bench', 'prop_bush', 'prop_trashcan'
    ]);
    const assets = (manifest?.assets || []).filter((a) =>
      a.type !== 'audio' &&
      !String(a.id || '').startsWith('portrait_') &&
      !skipLegacy.has(a.id)
    );

    // Queue ready assets for loading
    loadAssets(this, assets);
  }

  create() {
    audioManager.init();
    const manifest = this.cache.json.get('assetManifest');
    const skipLegacy = new Set([
      'terrain_plate_hub', 'terrain_plate_hub_v7', 'terrain_plate_hub_v8',
      'terrain_plate_kota_v8', 'terrain_plate_kota_v16', 'terrain_plate_v1',
      'bld_game_center_v4', 'prop_bench', 'prop_bush', 'prop_trashcan'
    ]);
    const assets = (manifest?.assets || []).filter((a) =>
      a.type !== 'audio' &&
      !String(a.id || '').startsWith('portrait_') &&
      !skipLegacy.has(a.id)
    );

    // Create canvas textures for any placeholder assets
    createPlaceholders(this, assets);

    // Short delay before transitioning
    this.time.delayedCall(200, () => {
      const urlParams = new URLSearchParams(window.location.search);
      const targetScene = urlParams.get('scene');
      const targetMap = urlParams.get('map') || 'home';
      const targetSpawn = urlParams.get('spawn') || 'default';

      if (targetScene === 'World') {
        this.scene.start('World', { mapId: targetMap, spawnTarget: targetSpawn });
      } else {
        this.scene.start('MainMenu');
      }
    });
  }
}

# Life Journey — Android Edition (Offline APK · Lanskap)

Versi khusus **Android Offline (Lanskap Fullscreen)** dari game simulasi kehidupan & literasi finansial **Life Journey**, dibangun terpisah dari versi web menggunakan **Capacitor 7 + Android Native Gradle** tanpa memerlukan Godot atau software game engine tambahan.

## Fitur Khusus Versi Android
- **100% Offline Penuh:** Seluruh 14 peta, cerita anime 16:9, potret ekspresi, 28 NPC pixel animasi (bernapas & berkedip), serta 19 BGM + 10 SFX MP3 tersimpan langsung di dalam APK (aset dioptimasi WebP khusus mobile sehingga ukuran APK sangat ringan).
- **Lanskap Fullscreen Imersif (`sensorLandscape`):** Mengunci orientasi mendatar, menyembunyikan status bar & navigation bar otomatis, mendukung layar poni (*notch/cutout*), dan menjaga layar tetap menyala saat bermain.
- **Kontrol Sentuh Mobile Nyaman:**
  - **Virtual Analog Joystick** (kiri bawah) untuk gerakan 360° mulus + tetap mendukung **Tap-to-Walk** langsung di peta.
  - **Tombol Aksi Kontekstual** (kanan bawah) yang otomatis mengenali interaksi di dekat pemain (`Bicara`, `Masuk`, `Keluar`, `Ibadah`, `Tidur`, `Naik Bus`, dll.).
  - **Tombol Cepat Motor & HP HarmoniOS** dalam jangkauan ibu jari kanan.
  - **Tombol Back Hardware Android** terintegrasi: menutup HP/modal/dialog secara berurutan, atau memunculkan konfirmasi **Simpan & Keluar**.
- **Audio Native Mulus:** BGM langsung aktif tanpa blokir autoplay browser, otomatis jeda saat keluar ke background dan lanjut saat kembali ke game.

## Struktur Folder
```text
game-android/
├── dist/                   # File APK hasil build siap install di HP Android
├── mobile-src/             # CSS & JS kontrol sentuh mobile (Joystick, Tombol Aksi, Back)
├── scripts/
│   ├── sync_web_to_android.py      # Sinkronisasi kode/aset dari ../game + kompresi WebP
│   └── generate_android_branding.py # Generator ikon aplikasi & splash screen lanskap
├── www/                    # Bundle offline teroptimasi untuk Android WebView
├── android/                # Proyek Android Native (Gradle, MainActivity lanskap imersif)
├── capacitor.config.json
└── package.json
```

## Cara Memasang APK di HP Android
1. Ambil file APK di folder [`dist/LifeJourney-android.apk`](dist/LifeJourney-android.apk).
2. Kirim ke HP Android (via kabel USB, Google Drive, atau WhatsApp) lalu ketuk file tersebut untuk memasang (aktifkan *"Izinkan instalasi dari sumber tidak dikenal"* bila diminta).
3. Atau pasang langsung via kabel USB dengan ADB:
   ```bash
   adb install -r dist/LifeJourney-android.apk
   ```

## Cara Sinkronisasi & Build Ulang APK (Setelah Update Versi Web)
Pastikan `Node.js`, `Java (JDK 17/21)`, `Python 3 + Pillow`, dan `Android SDK` terpasang:
```bash
npm install
npm run build:android
```
File APK baru akan terbentuk di `android/app/build/outputs/apk/debug/app-debug.apk` (dan disalin ke `dist/LifeJourney-android.apk`).

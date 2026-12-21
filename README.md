# GYMORA

Aplikasi latihan tubuh atas di rumah dan pelacak kenaikan berat badan.
Vite + React + TypeScript, dibungkus Capacitor 8 menjadi APK Android.

- Tanpa server dan tanpa database online. Semua data tersimpan di perangkat (localStorage),
  dengan fitur cadangkan dan pulihkan file JSON di menu Profil.
- JS sekitar 70 KB (gzip), font Inter subset Latin, grafik SVG buatan sendiri, tanpa library animasi.

## Fitur
- Beranda: status hari ini, jadwal mingguan, ringkasan berat dan makan, kartu keamanan.
- Latihan: 9 gerakan dengan peta otot SVG, langkah, kesalahan umum, versi mudah dan berat.
- Sesi latihan: pemanasan, daftar set, penghitung ulangan, timer istirahat berbentuk cincin,
  tombol "Berhenti, saya tidak enak badan".
- Nutrisi: centang 5 menu, total kalori dan protein, anggaran harian, pengganti murah.
- Progres: grafik berat menuju target, BMI, laju naik per minggu, riwayat tes push-up.
- Catatan gejala: untuk dibagikan ke dokter, dengan peringatan darurat bila gejala berat.
- Pelatih kamera: deteksi pose di HP (MediaPipe Pose Landmarker), hitung ulangan otomatis,
  koreksi bentuk per gerakan, garis kerangka tubuh, sudut sendi, dan arahan suara bahasa Indonesia.

## Pelatih kamera
- Model `pose_landmarker_lite.task` dan runtime WASM disalin ke `public/` oleh
  `scripts/prepare-vision.mjs`, yang otomatis jalan sebelum `npm run build`. APK jadi tetap jalan offline.
- Semua proses berjalan di perangkat. Video tidak dikirim ke server mana pun.
- Logika tiap gerakan ada di `src/vision/analyzers.ts`: penghitung ulangan dengan histeresis,
  cek posisi awal, cek bentuk (pinggul turun, siku lepas dari badan, bahu naik, ayunan badan),
  cek tempo, dan durasi tahan.
- Uji dengan data pose buatan: `npm run test:vision`.
- Ambang sudut adalah titik awal yang wajar, bukan hasil kalibrasi klinis. Sesuaikan bila perlu.

## Menjalankan di komputer
```bash
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil di folder dist/
```
Butuh Node.js 22 atau lebih baru.

## Membuat APK tanpa komputer (GitHub Actions)
1. Buat repositori baru di GitHub, lalu unggah seluruh isi folder ini (termasuk folder `.github` dan `android`).
2. Setiap kali ada push ke branch `main`, GitHub otomatis membuat APK (sekitar 5 sampai 8 menit).
3. Buka tab **Releases** di repositori. Unduh file `GYMORA-xx.apk` dari HP Android.
4. Buka file itu. Izinkan "Instal dari sumber tidak dikenal" jika diminta.

APK ini versi debug: bisa dipasang langsung, tetapi belum bisa diunggah ke Play Store.
Untuk Play Store, buat keystore dan build `assembleRelease` atau `bundleRelease`.

## Membuat APK di komputer
Butuh Android Studio (sudah termasuk Android SDK dan Java 21).
```bash
npm run build
npx cap sync android
npx cap open android   # lalu Build > Build APK(s)
# atau lewat terminal:
cd android && ./gradlew assembleDebug
# hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

## Hosting di Vercel
1. Masuk ke vercel.com, pilih **Add New > Project**, lalu impor repositori GitHub ini.
2. Pengaturan sudah ada di `vercel.json` (framework Vite, folder `dist`). Klik Deploy.
3. Buka alamatnya di Chrome HP, lalu pilih **Tambahkan ke layar utama** untuk memasang versi PWA.

## Struktur
```
src/
  data/program.ts       gerakan, jadwal, menu makan
  lib/store.ts          data dan penyimpanan (zustand + localStorage)
  lib/native.ts         haptic, notifikasi, layar tetap menyala, tombol kembali Android
  vision/               analyzers.ts (logika gerakan), pose.ts (model), Coach.tsx (layar kamera)
  components/           BodyMap, Ring, Sheet, TabBar, WeightChart
  screens/              Home, Library, Detail, Session, Nutrition, Progress, Profile, Symptoms, Onboarding
android/                proyek Android dari Capacitor
```

## Ganti nama aplikasi
Ubah `appName` dan `appId` di `capacitor.config.ts`, `app_name` di
`android/app/src/main/res/values/strings.xml`, dan teks "GYMORA" di `src/`.

Aplikasi ini bukan pengganti saran dokter.

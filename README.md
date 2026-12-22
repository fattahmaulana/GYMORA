<div align="center">

<img src="public/icon.svg" width="72" alt="Logo GYMORA" />

# GYMORA

**Latihan tubuh atas di rumah, tanpa alat, dengan pelatih kamera di HP.**
Bahu lebih lebar, lengan lebih besar, punggung lebih kuat, plus pelacak kenaikan berat badan.

[![Unduh APK](https://img.shields.io/badge/Unduh_APK-Android-C6F432?style=for-the-badge&logo=android&logoColor=0B0C0E&labelColor=1B1E23)](https://github.com/fattahmaulana/GYMORA/releases/latest)
[![Build APK](https://img.shields.io/github/actions/workflow/status/fattahmaulana/GYMORA/android.yml?style=for-the-badge&label=build&labelColor=1B1E23&color=C6F432)](https://github.com/fattahmaulana/GYMORA/actions/workflows/android.yml)

![React](https://img.shields.io/badge/React_18-14161A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-14161A?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite_5-14161A?style=flat-square&logo=vite&logoColor=A78BFA)
![Capacitor](https://img.shields.io/badge/Capacitor_8-14161A?style=flat-square&logo=capacitor&logoColor=53B9FF)
![MediaPipe](https://img.shields.io/badge/MediaPipe_Pose-14161A?style=flat-square&logo=google&logoColor=white)

<br />

<img src="docs/media/hero.gif" width="100%" alt="Tiga layar GYMORA bergerak: daftar gerakan, pelatih kamera mendeteksi pinggul turun saat push-up, dan perpindahan tab" />

</div>

<br />

## Sorotan

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/media/coach.gif" width="100%" alt="Demo pelatih kamera menghitung push-up dan menandai pinggul turun" />
    </td>
    <td width="50%" valign="top">
      <h3>Pelatih kamera</h3>
      <p>Kamera HP membaca 33 titik tubuh, lalu GYMORA menghitung ulangan dan mengoreksi bentuk gerakan secara langsung.</p>
      <ul>
        <li>Hitungan baru jalan setelah posisi awal benar. Gerakan setengah tidak dihitung.</li>
        <li>Sendi yang salah berwarna merah, dan sudut siku tampil dalam derajat.</li>
        <li>Koreksi berupa teks, suara bahasa Indonesia, dan getar.</li>
        <li>Memeriksa tempo, dan durasi tahan untuk gerakan isometrik.</li>
        <li>Semua diproses di HP. Video tidak pernah dikirim ke mana pun.</li>
        <li>Ada mode demo tanpa kamera untuk melihat cara kerjanya.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Peta otot anatomi</h3>
      <p>Setiap gerakan punya diagram otot dengan sekitar 30 otot, arah serat, dan label langsung di gambar.</p>
      <ul>
        <li>Otot utama berwarna lime terang, otot pendukung lime redup.</li>
        <li>Tombol Depan/Belakang. Sisi yang paling relevan terbuka otomatis.</li>
        <li>Semuanya SVG, jadi tajam di layar apa pun dan hampir tidak menambah ukuran aplikasi.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="docs/media/anatomy.gif" width="100%" alt="Halaman detail gerakan dengan peta otot berlabel dan pergantian sisi depan dan belakang" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/media/session.gif" width="100%" alt="Sesi latihan: pemanasan, penghitung ulangan, lalu timer istirahat berbentuk cincin" />
    </td>
    <td width="50%" valign="top">
      <h3>Sesi latihan terpandu</h3>
      <ul>
        <li>Pemanasan 5 menit dengan daftar centang.</li>
        <li>Daftar set dan penghitung ulangan dengan tombol besar.</li>
        <li>Timer istirahat berbentuk cincin, berdenyut di 3 detik terakhir, bisa ditambah atau dikurangi 15 detik.</li>
        <li>Tombol <b>Berhenti, saya tidak enak badan</b> selalu terlihat dan langsung membuka catatan gejala.</li>
        <li>Layar tetap menyala selama sesi.</li>
      </ul>
    </td>
  </tr>
</table>

### Tab bar cair

<img src="docs/media/tabbar.gif" width="660" alt="Indikator tab hijau mengalir seperti slime dari satu tab ke tab lain" />

Indikator tab mengalir seperti slime. Pil depan bergerak lebih dulu, empat blob mengikuti dengan jeda berbeda, lalu filter *goo* SVG meleburnya menjadi satu tetesan yang melar dan meruncing. Saat tiba, pil memantul sedikit. Konten yang di-scroll memudar ke hitam sebelum menyentuh navbar.

<br />

## Semua layar

<img src="docs/media/screens.png" width="100%" alt="Enam layar GYMORA: Beranda, Gerakan, Nutrisi, Progres, detail gerakan, dan timer istirahat" />

| Layar | Isi |
| --- | --- |
| **Beranda** | Status hari ini (latihan, jalan santai, atau istirahat), jadwal mingguan, berat dan makan hari ini, kartu keamanan |
| **Gerakan** | 9 gerakan tanpa alat dengan filter Bahu, Lengan, Punggung, dan Dada |
| **Detail gerakan** | Peta otot, langkah, kesalahan umum, versi lebih mudah dan lebih berat, pelatih kamera |
| **Nutrisi** | 5 menu murah per hari, total kalori dan protein, anggaran harian, pengganti yang lebih murah |
| **Progres** | Grafik berat menuju target, BMI, laju naik per minggu dengan saran, riwayat tes push-up |
| **Profil** | Data tubuh, durasi istirahat, pengingat makan, cadangkan dan pulihkan data, catatan gejala untuk dokter |

<br />

## Cara kerja pelatih kamera

```mermaid
flowchart LR
  A[Kamera atau video] --> B[MediaPipe Pose Landmarker<br/>33 titik tubuh, di perangkat]
  B --> C[Pilih sisi tubuh<br/>yang menghadap kamera]
  C --> D[Penghalusan EMA<br/>sudut sendi]
  D --> E{Posisi awal<br/>benar?}
  E -- belum --> H[Arahan posisi]
  E -- ya --> F[Analyzer per gerakan<br/>sudut, garis tubuh, tempo]
  F --> G[Penghitung ulangan<br/>dengan histeresis]
  G --> I[Koreksi: teks, suara,<br/>getar, sendi merah]
```

Setiap gerakan punya analyzer sendiri di [`src/vision/analyzers.ts`](src/vision/analyzers.ts):

| Gerakan | Kamera | Yang dihitung | Yang dikoreksi |
| --- | --- | --- | --- |
| Push-up | Samping | Sudut siku | Pinggul turun atau terlalu tinggi, turun setengah, turun terlalu cepat |
| Pike push-up | Samping | Sudut siku | Pinggul kurang tinggi |
| Dips kursi | Samping | Sudut siku | Turun terlalu dalam, badan condong |
| Inverted row | Samping | Sudut siku | Pinggul turun, tarikan belum penuh |
| Row ransel | Samping | Sudut siku | Punggung tidak datar |
| Lateral raise | Depan | Sudut lengan dari badan | Terlalu tinggi, lengan tidak sama tinggi, bahu naik, badan mengayun, siku terlalu tekuk |
| Y-T-W | Samping | Tinggi angkat lengan | Tahan kurang dari 1 detik |
| Biceps curl | Samping | Sudut siku | Siku maju dari badan, punggung mengayun, turun terlalu cepat |
| Superman | Samping | Lengkung badan | Tahan kurang dari 2 detik, kaki tidak terangkat |

Logika ini diuji dengan pose buatan, termasuk gerakan berkurva seperti manusia: `npm run test:vision`. Ambang sudutnya adalah titik awal yang wajar, bukan hasil kalibrasi klinis.

<br />

## Motion design

| Elemen | Durasi | Kurva |
| --- | --- | --- |
| Mikro (tekan tombol, centang) | 120 sampai 180 ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Standar (tab, segmented control) | 220 ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Perpindahan layar | 320 ms | geser 12 px dan memudar |
| Tab bar slime | 480 sampai 600 ms | `cubic-bezier(0.65, 0, 0.35, 1)` lalu efek *wobble* |
| Timer istirahat | linier | berdenyut sekali per detik di 3 detik terakhir |

Hanya `transform` dan `opacity` yang dianimasikan, supaya tetap 60 fps di HP kelas bawah. Pengguna yang mengaktifkan *reduce motion* hanya mendapat efek memudar.

<br />

## Teknologi

| | |
| --- | --- |
| **Antarmuka** | React 18, TypeScript, CSS variables, ikon Lucide, font Inter (subset Latin) |
| **Data** | Zustand dan localStorage. Tanpa server. Cadangkan dan pulihkan lewat file JSON |
| **Grafik** | SVG buatan sendiri, tanpa library chart atau animasi |
| **Computer vision** | MediaPipe Tasks Vision, model `pose_landmarker_lite`, delegasi GPU dengan cadangan CPU |
| **Native** | Capacitor 8: haptic, notifikasi lokal, tombol kembali Android, izin kamera |
| **Ukuran** | Bundle awal sekitar 70 KB gzip. Kode kamera dimuat hanya saat dibuka |

```
src/
  data/program.ts        gerakan, jadwal, menu makan
  components/            BodyMap + anatomy.ts, Ring, Sheet, TabBar, WeightChart
  screens/               Home, Library, Detail, Session, Nutrition, Progress, Profile, Symptoms, Onboarding
  vision/                analyzers.ts, pose.ts, Coach.tsx, demo.ts, poses.ts
  lib/                   store, tanggal, fitur native
scripts/                 prepare-vision.mjs, test-analyzers.ts, anatomy_gen.py
android/                 proyek Android dari Capacitor
```

<br />

## Mulai

### Pasang di Android
Unduh file `.apk` terbaru dari **[Releases](https://github.com/fattahmaulana/GYMORA/releases/latest)**, buka di HP, lalu izinkan "Instal dari sumber tidak dikenal" jika diminta. Setiap push ke `main` otomatis membuat APK baru lewat GitHub Actions.

### Jalankan di komputer
```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # menyalin runtime MediaPipe, mengunduh model pose, lalu build ke dist/
npm run test:vision  # uji logika pelatih kamera
```
Butuh Node.js 22 atau lebih baru.

### Build APK sendiri
Butuh Android Studio (sudah termasuk Android SDK dan Java 21).
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

### iPhone
APK tidak bisa dipasang di iPhone. Cara termudah: deploy ke Vercel (pengaturannya sudah ada di `vercel.json`), buka di Safari, lalu pilih **Tambahkan ke Layar Utama**. Pelatih kamera jalan di Safari. Getar dan pengingat makan tidak tersedia di sana.

<br />

## Keamanan

GYMORA dibuat untuk pengguna yang pernah mengalami mata bengkak, sesak napas, dan gatal setelah olahraga. Karena itu keamanan menjadi fitur utama: konfirmasi konsultasi dokter saat pertama dibuka, kartu keamanan di Beranda, tombol berhenti di setiap langkah latihan, catatan gejala yang bisa dibagikan ke dokter, dan peringatan darurat bila gejala berat.

> Aplikasi ini bukan pengganti saran dokter. Hentikan latihan bila muncul sesak, bengkak, atau gatal yang menyebar. Segera ke IGD bila napas sangat sulit atau bibir dan wajah membengkak.

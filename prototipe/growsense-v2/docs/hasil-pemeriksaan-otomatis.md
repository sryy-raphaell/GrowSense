# Hasil pemeriksaan otomatis

Dihasilkan oleh `npm run pemeriksaan` pada 2026-12-15T00:01:56.348Z.

| ID | Pemeriksaan | Diharapkan | Teramati | Hasil |
| --- | --- | --- | --- | --- |
| E2E-01 | Buka dashboard tanpa sesi (6a) | Dialihkan ke /login | 307 -> /login | Lulus |
| E2E-02 | Dashboard setelah telemetri normal | Kartu pH 6,2 dengan (OK) Normal, tanpa banner | pH: true, OK: true, banner: false | Lulus |
| E2E-03 | Telemetri tanpa atau dengan token salah | 401 | 401 dan 401 | Lulus |
| E2E-04 | Alternatif 3a: pH 99 dikirim | 200 dengan error [PH]; kartu (X) Sensor error; banner alert | 200 {"disimpan":6,"error":["PH"],"dipulihkan":[]}; kartu error: true; banner: true | Lulus |
| A11Y-dashboard-sensor-error | axe-core pada dashboard-sensor-error | 0 pelanggaran | 0 pelanggaran, 36 aturan lulus | Lulus |
| E2E-05 | Pemulihan sensor setelah nilai valid | dipulihkan [PH] | {"disimpan":7,"error":[],"dipulihkan":["PH"]} | Lulus |
| E2E-06 | Alternatif 7a: pesan dengan cap waktu 6 menit lalu | Banner tidak terbaru dan chip (!) Data tidak terbaru | 200; banner: true; chip: true | Lulus |
| A11Y-dashboard-data-tidak-terbaru | axe-core pada dashboard-data-tidak-terbaru | 0 pelanggaran | 0 pelanggaran, 36 aturan lulus | Lulus |
| E2E-07 | Alternatif 7b: tanpa pesan 10 menit | Banner offline, chip (!) Offline, nilai terakhir tetap tampil | banner: true; chip: true | Lulus |
| A11Y-dashboard-offline | axe-core pada dashboard-offline | 0 pelanggaran | 0 pelanggaran, 36 aturan lulus | Lulus |
| E2E-08 | Riwayat pH 24 jam | Grafik tampil; Pemilik melihat Unduh CSV, Viewer tidak | grafik: true; CSV pemilik: true; CSV viewer: false | Lulus |
| A11Y-riwayat | axe-core pada riwayat | 0 pelanggaran | 0 pelanggaran, 35 aturan lulus | Lulus |
| E2E-09 | Unduh CSV menurut peran | Pemilik 200 (text/csv), Viewer 403, tanpa sesi 401 | 200 text/csv; charset=utf-8 (56 baris); 403; 401 | Lulus |
| E2E-10 | Alternatif 9a: tidak ada data pada rentang | Pesan data kosong, tanpa grafik | pesan: true; grafik: false | Lulus |
| A11Y-riwayat-kosong | axe-core pada riwayat-kosong | 0 pelanggaran | 0 pelanggaran, 34 aturan lulus | Lulus |
| A11Y-login | axe-core pada login | 0 pelanggaran | 0 pelanggaran, 29 aturan lulus | Lulus |
| E2E-11 | Formulir login | Label terhubung ke isian; autocomplete username dan current-password | label: true; autocomplete: true | Lulus |
| A11Y-bantuan | axe-core pada bantuan | 0 pelanggaran | 0 pelanggaran, 25 aturan lulus | Lulus |
| E2E-12 | Login salah dua kali (6a) | Pesan galat dengan sisa percobaan 2 lalu 1, role=alert | (X) Email atau kata sandi salah. Sisa percobaan: 2. Periksa isian lalu coba lagi. / (X) Email atau kata sandi salah. Sisa percobaan: 1. Periksa isian lalu coba lagi.; alert: true | Lulus |
| A11Y-login-galat | axe-core pada login-galat | 0 pelanggaran | 0 pelanggaran, 33 aturan lulus | Lulus |
| E2E-13 | Percobaan ketiga salah, lalu sandi benar saat ditunda | Login ditunda; sandi benar tetap ditolak; tanpa cookie sesi | (!) Terlalu banyak percobaan. Login ditunda sementara. Coba lagi setelah hitung mundur selesai. / (!) Terlalu banyak percobaan. Login ditunda sementara. Coba lagi setelah hitung mundur selesai.; cookie: false | Lulus |
| A11Y-login-ditunda | axe-core pada login-ditunda | 0 pelanggaran | 0 pelanggaran, 33 aturan lulus | Lulus |
| E2E-14 | Login benar sebagai Pemilik lewat formulir | Dialihkan (3xx) dengan cookie sesi HttpOnly; Dashboard terbuka (200) | 303; HttpOnly: true; dashboard: 200 | Lulus |
| KONTRAS-Teks utama pada la | Teks utama pada latar putih (#111827 pada #ffffff) | >= 4.5:1 | 17.74:1 | Lulus |
| KONTRAS-Teks sekunder pada | Teks sekunder pada putih (#4b5563 pada #ffffff) | >= 4.5:1 | 7.56:1 | Lulus |
| KONTRAS-Teks tombol primer | Teks tombol primer (#ffffff pada #1f4e79) | >= 4.5:1 | 8.66:1 | Lulus |
| KONTRAS-Tautan pada putih | Tautan pada putih (#1f4e79 pada #ffffff) | >= 4.5:1 | 8.66:1 | Lulus |
| KONTRAS-Chip OK | Chip OK (#14532d pada #dcfce7) | >= 4.5:1 | 8.30:1 | Lulus |
| KONTRAS-Chip peringatan | Chip peringatan (#78350f pada #fef3c7) | >= 4.5:1 | 8.15:1 | Lulus |
| KONTRAS-Chip error | Chip error (#7f1d1d pada #fee2e2) | >= 4.5:1 | 8.20:1 | Lulus |
| KONTRAS-Banner info | Banner info (#1e3a8a pada #eff6ff) | >= 4.5:1 | 9.52:1 | Lulus |
| KONTRAS-Tombol nonaktif | Tombol nonaktif (#1f2937 pada #d1d5db) | >= 4.5:1 | 9.96:1 | Lulus |
| KONTRAS-Teks pada header | Teks pada header (#111827 pada #d1d5db) | >= 4.5:1 | 12.04:1 | Lulus |
| KONTRAS-Teks pada kartu pe | Teks pada kartu peringatan (#111827 pada #fffbeb) | >= 4.5:1 | 17.11:1 | Lulus |
| KONTRAS-Garis isian (kompo | Garis isian (komponen) pada putih (#374151 pada #ffffff) | >= 3:1 | 10.31:1 | Lulus |
| KONTRAS-Garis kartu pada p | Garis kartu pada putih (#6b7280 pada #ffffff) | >= 3:1 | 4.83:1 | Lulus |
| KONTRAS-Fokus pada putih | Fokus pada putih (#1d4ed8 pada #ffffff) | >= 3:1 | 6.70:1 | Lulus |

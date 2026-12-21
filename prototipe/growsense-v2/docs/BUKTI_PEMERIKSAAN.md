# Bukti pemeriksaan prototipe UC-01

Lingkungan: Node.js 22, Next.js 15.5.9 (build produksi), Prisma 6.19.0, PostgreSQL 16, basis data uji berisi data seed.
Semua baris "Teramati" di bawah adalah keluaran nyata dari `npm test` (Vitest, 21 tes) dan `npm run pemeriksaan` (37 pemeriksaan,
lihat `docs/hasil-pemeriksaan-otomatis.md`). Kolom ID mengacu ke `docs/RTM_UC01.md`.

## A. Alur utama dan kondisi alternatif

| ID uji | Kebutuhan / langkah | Tindakan dan data uji | Diharapkan | Teramati | Hasil |
| --- | --- | --- | --- | --- | --- |
| TC-01 | FR-01, FR-02; UC-01 langkah 1-5 | Kirim pesan valid: pH 6,2; EC 1,8; suhu air 24,5; level 30 cm; suhu udara 27,1; kelembapan 68; cahaya 14200 | 7 pembacaan tersimpan, semua sensor NORMAL, perangkat ONLINE | `disimpan: 7`, semua kartu NORMAL, kartu pH menampilkan `6,2` | Lulus |
| E2E-02 | FR-12; langkah 7-8 | Buka `/dashboard` sebagai Pemilik setelah telemetri normal | Kartu pH 6,2 `(OK) Normal`, tanpa banner | pH 6,2; `(OK) Normal`; tanpa banner | Lulus |
| E2E-01 | FR-17; cabang 6a | Buka `/dashboard` tanpa sesi | Dialihkan ke `/login` | `307 -> /login` | Lulus |
| E2E-12 | FR-17; cabang 6a | Kirim formulir login dengan sandi salah dua kali (`viewer@contoh.id`) | Pesan galat berisi sisa percobaan 2 lalu 1, `role="alert"` | "Email atau kata sandi salah. Sisa percobaan: 2." lalu "...1."; `role="alert"` ada | Lulus |
| E2E-13, TC-08 | FR-17; cabang 6a | Percobaan ke-3 salah, lalu kirim sandi benar saat ditunda | Login ditunda, sandi benar tetap ditolak, tanpa cookie sesi; setelah 5 menit berhasil (TC-08) | "Terlalu banyak percobaan... Coba lagi setelah hitung mundur selesai"; tombol "Masuk (tersedia dalam 05:00)"; tanpa cookie; TC-08: berhasil setelah 301 detik | Lulus |
| E2E-14, TC-07 | FR-17; langkah 6 | Login benar sebagai Pemilik lewat formulir | Cookie sesi HttpOnly, dialihkan, dashboard 200; sesi berlaku 60 menit dan kedaluwarsa setelahnya | `303`, HttpOnly, dashboard `200`; TC-07: kedaluwarsa tepat 60 menit, token palsu dan sesi lewat ditolak | Lulus |
| TC-09 | FR-17 | Login dengan email tidak terdaftar | Respons sama dengan sandi salah (tidak membocorkan keberadaan akun) | `SALAH`, sisa percobaan 2 | Lulus |
| E2E-04, TC-02 | FR-16; cabang 3a | Kirim pH 99 (di luar rentang 0-14) | Nilai tidak disimpan, sensor pH ERROR, 1 notifikasi KRITIS, kartu `(X) Sensor error`, banner alert | `error:["PH"]`, 6 pembacaan tersimpan (bukan 7), 1 notifikasi KRITIS, kartu dan banner tampil | Lulus |
| TC-03, E2E-05 | FR-16 | Kirim pH `null`, lalu pH 6,0 | Tanpa notifikasi ganda; pemulihan mengembalikan NORMAL | Notifikasi tetap 1; `dipulihkan:["PH"]`; kartu NORMAL | Lulus |
| TC-04, E2E-03 | FR-02 | Pesan tanpa `device_id`, kolom asing, `ts` salah, `schema_version` 2, perangkat tak dikenal; panggilan tanpa token atau token salah | 400 untuk skema salah, 404 untuk perangkat tak dikenal, 401 tanpa token | 400, 400, 400, 400, 404; 401 dan 401. Pesan ditolak dicatat di log server | Lulus |
| E2E-06, TC-05 | FR-12; cabang 7a | Kirim pesan dengan `ts` 6 menit lalu | Banner dan chip `(!) Data tidak terbaru` untuk sensor berinterval 1 menit; suhu udara (interval 10 menit) tetap Normal | Banner dan chip tampil; kartu suhu udara NORMAL | Lulus |
| E2E-07, TC-06 | FR-12; cabang 7b | Tidak ada pesan selama 10 menit | Banner offline, chip `(!) Offline`, nilai terakhir tetap tampil, 1 notifikasi offline (tidak ganda) | Banner dan chip tampil; notifikasi `PERANGKAT_OFFLINE` = 1 setelah dua kali muat; pulih saat pesan baru masuk | Lulus |
| E2E-08, TC-10 | FR-14; langkah 9 | Riwayat pH 24 jam (Pemilik dan Viewer) | Grafik tampil dengan titik terurut; tombol Unduh CSV hanya untuk Pemilik | Grafik ada; Pemilik melihat Unduh CSV, Viewer tidak; titik terurut dan min <= rata <= maks | Lulus |
| E2E-09 | FR-14, FR-17 | Unduh CSV sebagai Pemilik, Viewer, dan tanpa sesi | 200 (`text/csv`), 403, 401 | `200 text/csv` (56 baris untuk 1 jam), `403`, `401` | Lulus |
| E2E-10, TC-11 | FR-14; cabang 9a | Hapus data 7 hari terakhir, buka riwayat 1 jam | Pesan "Tidak ada data pada rentang ini", tanpa grafik | Pesan tampil, grafik tidak ada; fungsi riwayat mengembalikan daftar kosong | Lulus |

## B. Aksesibilitas (WCAG 2.2)

| ID | Kriteria | Pemeriksaan | Teramati | Hasil |
| --- | --- | --- | --- | --- |
| A11Y-* (10 halaman dan keadaan) | 1.1.1, 1.3.1, 2.4.1, 2.4.2, 3.3.2, 4.1.2, dan aturan axe WCAG 2.0 sampai 2.2 AA | axe-core pada HTML Login (kosong, galat, ditunda), Dashboard (error, tidak terbaru, offline), Riwayat (grafik, kosong), Bantuan | 0 pelanggaran pada semua halaman (25 sampai 36 aturan lulus per halaman) | Lulus |
| KONTRAS-* (14 pasangan warna) | 1.4.3 (4,5:1), 1.4.11 (3:1) | Rasio dihitung dari token warna CSS | Terendah 4,83:1 (garis kartu, syarat 3:1); semua teks 7,56:1 atau lebih | Lulus |
| Rancangan | 1.4.1 | Status disampaikan teks dan penanda `(OK)`, `(!)`, `(X)` | Terlihat pada kartu dan banner | Lulus (inspeksi) |
| Rancangan | 2.2.2 | Tombol "Jeda pembaruan otomatis" | Ada dan memakai `aria-pressed` | Lulus (inspeksi kode) |
| Rancangan | 2.5.8 | Tombol, tautan navigasi, dan kontrol minimal 44 px | Diatur di CSS | Belum terukur di browser |

## C. Pemeriksaan yang belum dijalankan
axe-core di sini berjalan pada jsdom, yang tidak menghitung tata letak. Karena itu pemeriksaan berikut **belum** dilakukan dan perlu dikerjakan tim di browser nyata sebelum demo:

- [ ] Telusuri seluruh alur hanya dengan keyboard (Tab, Shift+Tab, Enter, Esc, spasi): urutan fokus, fokus terlihat, tidak ada jebakan (2.1.1, 2.4.3, 2.4.7, 2.4.11).
- [ ] Zoom 200% dan 400% serta lebar 320 px: tidak ada scroll horizontal pada konten utama (1.4.4, 1.4.10).
- [ ] Pembaca layar (NVDA atau VoiceOver): pembacaan kartu sensor, pengumuman galat login, dan pengumuman perubahan status (4.1.3).
- [ ] Ukuran target dan kontras yang dirender di browser (2.5.8, 1.4.3 pada gaya yang dihitung), termasuk mode kontras tinggi.
- [ ] Alur login dengan JavaScript aktif: hitung mundur pada tombol, fokus pindah ke pesan galat.
- [ ] Pembaruan otomatis 1 menit pada Dashboard (router refresh) dan tombol Jeda.
- [ ] Tampilan grafik dan tabel dengan rentang 7 dan 30 hari pada data nyata dari simulator.

## D. Ulangi pengujian
```bash
npm test
npm run build && npm run db:seed && npm run pemeriksaan
```
Hasil lengkap per pemeriksaan otomatis: `docs/hasil-pemeriksaan-otomatis.md`.

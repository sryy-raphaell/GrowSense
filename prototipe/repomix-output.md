This file is a merged representation of the entire codebase, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
````
db/
  schema.sql
docs/
  BUKTI_PEMERIKSAAN.md
  hasil-pemeriksaan-otomatis.md
  RTM_UC01.md
prisma/
  migrations/
    20261220150204_init/
      migration.sql
    migration_lock.toml
  schema.prisma
  seed.ts
scripts/
  pemeriksaan.ts
  simulator.ts
src/
  app/
    (app)/
      dashboard/
        page.tsx
      riwayat/
        page.tsx
      layout.tsx
    api/
      riwayat/
        csv/
          route.ts
      telemetri/
        route.ts
    bantuan/
      page.tsx
    login/
      actions.ts
      FormLogin.tsx
      page.tsx
      state.ts
    globals.css
    layout.tsx
    page.tsx
  components/
    AutoRefresh.tsx
    GrafikGaris.tsx
    NavLink.tsx
    StatusChip.tsx
    TabelRiwayat.tsx
  lib/
    domain/
      login.ts
      sensor.ts
    auth.ts
    db.ts
    pemantauan.ts
    sesi.ts
    telemetri.ts
tests/
  domain.test.ts
  integrasi.test.ts
  setup.ts
.env.example
.gitignore
docker-compose.yml
next.config.mjs
package.json
README.md
tsconfig.json
vitest.config.ts
````

# Files

## File: db/schema.sql
````sql
-- GrowSense - DDL PostgreSQL 15+ (setara schema.prisma)
-- Alternatif tanpa Prisma Migrate: psql "$DATABASE_URL" -f db/schema.sql

CREATE TYPE peran_pengguna AS ENUM ('OWNER', 'VIEWER');
CREATE TYPE mode_operasi AS ENUM ('MANUAL', 'SETENGAH_AI', 'PENUH_AI');
CREATE TYPE status_koneksi AS ENUM ('ONLINE', 'OFFLINE');
CREATE TYPE jenis_sensor AS ENUM ('PH', 'TDS_EC', 'SUHU_AIR', 'LEVEL_AIR', 'SUHU_UDARA', 'KELEMBAPAN', 'CAHAYA');
CREATE TYPE status_sensor AS ENUM ('NORMAL', 'ERROR');
CREATE TYPE jenis_aktuator AS ENUM ('POMPA_SIRKULASI', 'POMPA_DOSING', 'GROW_LIGHT');
CREATE TYPE status_aktuator AS ENUM ('NYALA', 'MATI');
CREATE TYPE jenis_perintah AS ENUM ('NYALAKAN', 'MATIKAN', 'DOSING_SEKALI');
CREATE TYPE sumber_perintah AS ENUM ('PEMILIK', 'DECISION_LAYER');
CREATE TYPE hasil_perintah AS ENUM ('BERHASIL', 'GAGAL', 'DITOLAK');
CREATE TYPE status_keputusan AS ENUM ('PATOLOGI', 'DEFISIENSI_NPK', 'DEFISIENSI_TIDAK_TERKONFIRMASI', 'SEHAT');
CREATE TYPE status_dosing AS ENUM ('MENUNGGU_PERSETUJUAN', 'DIEKSEKUSI', 'DIBATALKAN', 'GAGAL');
CREATE TYPE status_kunci AS ENUM ('TERKUNCI', 'TERBUKA');
CREATE TYPE tingkat_notifikasi AS ENUM ('INFO', 'PERINGATAN', 'KRITIS');
CREATE TYPE sumber_daya AS ENUM ('LISTRIK_UTAMA', 'PANEL_SURYA', 'BATERAI');
CREATE TYPE kategori_kelas AS ENUM ('PENYAKIT_HAMA', 'DEFISIENSI', 'SEHAT');

CREATE TABLE instalasi_nft (
  id uuid PRIMARY KEY,
  nama_instalasi varchar(100) NOT NULL,
  mode_operasi mode_operasi NOT NULL DEFAULT 'MANUAL',
  jenis_tanaman_id uuid,
  tanggal_tanam date
);

CREATE TABLE jenis_tanaman (
  id uuid PRIMARY KEY,
  nama varchar(80) NOT NULL UNIQUE
);

CREATE TABLE pengguna (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  nama varchar(100) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  peran peran_pengguna NOT NULL,
  dibuat_pada timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE sesi_login (
  id uuid PRIMARY KEY,
  pengguna_id uuid NOT NULL,
  token_hash varchar(255) NOT NULL,
  dibuat_pada timestamptz(6) NOT NULL DEFAULT now(),
  kedaluwarsa_pada timestamptz(6) NOT NULL
);

CREATE TABLE percobaan_login (
  id bigserial PRIMARY KEY,
  pengguna_id uuid,
  email_dicoba varchar(255) NOT NULL,
  berhasil boolean NOT NULL,
  waktu_percobaan timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE token_push (
  id uuid PRIMARY KEY,
  pengguna_id uuid NOT NULL,
  token text NOT NULL UNIQUE,
  platform varchar(20) NOT NULL,
  aktif boolean NOT NULL DEFAULT true,
  dibuat_pada timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE perangkat_kontrol (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  id_perangkat varchar(64) NOT NULL UNIQUE,
  status_koneksi status_koneksi NOT NULL DEFAULT 'OFFLINE',
  waktu_terakhir_terhubung timestamptz(6)
);

CREATE TABLE sensor (
  id uuid PRIMARY KEY,
  perangkat_id uuid NOT NULL,
  jenis_sensor jenis_sensor NOT NULL,
  satuan varchar(20) NOT NULL,
  interval_baca_detik integer NOT NULL,
  status_sensor status_sensor NOT NULL DEFAULT 'NORMAL'
);

CREATE TABLE pembacaan_sensor (
  id bigserial PRIMARY KEY,
  sensor_id uuid NOT NULL,
  nilai double precision NOT NULL,
  waktu_baca timestamptz(6) NOT NULL
);

CREATE TABLE pembacaan_sensor_jam (
  id bigserial PRIMARY KEY,
  sensor_id uuid NOT NULL,
  jam_mulai timestamptz(6) NOT NULL,
  nilai_min double precision NOT NULL,
  nilai_maks double precision NOT NULL,
  nilai_rata double precision NOT NULL,
  jumlah_sampel integer NOT NULL
);

CREATE TABLE aktuator (
  id uuid PRIMARY KEY,
  perangkat_id uuid NOT NULL,
  jenis_aktuator jenis_aktuator NOT NULL,
  status_aktuator status_aktuator NOT NULL DEFAULT 'MATI'
);

CREATE TABLE kalibrasi_pompa (
  id uuid PRIMARY KEY,
  aktuator_id uuid NOT NULL,
  dicatat_oleh_id uuid,
  waktu_kalibrasi timestamptz(6) NOT NULL,
  laju_alir_ml_per_detik double precision NOT NULL,
  batas_dosis_siklus_ml double precision NOT NULL,
  batas_dosis_harian_ml double precision NOT NULL
);

CREATE TABLE perintah_aktuator (
  id uuid PRIMARY KEY,
  aktuator_id uuid NOT NULL,
  pengguna_id uuid,
  waktu_perintah timestamptz(6) NOT NULL,
  jenis_perintah jenis_perintah NOT NULL,
  sumber_perintah sumber_perintah NOT NULL,
  hasil_perintah hasil_perintah,
  durasi_detik integer,
  waktu_ack timestamptz(6)
);

CREATE TABLE gambar_daun (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  waktu_ambil timestamptz(6) NOT NULL,
  id_kamera varchar(64) NOT NULL,
  nama_berkas varchar(255) NOT NULL,
  diarsipkan_pada timestamptz(6)
);

CREATE TABLE kelas_kondisi (
  kode varchar(40) PRIMARY KEY,
  nama varchar(100) NOT NULL,
  kategori kategori_kelas NOT NULL
);

CREATE TABLE hasil_deteksi (
  id uuid PRIMARY KEY,
  gambar_id uuid NOT NULL,
  kelas_kode varchar(40) NOT NULL,
  keyakinan double precision NOT NULL,
  kotak_x double precision NOT NULL,
  kotak_y double precision NOT NULL,
  kotak_lebar double precision NOT NULL,
  kotak_tinggi double precision NOT NULL
);

CREATE TABLE setpoint (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  jenis_tanaman_id uuid NOT NULL,
  diubah_oleh_id uuid,
  fase varchar(40) NOT NULL,
  ph_min double precision NOT NULL,
  ph_maks double precision NOT NULL,
  ec_min double precision NOT NULL,
  ec_maks double precision NOT NULL,
  waktu_ubah timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE keputusan_tanaman (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  gambar_id uuid,
  setpoint_id uuid NOT NULL,
  pembacaan_ph_id bigint,
  pembacaan_ec_id bigint,
  pembacaan_level_id bigint,
  status_keputusan status_keputusan NOT NULL,
  waktu_keputusan timestamptz(6) NOT NULL DEFAULT now(),
  tindakan text NOT NULL
);

CREATE TABLE dosing (
  id uuid PRIMARY KEY,
  keputusan_id uuid,
  perintah_id uuid UNIQUE,
  disetujui_oleh_id uuid,
  waktu_dosing timestamptz(6) NOT NULL,
  dosis_ml double precision NOT NULL,
  status_dosing status_dosing NOT NULL,
  ec_sebelum double precision,
  ec_sesudah double precision,
  siklus_ke integer NOT NULL
);

CREATE TABLE penguncian_dosing (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  keputusan_id uuid NOT NULL UNIQUE,
  dikonfirmasi_oleh_id uuid,
  waktu_kunci timestamptz(6) NOT NULL,
  alasan_kunci text NOT NULL,
  waktu_konfirmasi timestamptz(6),
  status_kunci status_kunci NOT NULL DEFAULT 'TERKUNCI'
);

CREATE TABLE status_daya (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  sumber_daya sumber_daya NOT NULL,
  kapasitas_baterai double precision,
  keluaran_panel_surya double precision,
  waktu_catat timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE kejadian_pemadaman (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  waktu_mulai timestamptz(6) NOT NULL,
  waktu_pulih timestamptz(6),
  kapasitas_baterai_awal double precision NOT NULL,
  kapasitas_baterai_akhir double precision
);

CREATE TABLE notifikasi (
  id uuid PRIMARY KEY,
  pengguna_id uuid NOT NULL,
  jenis_kejadian varchar(60) NOT NULL,
  tingkat tingkat_notifikasi NOT NULL,
  penyebab text NOT NULL,
  saran_tindakan text,
  waktu_kirim timestamptz(6) NOT NULL DEFAULT now(),
  waktu_tanggapan timestamptz(6)
);

CREATE TABLE referensi_fase (
  id uuid PRIMARY KEY,
  jenis_tanaman_id uuid NOT NULL,
  fase varchar(40) NOT NULL,
  umur_mulai_hari integer NOT NULL,
  umur_akhir_hari integer NOT NULL,
  ph_min double precision NOT NULL,
  ph_maks double precision NOT NULL,
  ec_min double precision NOT NULL,
  ec_maks double precision NOT NULL
);

CREATE TABLE koreksi_label (
  id uuid PRIMARY KEY,
  hasil_deteksi_id uuid NOT NULL,
  kelas_kode varchar(40) NOT NULL,
  dikoreksi_oleh_id uuid NOT NULL,
  kotak_x double precision NOT NULL,
  kotak_y double precision NOT NULL,
  kotak_lebar double precision NOT NULL,
  kotak_tinggi double precision NOT NULL,
  waktu_koreksi timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE persetujuan_berbagi (
  id uuid PRIMARY KEY,
  instalasi_id uuid NOT NULL,
  disetujui_oleh_id uuid NOT NULL,
  aktif boolean NOT NULL DEFAULT false,
  waktu_ubah timestamptz(6) NOT NULL DEFAULT now()
);

ALTER TABLE instalasi_nft ADD CONSTRAINT instalasi_nft_jenis_tanaman_id_fkey FOREIGN KEY (jenis_tanaman_id) REFERENCES jenis_tanaman(id);
ALTER TABLE pengguna ADD CONSTRAINT pengguna_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE sesi_login ADD CONSTRAINT sesi_login_pengguna_id_fkey FOREIGN KEY (pengguna_id) REFERENCES pengguna(id);
ALTER TABLE percobaan_login ADD CONSTRAINT percobaan_login_pengguna_id_fkey FOREIGN KEY (pengguna_id) REFERENCES pengguna(id);
ALTER TABLE token_push ADD CONSTRAINT token_push_pengguna_id_fkey FOREIGN KEY (pengguna_id) REFERENCES pengguna(id);
ALTER TABLE perangkat_kontrol ADD CONSTRAINT perangkat_kontrol_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE sensor ADD CONSTRAINT sensor_perangkat_id_fkey FOREIGN KEY (perangkat_id) REFERENCES perangkat_kontrol(id);
ALTER TABLE pembacaan_sensor ADD CONSTRAINT pembacaan_sensor_sensor_id_fkey FOREIGN KEY (sensor_id) REFERENCES sensor(id);
ALTER TABLE pembacaan_sensor_jam ADD CONSTRAINT pembacaan_sensor_jam_sensor_id_fkey FOREIGN KEY (sensor_id) REFERENCES sensor(id);
ALTER TABLE aktuator ADD CONSTRAINT aktuator_perangkat_id_fkey FOREIGN KEY (perangkat_id) REFERENCES perangkat_kontrol(id);
ALTER TABLE kalibrasi_pompa ADD CONSTRAINT kalibrasi_pompa_aktuator_id_fkey FOREIGN KEY (aktuator_id) REFERENCES aktuator(id);
ALTER TABLE kalibrasi_pompa ADD CONSTRAINT kalibrasi_pompa_dicatat_oleh_id_fkey FOREIGN KEY (dicatat_oleh_id) REFERENCES pengguna(id);
ALTER TABLE perintah_aktuator ADD CONSTRAINT perintah_aktuator_aktuator_id_fkey FOREIGN KEY (aktuator_id) REFERENCES aktuator(id);
ALTER TABLE perintah_aktuator ADD CONSTRAINT perintah_aktuator_pengguna_id_fkey FOREIGN KEY (pengguna_id) REFERENCES pengguna(id);
ALTER TABLE gambar_daun ADD CONSTRAINT gambar_daun_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE hasil_deteksi ADD CONSTRAINT hasil_deteksi_gambar_id_fkey FOREIGN KEY (gambar_id) REFERENCES gambar_daun(id);
ALTER TABLE hasil_deteksi ADD CONSTRAINT hasil_deteksi_kelas_kode_fkey FOREIGN KEY (kelas_kode) REFERENCES kelas_kondisi(kode);
ALTER TABLE setpoint ADD CONSTRAINT setpoint_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE setpoint ADD CONSTRAINT setpoint_jenis_tanaman_id_fkey FOREIGN KEY (jenis_tanaman_id) REFERENCES jenis_tanaman(id);
ALTER TABLE setpoint ADD CONSTRAINT setpoint_diubah_oleh_id_fkey FOREIGN KEY (diubah_oleh_id) REFERENCES pengguna(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_gambar_id_fkey FOREIGN KEY (gambar_id) REFERENCES gambar_daun(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_setpoint_id_fkey FOREIGN KEY (setpoint_id) REFERENCES setpoint(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_pembacaan_ph_id_fkey FOREIGN KEY (pembacaan_ph_id) REFERENCES pembacaan_sensor(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_pembacaan_ec_id_fkey FOREIGN KEY (pembacaan_ec_id) REFERENCES pembacaan_sensor(id);
ALTER TABLE keputusan_tanaman ADD CONSTRAINT keputusan_tanaman_pembacaan_level_id_fkey FOREIGN KEY (pembacaan_level_id) REFERENCES pembacaan_sensor(id);
ALTER TABLE dosing ADD CONSTRAINT dosing_keputusan_id_fkey FOREIGN KEY (keputusan_id) REFERENCES keputusan_tanaman(id);
ALTER TABLE dosing ADD CONSTRAINT dosing_perintah_id_fkey FOREIGN KEY (perintah_id) REFERENCES perintah_aktuator(id);
ALTER TABLE dosing ADD CONSTRAINT dosing_disetujui_oleh_id_fkey FOREIGN KEY (disetujui_oleh_id) REFERENCES pengguna(id);
ALTER TABLE penguncian_dosing ADD CONSTRAINT penguncian_dosing_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE penguncian_dosing ADD CONSTRAINT penguncian_dosing_keputusan_id_fkey FOREIGN KEY (keputusan_id) REFERENCES keputusan_tanaman(id);
ALTER TABLE penguncian_dosing ADD CONSTRAINT penguncian_dosing_dikonfirmasi_oleh_id_fkey FOREIGN KEY (dikonfirmasi_oleh_id) REFERENCES pengguna(id);
ALTER TABLE status_daya ADD CONSTRAINT status_daya_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE kejadian_pemadaman ADD CONSTRAINT kejadian_pemadaman_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE notifikasi ADD CONSTRAINT notifikasi_pengguna_id_fkey FOREIGN KEY (pengguna_id) REFERENCES pengguna(id);
ALTER TABLE referensi_fase ADD CONSTRAINT referensi_fase_jenis_tanaman_id_fkey FOREIGN KEY (jenis_tanaman_id) REFERENCES jenis_tanaman(id);
ALTER TABLE koreksi_label ADD CONSTRAINT koreksi_label_hasil_deteksi_id_fkey FOREIGN KEY (hasil_deteksi_id) REFERENCES hasil_deteksi(id);
ALTER TABLE koreksi_label ADD CONSTRAINT koreksi_label_kelas_kode_fkey FOREIGN KEY (kelas_kode) REFERENCES kelas_kondisi(kode);
ALTER TABLE koreksi_label ADD CONSTRAINT koreksi_label_dikoreksi_oleh_id_fkey FOREIGN KEY (dikoreksi_oleh_id) REFERENCES pengguna(id);
ALTER TABLE persetujuan_berbagi ADD CONSTRAINT persetujuan_berbagi_instalasi_id_fkey FOREIGN KEY (instalasi_id) REFERENCES instalasi_nft(id);
ALTER TABLE persetujuan_berbagi ADD CONSTRAINT persetujuan_berbagi_disetujui_oleh_id_fkey FOREIGN KEY (disetujui_oleh_id) REFERENCES pengguna(id);

CREATE INDEX sesi_login_pengguna_id_kedaluwarsa_pada_idx ON sesi_login (pengguna_id, kedaluwarsa_pada);
CREATE INDEX percobaan_login_email_dicoba_waktu_percobaan_idx ON percobaan_login (email_dicoba, waktu_percobaan);
CREATE INDEX pembacaan_sensor_sensor_id_waktu_baca_idx ON pembacaan_sensor (sensor_id, waktu_baca DESC);
CREATE UNIQUE INDEX pembacaan_sensor_jam_sensor_id_jam_mulai_key ON pembacaan_sensor_jam (sensor_id, jam_mulai);
CREATE INDEX gambar_daun_instalasi_id_waktu_ambil_idx ON gambar_daun (instalasi_id, waktu_ambil);
CREATE INDEX setpoint_instalasi_id_jenis_tanaman_id_fase_waktu_ubah_idx ON setpoint (instalasi_id, jenis_tanaman_id, fase, waktu_ubah DESC);
CREATE INDEX keputusan_tanaman_instalasi_id_waktu_keputusan_idx ON keputusan_tanaman (instalasi_id, waktu_keputusan DESC);
CREATE INDEX status_daya_instalasi_id_waktu_catat_idx ON status_daya (instalasi_id, waktu_catat DESC);
CREATE INDEX notifikasi_pengguna_id_waktu_kirim_idx ON notifikasi (pengguna_id, waktu_kirim DESC);
````

## File: docs/BUKTI_PEMERIKSAAN.md
````markdown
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
````

## File: docs/hasil-pemeriksaan-otomatis.md
````markdown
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
````

## File: docs/RTM_UC01.md
````markdown
# RTM UC-01 (potongan untuk prototipe)

Status: **Didemokan** (berjalan di prototipe dan punya bukti uji), **Sebagian** (sebagian perilaku didemokan), **Rancangan** (hanya pada rancangan).

## Penelusuran kebutuhan

| ID | Kebutuhan (ringkas) | Use case / langkah | Rancangan | Implementasi prototipe | Uji | Status |
| --- | --- | --- | --- | --- | --- | --- |
| FR-01 | Baca 7 sensor dengan interval 1 dan 10 menit | UC-01 langkah 1-3 | C4: Firmware ESP32-S3; Sequence UC-01 | Simulator mengirim 7 nilai; firmware tidak ada; interval per sensor belum ditiru simulator (semua dikirim tiap siklus) | TC-01 | Sebagian |
| FR-02 | Kirim, validasi skema, dan simpan telemetri | Langkah 4-5, cabang 5a | C4: Penerima Telemetri, Broker MQTT; ERD: `pembacaan_sensor` | `POST /api/telemetri` (pengganti MQTT) dan `terimaTelemetri` | TC-01, TC-04, E2E-03 | Didemokan (MQTT disimulasikan) |
| FR-12 | Dashboard nilai terkini, status aktuator, daya, deteksi; penanda tidak terbaru dan offline | Langkah 6-8, cabang 7a, 7b | Wireframe W-02, W-03; C4: Pengelola Pemantauan | `/dashboard`, `ambilDashboard` | E2E-02, E2E-06, E2E-07, TC-05, TC-06 | Didemokan (aktuator, daya, deteksi dari data seed) |
| FR-14 | Riwayat dan grafik 1 jam sampai 30 hari; unduh CSV dan JPEG | Langkah 9, cabang 9a | Wireframe W-04; ERD: `pembacaan_sensor`, `pembacaan_sensor_jam` | `/riwayat` (grafik SVG, tabel alternatif, CSV) | E2E-08, E2E-09, E2E-10, TC-10, TC-11 | Sebagian (JPEG belum) |
| FR-16 | Validasi rentang; tandai sensor ERROR; notifikasi | Cabang 3a | C4: Pengelola Pemantauan, Pengelola Notifikasi; ERD: `sensor`, `notifikasi` | `nilaiValid`, `terimaTelemetri` | TC-02, TC-03, E2E-04, E2E-05 | Didemokan (penghentian aksi otomatis hanya berupa status; modul dosing belum ada) |
| FR-17 | Login, sesi 60 menit, penundaan 5 menit setelah 3 kali gagal, peran Owner dan Viewer | Langkah 6, cabang 6a | Wireframe W-01; C4: Pengelola Autentikasi; ERD: `pengguna`, `sesi_login`, `percobaan_login` | `/login`, `prosesLogin`, `ambilSesi`; RBAC pada CSV dan tombol unduh | E2E-01, E2E-11 sampai E2E-14, E2E-09, TC-07 sampai TC-09 | Didemokan |
| FR-13 | Notifikasi bertingkat dan push | Cabang 3a, 7b | C4: Pengelola Notifikasi, Layanan Push; ERD: `notifikasi`, `token_push` | Notifikasi tersimpan di basis data; layar notifikasi dan push belum ada | TC-02, TC-06 | Sebagian |
| NFR aksesibilitas | WCAG 2.2 AA (rujukan tugas) | Semua layar | Catatan WCAG pada wireframe | Lihat `docs/BUKTI_PEMERIKSAAN.md` bagian B dan C | A11Y-*, KONTRAS-* | Sebagian (uji manual browser belum) |
| FR-03 sampai FR-11, FR-15, FR-18 sampai FR-20 | Deteksi daun, keputusan, dosing, kontrol, daya, dataset | UC-02, UC-03 | C4, Sequence UC-02 dan UC-03, ERD | Tidak diimplementasikan | - | Rancangan |

## Catatan revisi setelah UTS

| No | Perubahan | Alasan | Artefak terdampak | Status pembaruan |
| --- | --- | --- | --- | --- |
| 1 | Level air memakai satuan **cm** (rentang 0-40 cm), bukan % | SRS FR-01 menetapkan cm; wireframe memakai contoh "82 %" | Wireframe W-02 (kartu Level air) | Wireframe belum diperbarui |
| 2 | Telemetri lewat HTTP, bukan MQTT, pada prototipe | Broker dan ESP32-S3 tidak tersedia; isi pesan tetap mengikuti SRS 3.4 | C4 Container, Sequence UC-01 langkah 4-5 | Rancangan tidak berubah; hanya diberi catatan "disimulasikan" |
| 3 | Menu Notifikasi, Akun, tautan "Lupa kata sandi", dan "Unduh grafik (JPEG)" tidak diimplementasikan | Di luar lingkup UC-01 dan tidak ada di SRS bagian yang didemokan | Wireframe W-01, W-02, W-04; wireflow | Wireflow sudah menandai Notifikasi dan Akun di luar lingkup; lainnya perlu ditandai |
| 4 | Ditambahkan tombol "Jeda pembaruan otomatis" dan tombol "Tampilkan" pada filter Riwayat | WCAG 2.2.2 untuk konten yang diperbarui otomatis; filter memakai formulir GET agar bekerja tanpa JavaScript | Wireframe W-02, W-04 | Wireframe belum diperbarui |
| 5 | Ambang offline 3 menit dan tinggi tandon 40 cm | SRS belum menetapkan nilainya | Sequence UC-01 cabang 7b; ERD tidak berubah | Asumsi terdokumentasi di README; perlu keputusan kelompok |
| 6 | `kelas_kondisi` berupa tabel rujukan; 8 kelas penyakit berupa placeholder | Class diagram belum menyusun 8 kelas tersebut | ERD, class diagram | Seed memakai `PENYAKIT_HAMA_1` sampai `_8` |
| 7 | ERD menambah tabel dan kolom di luar class diagram (kalibrasi pompa, sesi login, percobaan login, token push, rangkuman per jam, dan beberapa kolom audit) | Kebutuhan SRS yang tidak tercakup 16 kelas domain | ERD, class diagram | ERD sudah diperbarui; class diagram belum |
| 8 | Akses data memakai Prisma 6.19 dengan engine klien dan adapter `pg` | Tidak memerlukan binary engine Rust; mudah dijalankan | C4 Component (Repositori Data: Prisma ORM) | Konsisten dengan rancangan |
| 9 | PostgreSQL murni (tanpa TimescaleDB atau InfluxDB) | Volume sekitar 31 ribu baris per hari untuk 5 node; FK dari `keputusan_tanaman` ke `pembacaan_sensor` | ADR | ADR-005 belum ditulis |
````

## File: prisma/migrations/20261220150204_init/migration.sql
````sql
-- CreateEnum
CREATE TYPE "peran_pengguna" AS ENUM ('OWNER', 'VIEWER');

-- CreateEnum
CREATE TYPE "mode_operasi" AS ENUM ('MANUAL', 'SETENGAH_AI', 'PENUH_AI');

-- CreateEnum
CREATE TYPE "status_koneksi" AS ENUM ('ONLINE', 'OFFLINE');

-- CreateEnum
CREATE TYPE "jenis_sensor" AS ENUM ('PH', 'TDS_EC', 'SUHU_AIR', 'LEVEL_AIR', 'SUHU_UDARA', 'KELEMBAPAN', 'CAHAYA');

-- CreateEnum
CREATE TYPE "status_sensor" AS ENUM ('NORMAL', 'ERROR');

-- CreateEnum
CREATE TYPE "jenis_aktuator" AS ENUM ('POMPA_SIRKULASI', 'POMPA_DOSING', 'GROW_LIGHT');

-- CreateEnum
CREATE TYPE "status_aktuator" AS ENUM ('NYALA', 'MATI');

-- CreateEnum
CREATE TYPE "jenis_perintah" AS ENUM ('NYALAKAN', 'MATIKAN', 'DOSING_SEKALI');

-- CreateEnum
CREATE TYPE "sumber_perintah" AS ENUM ('PEMILIK', 'DECISION_LAYER');

-- CreateEnum
CREATE TYPE "hasil_perintah" AS ENUM ('BERHASIL', 'GAGAL', 'DITOLAK');

-- CreateEnum
CREATE TYPE "status_keputusan" AS ENUM ('PATOLOGI', 'DEFISIENSI_NPK', 'DEFISIENSI_TIDAK_TERKONFIRMASI', 'SEHAT');

-- CreateEnum
CREATE TYPE "status_dosing" AS ENUM ('MENUNGGU_PERSETUJUAN', 'DIEKSEKUSI', 'DIBATALKAN', 'GAGAL');

-- CreateEnum
CREATE TYPE "status_kunci" AS ENUM ('TERKUNCI', 'TERBUKA');

-- CreateEnum
CREATE TYPE "tingkat_notifikasi" AS ENUM ('INFO', 'PERINGATAN', 'KRITIS');

-- CreateEnum
CREATE TYPE "sumber_daya" AS ENUM ('LISTRIK_UTAMA', 'PANEL_SURYA', 'BATERAI');

-- CreateEnum
CREATE TYPE "kategori_kelas" AS ENUM ('PENYAKIT_HAMA', 'DEFISIENSI', 'SEHAT');

-- CreateTable
CREATE TABLE "instalasi_nft" (
    "id" UUID NOT NULL,
    "nama_instalasi" VARCHAR(100) NOT NULL,
    "mode_operasi" "mode_operasi" NOT NULL DEFAULT 'MANUAL',
    "jenis_tanaman_id" UUID,
    "tanggal_tanam" DATE,

    CONSTRAINT "instalasi_nft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jenis_tanaman" (
    "id" UUID NOT NULL,
    "nama" VARCHAR(80) NOT NULL,

    CONSTRAINT "jenis_tanaman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengguna" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "peran" "peran_pengguna" NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengguna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesi_login" (
    "id" UUID NOT NULL,
    "pengguna_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kedaluwarsa_pada" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sesi_login_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "percobaan_login" (
    "id" BIGSERIAL NOT NULL,
    "pengguna_id" UUID,
    "email_dicoba" VARCHAR(255) NOT NULL,
    "berhasil" BOOLEAN NOT NULL,
    "waktu_percobaan" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "percobaan_login_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "token_push" (
    "id" UUID NOT NULL,
    "pengguna_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "platform" VARCHAR(20) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "token_push_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perangkat_kontrol" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "id_perangkat" VARCHAR(64) NOT NULL,
    "status_koneksi" "status_koneksi" NOT NULL DEFAULT 'OFFLINE',
    "waktu_terakhir_terhubung" TIMESTAMPTZ(6),

    CONSTRAINT "perangkat_kontrol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor" (
    "id" UUID NOT NULL,
    "perangkat_id" UUID NOT NULL,
    "jenis_sensor" "jenis_sensor" NOT NULL,
    "satuan" VARCHAR(20) NOT NULL,
    "interval_baca_detik" INTEGER NOT NULL,
    "status_sensor" "status_sensor" NOT NULL DEFAULT 'NORMAL',

    CONSTRAINT "sensor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembacaan_sensor" (
    "id" BIGSERIAL NOT NULL,
    "sensor_id" UUID NOT NULL,
    "nilai" DOUBLE PRECISION NOT NULL,
    "waktu_baca" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "pembacaan_sensor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembacaan_sensor_jam" (
    "id" BIGSERIAL NOT NULL,
    "sensor_id" UUID NOT NULL,
    "jam_mulai" TIMESTAMPTZ(6) NOT NULL,
    "nilai_min" DOUBLE PRECISION NOT NULL,
    "nilai_maks" DOUBLE PRECISION NOT NULL,
    "nilai_rata" DOUBLE PRECISION NOT NULL,
    "jumlah_sampel" INTEGER NOT NULL,

    CONSTRAINT "pembacaan_sensor_jam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aktuator" (
    "id" UUID NOT NULL,
    "perangkat_id" UUID NOT NULL,
    "jenis_aktuator" "jenis_aktuator" NOT NULL,
    "status_aktuator" "status_aktuator" NOT NULL DEFAULT 'MATI',

    CONSTRAINT "aktuator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kalibrasi_pompa" (
    "id" UUID NOT NULL,
    "aktuator_id" UUID NOT NULL,
    "dicatat_oleh_id" UUID,
    "waktu_kalibrasi" TIMESTAMPTZ(6) NOT NULL,
    "laju_alir_ml_per_detik" DOUBLE PRECISION NOT NULL,
    "batas_dosis_siklus_ml" DOUBLE PRECISION NOT NULL,
    "batas_dosis_harian_ml" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "kalibrasi_pompa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perintah_aktuator" (
    "id" UUID NOT NULL,
    "aktuator_id" UUID NOT NULL,
    "pengguna_id" UUID,
    "waktu_perintah" TIMESTAMPTZ(6) NOT NULL,
    "jenis_perintah" "jenis_perintah" NOT NULL,
    "sumber_perintah" "sumber_perintah" NOT NULL,
    "hasil_perintah" "hasil_perintah",
    "durasi_detik" INTEGER,
    "waktu_ack" TIMESTAMPTZ(6),

    CONSTRAINT "perintah_aktuator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gambar_daun" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "waktu_ambil" TIMESTAMPTZ(6) NOT NULL,
    "id_kamera" VARCHAR(64) NOT NULL,
    "nama_berkas" VARCHAR(255) NOT NULL,
    "diarsipkan_pada" TIMESTAMPTZ(6),

    CONSTRAINT "gambar_daun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas_kondisi" (
    "kode" VARCHAR(40) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "kategori" "kategori_kelas" NOT NULL,

    CONSTRAINT "kelas_kondisi_pkey" PRIMARY KEY ("kode")
);

-- CreateTable
CREATE TABLE "hasil_deteksi" (
    "id" UUID NOT NULL,
    "gambar_id" UUID NOT NULL,
    "kelas_kode" VARCHAR(40) NOT NULL,
    "keyakinan" DOUBLE PRECISION NOT NULL,
    "kotak_x" DOUBLE PRECISION NOT NULL,
    "kotak_y" DOUBLE PRECISION NOT NULL,
    "kotak_lebar" DOUBLE PRECISION NOT NULL,
    "kotak_tinggi" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "hasil_deteksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "setpoint" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "jenis_tanaman_id" UUID NOT NULL,
    "diubah_oleh_id" UUID,
    "fase" VARCHAR(40) NOT NULL,
    "ph_min" DOUBLE PRECISION NOT NULL,
    "ph_maks" DOUBLE PRECISION NOT NULL,
    "ec_min" DOUBLE PRECISION NOT NULL,
    "ec_maks" DOUBLE PRECISION NOT NULL,
    "waktu_ubah" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "setpoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "keputusan_tanaman" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "gambar_id" UUID,
    "setpoint_id" UUID NOT NULL,
    "pembacaan_ph_id" BIGINT,
    "pembacaan_ec_id" BIGINT,
    "pembacaan_level_id" BIGINT,
    "status_keputusan" "status_keputusan" NOT NULL,
    "waktu_keputusan" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tindakan" TEXT NOT NULL,

    CONSTRAINT "keputusan_tanaman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dosing" (
    "id" UUID NOT NULL,
    "keputusan_id" UUID,
    "perintah_id" UUID,
    "disetujui_oleh_id" UUID,
    "waktu_dosing" TIMESTAMPTZ(6) NOT NULL,
    "dosis_ml" DOUBLE PRECISION NOT NULL,
    "status_dosing" "status_dosing" NOT NULL,
    "ec_sebelum" DOUBLE PRECISION,
    "ec_sesudah" DOUBLE PRECISION,
    "siklus_ke" INTEGER NOT NULL,

    CONSTRAINT "dosing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penguncian_dosing" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "keputusan_id" UUID NOT NULL,
    "dikonfirmasi_oleh_id" UUID,
    "waktu_kunci" TIMESTAMPTZ(6) NOT NULL,
    "alasan_kunci" TEXT NOT NULL,
    "waktu_konfirmasi" TIMESTAMPTZ(6),
    "status_kunci" "status_kunci" NOT NULL DEFAULT 'TERKUNCI',

    CONSTRAINT "penguncian_dosing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "status_daya" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "sumber_daya" "sumber_daya" NOT NULL,
    "kapasitas_baterai" DOUBLE PRECISION,
    "keluaran_panel_surya" DOUBLE PRECISION,
    "waktu_catat" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "status_daya_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kejadian_pemadaman" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "waktu_mulai" TIMESTAMPTZ(6) NOT NULL,
    "waktu_pulih" TIMESTAMPTZ(6),
    "kapasitas_baterai_awal" DOUBLE PRECISION NOT NULL,
    "kapasitas_baterai_akhir" DOUBLE PRECISION,

    CONSTRAINT "kejadian_pemadaman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" UUID NOT NULL,
    "pengguna_id" UUID NOT NULL,
    "jenis_kejadian" VARCHAR(60) NOT NULL,
    "tingkat" "tingkat_notifikasi" NOT NULL,
    "penyebab" TEXT NOT NULL,
    "saran_tindakan" TEXT,
    "waktu_kirim" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waktu_tanggapan" TIMESTAMPTZ(6),

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referensi_fase" (
    "id" UUID NOT NULL,
    "jenis_tanaman_id" UUID NOT NULL,
    "fase" VARCHAR(40) NOT NULL,
    "umur_mulai_hari" INTEGER NOT NULL,
    "umur_akhir_hari" INTEGER NOT NULL,
    "ph_min" DOUBLE PRECISION NOT NULL,
    "ph_maks" DOUBLE PRECISION NOT NULL,
    "ec_min" DOUBLE PRECISION NOT NULL,
    "ec_maks" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "referensi_fase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "koreksi_label" (
    "id" UUID NOT NULL,
    "hasil_deteksi_id" UUID NOT NULL,
    "kelas_kode" VARCHAR(40) NOT NULL,
    "dikoreksi_oleh_id" UUID NOT NULL,
    "kotak_x" DOUBLE PRECISION NOT NULL,
    "kotak_y" DOUBLE PRECISION NOT NULL,
    "kotak_lebar" DOUBLE PRECISION NOT NULL,
    "kotak_tinggi" DOUBLE PRECISION NOT NULL,
    "waktu_koreksi" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "koreksi_label_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persetujuan_berbagi" (
    "id" UUID NOT NULL,
    "instalasi_id" UUID NOT NULL,
    "disetujui_oleh_id" UUID NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT false,
    "waktu_ubah" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "persetujuan_berbagi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "jenis_tanaman_nama_key" ON "jenis_tanaman"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "pengguna_email_key" ON "pengguna"("email");

-- CreateIndex
CREATE INDEX "sesi_login_pengguna_id_kedaluwarsa_pada_idx" ON "sesi_login"("pengguna_id", "kedaluwarsa_pada");

-- CreateIndex
CREATE INDEX "percobaan_login_email_dicoba_waktu_percobaan_idx" ON "percobaan_login"("email_dicoba", "waktu_percobaan");

-- CreateIndex
CREATE UNIQUE INDEX "token_push_token_key" ON "token_push"("token");

-- CreateIndex
CREATE UNIQUE INDEX "perangkat_kontrol_id_perangkat_key" ON "perangkat_kontrol"("id_perangkat");

-- CreateIndex
CREATE INDEX "pembacaan_sensor_sensor_id_waktu_baca_idx" ON "pembacaan_sensor"("sensor_id", "waktu_baca" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "pembacaan_sensor_jam_sensor_id_jam_mulai_key" ON "pembacaan_sensor_jam"("sensor_id", "jam_mulai");

-- CreateIndex
CREATE INDEX "gambar_daun_instalasi_id_waktu_ambil_idx" ON "gambar_daun"("instalasi_id", "waktu_ambil");

-- CreateIndex
CREATE INDEX "setpoint_instalasi_id_jenis_tanaman_id_fase_waktu_ubah_idx" ON "setpoint"("instalasi_id", "jenis_tanaman_id", "fase", "waktu_ubah" DESC);

-- CreateIndex
CREATE INDEX "keputusan_tanaman_instalasi_id_waktu_keputusan_idx" ON "keputusan_tanaman"("instalasi_id", "waktu_keputusan" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "dosing_perintah_id_key" ON "dosing"("perintah_id");

-- CreateIndex
CREATE UNIQUE INDEX "penguncian_dosing_keputusan_id_key" ON "penguncian_dosing"("keputusan_id");

-- CreateIndex
CREATE INDEX "status_daya_instalasi_id_waktu_catat_idx" ON "status_daya"("instalasi_id", "waktu_catat" DESC);

-- CreateIndex
CREATE INDEX "notifikasi_pengguna_id_waktu_kirim_idx" ON "notifikasi"("pengguna_id", "waktu_kirim" DESC);

-- AddForeignKey
ALTER TABLE "instalasi_nft" ADD CONSTRAINT "instalasi_nft_jenis_tanaman_id_fkey" FOREIGN KEY ("jenis_tanaman_id") REFERENCES "jenis_tanaman"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi_login" ADD CONSTRAINT "sesi_login_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "percobaan_login" ADD CONSTRAINT "percobaan_login_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_push" ADD CONSTRAINT "token_push_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perangkat_kontrol" ADD CONSTRAINT "perangkat_kontrol_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor" ADD CONSTRAINT "sensor_perangkat_id_fkey" FOREIGN KEY ("perangkat_id") REFERENCES "perangkat_kontrol"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembacaan_sensor" ADD CONSTRAINT "pembacaan_sensor_sensor_id_fkey" FOREIGN KEY ("sensor_id") REFERENCES "sensor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembacaan_sensor_jam" ADD CONSTRAINT "pembacaan_sensor_jam_sensor_id_fkey" FOREIGN KEY ("sensor_id") REFERENCES "sensor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aktuator" ADD CONSTRAINT "aktuator_perangkat_id_fkey" FOREIGN KEY ("perangkat_id") REFERENCES "perangkat_kontrol"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kalibrasi_pompa" ADD CONSTRAINT "kalibrasi_pompa_aktuator_id_fkey" FOREIGN KEY ("aktuator_id") REFERENCES "aktuator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kalibrasi_pompa" ADD CONSTRAINT "kalibrasi_pompa_dicatat_oleh_id_fkey" FOREIGN KEY ("dicatat_oleh_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perintah_aktuator" ADD CONSTRAINT "perintah_aktuator_aktuator_id_fkey" FOREIGN KEY ("aktuator_id") REFERENCES "aktuator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perintah_aktuator" ADD CONSTRAINT "perintah_aktuator_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gambar_daun" ADD CONSTRAINT "gambar_daun_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_deteksi" ADD CONSTRAINT "hasil_deteksi_gambar_id_fkey" FOREIGN KEY ("gambar_id") REFERENCES "gambar_daun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_deteksi" ADD CONSTRAINT "hasil_deteksi_kelas_kode_fkey" FOREIGN KEY ("kelas_kode") REFERENCES "kelas_kondisi"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setpoint" ADD CONSTRAINT "setpoint_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setpoint" ADD CONSTRAINT "setpoint_jenis_tanaman_id_fkey" FOREIGN KEY ("jenis_tanaman_id") REFERENCES "jenis_tanaman"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setpoint" ADD CONSTRAINT "setpoint_diubah_oleh_id_fkey" FOREIGN KEY ("diubah_oleh_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_gambar_id_fkey" FOREIGN KEY ("gambar_id") REFERENCES "gambar_daun"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_setpoint_id_fkey" FOREIGN KEY ("setpoint_id") REFERENCES "setpoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_pembacaan_ph_id_fkey" FOREIGN KEY ("pembacaan_ph_id") REFERENCES "pembacaan_sensor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_pembacaan_ec_id_fkey" FOREIGN KEY ("pembacaan_ec_id") REFERENCES "pembacaan_sensor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keputusan_tanaman" ADD CONSTRAINT "keputusan_tanaman_pembacaan_level_id_fkey" FOREIGN KEY ("pembacaan_level_id") REFERENCES "pembacaan_sensor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosing" ADD CONSTRAINT "dosing_keputusan_id_fkey" FOREIGN KEY ("keputusan_id") REFERENCES "keputusan_tanaman"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosing" ADD CONSTRAINT "dosing_perintah_id_fkey" FOREIGN KEY ("perintah_id") REFERENCES "perintah_aktuator"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosing" ADD CONSTRAINT "dosing_disetujui_oleh_id_fkey" FOREIGN KEY ("disetujui_oleh_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penguncian_dosing" ADD CONSTRAINT "penguncian_dosing_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penguncian_dosing" ADD CONSTRAINT "penguncian_dosing_keputusan_id_fkey" FOREIGN KEY ("keputusan_id") REFERENCES "keputusan_tanaman"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penguncian_dosing" ADD CONSTRAINT "penguncian_dosing_dikonfirmasi_oleh_id_fkey" FOREIGN KEY ("dikonfirmasi_oleh_id") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_daya" ADD CONSTRAINT "status_daya_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kejadian_pemadaman" ADD CONSTRAINT "kejadian_pemadaman_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referensi_fase" ADD CONSTRAINT "referensi_fase_jenis_tanaman_id_fkey" FOREIGN KEY ("jenis_tanaman_id") REFERENCES "jenis_tanaman"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "koreksi_label" ADD CONSTRAINT "koreksi_label_hasil_deteksi_id_fkey" FOREIGN KEY ("hasil_deteksi_id") REFERENCES "hasil_deteksi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "koreksi_label" ADD CONSTRAINT "koreksi_label_kelas_kode_fkey" FOREIGN KEY ("kelas_kode") REFERENCES "kelas_kondisi"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "koreksi_label" ADD CONSTRAINT "koreksi_label_dikoreksi_oleh_id_fkey" FOREIGN KEY ("dikoreksi_oleh_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persetujuan_berbagi" ADD CONSTRAINT "persetujuan_berbagi_instalasi_id_fkey" FOREIGN KEY ("instalasi_id") REFERENCES "instalasi_nft"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persetujuan_berbagi" ADD CONSTRAINT "persetujuan_berbagi_disetujui_oleh_id_fkey" FOREIGN KEY ("disetujui_oleh_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
````

## File: prisma/migrations/migration_lock.toml
````toml
# Please do not edit this file manually
# It should be added in your version-control system (e.g., Git)
provider = "postgresql"
````

## File: prisma/schema.prisma
````prisma
// GrowSense - skema basis data (PostgreSQL 15+) - dibuat dari rancangan ERD logis
// Atribut turunan (/tidakTerbaru, /perluTinjauan, /durasi) tidak disimpan.
// Tabel bertanda [tahap lanjut] mengikuti FR-18, FR-19, FR-20 (Could/Should) dan boleh ditunda.
// Divalidasi dengan validator skema Prisma 6.19. Pada Prisma 7, pindahkan `url` datasource ke prisma.config.ts.

generator client {
  provider   = "prisma-client-js"
  engineType = "client"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum PeranPengguna {
  OWNER
  VIEWER
  @@map("peran_pengguna")
}

enum ModeOperasi {
  MANUAL
  SETENGAH_AI
  PENUH_AI
  @@map("mode_operasi")
}

enum StatusKoneksi {
  ONLINE
  OFFLINE
  @@map("status_koneksi")
}

enum JenisSensor {
  PH
  TDS_EC
  SUHU_AIR
  LEVEL_AIR
  SUHU_UDARA
  KELEMBAPAN
  CAHAYA
  @@map("jenis_sensor")
}

enum StatusSensor {
  NORMAL
  ERROR
  @@map("status_sensor")
}

enum JenisAktuator {
  POMPA_SIRKULASI
  POMPA_DOSING
  GROW_LIGHT
  @@map("jenis_aktuator")
}

enum StatusAktuator {
  NYALA
  MATI
  @@map("status_aktuator")
}

enum JenisPerintah {
  NYALAKAN
  MATIKAN
  DOSING_SEKALI
  @@map("jenis_perintah")
}

enum SumberPerintah {
  PEMILIK
  DECISION_LAYER
  @@map("sumber_perintah")
}

enum HasilPerintah {
  BERHASIL
  GAGAL
  DITOLAK
  @@map("hasil_perintah")
}

enum StatusKeputusan {
  PATOLOGI
  DEFISIENSI_NPK
  DEFISIENSI_TIDAK_TERKONFIRMASI
  SEHAT
  @@map("status_keputusan")
}

enum StatusDosing {
  MENUNGGU_PERSETUJUAN
  DIEKSEKUSI
  DIBATALKAN
  GAGAL
  @@map("status_dosing")
}

enum StatusKunci {
  TERKUNCI
  TERBUKA
  @@map("status_kunci")
}

enum TingkatNotifikasi {
  INFO
  PERINGATAN
  KRITIS
  @@map("tingkat_notifikasi")
}

enum SumberDaya {
  LISTRIK_UTAMA
  PANEL_SURYA
  BATERAI
  @@map("sumber_daya")
}

enum KategoriKelas {
  PENYAKIT_HAMA
  DEFISIENSI
  SEHAT
  @@map("kategori_kelas")
}

model InstalasiNft {
  id                         String                 @id @default(uuid()) @db.Uuid
  namaInstalasi              String                 @db.VarChar(100) @map("nama_instalasi")
  modeOperasi                ModeOperasi            @default(MANUAL) @map("mode_operasi")
  jenisTanamanId             String?                @db.Uuid @map("jenis_tanaman_id")
  tanggalTanam               DateTime?              @db.Date @map("tanggal_tanam")
  jenisTanaman               JenisTanaman?          @relation("instalasi_nft_jenis_tanaman_id", fields: [jenisTanamanId], references: [id])
  penggunaList               Pengguna[]             @relation("pengguna_instalasi_id")
  perangkatKontrolList       PerangkatKontrol[]     @relation("perangkat_kontrol_instalasi_id")
  gambarDaunList             GambarDaun[]           @relation("gambar_daun_instalasi_id")
  setpointList               Setpoint[]             @relation("setpoint_instalasi_id")
  keputusanTanamanList       KeputusanTanaman[]     @relation("keputusan_tanaman_instalasi_id")
  penguncianDosingList       PenguncianDosing[]     @relation("penguncian_dosing_instalasi_id")
  statusDayaList             StatusDaya[]           @relation("status_daya_instalasi_id")
  kejadianPemadamanList      KejadianPemadaman[]    @relation("kejadian_pemadaman_instalasi_id")
  persetujuanBerbagiList     PersetujuanBerbagi[]   @relation("persetujuan_berbagi_instalasi_id")

  @@map("instalasi_nft")
}

model JenisTanaman {
  id                         String                 @id @default(uuid()) @db.Uuid
  nama                       String                 @unique @db.VarChar(80)
  instalasiNftList           InstalasiNft[]         @relation("instalasi_nft_jenis_tanaman_id")
  setpointList               Setpoint[]             @relation("setpoint_jenis_tanaman_id")
  referensiFaseList          ReferensiFase[]        @relation("referensi_fase_jenis_tanaman_id")

  @@map("jenis_tanaman")
}

model Pengguna {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  nama                       String                 @db.VarChar(100)
  email                      String                 @unique @db.VarChar(255)
  passwordHash               String                 @db.VarChar(255) @map("password_hash")
  peran                      PeranPengguna
  dibuatPada                 DateTime               @default(now()) @db.Timestamptz(6) @map("dibuat_pada")
  instalasi                  InstalasiNft           @relation("pengguna_instalasi_id", fields: [instalasiId], references: [id])
  sesiLoginList              SesiLogin[]            @relation("sesi_login_pengguna_id")
  percobaanLoginList         PercobaanLogin[]       @relation("percobaan_login_pengguna_id")
  tokenPushList              TokenPush[]            @relation("token_push_pengguna_id")
  kalibrasiPompaList         KalibrasiPompa[]       @relation("kalibrasi_pompa_dicatat_oleh_id")
  perintahAktuatorList       PerintahAktuator[]     @relation("perintah_aktuator_pengguna_id")
  setpointList               Setpoint[]             @relation("setpoint_diubah_oleh_id")
  dosingList                 Dosing[]               @relation("dosing_disetujui_oleh_id")
  penguncianDosingList       PenguncianDosing[]     @relation("penguncian_dosing_dikonfirmasi_oleh_id")
  notifikasiList             Notifikasi[]           @relation("notifikasi_pengguna_id")
  koreksiLabelList           KoreksiLabel[]         @relation("koreksi_label_dikoreksi_oleh_id")
  persetujuanBerbagiList     PersetujuanBerbagi[]   @relation("persetujuan_berbagi_disetujui_oleh_id")

  @@map("pengguna")
}

model SesiLogin {
  id                         String                 @id @default(uuid()) @db.Uuid
  penggunaId                 String                 @db.Uuid @map("pengguna_id")
  tokenHash                  String                 @db.VarChar(255) @map("token_hash")
  dibuatPada                 DateTime               @default(now()) @db.Timestamptz(6) @map("dibuat_pada")
  kedaluwarsaPada            DateTime               @db.Timestamptz(6) @map("kedaluwarsa_pada")
  pengguna                   Pengguna               @relation("sesi_login_pengguna_id", fields: [penggunaId], references: [id])

  @@index([penggunaId, kedaluwarsaPada])
  @@map("sesi_login")
}

model PercobaanLogin {
  id                         BigInt                 @id @default(autoincrement())
  penggunaId                 String?                @db.Uuid @map("pengguna_id")
  emailDicoba                String                 @db.VarChar(255) @map("email_dicoba")
  berhasil                   Boolean
  waktuPercobaan             DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_percobaan")
  pengguna                   Pengguna?              @relation("percobaan_login_pengguna_id", fields: [penggunaId], references: [id])

  @@index([emailDicoba, waktuPercobaan])
  @@map("percobaan_login")
}

model TokenPush {
  id                         String                 @id @default(uuid()) @db.Uuid
  penggunaId                 String                 @db.Uuid @map("pengguna_id")
  token                      String                 @unique
  platform                   String                 @db.VarChar(20)
  aktif                      Boolean                @default(true)
  dibuatPada                 DateTime               @default(now()) @db.Timestamptz(6) @map("dibuat_pada")
  pengguna                   Pengguna               @relation("token_push_pengguna_id", fields: [penggunaId], references: [id])

  @@map("token_push")
}

model PerangkatKontrol {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  idPerangkat                String                 @unique @db.VarChar(64) @map("id_perangkat")
  statusKoneksi              StatusKoneksi          @default(OFFLINE) @map("status_koneksi")
  waktuTerakhirTerhubung     DateTime?              @db.Timestamptz(6) @map("waktu_terakhir_terhubung")
  instalasi                  InstalasiNft           @relation("perangkat_kontrol_instalasi_id", fields: [instalasiId], references: [id])
  sensorList                 Sensor[]               @relation("sensor_perangkat_id")
  aktuatorList               Aktuator[]             @relation("aktuator_perangkat_id")

  @@map("perangkat_kontrol")
}

model Sensor {
  id                         String                 @id @default(uuid()) @db.Uuid
  perangkatId                String                 @db.Uuid @map("perangkat_id")
  jenisSensor                JenisSensor            @map("jenis_sensor")
  satuan                     String                 @db.VarChar(20)
  intervalBacaDetik          Int                    @map("interval_baca_detik")
  statusSensor               StatusSensor           @default(NORMAL) @map("status_sensor")
  perangkat                  PerangkatKontrol       @relation("sensor_perangkat_id", fields: [perangkatId], references: [id])
  pembacaanSensorList        PembacaanSensor[]      @relation("pembacaan_sensor_sensor_id")
  pembacaanSensorJamList     PembacaanSensorJam[]   @relation("pembacaan_sensor_jam_sensor_id")

  @@map("sensor")
}

model PembacaanSensor {
  id                         BigInt                 @id @default(autoincrement())
  sensorId                   String                 @db.Uuid @map("sensor_id")
  nilai                      Float                  @db.DoublePrecision
  waktuBaca                  DateTime               @db.Timestamptz(6) @map("waktu_baca")
  sensor                     Sensor                 @relation("pembacaan_sensor_sensor_id", fields: [sensorId], references: [id])
  keputusanTanaman_pembacaanPhList KeputusanTanaman[]     @relation("keputusan_tanaman_pembacaan_ph_id")
  keputusanTanaman_pembacaanEcList KeputusanTanaman[]     @relation("keputusan_tanaman_pembacaan_ec_id")
  keputusanTanaman_pembacaanLevelList KeputusanTanaman[]     @relation("keputusan_tanaman_pembacaan_level_id")

  @@index([sensorId, waktuBaca(sort: Desc)])
  @@map("pembacaan_sensor")
}

model PembacaanSensorJam {
  id                         BigInt                 @id @default(autoincrement())
  sensorId                   String                 @db.Uuid @map("sensor_id")
  jamMulai                   DateTime               @db.Timestamptz(6) @map("jam_mulai")
  nilaiMin                   Float                  @db.DoublePrecision @map("nilai_min")
  nilaiMaks                  Float                  @db.DoublePrecision @map("nilai_maks")
  nilaiRata                  Float                  @db.DoublePrecision @map("nilai_rata")
  jumlahSampel               Int                    @map("jumlah_sampel")
  sensor                     Sensor                 @relation("pembacaan_sensor_jam_sensor_id", fields: [sensorId], references: [id])

  @@unique([sensorId, jamMulai])
  @@map("pembacaan_sensor_jam")
}

model Aktuator {
  id                         String                 @id @default(uuid()) @db.Uuid
  perangkatId                String                 @db.Uuid @map("perangkat_id")
  jenisAktuator              JenisAktuator          @map("jenis_aktuator")
  statusAktuator             StatusAktuator         @default(MATI) @map("status_aktuator")
  perangkat                  PerangkatKontrol       @relation("aktuator_perangkat_id", fields: [perangkatId], references: [id])
  kalibrasiPompaList         KalibrasiPompa[]       @relation("kalibrasi_pompa_aktuator_id")
  perintahAktuatorList       PerintahAktuator[]     @relation("perintah_aktuator_aktuator_id")

  @@map("aktuator")
}

model KalibrasiPompa {
  id                         String                 @id @default(uuid()) @db.Uuid
  aktuatorId                 String                 @db.Uuid @map("aktuator_id")
  dicatatOlehId              String?                @db.Uuid @map("dicatat_oleh_id")
  waktuKalibrasi             DateTime               @db.Timestamptz(6) @map("waktu_kalibrasi")
  lajuAlirMlPerDetik         Float                  @db.DoublePrecision @map("laju_alir_ml_per_detik")
  batasDosisSiklusMl         Float                  @db.DoublePrecision @map("batas_dosis_siklus_ml")
  batasDosisHarianMl         Float                  @db.DoublePrecision @map("batas_dosis_harian_ml")
  aktuator                   Aktuator               @relation("kalibrasi_pompa_aktuator_id", fields: [aktuatorId], references: [id])
  dicatatOleh                Pengguna?              @relation("kalibrasi_pompa_dicatat_oleh_id", fields: [dicatatOlehId], references: [id])

  @@map("kalibrasi_pompa")
}

model PerintahAktuator {
  id                         String                 @id @default(uuid()) @db.Uuid
  aktuatorId                 String                 @db.Uuid @map("aktuator_id")
  penggunaId                 String?                @db.Uuid @map("pengguna_id")
  waktuPerintah              DateTime               @db.Timestamptz(6) @map("waktu_perintah")
  jenisPerintah              JenisPerintah          @map("jenis_perintah")
  sumberPerintah             SumberPerintah         @map("sumber_perintah")
  hasilPerintah              HasilPerintah?         @map("hasil_perintah")
  durasiDetik                Int?                   @map("durasi_detik")
  waktuAck                   DateTime?              @db.Timestamptz(6) @map("waktu_ack")
  aktuator                   Aktuator               @relation("perintah_aktuator_aktuator_id", fields: [aktuatorId], references: [id])
  pengguna                   Pengguna?              @relation("perintah_aktuator_pengguna_id", fields: [penggunaId], references: [id])
  dosing                     Dosing?                @relation("dosing_perintah_id")

  @@map("perintah_aktuator")
}

model GambarDaun {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  waktuAmbil                 DateTime               @db.Timestamptz(6) @map("waktu_ambil")
  idKamera                   String                 @db.VarChar(64) @map("id_kamera")
  namaBerkas                 String                 @db.VarChar(255) @map("nama_berkas")
  diarsipkanPada             DateTime?              @db.Timestamptz(6) @map("diarsipkan_pada")
  instalasi                  InstalasiNft           @relation("gambar_daun_instalasi_id", fields: [instalasiId], references: [id])
  hasilDeteksiList           HasilDeteksi[]         @relation("hasil_deteksi_gambar_id")
  keputusanTanamanList       KeputusanTanaman[]     @relation("keputusan_tanaman_gambar_id")

  @@index([instalasiId, waktuAmbil])
  @@map("gambar_daun")
}

model KelasKondisi {
  kode                       String                 @id @db.VarChar(40)
  nama                       String                 @db.VarChar(100)
  kategori                   KategoriKelas
  hasilDeteksiList           HasilDeteksi[]         @relation("hasil_deteksi_kelas_kode")
  koreksiLabelList           KoreksiLabel[]         @relation("koreksi_label_kelas_kode")

  @@map("kelas_kondisi")
}

model HasilDeteksi {
  id                         String                 @id @default(uuid()) @db.Uuid
  gambarId                   String                 @db.Uuid @map("gambar_id")
  kelasKode                  String                 @db.VarChar(40) @map("kelas_kode")
  keyakinan                  Float                  @db.DoublePrecision
  kotakX                     Float                  @db.DoublePrecision @map("kotak_x")
  kotakY                     Float                  @db.DoublePrecision @map("kotak_y")
  kotakLebar                 Float                  @db.DoublePrecision @map("kotak_lebar")
  kotakTinggi                Float                  @db.DoublePrecision @map("kotak_tinggi")
  gambar                     GambarDaun             @relation("hasil_deteksi_gambar_id", fields: [gambarId], references: [id])
  kelas                      KelasKondisi           @relation("hasil_deteksi_kelas_kode", fields: [kelasKode], references: [kode])
  koreksiLabelList           KoreksiLabel[]         @relation("koreksi_label_hasil_deteksi_id")

  @@map("hasil_deteksi")
}

model Setpoint {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  jenisTanamanId             String                 @db.Uuid @map("jenis_tanaman_id")
  diubahOlehId               String?                @db.Uuid @map("diubah_oleh_id")
  fase                       String                 @db.VarChar(40)
  phMin                      Float                  @db.DoublePrecision @map("ph_min")
  phMaks                     Float                  @db.DoublePrecision @map("ph_maks")
  ecMin                      Float                  @db.DoublePrecision @map("ec_min")
  ecMaks                     Float                  @db.DoublePrecision @map("ec_maks")
  waktuUbah                  DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_ubah")
  instalasi                  InstalasiNft           @relation("setpoint_instalasi_id", fields: [instalasiId], references: [id])
  jenisTanaman               JenisTanaman           @relation("setpoint_jenis_tanaman_id", fields: [jenisTanamanId], references: [id])
  diubahOleh                 Pengguna?              @relation("setpoint_diubah_oleh_id", fields: [diubahOlehId], references: [id])
  keputusanTanamanList       KeputusanTanaman[]     @relation("keputusan_tanaman_setpoint_id")

  @@index([instalasiId, jenisTanamanId, fase, waktuUbah(sort: Desc)])
  @@map("setpoint")
}

model KeputusanTanaman {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  gambarId                   String?                @db.Uuid @map("gambar_id")
  setpointId                 String                 @db.Uuid @map("setpoint_id")
  pembacaanPhId              BigInt?                @map("pembacaan_ph_id")
  pembacaanEcId              BigInt?                @map("pembacaan_ec_id")
  pembacaanLevelId           BigInt?                @map("pembacaan_level_id")
  statusKeputusan            StatusKeputusan        @map("status_keputusan")
  waktuKeputusan             DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_keputusan")
  tindakan                   String
  instalasi                  InstalasiNft           @relation("keputusan_tanaman_instalasi_id", fields: [instalasiId], references: [id])
  gambar                     GambarDaun?            @relation("keputusan_tanaman_gambar_id", fields: [gambarId], references: [id])
  setpoint                   Setpoint               @relation("keputusan_tanaman_setpoint_id", fields: [setpointId], references: [id])
  pembacaanPh                PembacaanSensor?       @relation("keputusan_tanaman_pembacaan_ph_id", fields: [pembacaanPhId], references: [id])
  pembacaanEc                PembacaanSensor?       @relation("keputusan_tanaman_pembacaan_ec_id", fields: [pembacaanEcId], references: [id])
  pembacaanLevel             PembacaanSensor?       @relation("keputusan_tanaman_pembacaan_level_id", fields: [pembacaanLevelId], references: [id])
  dosingList                 Dosing[]               @relation("dosing_keputusan_id")
  penguncianDosing           PenguncianDosing?      @relation("penguncian_dosing_keputusan_id")

  @@index([instalasiId, waktuKeputusan(sort: Desc)])
  @@map("keputusan_tanaman")
}

model Dosing {
  id                         String                 @id @default(uuid()) @db.Uuid
  keputusanId                String?                @db.Uuid @map("keputusan_id")
  perintahId                 String?                @unique @db.Uuid @map("perintah_id")
  disetujuiOlehId            String?                @db.Uuid @map("disetujui_oleh_id")
  waktuDosing                DateTime               @db.Timestamptz(6) @map("waktu_dosing")
  dosisMl                    Float                  @db.DoublePrecision @map("dosis_ml")
  statusDosing               StatusDosing           @map("status_dosing")
  ecSebelum                  Float?                 @db.DoublePrecision @map("ec_sebelum")
  ecSesudah                  Float?                 @db.DoublePrecision @map("ec_sesudah")
  siklusKe                   Int                    @map("siklus_ke")
  keputusan                  KeputusanTanaman?      @relation("dosing_keputusan_id", fields: [keputusanId], references: [id])
  perintah                   PerintahAktuator?      @relation("dosing_perintah_id", fields: [perintahId], references: [id])
  disetujuiOleh              Pengguna?              @relation("dosing_disetujui_oleh_id", fields: [disetujuiOlehId], references: [id])

  @@map("dosing")
}

model PenguncianDosing {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  keputusanId                String                 @unique @db.Uuid @map("keputusan_id")
  dikonfirmasiOlehId         String?                @db.Uuid @map("dikonfirmasi_oleh_id")
  waktuKunci                 DateTime               @db.Timestamptz(6) @map("waktu_kunci")
  alasanKunci                String                 @map("alasan_kunci")
  waktuKonfirmasi            DateTime?              @db.Timestamptz(6) @map("waktu_konfirmasi")
  statusKunci                StatusKunci            @default(TERKUNCI) @map("status_kunci")
  instalasi                  InstalasiNft           @relation("penguncian_dosing_instalasi_id", fields: [instalasiId], references: [id])
  keputusan                  KeputusanTanaman       @relation("penguncian_dosing_keputusan_id", fields: [keputusanId], references: [id])
  dikonfirmasiOleh           Pengguna?              @relation("penguncian_dosing_dikonfirmasi_oleh_id", fields: [dikonfirmasiOlehId], references: [id])

  @@map("penguncian_dosing")
}

model StatusDaya {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  sumberDaya                 SumberDaya             @map("sumber_daya")
  kapasitasBaterai           Float?                 @db.DoublePrecision @map("kapasitas_baterai")
  keluaranPanelSurya         Float?                 @db.DoublePrecision @map("keluaran_panel_surya")
  waktuCatat                 DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_catat")
  instalasi                  InstalasiNft           @relation("status_daya_instalasi_id", fields: [instalasiId], references: [id])

  @@index([instalasiId, waktuCatat(sort: Desc)])
  @@map("status_daya")
}

model KejadianPemadaman {
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  waktuMulai                 DateTime               @db.Timestamptz(6) @map("waktu_mulai")
  waktuPulih                 DateTime?              @db.Timestamptz(6) @map("waktu_pulih")
  kapasitasBateraiAwal       Float                  @db.DoublePrecision @map("kapasitas_baterai_awal")
  kapasitasBateraiAkhir      Float?                 @db.DoublePrecision @map("kapasitas_baterai_akhir")
  instalasi                  InstalasiNft           @relation("kejadian_pemadaman_instalasi_id", fields: [instalasiId], references: [id])

  @@map("kejadian_pemadaman")
}

model Notifikasi {
  id                         String                 @id @default(uuid()) @db.Uuid
  penggunaId                 String                 @db.Uuid @map("pengguna_id")
  jenisKejadian              String                 @db.VarChar(60) @map("jenis_kejadian")
  tingkat                    TingkatNotifikasi
  penyebab                   String
  saranTindakan              String?                @map("saran_tindakan")
  waktuKirim                 DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_kirim")
  waktuTanggapan             DateTime?              @db.Timestamptz(6) @map("waktu_tanggapan")
  pengguna                   Pengguna               @relation("notifikasi_pengguna_id", fields: [penggunaId], references: [id])

  @@index([penggunaId, waktuKirim(sort: Desc)])
  @@map("notifikasi")
}

model ReferensiFase {  // [tahap lanjut]
  id                         String                 @id @default(uuid()) @db.Uuid
  jenisTanamanId             String                 @db.Uuid @map("jenis_tanaman_id")
  fase                       String                 @db.VarChar(40)
  umurMulaiHari              Int                    @map("umur_mulai_hari")
  umurAkhirHari              Int                    @map("umur_akhir_hari")
  phMin                      Float                  @db.DoublePrecision @map("ph_min")
  phMaks                     Float                  @db.DoublePrecision @map("ph_maks")
  ecMin                      Float                  @db.DoublePrecision @map("ec_min")
  ecMaks                     Float                  @db.DoublePrecision @map("ec_maks")
  jenisTanaman               JenisTanaman           @relation("referensi_fase_jenis_tanaman_id", fields: [jenisTanamanId], references: [id])

  @@map("referensi_fase")
}

model KoreksiLabel {  // [tahap lanjut]
  id                         String                 @id @default(uuid()) @db.Uuid
  hasilDeteksiId             String                 @db.Uuid @map("hasil_deteksi_id")
  kelasKode                  String                 @db.VarChar(40) @map("kelas_kode")
  dikoreksiOlehId            String                 @db.Uuid @map("dikoreksi_oleh_id")
  kotakX                     Float                  @db.DoublePrecision @map("kotak_x")
  kotakY                     Float                  @db.DoublePrecision @map("kotak_y")
  kotakLebar                 Float                  @db.DoublePrecision @map("kotak_lebar")
  kotakTinggi                Float                  @db.DoublePrecision @map("kotak_tinggi")
  waktuKoreksi               DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_koreksi")
  hasilDeteksi               HasilDeteksi           @relation("koreksi_label_hasil_deteksi_id", fields: [hasilDeteksiId], references: [id])
  kelas                      KelasKondisi           @relation("koreksi_label_kelas_kode", fields: [kelasKode], references: [kode])
  dikoreksiOleh              Pengguna               @relation("koreksi_label_dikoreksi_oleh_id", fields: [dikoreksiOlehId], references: [id])

  @@map("koreksi_label")
}

model PersetujuanBerbagi {  // [tahap lanjut]
  id                         String                 @id @default(uuid()) @db.Uuid
  instalasiId                String                 @db.Uuid @map("instalasi_id")
  disetujuiOlehId            String                 @db.Uuid @map("disetujui_oleh_id")
  aktif                      Boolean                @default(false)
  waktuUbah                  DateTime               @default(now()) @db.Timestamptz(6) @map("waktu_ubah")
  instalasi                  InstalasiNft           @relation("persetujuan_berbagi_instalasi_id", fields: [instalasiId], references: [id])
  disetujuiOleh              Pengguna               @relation("persetujuan_berbagi_disetujui_oleh_id", fields: [disetujuiOlehId], references: [id])

  @@map("persetujuan_berbagi")
}
````

## File: prisma/seed.ts
````typescript
// Data uji prototipe UC-01. Jalankan ulang untuk menyegarkan waktu ("sekarang") dan mengosongkan data lama.
import bcrypt from "bcryptjs";
import { buatKlien } from "../src/lib/db";
import { META_SENSOR, URUTAN_SENSOR, type JenisSensorKode } from "../src/lib/domain/sensor";

export const AKUN_UJI = {
  owner: { email: "owner@contoh.id", nama: "Pemilik Uji", sandi: "Growsense#2026" },
  viewer: { email: "viewer@contoh.id", nama: "Viewer Uji (Dosen)", sandi: "Growsense#2026" },
};
export const DEVICE_ID = "esp32-nft-01";

const KELAS = [
  ...Array.from({ length: 8 }, (_, i) => ({
    kode: `PENYAKIT_HAMA_${i + 1}`, nama: `Penyakit atau hama ${i + 1} (nama belum disusun)`, kategori: "PENYAKIT_HAMA" as const,
  })),
  { kode: "DEFISIENSI_N", nama: "Defisiensi nitrogen (N)", kategori: "DEFISIENSI" as const },
  { kode: "DEFISIENSI_P", nama: "Defisiensi fosfor (P)", kategori: "DEFISIENSI" as const },
  { kode: "DEFISIENSI_K", nama: "Defisiensi kalium (K)", kategori: "DEFISIENSI" as const },
  { kode: "SEHAT", nama: "Sehat", kategori: "SEHAT" as const },
];

function nilaiAwal(jenis: JenisSensorKode, t: number): number {
  const hari = (2 * Math.PI * t) / 86400;
  switch (jenis) {
    case "PH": return 6.1 + 0.15 * Math.sin(hari) + (Math.random() - 0.5) * 0.06;
    case "TDS_EC": return 1.6 + 0.15 * Math.sin(hari + 1) + (Math.random() - 0.5) * 0.04;
    case "SUHU_AIR": return 24 + 1.5 * Math.sin(hari - 1) + (Math.random() - 0.5) * 0.2;
    case "LEVEL_AIR": return 30 - 2 * ((t % 604800) / 604800) + (Math.random() - 0.5) * 0.3;
    case "SUHU_UDARA": return 27 + 3 * Math.sin(hari - 1.5) + (Math.random() - 0.5) * 0.4;
    case "KELEMBAPAN": return 68 - 8 * Math.sin(hari - 1.5) + (Math.random() - 0.5) * 1;
    case "CAHAYA": return Math.max(0, 12000 * Math.max(0, Math.sin(hari - 1.2)) + (Math.random() - 0.5) * 200);
  }
}

export async function seed(url = process.env.DATABASE_URL, jumlahHari = 30) {
  const db = buatKlien(url);
  await db.$executeRawUnsafe(`TRUNCATE ${[
    "koreksi_label","persetujuan_berbagi","referensi_fase","notifikasi","kejadian_pemadaman","status_daya","penguncian_dosing","dosing",
    "keputusan_tanaman","setpoint","hasil_deteksi","kelas_kondisi","gambar_daun","perintah_aktuator","kalibrasi_pompa","aktuator",
    "pembacaan_sensor_jam","pembacaan_sensor","sensor","perangkat_kontrol","token_push","percobaan_login","sesi_login","pengguna",
    "instalasi_nft","jenis_tanaman",
  ].join(",")} RESTART IDENTITY CASCADE`);

  const selada = await db.jenisTanaman.create({ data: { nama: "Selada" } });
  const inst = await db.instalasiNft.create({
    data: { namaInstalasi: "Kebun NFT 1", modeOperasi: "MANUAL", jenisTanamanId: selada.id, tanggalTanam: new Date(Date.now() - 14 * 86400000) },
  });
  const hash = await bcrypt.hash(AKUN_UJI.owner.sandi, 10);
  await db.pengguna.createMany({
    data: [
      { instalasiId: inst.id, nama: AKUN_UJI.owner.nama, email: AKUN_UJI.owner.email, passwordHash: hash, peran: "OWNER" },
      { instalasiId: inst.id, nama: AKUN_UJI.viewer.nama, email: AKUN_UJI.viewer.email, passwordHash: hash, peran: "VIEWER" },
    ],
  });
  await db.setpoint.create({
    data: { instalasiId: inst.id, jenisTanamanId: selada.id, fase: "vegetatif", phMin: 5.5, phMaks: 6.5, ecMin: 1.2, ecMaks: 2.0 },
  });
  const sekarang = Date.now();
  const perangkat = await db.perangkatKontrol.create({
    data: { instalasiId: inst.id, idPerangkat: DEVICE_ID, statusKoneksi: "ONLINE", waktuTerakhirTerhubung: new Date(sekarang) },
  });
  await db.aktuator.createMany({
    data: [
      { perangkatId: perangkat.id, jenisAktuator: "POMPA_SIRKULASI", statusAktuator: "NYALA" },
      { perangkatId: perangkat.id, jenisAktuator: "POMPA_DOSING", statusAktuator: "MATI" },
      { perangkatId: perangkat.id, jenisAktuator: "GROW_LIGHT", statusAktuator: "NYALA" },
    ],
  });
  const barisSensor = [];
  for (const jenis of URUTAN_SENSOR) {
    const m = META_SENSOR[jenis];
    barisSensor.push({ perangkatId: perangkat.id, jenisSensor: jenis, satuan: m.satuan || "pH", intervalBacaDetik: m.intervalDetik, statusSensor: "NORMAL" as const });
  }
  await db.sensor.createMany({ data: barisSensor });
  const sensors = await db.sensor.findMany({ where: { perangkatId: perangkat.id } });

  // Riwayat: 24 jam terakhir pada interval asli, sebelumnya tiap 10 menit (ringkas untuk demo).
  const batas24 = sekarang - 86400000;
  const awal = sekarang - jumlahHari * 86400000;
  const data: { sensorId: string; nilai: number; waktuBaca: Date }[] = [];
  for (const s of sensors) {
    const jenis = s.jenisSensor as JenisSensorKode;
    const m = META_SENSOR[jenis];
    for (let t = awal; t <= sekarang; t += (t < batas24 ? 600 : m.intervalDetik) * 1000) {
      data.push({ sensorId: s.id, nilai: nilaiAwal(jenis, t / 1000), waktuBaca: new Date(t) });
    }
  }
  for (let i = 0; i < data.length; i += 5000) await db.pembacaanSensor.createMany({ data: data.slice(i, i + 5000) });

  await db.statusDaya.create({ data: { instalasiId: inst.id, sumberDaya: "LISTRIK_UTAMA", kapasitasBaterai: 100, waktuCatat: new Date(sekarang) } });
  await db.kelasKondisi.createMany({ data: KELAS });
  const gambar = await db.gambarDaun.create({
    data: { instalasiId: inst.id, waktuAmbil: new Date(sekarang - 120000), idKamera: "cam-01", namaBerkas: "contoh/daun-001.jpg" },
  });
  await db.hasilDeteksi.create({
    data: { gambarId: gambar.id, kelasKode: "SEHAT", keyakinan: 0.92, kotakX: 0.1, kotakY: 0.1, kotakLebar: 0.6, kotakTinggi: 0.6 },
  });
  const jumlah = await db.pembacaanSensor.count();
  await db.$disconnect();
  return { pembacaan: jumlah, sensor: sensors.length };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seed().then((r) => { console.log("Seed selesai:", r); }).catch((e) => { console.error(e); process.exit(1); });
}
````

## File: scripts/pemeriksaan.ts
````typescript
// Pemeriksaan alur UC-01 pada aplikasi yang berjalan (build produksi) dan pemeriksaan aksesibilitas otomatis.
// Jalankan: npm run build && npm run pemeriksaan   (basis data sudah di-seed)
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import axe from "axe-core";
import { JSDOM } from "jsdom";
import { prosesLogin, NAMA_COOKIE } from "../src/lib/auth";
import { db } from "../src/lib/db";
import { AKUN_UJI } from "../prisma/seed";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const TOKEN = process.env.TELEMETRY_TOKEN ?? "";
const hasil: { id: string; deskripsi: string; diharapkan: string; teramati: string; lulus: boolean }[] = [];
const catat = (id: string, deskripsi: string, diharapkan: string, teramati: string, lulus: boolean) => {
  hasil.push({ id, deskripsi, diharapkan, teramati, lulus });
  console.log(`${lulus ? "LULUS" : "GAGAL"} ${id}: ${teramati}`);
};

async function pastikanPortBebas() {
  try { await fetch(`${BASE}/bantuan`); } catch { return; }
  throw new Error(`Port ${PORT} sudah dipakai server lain; hentikan dahulu agar build terbaru yang diperiksa.`);
}
async function tunggu() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`${BASE}/bantuan`); if (r.ok) return; } catch { /* belum siap */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server tidak siap");
}
const get = (p: string, token?: string) =>
  fetch(BASE + p, { redirect: "manual", headers: token ? { cookie: `${NAMA_COOKIE}=${token}` } : {} });
const kirim = (body: unknown, token: string | null = TOKEN) =>
  fetch(`${BASE}/api/telemetri`, { method: "POST", headers: { "content-type": "application/json", ...(token ? { "x-device-token": token } : {}) }, body: JSON.stringify(body) });
const pesan = (ubah: Record<string, unknown> = {}, ts = new Date()) => ({
  schema_version: 1, device_id: "esp32-nft-01", ts: ts.toISOString(),
  ph: 6.2, ec: 1.8, suhu_air: 24.5, level_air: 30, suhu_udara: 27.1, kelembapan: 68, cahaya: 14200, ...ubah,
});

async function axeHtml(nama: string, html: string, url: string) {
  const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(axe.source);
  const r = await (dom.window as unknown as { axe: typeof axe }).axe.run(dom.window.document as unknown as Element, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false } }, // jsdom tidak menghitung tata letak; kontras diperiksa terpisah
  });
  const pelanggaran = r.violations.map((v) => `${v.id} (${v.nodes.length})`);
  catat(`A11Y-${nama}`, `axe-core pada ${nama}`, "0 pelanggaran", pelanggaran.length ? pelanggaran.join(", ") : `0 pelanggaran, ${r.passes.length} aturan lulus`, pelanggaran.length === 0);
}

function luminans(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const rasio = (a: string, b: string) => { const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

(async () => {
  await pastikanPortBebas();
  // Jalankan Next langsung dengan node (bukan lewat npx) agar proses dapat dimatikan dengan bersih.
  const server = spawn(process.execPath, [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { env: { ...process.env, NODE_ENV: "production" }, stdio: "ignore" });
  try {
    await tunggu();
    const owner = await prosesLogin(AKUN_UJI.owner.email, AKUN_UJI.owner.sandi);
    const viewer = await prosesLogin(AKUN_UJI.viewer.email, AKUN_UJI.viewer.sandi);
    if (!owner.ok || !viewer.ok) throw new Error("login uji gagal");

    // Alur utama
    const tanpaSesi = await get("/dashboard");
    catat("E2E-01", "Buka dashboard tanpa sesi (6a)", "Dialihkan ke /login", `${tanpaSesi.status} -> ${tanpaSesi.headers.get("location")}`, tanpaSesi.status >= 300 && tanpaSesi.status < 400 && (tanpaSesi.headers.get("location") ?? "").includes("/login"));

    await kirim(pesan());
    const dNormal = await (await get("/dashboard", owner.token)).text();
    catat("E2E-02", "Dashboard setelah telemetri normal", "Kartu pH 6,2 dengan (OK) Normal, tanpa banner", `pH: ${/kartu-PH[\s\S]*?6,2/.test(dNormal)}, OK: ${dNormal.includes("(OK) Normal")}, banner: ${dNormal.includes("data-testid=\"banner-")}`, /6,2/.test(dNormal) && dNormal.includes("(OK) Normal") && !dNormal.includes("data-testid=\"banner-"));

    const rTanpaToken = await kirim(pesan(), null);
    const rTokenSalah = await kirim(pesan(), "salah");
    catat("E2E-03", "Telemetri tanpa atau dengan token salah", "401", `${rTanpaToken.status} dan ${rTokenSalah.status}`, rTanpaToken.status === 401 && rTokenSalah.status === 401);

    const rError = await kirim(pesan({ ph: 99 }));
    const bError = await rError.json();
    const dError = await (await get("/dashboard", owner.token)).text();
    catat("E2E-04", "Alternatif 3a: pH 99 dikirim", "200 dengan error [PH]; kartu (X) Sensor error; banner alert", `${rError.status} ${JSON.stringify(bError)}; kartu error: ${dError.includes("(X) Sensor error")}; banner: ${dError.includes("banner-error")}`, rError.status === 200 && bError.error?.[0] === "PH" && dError.includes("(X) Sensor error") && dError.includes("banner-error"));
    await axeHtml("dashboard-sensor-error", dError, `${BASE}/dashboard`);

    const rPulih = await (await kirim(pesan())).json();
    catat("E2E-05", "Pemulihan sensor setelah nilai valid", "dipulihkan [PH]", JSON.stringify(rPulih), rPulih.dipulihkan?.[0] === "PH");

    const lama = new Date(Date.now() - 6 * 60000);
    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gt: new Date(lama.getTime() - 1000) } } }); // buang pembacaan yang lebih baru
    const rUsang = await kirim(pesan({}, lama));
    const dUsang = await (await get("/dashboard", owner.token)).text();
    catat("E2E-06", "Alternatif 7a: pesan dengan cap waktu 6 menit lalu", "Banner tidak terbaru dan chip (!) Data tidak terbaru", `${rUsang.status}; banner: ${dUsang.includes("banner-tidak-terbaru")}; chip: ${dUsang.includes("(!) Data tidak terbaru")}`, dUsang.includes("banner-tidak-terbaru") && dUsang.includes("(!) Data tidak terbaru"));
    await axeHtml("dashboard-data-tidak-terbaru", dUsang, `${BASE}/dashboard`);

    await db.perangkatKontrol.updateMany({ data: { waktuTerakhirTerhubung: new Date(Date.now() - 10 * 60000) } });
    const dOffline = await (await get("/dashboard", owner.token)).text();
    catat("E2E-07", "Alternatif 7b: tanpa pesan 10 menit", "Banner offline, chip (!) Offline, nilai terakhir tetap tampil", `banner: ${dOffline.includes("banner-offline")}; chip: ${dOffline.includes("(!) Offline")}`, dOffline.includes("banner-offline") && dOffline.includes("(!) Offline"));
    await axeHtml("dashboard-offline", dOffline, `${BASE}/dashboard`);
    await kirim(pesan());

    // Riwayat
    const rOwner = await (await get("/riwayat?sensor=PH&rentang=24j", owner.token)).text();
    const rViewer = await (await get("/riwayat?sensor=PH&rentang=24j", viewer.token)).text();
    catat("E2E-08", "Riwayat pH 24 jam", "Grafik tampil; Pemilik melihat Unduh CSV, Viewer tidak", `grafik: ${rOwner.includes("data-testid=\"grafik\"")}; CSV pemilik: ${rOwner.includes("Unduh CSV")}; CSV viewer: ${rViewer.includes("Unduh CSV")}`, rOwner.includes("data-testid=\"grafik\"") && rOwner.includes("Unduh CSV") && !rViewer.includes("Unduh CSV"));
    await axeHtml("riwayat", rOwner, `${BASE}/riwayat`);

    const csvOwner = await get("/api/riwayat/csv?sensor=PH&rentang=1j", owner.token);
    const csvViewer = await get("/api/riwayat/csv?sensor=PH&rentang=1j", viewer.token);
    const csvTanpa = await get("/api/riwayat/csv?sensor=PH&rentang=1j");
    const isiCsv = await csvOwner.text();
    catat("E2E-09", "Unduh CSV menurut peran", "Pemilik 200 (text/csv), Viewer 403, tanpa sesi 401", `${csvOwner.status} ${csvOwner.headers.get("content-type")} (${isiCsv.split("\n").length - 2} baris); ${csvViewer.status}; ${csvTanpa.status}`, csvOwner.status === 200 && (csvOwner.headers.get("content-type") ?? "").includes("text/csv") && csvViewer.status === 403 && csvTanpa.status === 401);

    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gte: new Date(Date.now() - 7 * 86400000) } } });
    const rKosong = await (await get("/riwayat?sensor=PH&rentang=1j", owner.token)).text();
    catat("E2E-10", "Alternatif 9a: tidak ada data pada rentang", "Pesan data kosong, tanpa grafik", `pesan: ${rKosong.includes("data-testid=\"data-kosong\"")}; grafik: ${rKosong.includes("data-testid=\"grafik\"")}`, rKosong.includes("data-testid=\"data-kosong\"") && !rKosong.includes("data-testid=\"grafik\""));
    await axeHtml("riwayat-kosong", rKosong, `${BASE}/riwayat`);

    const login = await (await get("/login")).text();
    await axeHtml("login", login, `${BASE}/login`);
    const lbl = /<label[^>]*for="email"[^>]*>Email<\/label>/.test(login) && /<label[^>]*for="sandi"[^>]*>Kata sandi<\/label>/.test(login);
    catat("E2E-11", "Formulir login", "Label terhubung ke isian; autocomplete username dan current-password", `label: ${lbl}; autocomplete: ${/autocomplete="username"/i.test(login) && /autocomplete="current-password"/i.test(login)}`, lbl && /autocomplete="current-password"/i.test(login) && /autocomplete="username"/i.test(login));
    await axeHtml("bantuan", await (await get("/bantuan")).text(), `${BASE}/bantuan`);
    // Formulir login dikirim tanpa JavaScript (progressive enhancement) melalui server action sungguhan.
    const dec = (t: string) => t.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    const tersembunyi = [...login.matchAll(/<input type="hidden"([^>]*)>/g)].map((m) => [
      dec(m[1].match(/name="([^"]*)"/)?.[1] ?? ""), dec(m[1].match(/value="([^"]*)"/)?.[1] ?? ""),
    ] as [string, string]);
    const kirimLogin = async (email: string, sandi: string) => {
      const fd = new FormData();
      for (const [k, v] of tersembunyi) fd.append(k, v);
      fd.append("email", email); fd.append("sandi", sandi);
      const r = await fetch(`${BASE}/login`, { method: "POST", body: fd, redirect: "manual" });
      return { status: r.status, cookie: r.headers.get("set-cookie") ?? "", html: r.status === 200 ? await r.text() : "" };
    };
    const g1 = await kirimLogin(AKUN_UJI.viewer.email, "salah-1");
    const g2 = await kirimLogin(AKUN_UJI.viewer.email, "salah-2");
    const pesanG = (h: string) => h.match(/\((?:X|!)\)[^<]*/)?.[0] ?? "(tidak ada pesan)";
    catat("E2E-12", "Login salah dua kali (6a)", "Pesan galat dengan sisa percobaan 2 lalu 1, role=alert", `${pesanG(g1.html)} | ${pesanG(g2.html)}; alert: ${g1.html.includes('role="alert"')}`, pesanG(g1.html).includes("Sisa percobaan: 2") && pesanG(g2.html).includes("Sisa percobaan: 1") && g1.html.includes('role="alert"'));
    await axeHtml("login-galat", g1.html, `${BASE}/login`);
    const g3 = await kirimLogin(AKUN_UJI.viewer.email, "salah-3");
    const g4 = await kirimLogin(AKUN_UJI.viewer.email, AKUN_UJI.viewer.sandi);
    catat("E2E-13", "Percobaan ketiga salah, lalu sandi benar saat ditunda", "Login ditunda; sandi benar tetap ditolak; tanpa cookie sesi", `${pesanG(g3.html)} | ${pesanG(g4.html)}; cookie: ${g4.cookie.includes(NAMA_COOKIE)}`, pesanG(g3.html).includes("Terlalu banyak percobaan") && pesanG(g3.html).includes("hitung mundur") && g3.html.includes("tersedia dalam") && pesanG(g4.html).includes("Terlalu banyak percobaan") && !g4.cookie.includes(NAMA_COOKIE));
    await axeHtml("login-ditunda", g3.html, `${BASE}/login`);
    const ok = await kirimLogin(AKUN_UJI.owner.email, AKUN_UJI.owner.sandi);
    const kuki = ok.cookie.match(new RegExp(`${NAMA_COOKIE}=([^;]+)`))?.[1];
    const setelah = kuki ? await get("/dashboard", kuki) : null;
    catat("E2E-14", "Login benar sebagai Pemilik lewat formulir", "Dialihkan (3xx) dengan cookie sesi HttpOnly; Dashboard terbuka (200)", `${ok.status}; HttpOnly: ${/httponly/i.test(ok.cookie)}; dashboard: ${setelah?.status}`, ok.status >= 300 && ok.status < 400 && /httponly/i.test(ok.cookie) && setelah?.status === 200);


    // Kontras warna (WCAG 1.4.3 teks 4,5:1; 1.4.11 komponen 3:1)
    const pasangan: [string, string, string, number][] = [
      ["Teks utama pada latar putih", "#111827", "#ffffff", 4.5], ["Teks sekunder pada putih", "#4b5563", "#ffffff", 4.5],
      ["Teks tombol primer", "#ffffff", "#1f4e79", 4.5], ["Tautan pada putih", "#1f4e79", "#ffffff", 4.5],
      ["Chip OK", "#14532d", "#dcfce7", 4.5], ["Chip peringatan", "#78350f", "#fef3c7", 4.5], ["Chip error", "#7f1d1d", "#fee2e2", 4.5],
      ["Banner info", "#1e3a8a", "#eff6ff", 4.5], ["Tombol nonaktif", "#1f2937", "#d1d5db", 4.5],
      ["Teks pada header", "#111827", "#d1d5db", 4.5], ["Teks pada kartu peringatan", "#111827", "#fffbeb", 4.5],
      ["Garis isian (komponen) pada putih", "#374151", "#ffffff", 3], ["Garis kartu pada putih", "#6b7280", "#ffffff", 3], ["Fokus pada putih", "#1d4ed8", "#ffffff", 3],
    ];
    for (const [n, f, b, min] of pasangan) {
      const r = rasio(f, b);
      catat(`KONTRAS-${n.slice(0, 18)}`, `${n} (${f} pada ${b})`, `>= ${min}:1`, `${r.toFixed(2)}:1`, r >= min);
    }
  } finally {
    server.kill("SIGTERM");
    await db.$disconnect();
  }
  const md = ["| ID | Pemeriksaan | Diharapkan | Teramati | Hasil |", "| --- | --- | --- | --- | --- |",
    ...hasil.map((h) => `| ${h.id} | ${h.deskripsi} | ${h.diharapkan} | ${h.teramati.replace(/\|/g, "/")} | ${h.lulus ? "Lulus" : "Gagal"} |`)].join("\n");
  writeFileSync("docs/hasil-pemeriksaan-otomatis.md", `# Hasil pemeriksaan otomatis\n\nDihasilkan oleh \`npm run pemeriksaan\` pada ${new Date().toISOString()}.\n\n${md}\n`);
  console.log(`\nRingkasan: ${hasil.filter((h) => h.lulus).length}/${hasil.length} lulus`);
  process.exit(hasil.every((h) => h.lulus) ? 0 : 1);
})();
````

## File: scripts/simulator.ts
````typescript
// Simulator ESP32-S3: mengirim pesan telemetri ke endpoint prototipe (pengganti broker MQTT).
// Contoh:
//   npm run simulator -- --mode normal --interval 5
//   npm run simulator -- --mode error --sensor ph --once
//   npm run simulator -- --mode stale --umur-menit 6 --once
//   npm run simulator -- --mode offline        (tidak mengirim apa pun; tunggu sekitar 3 menit)
import { META_SENSOR, URUTAN_SENSOR } from "../src/lib/domain/sensor";

const argv = process.argv.slice(2);
const opsi = (nama: string, awal: string) => {
  const i = argv.indexOf(`--${nama}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : awal;
};
const ada = (nama: string) => argv.includes(`--${nama}`);

const mode = opsi("mode", "normal"); // normal | error | stale | offline
const url = opsi("url", "http://localhost:3000") + "/api/telemetri";
const device = opsi("device", "esp32-nft-01");
const interval = Number(opsi("interval", "5"));
const umurMenit = Number(opsi("umur-menit", "6"));
const sensorError = opsi("sensor", "ph"); // kunci payload yang dirusak pada mode error
const token = process.env.TELEMETRY_TOKEN ?? "";

const tengah: Record<string, number> = { ph: 6.1, ec: 1.6, suhu_air: 24, level_air: 30, suhu_udara: 27, kelembapan: 68, cahaya: 11000 };

function pesan(): Record<string, unknown> {
  const ts = mode === "stale" ? new Date(Date.now() - umurMenit * 60000) : new Date();
  const p: Record<string, unknown> = { schema_version: 1, device_id: device, ts: ts.toISOString() };
  for (const j of URUTAN_SENSOR) {
    const k = META_SENSOR[j].kunciPayload;
    const v = tengah[k];
    p[k] = Number((v + (Math.random() - 0.5) * v * 0.02).toFixed(2));
  }
  if (mode === "error") p[sensorError] = sensorError === "level_air" ? -5 : 99; // di luar rentang valid
  return p;
}

async function kirim() {
  if (mode === "offline") {
    console.log("[simulator] mode offline: tidak mengirim data. Tunggu ±3 menit lalu buka Dashboard.");
    return;
  }
  const p = pesan();
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-device-token": token }, body: JSON.stringify(p) });
  console.log(`[simulator] ${new Date().toLocaleTimeString("en-GB")} ${mode} -> ${res.status} ${await res.text()}`);
}

(async () => {
  await kirim();
  if (ada("once") || mode === "offline") return;
  setInterval(() => kirim().catch((e) => console.error(e.message)), interval * 1000);
})();
````

## File: src/app/(app)/dashboard/page.tsx
````typescript
import { wajibLogin } from "@/lib/sesi";
import { ambilDashboard, NAMA_SUMBER_DAYA } from "@/lib/pemantauan";
import { formatJam, formatTanggalJam } from "@/lib/domain/sensor";
import { StatusChip, kelasKartu } from "@/components/StatusChip";
import { AutoRefresh } from "@/components/AutoRefresh";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { pengguna } = await wajibLogin();
  const d = await ambilDashboard(pengguna.instalasiId);
  const offline = d.perangkat?.offline ?? true;
  const tidakTerbaru = d.kartu.filter((k) => k.status === "TIDAK_TERBARU");
  const error = d.kartu.filter((k) => k.status === "ERROR");
  const ringkasan = `Perangkat ${offline ? "offline" : "online"}. ${d.jumlahMasalah} sensor perlu perhatian.`;

  return (
    <>
      <h1>Dashboard</h1>

      <div className="strip">
        <span>{d.namaInstalasi}</span>
        <span>Perangkat: {offline ? "(!) Offline" : "(OK) Online"}</span>
        <span>
          Pembacaan terakhir: {d.perangkat?.waktuTerakhir ? `${formatJam(d.perangkat.waktuTerakhir)} WIB` : "belum ada"}
        </span>
        <span>Diperbarui tiap 1 menit (tampil {formatJam(d.sekarang)} WIB)</span>
        <AutoRefresh ringkasan={ringkasan} />
      </div>

      {offline && (
        <div className="banner warn" role="status" data-testid="banner-offline">
          (!) Perangkat tidak terhubung
          {d.perangkat?.waktuTerakhir ? ` sejak ${formatJam(d.perangkat.waktuTerakhir)} WIB` : ""}. Nilai di bawah adalah
          pembacaan terakhir. Notifikasi telah dikirim ke Pemilik.
        </div>
      )}
      {!offline && tidakTerbaru.length > 0 && (
        <div className="banner warn" role="status" data-testid="banner-tidak-terbaru">
          (!) Sebagian data lebih lama dari dua kali interval pembacaan: {tidakTerbaru.map((k) => k.label).join(", ")}.
          Waktu pembacaan terakhir ditampilkan pada kartu terkait.
        </div>
      )}
      {error.map((k) => (
        <div key={k.jenis} className="banner err" role="alert" data-testid="banner-error">
          (X) Sensor {k.label} error. Aksi otomatis yang bergantung pada sensor ini dihentikan sampai sensor pulih.
          Periksa sensor {k.label}.
        </div>
      ))}

      <h2>Kondisi terkini</h2>
      <ul className="grid" aria-label="Kondisi terkini sensor">
        {d.kartu.map((k) => (
          <li key={k.jenis}>
            <article className={`kartu ${kelasKartu(k.status)}`} aria-labelledby={`s-${k.jenis}`} data-testid={`kartu-${k.jenis}`}>
              <h3 id={`s-${k.jenis}`}>{k.label}</h3>
              <p className="nilai">
                {k.nilaiTeks ?? "--"}
                {k.nilaiTeks && k.satuan ? <small>{k.satuan}</small> : null}
              </p>
              <p><StatusChip status={k.status} /></p>
              {k.target && <p className="sub">{k.target}</p>}
              {k.status !== "NORMAL" && k.status !== "ERROR" && k.waktuBaca && (
                <p className="sub">Pembacaan terakhir {formatJam(k.waktuBaca)} WIB</p>
              )}
              {k.status === "ERROR" && <p className="sub">Nilai tidak ditampilkan</p>}
            </article>
          </li>
        ))}
        <li>
          <article className="kartu" aria-labelledby="s-daya" data-testid="kartu-DAYA">
            <h3 id="s-daya">Status daya</h3>
            <p className="nilai" style={{ fontSize: "1.4rem" }}>{d.daya ? NAMA_SUMBER_DAYA[d.daya.sumber] ?? d.daya.sumber : "--"}</p>
            {d.daya?.kapasitasBaterai != null && <p className="sub">Baterai {d.daya.kapasitasBaterai} %</p>}
            <p><span className="chip ok">(OK) Tercatat</span></p>
          </article>
        </li>
      </ul>

      <div className="dua-kolom">
        <section className="panel" aria-labelledby="h-aktuator">
          <h2 id="h-aktuator">Status aktuator</h2>
          <dl>
            {d.aktuator.map((a) => (
              <div key={a.jenis} style={{ display: "contents" }}>
                <dt>{a.jenis}</dt>
                <dd>{a.status}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel" aria-labelledby="h-deteksi">
          <h2 id="h-deteksi">Deteksi daun terbaru</h2>
          {d.deteksi ? (
            <dl>
              <dt>Waktu</dt><dd>{formatTanggalJam(d.deteksi.waktu)} WIB</dd>
              <dt>Kelas</dt><dd>{d.deteksi.kelas}</dd>
              <dt>Keyakinan</dt><dd>{Math.round(d.deteksi.keyakinan * 100)} %</dd>
            </dl>
          ) : (
            <p>Belum ada hasil deteksi.</p>
          )}
          <p className="gambar-ph" role="img" aria-label="Gambar daun terbaru belum tersedia pada prototipe">[Gambar daun belum tersedia pada prototipe]</p>
        </section>
      </div>
      <p className="sub">Nilai target mengikuti Setpoint aktif. Data ditampilkan dalam WIB.</p>
    </>
  );
}
````

## File: src/app/(app)/riwayat/page.tsx
````typescript
import { wajibLogin } from "@/lib/sesi";
import {
  RENTANG, KODE_RENTANG, ambilRiwayat, ambilTargetSetpoint, rentangValid, sensorValid,
} from "@/lib/pemantauan";
import { META_SENSOR, URUTAN_SENSOR, formatNilai, formatTanggalJam } from "@/lib/domain/sensor";
import { GrafikGaris } from "@/components/GrafikGaris";
import { TabelRiwayat } from "@/components/TabelRiwayat";

export const metadata = { title: "Riwayat" };
export const dynamic = "force-dynamic";

export default async function Riwayat({ searchParams }: { searchParams: Promise<{ sensor?: string; rentang?: string }> }) {
  const { pengguna } = await wajibLogin();
  const sp = await searchParams;
  const jenis = sensorValid(sp.sensor);
  const rentang = rentangValid(sp.rentang);
  const meta = META_SENSOR[jenis];
  const titik = await ambilRiwayat(pengguna.instalasiId, jenis, rentang);
  const target = await ambilTargetSetpoint(pengguna.instalasiId, jenis);
  const bisaUnduh = pengguna.peran === "OWNER";
  const label = `${meta.label} ${RENTANG[rentang].label} terakhir`;
  const baris = titik.map((t) => ({
    waktu: formatTanggalJam(t.waktu),
    rata: formatNilai(jenis, t.rata),
    min: formatNilai(jenis, t.min),
    maks: formatNilai(jenis, t.maks),
    n: t.n,
  }));
  const qs = `sensor=${jenis}&rentang=${rentang}`;

  return (
    <>
      <h1>Riwayat dan grafik</h1>

      <form method="get" className="filter" aria-label="Filter riwayat">
        <div className="bidang">
          <label htmlFor="sensor">Sensor</label>
          <select id="sensor" name="sensor" defaultValue={jenis}>
            {URUTAN_SENSOR.map((j) => (
              <option key={j} value={j}>{META_SENSOR[j].label}</option>
            ))}
          </select>
        </div>
        <fieldset className="rentang">
          <legend>Rentang waktu</legend>
          <div className="radio-grup">
            {KODE_RENTANG.map((k) => (
              <label key={k}>
                <input type="radio" name="rentang" value={k} defaultChecked={k === rentang} />
                {RENTANG[k].label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn">Tampilkan</button>
      </form>

      {titik.length === 0 ? (
        <div className="banner info" role="status" data-testid="data-kosong">
          (i) Tidak ada data pada rentang ini. Coba pilih rentang yang lebih panjang atau periksa koneksi perangkat di Dashboard.
        </div>
      ) : (
        <>
          <div className="chart-wrap" data-testid="grafik">
            <GrafikGaris
              titik={titik}
              jenis={jenis}
              target={target}
              judul={`Grafik garis ${label}`}
              deskripsi={`${titik.length} titik data. Nilai terakhir ${formatNilai(jenis, titik[titik.length - 1].rata)} ${meta.satuan}. Terendah ${formatNilai(jenis, Math.min(...titik.map((t) => t.min)))}, tertinggi ${formatNilai(jenis, Math.max(...titik.map((t) => t.maks)))}. Data lengkap tersedia pada tabel.`}
            />
          </div>
          <div className="aksi">
            <TabelRiwayat baris={baris} satuan={meta.satuan} label={label} />
            {bisaUnduh ? (
              <a className="btn sekunder" href={`/api/riwayat/csv?${qs}`}>Unduh CSV</a>
            ) : null}
          </div>
          {!bisaUnduh && <p className="sub">Unduhan hanya tersedia untuk Pemilik.</p>}
        </>
      )}
    </>
  );
}
````

## File: src/app/(app)/layout.tsx
````typescript
import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibLogin, keluar } from "@/lib/sesi";
import { NavLink } from "@/components/NavLink";

async function keluarAction() {
  "use server";
  await keluar();
  redirect("/login");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { pengguna } = await wajibLogin();
  return (
    <>
      <header className="header">
        <div className="header-isi">
          <span className="logo">GrowSense</span>
          <nav className="nav" aria-label="Utama">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/riwayat">Riwayat</NavLink>
          </nav>
          <div className="akun">
            <span>{pengguna.nama} ({pengguna.peran === "OWNER" ? "Pemilik" : "Viewer"})</span>
            <Link className="tautan-header" href="/bantuan">Bantuan</Link>
            <form action={keluarAction}>
              <button type="submit" className="btn sekunder">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main id="konten" tabIndex={-1}>{children}</main>
    </>
  );
}
````

## File: src/app/api/riwayat/csv/route.ts
````typescript
import { cookies } from "next/headers";
import { NAMA_COOKIE, sesiDariToken } from "@/lib/auth";
import { META_SENSOR } from "@/lib/domain/sensor";
import { ambilRiwayat, rentangValid, sensorValid } from "@/lib/pemantauan";

export const dynamic = "force-dynamic";

// Unduh CSV hanya untuk Pemilik (FR-14, FR-17: endpoint kontrol menolak tanpa sesi atau Viewer).
export async function GET(req: Request) {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  const sesi = await sesiDariToken(token);
  if (!sesi) return new Response("Perlu login", { status: 401 });
  if (sesi.pengguna.peran !== "OWNER") return new Response("Unduhan hanya untuk Pemilik", { status: 403 });

  const url = new URL(req.url);
  const jenis = sensorValid(url.searchParams.get("sensor") ?? undefined);
  const rentang = rentangValid(url.searchParams.get("rentang") ?? undefined);
  const titik = await ambilRiwayat(sesi.pengguna.instalasiId, jenis, rentang);
  const meta = META_SENSOR[jenis];
  const baris = ["waktu_utc,sensor,satuan,rata,min,maks,jumlah_sampel"];
  for (const t of titik) {
    baris.push([t.waktu.toISOString(), meta.label, meta.satuan, t.rata.toFixed(3), t.min.toFixed(3), t.maks.toFixed(3), t.n].join(","));
  }
  return new Response(baris.join("\n") + "\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="riwayat-${jenis}-${rentang}.csv"`,
    },
  });
}
````

## File: src/app/api/telemetri/route.ts
````typescript
import { terimaTelemetri } from "@/lib/telemetri";

export const dynamic = "force-dynamic";

// Pengganti broker MQTT pada prototipe: simulator mengirim pesan telemetri yang sama lewat HTTP.
export async function POST(req: Request) {
  const token = process.env.TELEMETRY_TOKEN;
  if (!token || req.headers.get("x-device-token") !== token) {
    return Response.json({ galat: "Token perangkat tidak valid" }, { status: 401 });
  }
  let badan: unknown;
  try {
    badan = await req.json();
  } catch {
    return Response.json({ galat: "Badan permintaan bukan JSON yang valid" }, { status: 400 });
  }
  const hasil = await terimaTelemetri(badan);
  if (!hasil.ok) return Response.json({ galat: hasil.galat }, { status: hasil.status });
  return Response.json({ disimpan: hasil.disimpan, error: hasil.error, dipulihkan: hasil.dipulihkan });
}
````

## File: src/app/bantuan/page.tsx
````typescript
import Link from "next/link";

export const metadata = { title: "Bantuan" };

export default function Bantuan() {
  return (
    <>
      <header className="header">
        <div className="header-isi">
          <span className="logo">GrowSense</span>
          <nav className="nav" aria-label="Utama">
            <Link className="tautan-header" href="/dashboard">Dashboard</Link>
          </nav>
          <Link className="tautan-header" href="/bantuan" aria-current="page">Bantuan</Link>
        </div>
      </header>
      <main id="konten" tabIndex={-1}>
        <h1>Bantuan</h1>
        <h2>Arti status pada kartu sensor</h2>
        <ul>
          <li><strong>(OK) Normal</strong>: pembacaan terbaru dan di dalam rentang valid.</li>
          <li><strong>(!) Data tidak terbaru</strong>: pembacaan terakhir lebih lama dari dua kali interval pembacaan sensor.</li>
          <li><strong>(!) Offline</strong>: perangkat tidak mengirim data. Nilai yang tampil adalah pembacaan terakhir.</li>
          <li><strong>(X) Sensor error</strong>: nilai di luar rentang valid atau tidak terbaca. Aksi otomatis yang bergantung pada sensor ini dihentikan.</li>
        </ul>
        <h2>Login</h2>
        <p>Setelah 3 kali salah berturut-turut, login ditunda 5 menit. Sesi berlaku 60 menit.</p>
        <p><Link href="/dashboard">Kembali ke Dashboard</Link></p>
      </main>
    </>
  );
}
````

## File: src/app/login/actions.ts
````typescript
"use server";
import { redirect } from "next/navigation";
import { prosesLogin } from "@/lib/auth";
import { setCookieSesi } from "@/lib/sesi";
import type { StateLogin } from "./state";

export async function masukAction(_prev: StateLogin, formData: FormData): Promise<StateLogin> {
  const email = String(formData.get("email") ?? "");
  const sandi = String(formData.get("sandi") ?? "");
  if (!email.trim() || !sandi) {
    return { jenis: "KOSONG", pesan: "Isi email dan kata sandi terlebih dahulu.", email, sisaDetik: 0 };
  }
  const hasil = await prosesLogin(email, sandi);
  if (hasil.ok) {
    await setCookieSesi(hasil.token, hasil.kedaluwarsa);
    redirect("/dashboard");
  }
  if (hasil.alasan === "DITUNDA") {
    return {
      jenis: "DITUNDA",
      pesan: "Terlalu banyak percobaan. Login ditunda sementara.",
      email,
      sisaDetik: hasil.sisaDetik,
    };
  }
  return {
    jenis: "SALAH",
    pesan: `Email atau kata sandi salah. Sisa percobaan: ${hasil.sisaPercobaan}. Periksa isian lalu coba lagi.`,
    email,
    sisaDetik: 0,
  };
}
````

## File: src/app/login/FormLogin.tsx
````typescript
"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { masukAction } from "./actions";
import { stateAwal } from "./state";

function format(detik: number) {
  const m = Math.floor(detik / 60), s = detik % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FormLogin() {
  const [state, aksi, pending] = useActionState(masukAction, stateAwal);
  const [tampil, setTampil] = useState(false);
  const [sisa, setSisa] = useState(state.sisaDetik);
  const galatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSisa(state.sisaDetik);
    if (state.jenis !== "AWAL") galatRef.current?.focus(); // pindahkan fokus ke pesan galat (3.3.1)
  }, [state]);

  useEffect(() => {
    if (sisa <= 0) return;
    const id = setInterval(() => setSisa((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sisa > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const ditunda = state.jenis === "DITUNDA" && sisa > 0;
  const adaGalat = state.jenis === "KOSONG" || state.jenis === "SALAH" || state.jenis === "DITUNDA";

  return (
    <form action={aksi} className="form" aria-labelledby="judul-login">
      <p className="merek">GrowSense</p>
      <h1 id="judul-login">Masuk ke dashboard</h1>

      {adaGalat && (
        <div
          ref={galatRef}
          id="galat-login"
          tabIndex={-1}
          role="alert"
          className={`banner ${state.jenis === "DITUNDA" ? "warn" : "err"}`}
        >
          {state.jenis === "DITUNDA"
            ? `(!) ${state.pesan} ${sisa > 0 ? "Coba lagi setelah hitung mundur selesai." : "Anda dapat mencoba lagi sekarang."}`
            : `(X) ${state.pesan}`}
        </div>
      )}

      <div className="bidang">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required
          defaultValue={state.email} aria-invalid={adaGalat || undefined}
          aria-describedby={adaGalat ? "galat-login" : undefined} />
      </div>
      <div className="bidang">
        <label htmlFor="sandi">Kata sandi</label>
        <input id="sandi" name="sandi" type={tampil ? "text" : "password"} autoComplete="current-password" required
          aria-invalid={adaGalat || undefined} aria-describedby={adaGalat ? "galat-login" : undefined} />
        <div className="cek">
          <input id="tampil" type="checkbox" checked={tampil} onChange={(e) => setTampil(e.target.checked)} />
          <label htmlFor="tampil" style={{ margin: 0, fontWeight: 400 }}>Tampilkan kata sandi</label>
        </div>
      </div>

      <button type="submit" className="btn" style={{ width: "100%" }} disabled={pending || ditunda}>
        {ditunda ? `Masuk (tersedia dalam ${format(sisa)})` : pending ? "Memproses..." : "Masuk"}
      </button>

      <div className="bantuan-baris">
        <Link href="/bantuan">Bantuan</Link>
      </div>
    </form>
  );
}
````

## File: src/app/login/page.tsx
````typescript
import { redirect } from "next/navigation";
import { ambilSesi } from "@/lib/sesi";
import { FormLogin } from "./FormLogin";

export const metadata = { title: "Masuk" };

export default async function HalamanLogin() {
  if (await ambilSesi()) redirect("/dashboard");
  return (
    <main id="konten" tabIndex={-1}>
      <FormLogin />
    </main>
  );
}
````

## File: src/app/login/state.ts
````typescript
export interface StateLogin {
  jenis: "AWAL" | "KOSONG" | "SALAH" | "DITUNDA";
  pesan: string;
  email: string;
  sisaDetik: number;
}
export const stateAwal: StateLogin = { jenis: "AWAL", pesan: "", email: "", sisaDetik: 0 };
````

## File: src/app/globals.css
````css
:root {
  --bg: #ffffff;
  --panel: #f3f4f6;
  --teks: #111827;
  --muted: #4b5563;
  --garis: #6b7280;
  --primer: #1f4e79;
  --primer-teks: #ffffff;
  --fokus: #1d4ed8;
  --ok-bg: #dcfce7; --ok-teks: #14532d; --ok-garis: #15803d;
  --warn-bg: #fef3c7; --warn-teks: #78350f; --warn-garis: #b45309;
  --err-bg: #fee2e2; --err-teks: #7f1d1d; --err-garis: #b91c1c;
  --info-bg: #eff6ff; --info-teks: #1e3a8a; --info-garis: #1f4e79;
  --nonaktif-bg: #d1d5db; --nonaktif-teks: #1f2937;
}
* { box-sizing: border-box; }
html { scroll-padding-top: 6rem; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: var(--teks); background: var(--bg); line-height: 1.5; font-size: 1rem; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.lewati { position: absolute; left: 0.5rem; top: -4rem; background: var(--primer); color: var(--primer-teks); padding: 0.75rem 1rem; z-index: 100; border-radius: 6px; }
.lewati:focus { top: 0.5rem; }
a { color: var(--primer); }
:focus-visible { outline: 3px solid var(--fokus); outline-offset: 2px; }
.header { background: #d1d5db; border-bottom: 1px solid var(--garis); }
.header-isi { max-width: 1200px; margin: 0 auto; padding: 0.25rem 1rem; display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1.5rem; }
.logo { font-weight: 700; font-size: 1.25rem; margin-right: 0.5rem; }
.nav { display: flex; flex-wrap: wrap; gap: 0.25rem; flex: 1; }
.nav a, .tautan-header { display: inline-flex; align-items: center; min-height: 44px; padding: 0 0.75rem; color: var(--teks); }
.nav a[aria-current="page"] { font-weight: 700; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
.akun { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
main { max-width: 1200px; margin: 0 auto; padding: 1rem; }
main:focus { outline: none; }
h1 { font-size: 1.5rem; margin: 0.5rem 0 1rem; }
h2 { font-size: 1.125rem; margin: 1.5rem 0 0.75rem; }
.strip { background: var(--panel); border: 1px solid var(--garis); border-radius: 6px; padding: 0.75rem 1rem; display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; align-items: center; }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 1.25rem; border-radius: 6px; font: inherit; font-weight: 600; cursor: pointer; border: 2px solid var(--primer); background: var(--primer); color: var(--primer-teks); text-decoration: none; }
.btn.sekunder { background: #fff; color: var(--primer); }
.btn[disabled], .btn[aria-disabled="true"] { background: var(--nonaktif-bg); color: var(--nonaktif-teks); border-color: var(--garis); cursor: not-allowed; }
.grid { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); }
.kartu { border: 1px solid var(--garis); border-radius: 8px; padding: 0.75rem 1rem; background: #fff; height: 100%; }
.kartu h3 { margin: 0; font-size: 0.95rem; }
.nilai { font-size: 1.9rem; font-weight: 700; line-height: 1.2; margin: 0.25rem 0; }
.nilai small { font-size: 0.9rem; font-weight: 400; color: var(--muted); margin-left: 0.25rem; }
.sub { color: var(--muted); font-size: 0.875rem; margin: 0.125rem 0 0; }
.chip { display: inline-block; font-size: 0.875rem; font-weight: 600; padding: 0.125rem 0.5rem; border-radius: 999px; border: 1px solid; }
.chip.ok { background: var(--ok-bg); color: var(--ok-teks); border-color: var(--ok-garis); }
.chip.warn { background: var(--warn-bg); color: var(--warn-teks); border-color: var(--warn-garis); }
.chip.err { background: var(--err-bg); color: var(--err-teks); border-color: var(--err-garis); }
.kartu.warn { border-color: var(--warn-garis); background: #fffbeb; }
.kartu.err { border-color: var(--err-garis); background: #fef2f2; }
.banner { border: 2px solid; border-radius: 6px; padding: 0.75rem 1rem; margin: 1rem 0; }
.banner.warn { background: var(--warn-bg); color: var(--warn-teks); border-color: var(--warn-garis); }
.banner.err { background: var(--err-bg); color: var(--err-teks); border-color: var(--err-garis); }
.banner.info { background: var(--info-bg); color: var(--info-teks); border-color: var(--info-garis); }
.dua-kolom { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); margin-top: 1rem; }
.panel { border: 1px solid var(--garis); border-radius: 8px; padding: 0.75rem 1rem; background: var(--panel); }
.panel h2 { margin-top: 0; }
.panel dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 1rem; }
.panel dt { color: var(--muted); }
.panel dd { margin: 0; font-weight: 600; }
.gambar-ph { border: 2px dashed var(--garis); border-radius: 6px; padding: 1.5rem 0.5rem; text-align: center; color: var(--muted); background: #fff; }
.form { max-width: 420px; margin: 2rem auto; border: 2px solid #374151; border-radius: 8px; padding: 1.5rem; }
.form h1 { font-size: 1.25rem; }
.merek { text-align: center; font-size: 1.5rem; font-weight: 700; margin: 0 0 1rem; }
.bidang { margin: 1rem 0; }
.bidang label { display: block; font-weight: 700; margin-bottom: 0.25rem; }
input[type="email"], input[type="password"], input[type="text"], select { width: 100%; min-height: 44px; font: inherit; padding: 0 0.75rem; border: 1px solid #374151; border-radius: 6px; background: #fff; color: var(--teks); }
.cek { display: flex; align-items: center; gap: 0.5rem; min-height: 44px; }
.cek input { width: 24px; height: 24px; }
.bantuan-baris { display: flex; justify-content: space-between; gap: 1rem; margin-top: 1rem; }
.bantuan-baris a { display: inline-flex; align-items: center; min-height: 44px; }
fieldset.rentang { border: 0; padding: 0; margin: 0; }
fieldset.rentang legend { font-weight: 700; padding: 0; margin-bottom: 0.25rem; }
.radio-grup { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.radio-grup label { display: inline-flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0 0.75rem; border: 1px solid #374151; border-radius: 6px; cursor: pointer; background: #fff; }
.radio-grup label:has(input:checked) { background: #dbeafe; border: 2px solid var(--primer); font-weight: 700; }
.radio-grup input { width: 20px; height: 20px; }
.filter { display: flex; flex-wrap: wrap; gap: 1rem 1.5rem; align-items: end; }
.filter .bidang { margin: 0; }
.chart-wrap { border: 1px solid var(--garis); border-radius: 8px; background: #f9fafb; padding: 0.5rem; margin: 1rem 0; }
.chart-wrap svg { width: 100%; height: auto; display: block; }
.aksi { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1rem 0; }
.tabel-wrap { overflow: auto; max-height: 360px; border: 1px solid var(--garis); border-radius: 6px; }
table { border-collapse: collapse; width: 100%; font-size: 0.9rem; }
caption { text-align: left; font-weight: 700; padding: 0.5rem; }
th, td { border-bottom: 1px solid #d1d5db; padding: 0.4rem 0.75rem; text-align: left; }
thead th { position: sticky; top: 0; background: #e5e7eb; }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }
````

## File: src/app/layout.tsx
````typescript
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GrowSense", template: "%s - GrowSense" },
  description: "Prototipe UC-01: memantau kondisi larutan dan lingkungan tanaman",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a className="lewati" href="#konten">Lewati ke konten utama</a>
        {children}
      </body>
    </html>
  );
}
````

## File: src/app/page.tsx
````typescript
import { redirect } from "next/navigation";

export default function Beranda() {
  redirect("/dashboard");
}
````

## File: src/components/AutoRefresh.tsx
````typescript
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Pembaruan otomatis tanpa muat ulang halaman (FR-12).
 * - Dapat dijeda (WCAG 2.2.2).
 * - Pengumuman ke pembaca layar hanya saat ringkasan status berubah (WCAG 4.1.3), bukan tiap pembaruan.
 */
export function AutoRefresh({ intervalDetik = 60, ringkasan }: { intervalDetik?: number; ringkasan: string }) {
  const router = useRouter();
  const [aktif, setAktif] = useState(true);
  const [pengumuman, setPengumuman] = useState("");
  const sebelumnya = useRef(ringkasan);

  useEffect(() => {
    if (!aktif) return;
    const id = setInterval(() => router.refresh(), intervalDetik * 1000);
    return () => clearInterval(id);
  }, [aktif, intervalDetik, router]);

  useEffect(() => {
    if (sebelumnya.current !== ringkasan) {
      sebelumnya.current = ringkasan;
      setPengumuman(ringkasan);
    }
  }, [ringkasan]);

  return (
    <>
      <button type="button" className="btn sekunder" aria-pressed={!aktif} onClick={() => setAktif((a) => !a)}>
        {aktif ? "Jeda pembaruan otomatis" : "Lanjutkan pembaruan otomatis"}
      </button>
      <div role="status" aria-live="polite" className="sr-only">{pengumuman}</div>
    </>
  );
}
````

## File: src/components/GrafikGaris.tsx
````typescript
import { formatNilai, formatJam, type JenisSensorKode, META_SENSOR } from "@/lib/domain/sensor";
import type { TitikRiwayat } from "@/lib/pemantauan";

const W = 820, H = 300, KIRI = 56, KANAN = 16, ATAS = 16, BAWAH = 36;

export function GrafikGaris({
  titik, jenis, target, judul, deskripsi,
}: {
  titik: TitikRiwayat[];
  jenis: JenisSensorKode;
  target: { min: number; maks: number } | null;
  judul: string;
  deskripsi: string;
}) {
  const meta = META_SENSOR[jenis];
  const t0 = titik[0].waktu.getTime();
  const t1 = titik[titik.length - 1].waktu.getTime();
  const rentangT = Math.max(t1 - t0, 1);
  const nilai = titik.map((t) => t.rata);
  let lo = Math.min(...nilai, target?.min ?? Infinity);
  let hi = Math.max(...nilai, target?.maks ?? -Infinity);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.1;
  lo -= pad; hi += pad;
  const x = (t: number) => KIRI + ((t - t0) / rentangT) * (W - KIRI - KANAN);
  const y = (v: number) => ATAS + (1 - (v - lo) / (hi - lo)) * (H - ATAS - BAWAH);
  const garis = titik.map((p) => `${x(p.waktu.getTime()).toFixed(1)},${y(p.rata).toFixed(1)}`).join(" ");
  const yTick = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4);
  const xTick = [0, 1, 2, 3].map((i) => t0 + (rentangT * i) / 3);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="gr-judul gr-desk" focusable="false">
      <title id="gr-judul">{judul}</title>
      <desc id="gr-desk">{deskripsi}</desc>
      {yTick.map((v, i) => (
        <g key={i}>
          <line x1={KIRI} x2={W - KANAN} y1={y(v)} y2={y(v)} stroke="#d1d5db" />
          <text x={KIRI - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#374151">{formatNilai(jenis, v).replace(/\.0+$/, "")}</text>
        </g>
      ))}
      {xTick.map((v, i) => (
        <text key={i} x={x(v)} y={H - 12} textAnchor="middle" fontSize="12" fill="#374151">{formatJam(new Date(v)).slice(0, 5)}</text>
      ))}
      {target && (
        <>
          <line x1={KIRI} x2={W - KANAN} y1={y(target.min)} y2={y(target.min)} stroke="#374151" strokeDasharray="6 4" />
          <text x={W - KANAN - 4} y={y(target.min) - 4} textAnchor="end" fontSize="12" fill="#1f2937">Target min {formatNilai(jenis, target.min)}</text>
          <line x1={KIRI} x2={W - KANAN} y1={y(target.maks)} y2={y(target.maks)} stroke="#374151" strokeDasharray="6 4" />
          <text x={W - KANAN - 4} y={y(target.maks) - 4} textAnchor="end" fontSize="12" fill="#1f2937">Target maks {formatNilai(jenis, target.maks)}</text>
        </>
      )}
      <polyline points={garis} fill="none" stroke="#1f4e79" strokeWidth="2.5" />
      <text x={12} y={ATAS + 8} fontSize="12" fill="#374151" transform={`rotate(-90 12 ${ATAS + 60})`}>{meta.label}{meta.satuan ? ` (${meta.satuan})` : ""}</text>
    </svg>
  );
}
````

## File: src/components/NavLink.tsx
````typescript
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const aktif = usePathname() === href;
  return (
    <Link href={href} aria-current={aktif ? "page" : undefined}>
      {children}
    </Link>
  );
}
````

## File: src/components/StatusChip.tsx
````typescript
import type { StatusTampil } from "@/lib/domain/sensor";

const TAMPIL: Record<StatusTampil, { kelas: string; teks: string }> = {
  NORMAL: { kelas: "ok", teks: "(OK) Normal" },
  TIDAK_TERBARU: { kelas: "warn", teks: "(!) Data tidak terbaru" },
  OFFLINE: { kelas: "warn", teks: "(!) Offline" },
  ERROR: { kelas: "err", teks: "(X) Sensor error" },
  BELUM_ADA: { kelas: "warn", teks: "(!) Belum ada data" },
};

// Status disampaikan lewat teks dan penanda, bukan warna saja (WCAG 1.4.1).
export function StatusChip({ status }: { status: StatusTampil }) {
  const t = TAMPIL[status];
  return <span className={`chip ${t.kelas}`}>{t.teks}</span>;
}
export const kelasKartu = (s: StatusTampil) => (s === "NORMAL" ? "" : s === "ERROR" ? "err" : "warn");
````

## File: src/components/TabelRiwayat.tsx
````typescript
"use client";
import { useId, useState } from "react";

export interface BarisTabel { waktu: string; rata: string; min: string; maks: string; n: number }

/** Alternatif teks untuk grafik (WCAG 1.1.1, 1.3.1). Tombol memakai aria-expanded dan aria-controls. */
export function TabelRiwayat({ baris, satuan, label }: { baris: BarisTabel[]; satuan: string; label: string }) {
  const [buka, setBuka] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" className="btn" aria-expanded={buka} aria-controls={id} onClick={() => setBuka((b) => !b)}>
        {buka ? "Sembunyikan tabel" : "Tampilkan sebagai tabel"}
      </button>
      <div id={id} hidden={!buka} style={{ marginTop: "1rem" }}>
        {buka && (
          <div className="tabel-wrap" role="region" aria-label={`Tabel data ${label}`} tabIndex={0}>
            <table>
              <caption>Data {label} ({baris.length} baris)</caption>
              <thead>
                <tr>
                  <th scope="col">Waktu (WIB)</th>
                  <th scope="col">Rata-rata{satuan ? ` (${satuan})` : ""}</th>
                  <th scope="col">Minimum</th>
                  <th scope="col">Maksimum</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.waktu}>
                    <th scope="row">{b.waktu}</th>
                    <td>{b.rata}</td><td>{b.min}</td><td>{b.maks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
````

## File: src/lib/domain/login.ts
````typescript
// Aturan penundaan login FR-17: setelah 3 kali gagal berturut-turut, tunda login 5 menit (usulan SRS).
export const MAKS_GAGAL = 3;
export const TUNDA_DETIK = 5 * 60;
export const SESI_MENIT = 60;

export interface Percobaan {
  berhasil: boolean;
  waktu: Date;
}

export interface StatusLogin {
  ditunda: boolean;
  sisaDetik: number;
  sisaPercobaan: number;
}

/**
 * Hitung status penundaan dari riwayat percobaan satu email.
 * Hanya kegagalan beruntun setelah keberhasilan terakhir dan dalam jendela 5 menit terakhir yang dihitung.
 */
export function hitungStatusLogin(percobaan: Percobaan[], sekarang: Date): StatusLogin {
  const urut = [...percobaan].sort((a, b) => b.waktu.getTime() - a.waktu.getTime());
  const gagalBeruntun: Percobaan[] = [];
  for (const p of urut) {
    if (p.berhasil) break;
    if (sekarang.getTime() - p.waktu.getTime() > TUNDA_DETIK * 1000) break;
    gagalBeruntun.push(p);
  }
  const jumlah = gagalBeruntun.length;
  if (jumlah >= MAKS_GAGAL) {
    const terakhir = gagalBeruntun[0].waktu.getTime();
    const sisa = Math.ceil((terakhir + TUNDA_DETIK * 1000 - sekarang.getTime()) / 1000);
    return { ditunda: sisa > 0, sisaDetik: Math.max(sisa, 0), sisaPercobaan: 0 };
  }
  return { ditunda: false, sisaDetik: 0, sisaPercobaan: MAKS_GAGAL - jumlah };
}

export function formatSisa(detik: number): string {
  const m = Math.floor(detik / 60);
  const s = detik % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
````

## File: src/lib/domain/sensor.ts
````typescript
// Logika domain murni (tanpa akses basis data) untuk UC-01.
// Sumber aturan: SRS FR-01 (interval), FR-12 (data tidak terbaru), FR-16 (rentang valid).

export type JenisSensorKode =
  | "PH" | "TDS_EC" | "SUHU_AIR" | "LEVEL_AIR" | "SUHU_UDARA" | "KELEMBAPAN" | "CAHAYA";

// Tinggi tandon belum ditetapkan di SRS ("sesuai tinggi tandon"). Nilai ini adalah asumsi prototipe.
export const TINGGI_TANDON_CM = 40;

export interface MetaSensor {
  label: string;
  satuan: string;
  min: number;
  max: number;
  intervalDetik: number;
  desimal: number;
  kunciPayload: string;
}

export const META_SENSOR: Record<JenisSensorKode, MetaSensor> = {
  PH: { label: "pH", satuan: "", min: 0, max: 14, intervalDetik: 60, desimal: 1, kunciPayload: "ph" },
  TDS_EC: { label: "EC", satuan: "mS/cm", min: 0, max: 4, intervalDetik: 60, desimal: 2, kunciPayload: "ec" },
  SUHU_AIR: { label: "Suhu air", satuan: "°C", min: 5, max: 45, intervalDetik: 60, desimal: 1, kunciPayload: "suhu_air" },
  LEVEL_AIR: { label: "Level air", satuan: "cm", min: 0, max: TINGGI_TANDON_CM, intervalDetik: 60, desimal: 0, kunciPayload: "level_air" },
  SUHU_UDARA: { label: "Suhu udara", satuan: "°C", min: 0, max: 50, intervalDetik: 600, desimal: 1, kunciPayload: "suhu_udara" },
  KELEMBAPAN: { label: "Kelembapan", satuan: "%", min: 0, max: 100, intervalDetik: 600, desimal: 0, kunciPayload: "kelembapan" },
  CAHAYA: { label: "Cahaya", satuan: "lux", min: 0, max: 65535, intervalDetik: 600, desimal: 0, kunciPayload: "cahaya" },
};

export const URUTAN_SENSOR: JenisSensorKode[] = [
  "PH", "TDS_EC", "SUHU_AIR", "LEVEL_AIR", "SUHU_UDARA", "KELEMBAPAN", "CAHAYA",
];

/** FR-16: nilai valid bila bilangan terhingga di dalam rentang sensor. */
export function nilaiValid(jenis: JenisSensorKode, nilai: number | null | undefined): nilai is number {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return false;
  const m = META_SENSOR[jenis];
  return nilai >= m.min && nilai <= m.max;
}

/** FR-12: data tidak terbaru bila lebih lama dari dua kali interval pembacaan. */
export function dataTidakTerbaru(waktuBaca: Date, intervalDetik: number, sekarang: Date): boolean {
  return sekarang.getTime() - waktuBaca.getTime() > 2 * intervalDetik * 1000;
}

/** Asumsi prototipe: perangkat dianggap offline bila tidak ada pesan selama 3 kali interval terpendek. */
export const AMBANG_OFFLINE_DETIK = 3 * 60;

export function perangkatOffline(waktuTerakhirTerhubung: Date | null, sekarang: Date): boolean {
  if (!waktuTerakhirTerhubung) return true;
  return sekarang.getTime() - waktuTerakhirTerhubung.getTime() > AMBANG_OFFLINE_DETIK * 1000;
}

export type StatusTampil = "NORMAL" | "TIDAK_TERBARU" | "ERROR" | "OFFLINE" | "BELUM_ADA";

export function statusTampil(args: {
  statusSensor: "NORMAL" | "ERROR";
  waktuBaca: Date | null;
  intervalDetik: number;
  sekarang: Date;
  perangkatOffline?: boolean;
}): StatusTampil {
  if (args.statusSensor === "ERROR") return "ERROR";
  if (!args.waktuBaca) return "BELUM_ADA";
  if (args.perangkatOffline) return "OFFLINE";
  return dataTidakTerbaru(args.waktuBaca, args.intervalDetik, args.sekarang) ? "TIDAK_TERBARU" : "NORMAL";
}

export function formatNilai(jenis: JenisSensorKode, nilai: number): string {
  const m = META_SENSOR[jenis];
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: m.desimal, maximumFractionDigits: m.desimal }).format(nilai);
}

const FMT_JAM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
});
const FMT_TGL_JAM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hour12: false,
});

export const formatJam = (d: Date) => FMT_JAM.format(d);
export const formatTanggalJam = (d: Date) => FMT_TGL_JAM.format(d).replace(",", "");
````

## File: src/lib/auth.ts
````typescript
// Pengelola Autentikasi (FR-17): kredensial dibandingkan dengan hash, sesi 60 menit,
// penundaan login 5 menit setelah 3 kali gagal berturut-turut, peran Owner dan Viewer.
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { hitungStatusLogin, SESI_MENIT, TUNDA_DETIK } from "./domain/login";

export const NAMA_COOKIE = "gs_sesi";
const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
// Hash tiruan agar waktu respons sama untuk email yang tidak terdaftar.
const HASH_TIRUAN = bcrypt.hashSync("tidak-dipakai", 10);

export type HasilLogin =
  | { ok: true; token: string; kedaluwarsa: Date; penggunaId: string }
  | { ok: false; alasan: "SALAH"; sisaPercobaan: number }
  | { ok: false; alasan: "DITUNDA"; sisaDetik: number };

export async function prosesLogin(emailMentah: string, sandi: string, sekarang = new Date()): Promise<HasilLogin> {
  const email = emailMentah.trim().toLowerCase();
  const batas = new Date(sekarang.getTime() - (TUNDA_DETIK + 1) * 1000);
  const riwayat = await db.percobaanLogin.findMany({
    where: { emailDicoba: email, waktuPercobaan: { gte: batas } },
    orderBy: { waktuPercobaan: "desc" },
    take: 20,
  });
  const percobaan = riwayat.map((r) => ({ berhasil: r.berhasil, waktu: r.waktuPercobaan }));
  const sebelum = hitungStatusLogin(percobaan, sekarang);
  if (sebelum.ditunda) return { ok: false, alasan: "DITUNDA", sisaDetik: sebelum.sisaDetik };

  const pengguna = await db.pengguna.findUnique({ where: { email } });
  const cocok = await bcrypt.compare(sandi, pengguna?.passwordHash ?? HASH_TIRUAN);
  const berhasil = Boolean(pengguna) && cocok;
  await db.percobaanLogin.create({
    data: { penggunaId: pengguna?.id ?? null, emailDicoba: email, berhasil, waktuPercobaan: sekarang },
  });

  if (!berhasil || !pengguna) {
    const sesudah = hitungStatusLogin([...percobaan, { berhasil: false, waktu: sekarang }], sekarang);
    if (sesudah.ditunda) return { ok: false, alasan: "DITUNDA", sisaDetik: sesudah.sisaDetik };
    return { ok: false, alasan: "SALAH", sisaPercobaan: sesudah.sisaPercobaan };
  }

  const token = randomBytes(32).toString("base64url");
  const kedaluwarsa = new Date(sekarang.getTime() + SESI_MENIT * 60 * 1000);
  await db.sesiLogin.create({
    data: { penggunaId: pengguna.id, tokenHash: sha256(token), dibuatPada: sekarang, kedaluwarsaPada: kedaluwarsa },
  });
  return { ok: true, token, kedaluwarsa, penggunaId: pengguna.id };
}

export async function sesiDariToken(token: string | undefined | null, sekarang = new Date()) {
  if (!token) return null;
  const sesi = await db.sesiLogin.findFirst({
    where: { tokenHash: sha256(token), kedaluwarsaPada: { gt: sekarang } },
    include: { pengguna: true },
  });
  return sesi ? { sesiId: sesi.id, pengguna: sesi.pengguna } : null;
}

export async function akhiriSesiToken(token: string | undefined | null) {
  if (!token) return;
  await db.sesiLogin.deleteMany({ where: { tokenHash: sha256(token) } });
}

export function bisaKontrol(peran: "OWNER" | "VIEWER") {
  return peran === "OWNER";
}
````

## File: src/lib/db.ts
````typescript
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function buatKlien(url = process.env.DATABASE_URL): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

export const db = globalForPrisma.prisma ?? buatKlien();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
````

## File: src/lib/pemantauan.ts
````typescript
// Pengelola Pemantauan (UC-01, FR-12, FR-14, FR-16): kondisi terkini, status data, dan riwayat.
import { db } from "./db";
import {
  META_SENSOR, URUTAN_SENSOR, formatNilai, perangkatOffline, statusTampil,
  type JenisSensorKode, type StatusTampil,
} from "./domain/sensor";
import { notifikasiKePemilik } from "./telemetri";

export const RENTANG = {
  "1j": { label: "1 jam", detik: 3600, bucketDetik: 0 },
  "24j": { label: "24 jam", detik: 86400, bucketDetik: 300 },
  "7h": { label: "7 hari", detik: 7 * 86400, bucketDetik: 1800 },
  "30h": { label: "30 hari", detik: 30 * 86400, bucketDetik: 7200 },
} as const;
export type KodeRentang = keyof typeof RENTANG;
export const KODE_RENTANG = Object.keys(RENTANG) as KodeRentang[];

export function rentangValid(x: string | undefined): KodeRentang {
  return x && x in RENTANG ? (x as KodeRentang) : "24j";
}
export function sensorValid(x: string | undefined): JenisSensorKode {
  return x && x in META_SENSOR ? (x as JenisSensorKode) : "PH";
}

/** Tandai perangkat OFFLINE bila tidak ada pesan terlalu lama, dan kirim notifikasi sekali saat transisi (langkah 7b). */
export async function perbaruiKoneksi(instalasiId: string, sekarang = new Date()) {
  const perangkat = await db.perangkatKontrol.findMany({ where: { instalasiId } });
  for (const p of perangkat) {
    const offline = perangkatOffline(p.waktuTerakhirTerhubung, sekarang);
    if (offline && p.statusKoneksi !== "OFFLINE") {
      await db.perangkatKontrol.update({ where: { id: p.id }, data: { statusKoneksi: "OFFLINE" } });
      await notifikasiKePemilik(
        instalasiId,
        {
          jenisKejadian: "PERANGKAT_OFFLINE",
          tingkat: "PERINGATAN",
          penyebab: `Perangkat ${p.idPerangkat} tidak mengirim data sejak ${p.waktuTerakhirTerhubung?.toISOString() ?? "awal"}.`,
          saranTindakan: "Periksa daya dan koneksi Wi-Fi perangkat.",
        },
        sekarang,
      );
    }
  }
}

export interface KartuSensor {
  jenis: JenisSensorKode;
  label: string;
  satuan: string;
  nilaiTeks: string | null;
  waktuBaca: Date | null;
  status: StatusTampil;
  target: string | null;
}

export interface DataDashboard {
  namaInstalasi: string;
  perangkat: { idPerangkat: string; offline: boolean; waktuTerakhir: Date | null } | null;
  kartu: KartuSensor[];
  aktuator: { jenis: string; status: string }[];
  daya: { sumber: string; kapasitasBaterai: number | null; waktu: Date } | null;
  deteksi: { kelas: string; keyakinan: number; waktu: Date } | null;
  jumlahMasalah: number;
  sekarang: Date;
}

const NAMA_AKTUATOR: Record<string, string> = {
  POMPA_SIRKULASI: "Pompa sirkulasi",
  POMPA_DOSING: "Pompa dosing",
  GROW_LIGHT: "Grow light",
};
export const NAMA_SUMBER_DAYA: Record<string, string> = {
  LISTRIK_UTAMA: "Listrik utama",
  PANEL_SURYA: "Panel surya",
  BATERAI: "Baterai",
};

export async function ambilDashboard(instalasiId: string, sekarang = new Date()): Promise<DataDashboard> {
  await perbaruiKoneksi(instalasiId, sekarang);
  const instalasi = await db.instalasiNft.findUniqueOrThrow({ where: { id: instalasiId } });
  const perangkat = await db.perangkatKontrol.findFirst({
    where: { instalasiId },
    include: { sensorList: true, aktuatorList: true },
  });
  const setpoint = instalasi.jenisTanamanId
    ? await db.setpoint.findFirst({
        where: { instalasiId, jenisTanamanId: instalasi.jenisTanamanId },
        orderBy: { waktuUbah: "desc" },
      })
    : null;

  const offline = perangkat ? perangkatOffline(perangkat.waktuTerakhirTerhubung, sekarang) : true;
  const kartu: KartuSensor[] = [];
  for (const jenis of URUTAN_SENSOR) {
    const meta = META_SENSOR[jenis];
    const sensor = perangkat?.sensorList.find((s) => s.jenisSensor === jenis);
    const terakhir = sensor
      ? await db.pembacaanSensor.findFirst({ where: { sensorId: sensor.id }, orderBy: { waktuBaca: "desc" } })
      : null;
    const status = statusTampil({
      statusSensor: (sensor?.statusSensor ?? "NORMAL") as "NORMAL" | "ERROR",
      waktuBaca: terakhir?.waktuBaca ?? null,
      intervalDetik: sensor?.intervalBacaDetik ?? meta.intervalDetik,
      sekarang,
      perangkatOffline: offline,
    });
    let target: string | null = null;
    if (setpoint && jenis === "PH") target = `Target ${formatNilai("PH", setpoint.phMin)} - ${formatNilai("PH", setpoint.phMaks)}`;
    if (setpoint && jenis === "TDS_EC") target = `Target ${formatNilai("TDS_EC", setpoint.ecMin)} - ${formatNilai("TDS_EC", setpoint.ecMaks)}`;
    kartu.push({
      jenis,
      label: meta.label,
      satuan: meta.satuan,
      nilaiTeks: status === "ERROR" || !terakhir ? null : formatNilai(jenis, terakhir.nilai),
      waktuBaca: terakhir?.waktuBaca ?? null,
      status,
      target,
    });
  }

  const daya = await db.statusDaya.findFirst({ where: { instalasiId }, orderBy: { waktuCatat: "desc" } });
  const hasil = await db.hasilDeteksi.findFirst({
    where: { gambar: { instalasiId } },
    orderBy: { gambar: { waktuAmbil: "desc" } },
    include: { gambar: true, kelas: true },
  });

  return {
    namaInstalasi: instalasi.namaInstalasi,
    perangkat: perangkat
      ? { idPerangkat: perangkat.idPerangkat, offline, waktuTerakhir: perangkat.waktuTerakhirTerhubung }
      : null,
    kartu,
    aktuator: (perangkat?.aktuatorList ?? []).map((a) => ({
      jenis: NAMA_AKTUATOR[a.jenisAktuator] ?? a.jenisAktuator,
      status: a.statusAktuator,
    })),
    daya: daya ? { sumber: daya.sumberDaya, kapasitasBaterai: daya.kapasitasBaterai, waktu: daya.waktuCatat } : null,
    deteksi: hasil ? { kelas: hasil.kelas.nama, keyakinan: hasil.keyakinan, waktu: hasil.gambar.waktuAmbil } : null,
    jumlahMasalah: kartu.filter((k) => k.status !== "NORMAL").length,
    sekarang,
  };
}

export interface TitikRiwayat {
  waktu: Date;
  rata: number;
  min: number;
  maks: number;
  n: number;
}

export async function ambilRiwayat(
  instalasiId: string, jenis: JenisSensorKode, rentang: KodeRentang, sekarang = new Date(),
): Promise<TitikRiwayat[]> {
  const sensor = await db.sensor.findFirst({ where: { jenisSensor: jenis, perangkat: { instalasiId } } });
  if (!sensor) return [];
  const cfg = RENTANG[rentang];
  const dari = new Date(sekarang.getTime() - cfg.detik * 1000);
  if (cfg.bucketDetik === 0) {
    const baris = await db.pembacaanSensor.findMany({
      where: { sensorId: sensor.id, waktuBaca: { gte: dari, lte: sekarang } },
      orderBy: { waktuBaca: "asc" },
    });
    return baris.map((b) => ({ waktu: b.waktuBaca, rata: b.nilai, min: b.nilai, maks: b.nilai, n: 1 }));
  }
  const baris = await db.$queryRaw<{ waktu: Date; rata: number; min: number; maks: number; n: bigint }[]>`
    SELECT date_bin(make_interval(secs => ${cfg.bucketDetik}::double precision), waktu_baca, TIMESTAMPTZ '2000-01-01 00:00:00+00') AS waktu,
           avg(nilai) AS rata, min(nilai) AS min, max(nilai) AS maks, count(*) AS n
    FROM pembacaan_sensor
    WHERE sensor_id = ${sensor.id}::uuid AND waktu_baca >= ${dari} AND waktu_baca <= ${sekarang}
    GROUP BY 1 ORDER BY 1`;
  return baris.map((b) => ({ waktu: b.waktu, rata: Number(b.rata), min: Number(b.min), maks: Number(b.maks), n: Number(b.n) }));
}

export async function ambilTargetSetpoint(instalasiId: string, jenis: JenisSensorKode) {
  if (jenis !== "PH" && jenis !== "TDS_EC") return null;
  const instalasi = await db.instalasiNft.findUnique({ where: { id: instalasiId } });
  if (!instalasi?.jenisTanamanId) return null;
  const sp = await db.setpoint.findFirst({
    where: { instalasiId, jenisTanamanId: instalasi.jenisTanamanId },
    orderBy: { waktuUbah: "desc" },
  });
  if (!sp) return null;
  return jenis === "PH" ? { min: sp.phMin, maks: sp.phMaks } : { min: sp.ecMin, maks: sp.ecMaks };
}
````

## File: src/lib/sesi.ts
````typescript
// Penghubung sesi dengan cookie Next.js (hanya dipakai dari server component, action, dan route handler).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAMA_COOKIE, akhiriSesiToken, sesiDariToken } from "./auth";

export async function setCookieSesi(token: string, kedaluwarsa: Date) {
  (await cookies()).set(NAMA_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: kedaluwarsa,
  });
}

export async function ambilSesi() {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  return sesiDariToken(token);
}

export async function wajibLogin() {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/login");
  return sesi;
}

export async function keluar() {
  const jar = await cookies();
  await akhiriSesiToken(jar.get(NAMA_COOKIE)?.value);
  jar.delete(NAMA_COOKIE);
}
````

## File: src/lib/telemetri.ts
````typescript
// Penerima Telemetri (FR-01, FR-02, FR-16): validasi skema, simpan PembacaanSensor, tandai sensor ERROR.
// Di rancangan, pesan datang lewat broker MQTT. Pada prototipe, simulator mengirim pesan yang sama
// (schema_version, device_id, ts, nilai sensor) melalui HTTP POST /api/telemetri.
import { z } from "zod";
import { db } from "./db";
import {
  META_SENSOR, URUTAN_SENSOR, nilaiValid, type JenisSensorKode,
} from "./domain/sensor";

const angka = z.number().nullable().optional();

export const SkemaTelemetri = z
  .object({
    schema_version: z.literal(1),
    device_id: z.string().min(1).max(64),
    ts: z.string().datetime({ offset: true }),
    ph: angka,
    ec: angka,
    suhu_air: angka,
    level_air: angka,
    suhu_udara: angka,
    kelembapan: angka,
    cahaya: angka,
  })
  .strict();

export type PesanTelemetri = z.infer<typeof SkemaTelemetri>;

export type HasilTerima =
  | { ok: true; disimpan: number; error: JenisSensorKode[]; dipulihkan: JenisSensorKode[] }
  | { ok: false; status: 400 | 404; galat: string };

const SENSOR_KRITIS: JenisSensorKode[] = ["PH", "TDS_EC", "LEVEL_AIR"];

export async function notifikasiKePemilik(
  instalasiId: string,
  data: { jenisKejadian: string; tingkat: "INFO" | "PERINGATAN" | "KRITIS"; penyebab: string; saranTindakan?: string },
  waktuKirim: Date,
) {
  const pemilik = await db.pengguna.findMany({ where: { instalasiId, peran: "OWNER" } });
  if (pemilik.length === 0) return 0;
  await db.notifikasi.createMany({
    data: pemilik.map((p) => ({
      penggunaId: p.id,
      jenisKejadian: data.jenisKejadian,
      tingkat: data.tingkat,
      penyebab: data.penyebab,
      saranTindakan: data.saranTindakan ?? null,
      waktuKirim,
    })),
  });
  return pemilik.length;
}

export async function terimaTelemetri(masukan: unknown, sekarang = new Date()): Promise<HasilTerima> {
  const parsed = SkemaTelemetri.safeParse(masukan);
  if (!parsed.success) {
    const galat = parsed.error.issues.map((i) => `${i.path.join(".") || "pesan"}: ${i.message}`).join("; ");
    console.warn(`[telemetri] pesan ditolak: ${galat}`); // FR-02: pesan tidak valid dicatat sebagai galat
    return { ok: false, status: 400, galat };
  }
  const pesan = parsed.data;
  const ts = new Date(pesan.ts);
  const perangkat = await db.perangkatKontrol.findUnique({
    where: { idPerangkat: pesan.device_id },
    include: { sensorList: true },
  });
  if (!perangkat) return { ok: false, status: 404, galat: `Perangkat ${pesan.device_id} tidak terdaftar` };

  const sensorPerJenis = new Map(perangkat.sensorList.map((s) => [s.jenisSensor as JenisSensorKode, s]));
  let disimpan = 0;
  const error: JenisSensorKode[] = [];
  const dipulihkan: JenisSensorKode[] = [];

  for (const jenis of URUTAN_SENSOR) {
    const meta = META_SENSOR[jenis];
    const kunci = meta.kunciPayload as keyof PesanTelemetri;
    if (!(kunci in pesan)) continue; // sensor ini tidak dibaca pada siklus ini
    const sensor = sensorPerJenis.get(jenis);
    if (!sensor) continue;
    const nilai = pesan[kunci] as number | null | undefined;

    if (nilaiValid(jenis, nilai)) {
      await db.pembacaanSensor.create({ data: { sensorId: sensor.id, nilai, waktuBaca: ts } });
      disimpan++;
      if (sensor.statusSensor === "ERROR") {
        await db.sensor.update({ where: { id: sensor.id }, data: { statusSensor: "NORMAL" } });
        dipulihkan.push(jenis);
      }
    } else {
      error.push(jenis);
      if (sensor.statusSensor !== "ERROR") {
        await db.sensor.update({ where: { id: sensor.id }, data: { statusSensor: "ERROR" } });
        await notifikasiKePemilik(
          perangkat.instalasiId,
          {
            jenisKejadian: "SENSOR_ERROR",
            tingkat: SENSOR_KRITIS.includes(jenis) ? "KRITIS" : "PERINGATAN",
            penyebab: `Sensor ${meta.label} mengirim nilai tidak valid (${nilai ?? "kosong"}); rentang valid ${meta.min} sampai ${meta.max} ${meta.satuan}.`.replace(/ \./, "."),
            saranTindakan: "Periksa sensor dan sambungannya. Aksi otomatis yang bergantung pada sensor ini dihentikan.",
          },
          sekarang,
        );
      }
    }
  }

  await db.perangkatKontrol.update({
    where: { id: perangkat.id },
    data: { statusKoneksi: "ONLINE", waktuTerakhirTerhubung: sekarang },
  });
  return { ok: true, disimpan, error, dipulihkan };
}
````

## File: tests/domain.test.ts
````typescript
import { describe, expect, it } from "vitest";
import { dataTidakTerbaru, nilaiValid, perangkatOffline, statusTampil, TINGGI_TANDON_CM } from "@/lib/domain/sensor";
import { hitungStatusLogin, MAKS_GAGAL, TUNDA_DETIK } from "@/lib/domain/login";

const t0 = new Date("2026-12-13T07:00:00Z");
const detik = (n: number) => new Date(t0.getTime() + n * 1000);

describe("FR-16 rentang valid", () => {
  it("menerima nilai di dalam rentang dan batasnya", () => {
    expect(nilaiValid("PH", 6.2)).toBe(true);
    expect(nilaiValid("PH", 0)).toBe(true);
    expect(nilaiValid("PH", 14)).toBe(true);
  });
  it("menolak di luar rentang, null, NaN, dan tak hingga", () => {
    expect(nilaiValid("PH", 14.1)).toBe(false);
    expect(nilaiValid("PH", -0.1)).toBe(false);
    expect(nilaiValid("PH", null)).toBe(false);
    expect(nilaiValid("PH", Number.NaN)).toBe(false);
    expect(nilaiValid("TDS_EC", Infinity)).toBe(false);
    expect(nilaiValid("LEVEL_AIR", TINGGI_TANDON_CM + 1)).toBe(false);
  });
});

describe("FR-12 data tidak terbaru (lebih dari 2x interval)", () => {
  it("tepat 2x interval masih terbaru, lebih dari itu tidak", () => {
    expect(dataTidakTerbaru(t0, 60, detik(120))).toBe(false);
    expect(dataTidakTerbaru(t0, 60, detik(121))).toBe(true);
    expect(dataTidakTerbaru(t0, 600, detik(1200))).toBe(false);
    expect(dataTidakTerbaru(t0, 600, detik(1201))).toBe(true);
  });
  it("status tampil: ERROR menang atas offline dan usang", () => {
    const dasar = { waktuBaca: t0, intervalDetik: 60, sekarang: detik(500) };
    expect(statusTampil({ ...dasar, statusSensor: "ERROR", perangkatOffline: true })).toBe("ERROR");
    expect(statusTampil({ ...dasar, statusSensor: "NORMAL", perangkatOffline: true })).toBe("OFFLINE");
    expect(statusTampil({ ...dasar, statusSensor: "NORMAL" })).toBe("TIDAK_TERBARU");
    expect(statusTampil({ ...dasar, sekarang: detik(30), statusSensor: "NORMAL" })).toBe("NORMAL");
    expect(statusTampil({ ...dasar, waktuBaca: null, statusSensor: "NORMAL" })).toBe("BELUM_ADA");
  });
  it("perangkat offline setelah 3 menit tanpa pesan", () => {
    expect(perangkatOffline(t0, detik(179))).toBe(false);
    expect(perangkatOffline(t0, detik(181))).toBe(true);
    expect(perangkatOffline(null, t0)).toBe(true);
  });
});

describe("FR-17 penundaan login", () => {
  const gagal = (s: number) => ({ berhasil: false, waktu: detik(s) });
  it("tanpa riwayat: 3 percobaan tersisa", () => {
    expect(hitungStatusLogin([], t0)).toEqual({ ditunda: false, sisaDetik: 0, sisaPercobaan: MAKS_GAGAL });
  });
  it("dua gagal: sisa 1 percobaan", () => {
    expect(hitungStatusLogin([gagal(0), gagal(10)], detik(20)).sisaPercobaan).toBe(1);
  });
  it("tiga gagal beruntun: ditunda sampai 5 menit dari kegagalan terakhir", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), gagal(20)], detik(30));
    expect(s.ditunda).toBe(true);
    expect(s.sisaDetik).toBe(TUNDA_DETIK - 10);
  });
  it("setelah 5 menit penundaan berakhir dan hitungan mulai ulang", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), gagal(20)], detik(20 + TUNDA_DETIK + 1));
    expect(s.ditunda).toBe(false);
    expect(s.sisaPercobaan).toBe(MAKS_GAGAL);
  });
  it("login berhasil di antara kegagalan mereset hitungan", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), { berhasil: true, waktu: detik(20) }, gagal(25)], detik(30));
    expect(s.sisaPercobaan).toBe(2);
  });
});
````

## File: tests/integrasi.test.ts
````typescript
// Pengujian integrasi UC-01 terhadap PostgreSQL sungguhan (TEST_DATABASE_URL).
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { siapkanDbUji } from "./setup";

siapkanDbUji();
const { db } = await import("@/lib/db");
const { seed, DEVICE_ID, AKUN_UJI } = await import("../prisma/seed");
const { terimaTelemetri } = await import("@/lib/telemetri");
const { ambilDashboard, ambilRiwayat } = await import("@/lib/pemantauan");
const { prosesLogin, sesiDariToken } = await import("@/lib/auth");

let instalasiId = "";
const pesan = (ts: Date, ubah: Record<string, unknown> = {}) => ({
  schema_version: 1, device_id: DEVICE_ID, ts: ts.toISOString(),
  ph: 6.2, ec: 1.8, suhu_air: 24.5, level_air: 30, suhu_udara: 27.1, kelembapan: 68, cahaya: 14200, ...ubah,
});
const kartu = async (jenis: string, sekarang = new Date()) =>
  (await ambilDashboard(instalasiId, sekarang)).kartu.find((k) => k.jenis === jenis)!;

beforeAll(async () => {
  await seed(process.env.TEST_DATABASE_URL, 2);
  instalasiId = (await db.instalasiNft.findFirstOrThrow()).id;
});
afterAll(async () => { await db.$disconnect(); });

describe("UC-01 langkah 1-5: telemetri (FR-01, FR-02, FR-16)", () => {
  it("TC-01 pesan valid disimpan, sensor NORMAL, perangkat ONLINE", async () => {
    const sebelum = await db.pembacaanSensor.count();
    const hasil = await terimaTelemetri(pesan(new Date()));
    expect(hasil).toMatchObject({ ok: true, disimpan: 7, error: [] });
    expect(await db.pembacaanSensor.count()).toBe(sebelum + 7);
    const d = await ambilDashboard(instalasiId);
    expect(d.perangkat?.offline).toBe(false);
    expect(d.kartu.every((k) => k.status === "NORMAL")).toBe(true);
    expect(d.kartu.find((k) => k.jenis === "PH")?.nilaiTeks).toBe("6,2");
  });

  it("TC-02 pH di luar rentang: sensor ERROR, nilai tidak disimpan, satu notifikasi KRITIS", async () => {
    const sebelum = await db.pembacaanSensor.count();
    const hasil = await terimaTelemetri(pesan(new Date(), { ph: 15.2 }));
    expect(hasil).toMatchObject({ ok: true, disimpan: 6, error: ["PH"] });
    expect(await db.pembacaanSensor.count()).toBe(sebelum + 6);
    const sensor = await db.sensor.findFirstOrThrow({ where: { jenisSensor: "PH" } });
    expect(sensor.statusSensor).toBe("ERROR");
    const notif = await db.notifikasi.findMany({ where: { jenisKejadian: "SENSOR_ERROR" } });
    expect(notif).toHaveLength(1);
    expect(notif[0].tingkat).toBe("KRITIS");
    const k = await kartu("PH");
    expect(k.status).toBe("ERROR");
    expect(k.nilaiTeks).toBeNull();
  });

  it("TC-03 kegagalan berulang tidak menggandakan notifikasi; pemulihan mengembalikan NORMAL", async () => {
    await terimaTelemetri(pesan(new Date(), { ph: null }));
    expect(await db.notifikasi.count({ where: { jenisKejadian: "SENSOR_ERROR" } })).toBe(1);
    const hasil = await terimaTelemetri(pesan(new Date(), { ph: 6.0 }));
    expect(hasil).toMatchObject({ ok: true, dipulihkan: ["PH"] });
    expect((await kartu("PH")).status).toBe("NORMAL");
  });

  it("TC-04 skema tidak valid ditolak (400) dan perangkat tidak dikenal 404", async () => {
    expect(await terimaTelemetri({ ...pesan(new Date()), device_id: undefined })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), kolom_asing: 1 })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), ts: "kemarin" })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), schema_version: 2 })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), device_id: "tidak-ada" })).toMatchObject({ ok: false, status: 404 });
  });
});

describe("UC-01 langkah 7: status data (FR-12)", () => {
  it("TC-05 (7a) data lebih lama dari 2x interval ditandai tidak terbaru", async () => {
    const lama = new Date(Date.now() - 6 * 60000);
    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gt: new Date(lama.getTime() - 1000) } } });
    await terimaTelemetri(pesan(lama)); // perangkat online (pesan baru tiba) tetapi nilainya lama
    const d = await ambilDashboard(instalasiId);
    expect(d.perangkat?.offline).toBe(false);
    expect(d.kartu.find((k) => k.jenis === "PH")?.status).toBe("TIDAK_TERBARU");
    expect(d.kartu.find((k) => k.jenis === "SUHU_UDARA")?.status).toBe("NORMAL"); // interval 10 menit, 6 menit belum usang
    await terimaTelemetri(pesan(new Date()));
    expect((await kartu("PH")).status).toBe("NORMAL");
  });

  it("TC-06 (7b) perangkat tanpa pesan > 3 menit: OFFLINE, notifikasi sekali", async () => {
    const dulu = new Date(Date.now() - 10 * 60000);
    await db.perangkatKontrol.updateMany({ data: { waktuTerakhirTerhubung: dulu, statusKoneksi: "ONLINE" } });
    const d1 = await ambilDashboard(instalasiId);
    expect(d1.perangkat?.offline).toBe(true);
    expect(d1.kartu.find((k) => k.jenis === "PH")?.status).toBe("OFFLINE");
    expect(d1.kartu.find((k) => k.jenis === "PH")?.nilaiTeks).not.toBeNull(); // pembacaan terakhir tetap tampil
    await ambilDashboard(instalasiId);
    expect(await db.notifikasi.count({ where: { jenisKejadian: "PERANGKAT_OFFLINE" } })).toBe(1);
    expect((await db.perangkatKontrol.findFirstOrThrow()).statusKoneksi).toBe("OFFLINE");
    await terimaTelemetri(pesan(new Date()));
    expect((await ambilDashboard(instalasiId)).perangkat?.offline).toBe(false);
  });
});

describe("UC-01 langkah 6: login (FR-17)", () => {
  const owner = AKUN_UJI.owner;
  it("TC-07 login benar membuat sesi 60 menit; sesi kedaluwarsa ditolak", async () => {
    const t = new Date();
    const r = await prosesLogin(owner.email, owner.sandi, t);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect((r.kedaluwarsa.getTime() - t.getTime()) / 60000).toBe(60);
    expect((await sesiDariToken(r.token, t))?.pengguna.peran).toBe("OWNER");
    expect(await sesiDariToken(r.token, new Date(t.getTime() + 61 * 60000))).toBeNull();
    expect(await sesiDariToken("token-palsu", t)).toBeNull();
  });

  it("TC-08 (6a) tiga kali salah menunda login 5 menit; setelah itu berhasil", async () => {
    const email = "viewer@contoh.id";
    const t = new Date(Date.now() + 3600_000); // jendela waktu terpisah dari TC-07
    const a = await prosesLogin(email, "salah", t);
    expect(a).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 2 });
    const b = await prosesLogin(email, "salah", new Date(t.getTime() + 1000));
    expect(b).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 1 });
    const c = await prosesLogin(email, "salah", new Date(t.getTime() + 2000));
    expect(c).toMatchObject({ ok: false, alasan: "DITUNDA" });
    const d = await prosesLogin(email, AKUN_UJI.viewer.sandi, new Date(t.getTime() + 60_000)); // sandi benar tetap ditolak
    expect(d).toMatchObject({ ok: false, alasan: "DITUNDA" });
    const e = await prosesLogin(email, AKUN_UJI.viewer.sandi, new Date(t.getTime() + 2000 + 301_000));
    expect(e.ok).toBe(true);
  });

  it("TC-09 email tidak terdaftar memberi respons yang sama dengan sandi salah", async () => {
    const r = await prosesLogin("tidak-ada@contoh.id", "apa-saja", new Date(Date.now() + 7200_000));
    expect(r).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 2 });
  });
});

describe("UC-01 langkah 9: riwayat (FR-14)", () => {
  it("TC-10 setiap rentang mengembalikan titik terurut; 1 jam memakai data mentah", async () => {
    const t1 = await ambilRiwayat(instalasiId, "PH", "1j");
    const t24 = await ambilRiwayat(instalasiId, "PH", "24j");
    expect(t1.length).toBeGreaterThan(20);
    expect(t1.length).toBeLessThanOrEqual(80);
    expect(t24.length).toBeGreaterThan(100);
    expect(t24.length).toBeLessThanOrEqual(290);
    for (const arr of [t1, t24]) {
      for (let i = 1; i < arr.length; i++) expect(arr[i].waktu.getTime()).toBeGreaterThanOrEqual(arr[i - 1].waktu.getTime());
      expect(arr.every((p) => p.min <= p.rata && p.rata <= p.maks)).toBe(true);
    }
  });

  it("TC-11 (9a) tidak ada data pada rentang: hasil kosong", async () => {
    await db.pembacaanSensor.deleteMany({});
    expect(await ambilRiwayat(instalasiId, "PH", "7h")).toEqual([]);
    expect(await ambilRiwayat(instalasiId, "PH", "1j")).toEqual([]);
  });
});
````

## File: tests/setup.ts
````typescript
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/** Siapkan basis data uji: reset skema lalu terapkan db/schema.sql. */
export function siapkanDbUji() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL belum diatur");
  const sql = "DROP SCHEMA public CASCADE; CREATE SCHEMA public;\n" + readFileSync(path.join(__dirname, "../db/schema.sql"), "utf8");
  execSync(`psql "${url}" -v ON_ERROR_STOP=1 -q`, { input: sql, stdio: ["pipe", "ignore", "inherit"] });
  process.env.DATABASE_URL = url;
}
````

## File: .env.example
````
# Salin menjadi .env lalu sesuaikan.
DATABASE_URL="postgresql://growsense:growsense@localhost:5432/growsense"
# Token bersama antara simulator (pengganti ESP32-S3 dan broker MQTT) dan endpoint telemetri.
TELEMETRY_TOKEN="ganti-dengan-token-rahasia"
# Hanya untuk pengujian otomatis (jangan dipakai sebagai database kerja).
TEST_DATABASE_URL="postgresql://growsense:growsense@localhost:5432/growsense_test"
````

## File: .gitignore
````
node_modules
.next
.env
*.tsbuildinfo
next-env.d.ts
````

## File: docker-compose.yml
````yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: growsense
      POSTGRES_PASSWORD: growsense
      POSTGRES_DB: growsense
    ports:
      - "5433:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
````

## File: next.config.mjs
````javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg", "bcryptjs"],
};
export default nextConfig;
````

## File: package.json
````json
{
  "name": "growsense-prototype",
  "version": "0.1.0",
  "private": true,
  "description": "Prototipe UC-01 GrowSense: memantau kondisi larutan dan lingkungan tanaman",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "db:migrate": "prisma migrate dev",
    "db:seed": "tsx --env-file=.env prisma/seed.ts",
    "simulator": "tsx --env-file=.env scripts/simulator.ts",
    "test": "vitest run",
    "pemeriksaan": "tsx --env-file=.env scripts/pemeriksaan.ts",
    "postinstall": "prisma generate"
  },
  "dependencies": {
    "@prisma/adapter-pg": "6.19.0",
    "@prisma/client": "6.19.0",
    "bcryptjs": "^2.4.3",
    "next": "15.5.9",
    "pg": "^8.13.0",
    "react": "19.1.0",
    "react-dom": "19.1.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/jsdom": "^30.0.0",
    "@types/node": "^22.0.0",
    "@types/pg": "^8.11.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "axe-core": "^4.10.0",
    "jsdom": "^25.0.0",
    "prisma": "6.19.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  },
  "engines": {
    "node": ">=20.9"
  }
}
````

## File: README.md
````markdown
# GrowSense - Prototipe UC-01

Prototipe web untuk use case **UC-01 Memantau Kondisi Larutan dan Lingkungan Tanaman** (SRS GrowSense v1.3).
Menunjukkan alur utama (telemetri masuk, tersimpan, tampil di dashboard dan riwayat) dan kondisi alternatif
(login gagal, sensor error, data tidak terbaru, perangkat offline, data kosong).

| Lapisan | Teknologi |
| --- | --- |
| Web dan API | Next.js 15 (App Router), React 19, TypeScript |
| Akses data | Prisma 6.19 (engine klien, adapter `pg`) |
| Basis data | PostgreSQL 16 (SRS: 15 atau lebih baru) |
| Pengujian | Vitest, axe-core (jsdom) |

## Yang disimulasikan
- **ESP32-S3 dan broker MQTT** diganti **simulator** (`scripts/simulator.ts`) yang mengirim pesan telemetri dengan isi yang sama
  (`schema_version`, `device_id`, `ts`, nilai sensor) lewat `POST /api/telemetri`. Validasi skema, rentang, dan penandaan sensor
  tetap dijalankan oleh kode server (komponen Penerima Telemetri dan Pengelola Pemantauan).
- **Status aktuator, status daya, dan deteksi daun terbaru** dibaca dari data seed. Modul yang mengubahnya (dosing, daya, inferensi)
  berada di luar UC-01 dan belum diimplementasikan. Gambar daun tidak ada; kotak gambar berupa penampung.
- **Notifikasi** dibuat dan disimpan di basis data (sensor error, perangkat offline). Layar daftar notifikasi dan pengiriman push belum ada.

## Menjalankan secara lokal
Prasyarat: Node.js 20.9 atau lebih baru, Docker (atau PostgreSQL 15+ sendiri).

```bash
cp .env.example .env              # sesuaikan bila perlu
docker compose up -d              # PostgreSQL di localhost:5432
npm install                       # juga menjalankan prisma generate
```

Buat tabel (pilih salah satu):
```bash
npx prisma migrate dev --name init   # memakai prisma/schema.prisma
# atau
psql "$DATABASE_URL" -f db/schema.sql   # DDL yang setara
```
> Catatan: pengujian saya memakai `db/schema.sql`. Perintah `prisma migrate dev` belum saya jalankan karena
> lingkungan pengembangan tidak dapat mengunduh engine migrasi Prisma. Skema Prisma sudah divalidasi dan klien dibuat tanpa masalah.

Isi data uji dan jalankan:
```bash
npm run db:seed                   # 30 hari riwayat, akun uji, setpoint, perangkat
npm run dev                       # http://localhost:3000
```

### Akun uji
| Peran | Email | Kata sandi |
| --- | --- | --- |
| Pemilik (Owner) | `owner@contoh.id` | `Growsense#2026` |
| Viewer | `viewer@contoh.id` | `Growsense#2026` |

### Simulator telemetri
Isi `TELEMETRY_TOKEN` di `.env`, lalu di terminal lain:
```bash
npm run simulator -- --mode normal --interval 5            # nilai wajar tiap 5 detik
npm run simulator -- --mode error --sensor ph --once        # pH 99: sensor ERROR (cabang 3a)
npm run simulator -- --mode stale --umur-menit 6 --once     # cap waktu 6 menit lalu (cabang 7a)
npm run simulator -- --mode offline                         # tidak mengirim; tunggu sekitar 3 menit (cabang 7b)
```
Sensor ditandai error bila nilai di luar rentang atau `null`. Kirim `--mode normal --once` untuk memulihkan.
Data seed dibuat relatif terhadap waktu `npm run db:seed`; jalankan ulang seed bila demo dilakukan jauh setelahnya
(tanpa simulator, data akan tampak "tidak terbaru" lalu "offline", yang juga berguna untuk demo cabang 7a dan 7b).

## Skenario demo (UC-01)
1. **Login (6a).** Buka `/dashboard` tanpa sesi: dialihkan ke `/login`. Masukkan sandi salah tiga kali: pesan galat dengan sisa percobaan, lalu login ditunda 5 menit.
2. **Alur utama (6-8).** Masuk sebagai Pemilik, jalankan simulator mode `normal`: kartu sensor, status aktuator, daya, dan deteksi tampil.
3. **Sensor error (3a).** Mode `error`: kartu pH bertanda (X), banner error, dan satu notifikasi tersimpan.
4. **Data tidak terbaru (7a) dan offline (7b).** Mode `stale` atau hentikan simulator.
5. **Riwayat (9).** Menu Riwayat: pilih sensor dan rentang, tampilkan tabel, unduh CSV (hanya Pemilik). Pilih rentang tanpa data untuk melihat pesan kosong (9a).
6. **Peran.** Masuk sebagai Viewer: tidak ada tombol Unduh CSV, dan `/api/riwayat/csv` menjawab 403.

## Pengujian
```bash
createdb growsense_test           # basis data terpisah (TEST_DATABASE_URL di .env)
npm test                          # 21 tes: logika domain dan integrasi ke PostgreSQL
npm run build && npm run pemeriksaan   # alur HTTP, login lewat formulir, axe-core, kontras warna
```
`npm run pemeriksaan` menulis `docs/hasil-pemeriksaan-otomatis.md`. Bukti dan keterbatasannya ada di `docs/BUKTI_PEMERIKSAAN.md`.

## Struktur kode dan kaitan dengan rancangan
| Berkas | Komponen C4 (Backend) |
| --- | --- |
| `src/app/api/telemetri/route.ts`, `src/lib/telemetri.ts` | Penerima Telemetri |
| `src/lib/pemantauan.ts`, `src/lib/domain/sensor.ts` | Pengelola Pemantauan |
| `src/lib/auth.ts`, `src/lib/sesi.ts`, `src/lib/domain/login.ts` | Pengelola Autentikasi |
| `src/app/(app)/*`, `src/app/api/riwayat/csv` | API Controller |
| `src/lib/db.ts`, `prisma/schema.prisma` | Repositori Data |
| `scripts/simulator.ts` | Pengganti Firmware ESP32-S3 dan Broker MQTT |

## Asumsi prototipe
- Tinggi tandon 40 cm (`TINGGI_TANDON_CM`); SRS hanya menyebut "sesuai tinggi tandon".
- Perangkat dianggap offline setelah 3 menit tanpa pesan; SRS belum menetapkan ambang.
- Delapan kelas penyakit atau hama pada `kelas_kondisi` berupa placeholder (`PENYAKIT_HAMA_1` sampai `_8`).
- Zona waktu tampilan WIB (Asia/Jakarta).
````

## File: tsconfig.json
````json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
````

## File: vitest.config.ts
````typescript
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30000,
  },
});
````

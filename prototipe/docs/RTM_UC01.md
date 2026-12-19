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

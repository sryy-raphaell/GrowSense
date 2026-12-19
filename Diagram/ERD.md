# ERD GrowSense (PostgreSQL)

ERD logis dalam Mermaid. GitHub, GitLab, dan banyak editor Markdown merender blok `mermaid` langsung. Untuk melihatnya tanpa itu, tempel isi blok ke https://mermaid.live.

Karena ada 26 tabel, ERD dibagi menjadi satu gambaran umum dan lima tampilan modul. Tabel bertanda `(stub)` hanya ditampilkan kuncinya sebagai rujukan ke modul lain.

Notasi garis (crow's foot): `||` tepat satu, `|o` nol atau satu, `o{` nol atau banyak, `|{` satu atau banyak. Komentar `nullable` berarti kolom boleh kosong. Atribut turunan (`/tidakTerbaru`, `/perluTinjauan`, `/durasi`) tidak disimpan.

## 1. Gambaran umum (hanya relasi)

```mermaid
erDiagram
  JENIS_TANAMAN |o--o{ INSTALASI_NFT : "menanam"
  INSTALASI_NFT ||--|{ PENGGUNA : "mengakses"
  PENGGUNA ||--o{ SESI_LOGIN : "memiliki sesi"
  PENGGUNA |o--o{ PERCOBAAN_LOGIN : "mencoba login"
  PENGGUNA ||--o{ TOKEN_PUSH : "mendaftarkan"
  INSTALASI_NFT ||--|{ PERANGKAT_KONTROL : "memiliki"
  PERANGKAT_KONTROL ||--|{ SENSOR : "memasang"
  SENSOR ||--o{ PEMBACAAN_SENSOR : "menghasilkan"
  SENSOR ||--o{ PEMBACAAN_SENSOR_JAM : "dirangkum"
  PERANGKAT_KONTROL ||--|{ AKTUATOR : "mengendalikan"
  AKTUATOR ||--o{ KALIBRASI_POMPA : "dikalibrasi"
  PENGGUNA |o--o{ KALIBRASI_POMPA : "dicatat oleh"
  AKTUATOR ||--o{ PERINTAH_AKTUATOR : "menerima"
  PENGGUNA |o--o{ PERINTAH_AKTUATOR : "memberi"
  INSTALASI_NFT ||--o{ GAMBAR_DAUN : "mengumpulkan"
  GAMBAR_DAUN ||--o{ HASIL_DETEKSI : "memuat"
  KELAS_KONDISI ||--o{ HASIL_DETEKSI : "berkelas"
  INSTALASI_NFT ||--o{ SETPOINT : "berlaku di"
  JENIS_TANAMAN ||--o{ SETPOINT : "untuk"
  PENGGUNA |o--o{ SETPOINT : "diubah oleh"
  INSTALASI_NFT ||--o{ KEPUTUSAN_TANAMAN : "untuk instalasi"
  GAMBAR_DAUN |o--o{ KEPUTUSAN_TANAMAN : "mendasari"
  SETPOINT ||--o{ KEPUTUSAN_TANAMAN : "mengacu"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai pH"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai EC"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai level air"
  KEPUTUSAN_TANAMAN |o--o{ DOSING : "dipicu oleh"
  PERINTAH_AKTUATOR |o--o| DOSING : "dijalankan melalui"
  PENGGUNA |o--o{ DOSING : "disetujui oleh"
  INSTALASI_NFT ||--o{ PENGUNCIAN_DOSING : "mengunci"
  KEPUTUSAN_TANAMAN ||--o| PENGUNCIAN_DOSING : "mengatur"
  PENGGUNA |o--o{ PENGUNCIAN_DOSING : "dikonfirmasi oleh"
  INSTALASI_NFT ||--o{ STATUS_DAYA : "mencatat"
  INSTALASI_NFT ||--o{ KEJADIAN_PEMADAMAN : "mengalami"
  PENGGUNA ||--o{ NOTIFIKASI : "menerima"
  JENIS_TANAMAN ||--o{ REFERENSI_FASE : "mengatur fase"
  HASIL_DETEKSI ||--o{ KOREKSI_LABEL : "mengoreksi"
  KELAS_KONDISI ||--o{ KOREKSI_LABEL : "berlabel"
  PENGGUNA ||--o{ KOREKSI_LABEL : "dikoreksi oleh"
  INSTALASI_NFT ||--o{ PERSETUJUAN_BERBAGI : "membagikan"
  PENGGUNA ||--o{ PERSETUJUAN_BERBAGI : "disetujui oleh"
```

## 2. Modul: Akses dan pengguna

```mermaid
erDiagram
  INSTALASI_NFT {
    uuid id PK
    varchar nama_instalasi
    mode_operasi mode_operasi
    uuid jenis_tanaman_id FK "nullable"
    date tanggal_tanam "nullable"
  }
  JENIS_TANAMAN {
    uuid id PK
    varchar nama UK
  }
  PENGGUNA {
    uuid id PK
    uuid instalasi_id FK
    varchar nama
    varchar email UK
    varchar password_hash
    peran_pengguna peran
    timestamptz dibuat_pada
  }
  SESI_LOGIN {
    uuid id PK
    uuid pengguna_id FK
    varchar token_hash
    timestamptz dibuat_pada
    timestamptz kedaluwarsa_pada
  }
  PERCOBAAN_LOGIN {
    bigint id PK
    uuid pengguna_id FK "nullable"
    varchar email_dicoba
    boolean berhasil
    timestamptz waktu_percobaan
  }
  TOKEN_PUSH {
    uuid id PK
    uuid pengguna_id FK
    text token UK
    varchar platform
    boolean aktif
    timestamptz dibuat_pada
  }
  JENIS_TANAMAN |o--o{ INSTALASI_NFT : "menanam"
  INSTALASI_NFT ||--|{ PENGGUNA : "mengakses"
  PENGGUNA ||--o{ SESI_LOGIN : "memiliki sesi"
  PENGGUNA |o--o{ PERCOBAAN_LOGIN : "mencoba login"
  PENGGUNA ||--o{ TOKEN_PUSH : "mendaftarkan"
```

## 3. Modul: Perangkat, sensor, dan aktuator

```mermaid
erDiagram
  PERANGKAT_KONTROL {
    uuid id PK
    uuid instalasi_id FK
    varchar id_perangkat UK
    status_koneksi status_koneksi
    timestamptz waktu_terakhir_terhubung "nullable"
  }
  SENSOR {
    uuid id PK
    uuid perangkat_id FK
    jenis_sensor jenis_sensor
    varchar satuan
    integer interval_baca_detik
    status_sensor status_sensor
  }
  PEMBACAAN_SENSOR {
    bigint id PK
    uuid sensor_id FK
    double nilai
    timestamptz waktu_baca
  }
  PEMBACAAN_SENSOR_JAM {
    bigint id PK
    uuid sensor_id FK
    timestamptz jam_mulai
    double nilai_min
    double nilai_maks
    double nilai_rata
    integer jumlah_sampel
  }
  AKTUATOR {
    uuid id PK
    uuid perangkat_id FK
    jenis_aktuator jenis_aktuator
    status_aktuator status_aktuator
  }
  KALIBRASI_POMPA {
    uuid id PK
    uuid aktuator_id FK
    uuid dicatat_oleh_id FK "nullable"
    timestamptz waktu_kalibrasi
    double laju_alir_ml_per_detik
    double batas_dosis_siklus_ml
    double batas_dosis_harian_ml
  }
  PERINTAH_AKTUATOR {
    uuid id PK
    uuid aktuator_id FK
    uuid pengguna_id FK "nullable"
    timestamptz waktu_perintah
    jenis_perintah jenis_perintah
    sumber_perintah sumber_perintah
    hasil_perintah hasil_perintah "nullable"
    integer durasi_detik "nullable"
    timestamptz waktu_ack "nullable"
  }
  INSTALASI_NFT {
    uuid id PK
  }
  PENGGUNA {
    uuid id PK
  }
  INSTALASI_NFT ||--|{ PERANGKAT_KONTROL : "memiliki"
  PERANGKAT_KONTROL ||--|{ SENSOR : "memasang"
  SENSOR ||--o{ PEMBACAAN_SENSOR : "menghasilkan"
  SENSOR ||--o{ PEMBACAAN_SENSOR_JAM : "dirangkum"
  PERANGKAT_KONTROL ||--|{ AKTUATOR : "mengendalikan"
  AKTUATOR ||--o{ KALIBRASI_POMPA : "dikalibrasi"
  PENGGUNA |o--o{ KALIBRASI_POMPA : "dicatat oleh"
  AKTUATOR ||--o{ PERINTAH_AKTUATOR : "menerima"
  PENGGUNA |o--o{ PERINTAH_AKTUATOR : "memberi"
```

## 4. Modul: Deteksi daun, keputusan, dan dosing

```mermaid
erDiagram
  GAMBAR_DAUN {
    uuid id PK
    uuid instalasi_id FK
    timestamptz waktu_ambil
    varchar id_kamera
    varchar nama_berkas
    timestamptz diarsipkan_pada "nullable"
  }
  KELAS_KONDISI {
    varchar kode PK
    varchar nama
    kategori_kelas kategori
  }
  HASIL_DETEKSI {
    uuid id PK
    uuid gambar_id FK
    varchar kelas_kode FK
    double keyakinan
    double kotak_x
    double kotak_y
    double kotak_lebar
    double kotak_tinggi
  }
  SETPOINT {
    uuid id PK
    uuid instalasi_id FK
    uuid jenis_tanaman_id FK
    uuid diubah_oleh_id FK "nullable"
    varchar fase
    double ph_min
    double ph_maks
    double ec_min
    double ec_maks
    timestamptz waktu_ubah
  }
  KEPUTUSAN_TANAMAN {
    uuid id PK
    uuid instalasi_id FK
    uuid gambar_id FK "nullable"
    uuid setpoint_id FK
    bigint pembacaan_ph_id FK "nullable"
    bigint pembacaan_ec_id FK "nullable"
    bigint pembacaan_level_id FK "nullable"
    status_keputusan status_keputusan
    timestamptz waktu_keputusan
    text tindakan
  }
  DOSING {
    uuid id PK
    uuid keputusan_id FK "nullable"
    uuid perintah_id FK,UK "nullable"
    uuid disetujui_oleh_id FK "nullable"
    timestamptz waktu_dosing
    double dosis_ml
    status_dosing status_dosing
    double ec_sebelum "nullable"
    double ec_sesudah "nullable"
    integer siklus_ke
  }
  PENGUNCIAN_DOSING {
    uuid id PK
    uuid instalasi_id FK
    uuid keputusan_id FK,UK
    uuid dikonfirmasi_oleh_id FK "nullable"
    timestamptz waktu_kunci
    text alasan_kunci
    timestamptz waktu_konfirmasi "nullable"
    status_kunci status_kunci
  }
  INSTALASI_NFT {
    uuid id PK
  }
  JENIS_TANAMAN {
    uuid id PK
  }
  PENGGUNA {
    uuid id PK
  }
  PEMBACAAN_SENSOR {
    bigint id PK
  }
  PERINTAH_AKTUATOR {
    uuid id PK
  }
  INSTALASI_NFT ||--o{ GAMBAR_DAUN : "mengumpulkan"
  GAMBAR_DAUN ||--o{ HASIL_DETEKSI : "memuat"
  KELAS_KONDISI ||--o{ HASIL_DETEKSI : "berkelas"
  INSTALASI_NFT ||--o{ SETPOINT : "berlaku di"
  JENIS_TANAMAN ||--o{ SETPOINT : "untuk"
  PENGGUNA |o--o{ SETPOINT : "diubah oleh"
  INSTALASI_NFT ||--o{ KEPUTUSAN_TANAMAN : "untuk instalasi"
  GAMBAR_DAUN |o--o{ KEPUTUSAN_TANAMAN : "mendasari"
  SETPOINT ||--o{ KEPUTUSAN_TANAMAN : "mengacu"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai pH"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai EC"
  PEMBACAAN_SENSOR |o--o{ KEPUTUSAN_TANAMAN : "memakai level air"
  KEPUTUSAN_TANAMAN |o--o{ DOSING : "dipicu oleh"
  PERINTAH_AKTUATOR |o--o| DOSING : "dijalankan melalui"
  PENGGUNA |o--o{ DOSING : "disetujui oleh"
  INSTALASI_NFT ||--o{ PENGUNCIAN_DOSING : "mengunci"
  KEPUTUSAN_TANAMAN ||--o| PENGUNCIAN_DOSING : "mengatur"
  PENGGUNA |o--o{ PENGUNCIAN_DOSING : "dikonfirmasi oleh"
```

## 5. Modul: Daya dan notifikasi

```mermaid
erDiagram
  STATUS_DAYA {
    uuid id PK
    uuid instalasi_id FK
    sumber_daya sumber_daya
    double kapasitas_baterai "nullable"
    double keluaran_panel_surya "nullable"
    timestamptz waktu_catat
  }
  KEJADIAN_PEMADAMAN {
    uuid id PK
    uuid instalasi_id FK
    timestamptz waktu_mulai
    timestamptz waktu_pulih "nullable"
    double kapasitas_baterai_awal
    double kapasitas_baterai_akhir "nullable"
  }
  NOTIFIKASI {
    uuid id PK
    uuid pengguna_id FK
    varchar jenis_kejadian
    tingkat_notifikasi tingkat
    text penyebab
    text saran_tindakan "nullable"
    timestamptz waktu_kirim
    timestamptz waktu_tanggapan "nullable"
  }
  INSTALASI_NFT {
    uuid id PK
  }
  PENGGUNA {
    uuid id PK
  }
  INSTALASI_NFT ||--o{ STATUS_DAYA : "mencatat"
  INSTALASI_NFT ||--o{ KEJADIAN_PEMADAMAN : "mengalami"
  PENGGUNA ||--o{ NOTIFIKASI : "menerima"
```

## 6. Modul: Tahap lanjut (FR-18, FR-19, FR-20)

```mermaid
erDiagram
  REFERENSI_FASE {
    uuid id PK
    uuid jenis_tanaman_id FK
    varchar fase
    integer umur_mulai_hari
    integer umur_akhir_hari
    double ph_min
    double ph_maks
    double ec_min
    double ec_maks
  }
  KOREKSI_LABEL {
    uuid id PK
    uuid hasil_deteksi_id FK
    varchar kelas_kode FK
    uuid dikoreksi_oleh_id FK
    double kotak_x
    double kotak_y
    double kotak_lebar
    double kotak_tinggi
    timestamptz waktu_koreksi
  }
  PERSETUJUAN_BERBAGI {
    uuid id PK
    uuid instalasi_id FK
    uuid disetujui_oleh_id FK
    boolean aktif
    timestamptz waktu_ubah
  }
  JENIS_TANAMAN {
    uuid id PK
  }
  HASIL_DETEKSI {
    uuid id PK
  }
  KELAS_KONDISI {
    varchar kode PK
  }
  PENGGUNA {
    uuid id PK
  }
  INSTALASI_NFT {
    uuid id PK
  }
  JENIS_TANAMAN ||--o{ REFERENSI_FASE : "mengatur fase"
  HASIL_DETEKSI ||--o{ KOREKSI_LABEL : "mengoreksi"
  KELAS_KONDISI ||--o{ KOREKSI_LABEL : "berlabel"
  PENGGUNA ||--o{ KOREKSI_LABEL : "dikoreksi oleh"
  INSTALASI_NFT ||--o{ PERSETUJUAN_BERBAGI : "membagikan"
  PENGGUNA ||--o{ PERSETUJUAN_BERBAGI : "disetujui oleh"
```

## Enum PostgreSQL

| Enum                 | Nilai                                                           |
| -------------------- | --------------------------------------------------------------- |
| `peran_pengguna`     | OWNER, VIEWER                                                   |
| `mode_operasi`       | MANUAL, SETENGAH_AI, PENUH_AI                                   |
| `status_koneksi`     | ONLINE, OFFLINE                                                 |
| `jenis_sensor`       | PH, TDS_EC, SUHU_AIR, LEVEL_AIR, SUHU_UDARA, KELEMBAPAN, CAHAYA |
| `status_sensor`      | NORMAL, ERROR                                                   |
| `jenis_aktuator`     | POMPA_SIRKULASI, POMPA_DOSING, GROW_LIGHT                       |
| `status_aktuator`    | NYALA, MATI                                                     |
| `jenis_perintah`     | NYALAKAN, MATIKAN, DOSING_SEKALI                                |
| `sumber_perintah`    | PEMILIK, DECISION_LAYER                                         |
| `hasil_perintah`     | BERHASIL, GAGAL, DITOLAK                                        |
| `status_keputusan`   | PATOLOGI, DEFISIENSI_NPK, DEFISIENSI_TIDAK_TERKONFIRMASI, SEHAT |
| `status_dosing`      | MENUNGGU_PERSETUJUAN, DIEKSEKUSI, DIBATALKAN, GAGAL             |
| `status_kunci`       | TERKUNCI, TERBUKA                                               |
| `tingkat_notifikasi` | INFO, PERINGATAN, KRITIS                                        |
| `sumber_daya`        | LISTRIK_UTAMA, PANEL_SURYA, BATERAI                             |
| `kategori_kelas`     | PENYAKIT_HAMA, DEFISIENSI, SEHAT                                |

`kelas_kondisi` dibuat sebagai tabel rujukan, bukan enum, karena delapan kelas penyakit/hama belum disusun di class diagram. Isi (seed) 12 kelas: 8 penyakit/hama, DEFISIENSI_N, DEFISIENSI_P, DEFISIENSI_K, dan SEHAT.

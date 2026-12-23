# GrowSense

**Smart Hydroponic NFT Monitoring System**

Sistem hidroponik Nutrient Film Technique (NFT) yang dirancang berjalan mandiri: memantau larutan nutrisi dan lingkungan, menilai kesehatan daun dengan YOLOv8, mengambil atau menyarankan tindakan korektif, dan tetap menyala saat listrik padam.

Repositori ini memuat hasil analisis dan perancangan untuk Tugas Kelompok Evaluasi Tengah Semester, serta rancangan lanjutan dan prototipe use case UC-01 setelah UTS, mata kuliah INF.62.0025 Analisis dan Desain Perangkat Lunak.

---

## Identitas Kelompok

|                |                                                                                        |
| -------------- | -------------------------------------------------------------------------------------- |
| Kelompok       | 4                                                                                      |
| Mata kuliah    | INF.62.0025 Analisis dan Desain Perangkat Lunak                                        |
| Dosen pengampu | Randi Proska Sandra, S.Pd, M.Sc                                                        |
| Program studi  | Informatika, Departemen Teknik Elektronika, Fakultas Teknik, Universitas Negeri Padang |

| NIM      | Nama                   |
| -------- | ---------------------- |
| 24343073 | Nayaka Qinthar Fasya   |
| 24343087 | Facri Raihan           |
| 25343077 | Rafael Tirtha Ramadhan |

---

## Ringkasan

**Masalah.** Hidroponik NFT hemat lahan, tetapi menuntut larutan nutrisi yang stabil dan sirkulasi yang tidak boleh berhenti. Pemantauan manual mudah terlewat, penyakit sering baru terlihat saat sudah parah, dan pemadaman listrik menghentikan aliran nutrisi ke akar.

**Solusi.** GrowSense menyatukan tiga hal yang pada kajian awal umumnya dibahas terpisah:

1. **Pemantauan multi-sensor** untuk pH, TDS/EC, suhu air, level air, suhu udara, kelembapan, dan cahaya.
2. **Keputusan berbasis deteksi daun.** YOLOv8 12 kelas (8 penyakit atau hama, 3 defisiensi N/P/K, 1 sehat) digabung dengan data sensor. Bila penyakit terdeteksi, dosing dikunci; bila defisiensi terkonfirmasi sensor, nutrisi ditambahkan sesuai mode operasi.
3. **Ketahanan terhadap pemadaman** melalui cadangan panel surya dan baterai, dengan mode aman lokal bila koneksi terputus.

**Inspirasi.** Arah pengembangan terinspirasi vertical farming, controlled environment agriculture, dan smart agriculture di Jepang.

## Fitur Utama

- Dashboard web dan aplikasi: data terkini, grafik historis, status aktuator, status daya, hasil deteksi terbaru
- Tiga mode operasi: Manual, Setengah AI (pemilik menyetujui rekomendasi), Penuh AI
- Penguncian dosing saat penyakit atau hama terdeteksi, disertai notifikasi anjuran isolasi
- Kontrol manual pompa sirkulasi, grow light, dan dosing sekali
- Notifikasi bertingkat (Info, Peringatan, Kritis) dan penanganan sensor error
- Riwayat data dan gambar, serta persiapan dataset untuk pelatihan ulang model

## Arsitektur Singkat

```text
Sensor + Kamera
      |
  ESP32-S3 --MQTT--> Broker MQTT --> Server (Next.js, Prisma, PostgreSQL)
      |                                  |            |
   Relay: pompa, dosing, grow light      |        Dashboard web dan aplikasi
                                         |
                     Unit inferensi YOLOv8 --> Decision layer
                     (laptop, Raspberry Pi 5, atau server)

Panel surya + baterai + pengatur daya --> beban prioritas (pompa, grow light, ESP32-S3)
```

## Teknologi

| Lapisan    | Teknologi                                                                                          |
| ---------- | -------------------------------------------------------------------------------------------------- |
| Perangkat  | ESP32-S3, sensor pH, TDS/EC, suhu air, level air, suhu dan kelembapan udara, cahaya; relay; kamera |
| AI         | YOLOv8 (Python 3.10 atau lebih baru)                                                               |
| Komunikasi | MQTT, JSON, HTTPS                                                                                  |
| Aplikasi   | Next.js, Prisma, PostgreSQL                                                                        |
| Daya       | Panel surya, baterai, pengatur daya                                                                |

## Struktur Repositori

```text
GrowSense/
|-- Diagram/                 diagram UTS dan setelah UTS (PNG dan SVG), lihat Diagram/INDEKS.md
|   |-- BPMN_AsIs.png, BPMN_ToBe.png, UserPersona.png
|   |-- UML_UseCase.png, UML_Activity.png, UML_Class.png
|   |-- C4_1_System_Context, C4_2_Container, C4_3_Component_Backend
|   |-- Arsitektur_Event_Driven.png, Arsitektur_Pipes_and_Filters.png
|   |-- ERD_0_Gambaran_Umum, ERD_1 sampai ERD_5
|   `-- Sequence_*.png        (diekspor dari Lucidchart)
|-- Dokumen/
|   |-- SRS.md
|   |-- Use_Case_Specification.md
|   |-- RTM.md
|   |-- C4.dsl
|   |-- Arsitektur/           laporan gaya dan pola arsitektur, ADR (PDF)
|   |-- Laporan/              laporan UTS dalam Markdown
|   `-- Laporan_Final.pdf     salinan PDF laporan final (UTS dan setelah UTS)
|-- prototipe/               kode sumber dan dokumen prototipe UC-01
`-- README.md
```

## Dokumen

| Dokumen                                                                                       | Isi                                                                                               |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [SRS](Dokumen/SRS.md)                                                                         | 20 kebutuhan fungsional, kebutuhan nonfungsional terukur, antarmuka, dan Lampiran A sampai C      |
| [Use Case Specification](Dokumen/Use_Case_Specification.md)                                   | Tiga use case utama dengan template Cockburn                                                      |
| [RTM](Dokumen/RTM.md)                                                                         | Ketertelusuran kebutuhan ke use case, konsep domain, rancangan lanjutan, dan prototipe (bagian 8) |
| [Laporan gaya dan pola arsitektur](Dokumen/Arsitektur/Laporan_Architecture_Style_Pattern.pdf) | Event-Driven dan Pipes and Filters, drivers, perbandingan kandidat, trade-off                     |
| [ADR](Dokumen/Arsitektur/ADR.pdf)                                                             | Empat Architecture Decision Record (format MADR)                                                  |
| [Bukti pemeriksaan prototipe](prototipe/docs/BUKTI_PEMERIKSAAN.md)                            | Skenario uji, hasil teramati, dan pemeriksaan yang belum dijalankan                               |

## Rancangan setelah UTS

| Artefak                             | Berkas                        | Versi Lucidchart (lihat)                                                                                                                                                                                                                                                                  |
| ----------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C4 level 1, 2, 3                    | `Diagram/C4_*`                | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| Gaya dan pola arsitektur            | `Diagram/Arsitektur_*`        | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| Sequence Diagram UC-01              | `Diagram/Sequence_UC01.png`   | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| Sequence Diagram UC-02 (dua bagian) | `Diagram/Sequence_UC02_*.png` | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| Sequence Diagram UC-03              | `Diagram/Sequence_UC03.png`   | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| ERD                                 | `Diagram/ERD_*`               | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171)                                                                                                        |
| Wireframe dan wireflow UC-01        | (Lucidchart)                  | [buka](https://lucid.app/lucidchart/b0e33745-ed1d-45d9-8be4-70cce51dd4e9/edit?viewport_loc=-1936%2C-820%2C5868%2C3836%2C0_0&invitationId=inv_a8aeec32-61da-4a2a-8ba9-2bf3d298e171) [buka] (https://www.figma.com/design/xiIBq3ccecLkKkH3nL670v/Untitled?node-id=3-4&t=pDBVjkzeiVUXPPrr-1) |

## Prototipe UC-01

Prototipe web untuk **UC-01 Memantau Kondisi Larutan dan Lingkungan Tanaman** ada di folder [`prototipe/`](prototipe/)
(Next.js, Prisma, PostgreSQL). Prototipe dijalankan secara lokal dan tidak memiliki tautan demo daring. Telemetri dari ESP32-S3 dan broker MQTT
disimulasikan oleh simulator yang mengirim pesan lewat HTTP. Rincian lengkap, termasuk bagian yang disimulasikan dan asumsi, ada di
[`prototipe/README.md`](prototipe/README.md).

Prasyarat: Node.js 20.9 atau lebih baru dan Docker.

```bash
cd prototipe
cp .env.example .env                 # isi TELEMETRY_TOKEN dengan teks bebas
docker compose up -d                 # PostgreSQL; bila port 5432 terpakai, ubah menjadi 5433 di docker-compose.yml dan DATABASE_URL
npm install
docker compose exec -T db psql -U growsense -d growsense < db/schema.sql   # membuat tabel
npm run db:seed                      # data uji
npm run dev                          # buka http://localhost:3000
```

Akun uji (khusus demo): `owner@contoh.id` dan `viewer@contoh.id`, kata sandi `Growsense#2026`.
Simulator (terminal lain): `npm run simulator -- --mode normal --interval 5`; mode `error`, `stale`, dan `offline` menunjukkan kondisi alternatif.

Skenario demo, pengujian, dan bukti pemeriksaan: lihat `prototipe/README.md` dan `prototipe/docs/`.

## Pendekatan Pengembangan

SDLC **Iterative and Incremental** dalam empat iterasi: (1) fondasi pemantauan, (2) deteksi dan keputusan, (3) ketahanan daya, dan (4) fungsi pendukung. Kebutuhan berprioritas Must dikerjakan lebih dulu; kebutuhan Could ditunda ke tahap lanjutan.

## Status

Perancangan lanjutan dan prototipe UC-01 (setelah UTS). SRS versi 1.3, Use Case Specification versi 1.2, dan RTM draf 1.1. UC-02 dan UC-03 berada pada tahap rancangan.

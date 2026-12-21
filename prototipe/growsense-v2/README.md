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

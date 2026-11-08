# C4 GrowSense (Structurizr DSL)

File: `GrowSense.dsl`. Buka di https://playground.structurizr.com/ dengan menempelkan isi file, lalu pilih view 1-System-Context, 2-Container, dan 3-Component-Backend.

## Perubahan dari versi sebelumnya
- Relasi `Pengelola Dosing -> Decision Layer` ditambahkan (pemeriksaan PenguncianDosing sebelum setiap siklus).
- Relasi `Pengendali Aktuator -> Firmware ESP32-S3` ditambahkan. Firmware menegakkan batas SEC-06 (per siklus dan per hari) walaupun perintah berasal dari server.
- `Pengelola Dataset` ditambahkan untuk FR-18 (Should), dengan catatan FR-20 sebagai tahap lanjutan (Could).
- FR-19 disebut di Pengelola Konfigurasi (Could, tahap lanjutan).
- FR-12, FR-14, FR-16, dan FR-17 disebut di komponen yang melayaninya.
- Setiap FR-01 sampai FR-20 kini disebut minimal sekali di label komponen atau relasi.

## Catatan
Dalam file ini, FR-19 dan FR-20 diberi label Could, dan FR-18 Should, sesuai SRS. Structurizr CLI tidak tersedia di lingkungan pembuatan, jadi sintaks diperiksa manual (kurung seimbang, semua elemen yang dirujuk sudah dideklarasikan). Jalankan sekali di Playground untuk memastikan render.

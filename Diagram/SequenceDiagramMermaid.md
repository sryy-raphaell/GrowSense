# Dokumentasi Sequence Diagram Sistem Hidroponik Pintar

Dokumen ini berisi kumpulan _sequence diagram_ dalam format **Mermaid** yang dapat langsung dirender secara otomatis di GitHub Markdown.

## Daftar Isi

1. [UC-01 Memantau Kondisi Larutan dan Lingkungan Tanaman](#uc-01-memantau-kondisi-larutan-dan-lingkungan-tanaman)
2. [UC-02 (Bagian 1) Deteksi Kesehatan Daun dan Penetapan Status](#uc-02-bagian-1-deteksi-kesehatan-daun-dan-penetapan-status)
3. [UC-02 (Bagian 2) Dosing Adaptif - Pemeriksaan, Persetujuan, Eksekusi, Verifikasi](#uc-02-bagian-2-dosing-adaptif---pemeriksaan-persetujuan-eksekusi-verifikasi)
4. [UC-03 Mempertahankan Operasi Saat Listrik Padam](#uc-03-mempertahankan-operasi-saat-listrik-padam)

---

## UC-01 Memantau Kondisi Larutan dan Lingkungan Tanaman

```mermaid
sequenceDiagram
    autonumber
    participant esp as ESP32-S3
    participant mqtt as Broker MQTT
    participant tel as Penerima Telemetri
    participant pem as Pengelola Pemantauan
    participant db as Database
    participant notif as Pengelola Notifikasi
    participant push as Layanan Push
    actor Pemilik
    participant web as Dashboard Web
    participant api as API Controller
    participant auth as Pengelola Autentikasi

    esp->>esp: Pewaktu picu pembacaan (1 atau 10 menit)
    esp->>esp: Baca sensor (pH, EC, suhu, level air, cahaya)
    esp->>esp: Validasi rentang sensor
    esp->>mqtt: Publish telemetri JSON
    alt Koneksi broker terputus (4a)
        esp->>esp: Ulangi pada siklus berikutnya
    else Pesan terkirim
        mqtt->>tel: Teruskan telemetri
        tel->>tel: Validasi skema pesan
        alt Skema tidak sesuai (5a)
            tel->>tel: Tolak pesan dan catat galat
        else Pesan valid
            tel->>pem: Serahkan pembacaan sensor
            pem->>db: Simpan PembacaanSensor (UTC)
            opt Sensor di luar rentang (3a)
                pem->>pem: Tandai sensor ERROR, hentikan aksi terkait
                pem->>notif: Picu notifikasi sensor error
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Sensor error
            end
        end
    end

    alt Belum login atau sesi tidak valid (6a)
        Pemilik->>web: Buka dashboard
        web->>api: Minta status terkini
        api->>auth: Periksa sesi
        auth-->>api: Sesi tidak valid
        api-->>web: Perlu login
        web-->>Pemilik: Tampilkan form login
        Note right of web: Kredensial salah memunculkan pesan galat, 3 kali gagal menunda login 5 menit
    else Sesi valid
        Pemilik->>web: Buka dashboard
        web->>api: Minta status terkini
        api->>auth: Periksa sesi dan peran
        auth-->>api: Peran Owner atau Viewer
        api->>pem: Minta nilai terkini
        pem->>db: Baca data terkini
        db-->>pem: Data terkini
        alt Data lebih lama dari 2x interval (7a)
            pem-->>api: Data bertanda tidak terbaru
        else Perangkat tidak terhubung (7b)
            pem->>notif: Picu notifikasi perangkat offline
            notif->>push: Kirim notifikasi
            push-->>Pemilik: Perangkat offline
            pem-->>api: Status offline
        else Data terbaru
            pem-->>api: Nilai terkini
        end
        api-->>web: Data dashboard
        web-->>Pemilik: Tampilkan nilai terkini dan status
        Pemilik->>web: Pilih rentang grafik (1 jam sampai 30 hari)
        web->>api: Minta grafik historis
        api->>pem: Minta data historis
        pem->>db: Baca PembacaanSensor pada rentang
        db-->>pem: Data historis
        alt Tidak ada data (9a)
            pem-->>api: Data kosong
            api-->>web: Data kosong
            web-->>Pemilik: Tampilkan pesan data kosong
        else Ada data
            pem-->>api: Data historis
            api-->>web: Data grafik
            web-->>Pemilik: Tampilkan grafik historis
        end
    end
```

---

## UC-02 (Bagian 1) Deteksi Kesehatan Daun dan Penetapan Status

```mermaid
sequenceDiagram
    autonumber
    participant kam as Kamera Daun
    participant det as Pengelola Deteksi Daun
    participant inf as Unit Inferensi YOLOv8
    participant db as Database
    participant dec as Decision Layer
    participant notif as Pengelola Notifikasi
    participant push as Layanan Push
    actor Pemilik
    participant web as Dashboard Web
    participant api as API Controller

    kam->>det: Unggah gambar JPEG (HTTPS)
    det->>db: Simpan GambarDaun
    det->>inf: Minta deteksi gambar
    alt Inferensi tidak tersedia (2a)
        det->>notif: Picu notifikasi inferensi gagal
        notif->>push: Kirim notifikasi
        push-->>Pemilik: Inferensi tidak tersedia
        Note right of det: Tanpa dosing berbasis deteksi, diulang pada jadwal berikutnya
    else Inferensi berhasil
        inf-->>det: Deteksi per daun (12 kelas, keyakinan)
        det->>db: Simpan HasilDeteksi
        alt Tidak ada daun terdeteksi (3a)
            Note right of det: Dicatat, UC berakhir sampai jadwal berikutnya
        else Keyakinan di bawah 0,5 (3b)
            det->>det: Tandai perluTinjauan
            det->>notif: Picu notifikasi tinjauan
            notif->>push: Kirim notifikasi
            push-->>Pemilik: Deteksi perlu tinjauan
        else Deteksi valid
            det->>dec: Serahkan HasilDeteksi
            dec->>dec: Gabungkan dengan pH, EC, level air, setpoint
            alt Status PATOLOGI (6a)
                dec->>dec: Aktifkan PenguncianDosing
                dec->>notif: Anjuran isolasi, dosing terkunci
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Anjuran isolasi tanaman
                Note right of notif: Pengingat tiap 30 menit sampai dikonfirmasi
                Pemilik->>web: Konfirmasi penanganan selesai
                web->>api: Konfirmasi penanganan
                api->>dec: Konfirmasi penanganan
                dec->>dec: Buka kunci dosing dan catat
            else DEFISIENSI_TIDAK_TERKONFIRMASI (6b)
                dec->>notif: Picu notifikasi tinjauan
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Tinjauan defisiensi
            else SEHAT (6c)
                dec->>dec: Pertahankan setpoint, koreksi sesuai mode
                Note right of dec: Koreksi dilanjutkan pada bagian 2
            else DEFISIENSI_NPK
                dec->>dec: Teruskan ke pemeriksaan dosing
                Note right of dec: Dilanjutkan pada bagian 2
            end
        end
    end
```

---

## UC-02 (Bagian 2) Dosing Adaptif - Pemeriksaan, Persetujuan, Eksekusi, Verifikasi

```mermaid
sequenceDiagram
    autonumber
    participant dec as Decision Layer
    participant dos as Pengelola Dosing
    participant akt as Pengendali Aktuator
    participant mqtt as Broker MQTT
    participant esp as ESP32-S3
    participant db as Database
    participant notif as Pengelola Notifikasi
    participant push as Layanan Push
    actor Pemilik
    participant web as Dashboard Web
    participant api as API Controller

    dec->>dos: Minta koreksi (DEFISIENSI_NPK atau pH/EC di luar rentang)
    dos->>dos: Periksa kunci dosing, level air, sensor
    alt Sensor kritis error (7a)
        dos->>notif: Dosing dibatalkan, sensor ditandai
        notif->>push: Kirim notifikasi
        push-->>Pemilik: Dosing dibatalkan, sensor error
    else Dosing terkunci atau level air rendah (7b)
        dos->>notif: Dosing ditolak beserta alasan
        notif->>push: Kirim notifikasi
        push-->>Pemilik: Dosing ditolak
    else Syarat terpenuhi
        dos->>dos: Hitung dosis (batas SEC-06)
        alt Mode Manual (9a)
            dos->>notif: Rekomendasi dosing saja
            notif->>push: Kirim notifikasi
            push-->>Pemilik: Rekomendasi dosing
        else Mode Setengah AI atau Penuh AI
            opt Mode Setengah AI
                dos->>notif: Rekomendasi menunggu persetujuan
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Rekomendasi dosing
                Pemilik->>web: Setujui dosing
                web->>api: Setujui dosing
                api->>dos: Persetujuan pemilik
                Note right of dos: Ditolak atau lewat 30 menit membatalkan dosing (9b)
            end
            dos->>akt: Kirim perintah dosing
            akt->>mqtt: Publish PerintahAktuator (QoS 1)
            mqtt->>esp: Teruskan perintah
            esp->>esp: Cek batas SEC-06, aktifkan pompa
            alt ESP32-S3 tidak membalas 5 detik (10a)
                akt->>dos: Perintah gagal
                dos->>notif: Perintah dosing gagal
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Perintah dosing gagal
            else Balasan diterima
                esp-->>mqtt: Balasan selesai
                mqtt-->>akt: Balasan
                akt-->>dos: Dosing selesai
                dos->>dos: Jeda pencampuran, baca ulang pH dan EC
                dos->>db: Catat Dosing
                dos->>notif: Hasil dosing
                notif->>push: Kirim notifikasi
                push-->>Pemilik: Hasil dosing
                Note right of dos: Belum mendekati setpoint setelah 3 siklus, dosing dihentikan (11a)
            end
        end
    end
```

---

## UC-03 Mempertahankan Operasi Saat Listrik Padam

```mermaid
sequenceDiagram
    autonumber
    participant pd as Pengatur Daya
    participant bat as Panel Surya dan Baterai
    participant esp as ESP32-S3
    participant beban as Pompa dan Grow Light
    participant mqtt as Broker MQTT
    participant tel as Penerima Telemetri
    participant daya as Pengelola Daya
    participant db as Database
    participant notif as Pengelola Notifikasi
    participant push as Layanan Push
    actor Pemilik

    pd->>pd: Deteksi listrik utama padam
    pd->>bat: Alihkan ke panel surya dan baterai
    bat-->>esp: Daya tersedia tanpa restart
    esp->>beban: Pertahankan pompa dan grow light
    esp->>mqtt: Publish status daya (cadangan)
    alt Jaringan atau broker terputus (4a)
        esp->>esp: Pertahankan jadwal terakhir, hentikan dosing (fail-safe)
        Note right of esp: Notifikasi dikirim setelah koneksi pulih
    else Jaringan tersedia
        mqtt->>tel: Teruskan status daya
        tel->>daya: Serahkan status daya
        daya->>db: Simpan StatusDaya dan KejadianPemadaman
        daya->>notif: Picu notifikasi peralihan daya
        notif->>push: Kirim notifikasi
        push-->>Pemilik: Listrik padam, beralih ke daya cadangan
    end
    loop Selama listrik utama belum pulih (langkah 5)
        pd->>bat: Baca kapasitas baterai dan keluaran panel
        bat-->>pd: Kapasitas dan keluaran
        alt Kapasitas baterai di bawah 30 persen (5a)
            pd->>esp: Tangguhkan beban non-prioritas
            esp->>mqtt: Publish status baterai rendah
            mqtt->>tel: Teruskan status baterai
            tel->>daya: Serahkan status baterai rendah
            daya->>notif: Picu peringatan baterai rendah
            notif->>push: Kirim notifikasi
            push-->>Pemilik: Peringatan baterai rendah
        else Baterai habis sebelum listrik pulih (5b)
            bat->>beban: Daya habis, beban prioritas mati
            Note right of daya: Dicatat, pemilik diberi tahu saat daya kembali
        else Kapasitas cukup
            Note right of pd: Pemantauan berlanjut
        end
    end
    pd->>pd: Deteksi listrik utama pulih
    pd->>esp: Kembali ke daya utama
    esp->>mqtt: Publish status daya (utama)
    mqtt->>tel: Teruskan status daya
    tel->>daya: Serahkan status pemulihan
    daya->>db: Simpan KejadianPemadaman (durasi, kapasitas baterai)
    daya->>notif: Picu notifikasi pemulihan
    notif->>push: Kirim notifikasi
    push-->>Pemilik: Listrik utama pulih
```

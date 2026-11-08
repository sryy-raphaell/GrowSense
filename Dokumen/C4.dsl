workspace "GrowSense" "Sistem hidroponik NFT otonom dengan deteksi kesehatan daun YOLOv8, dosing adaptif, dan cadangan daya" {

    !identifiers hierarchical

    model {
        !impliedRelationships true

        pemilik = person "Pemilik (Owner)" "Petani atau penggiat hobi; kontrol penuh atas instalasi"
        viewer = person "Viewer (Dosen / Peneliti)" "Hanya melihat data atas izin Pemilik"

        instalasi = softwareSystem "Perangkat Instalasi NFT" "Sensor pH, TDS/EC, suhu, level air, kelembapan, cahaya; relay 4 kanal; pompa sirkulasi, pompa dosing, grow light" "Eksternal"
        kamera = softwareSystem "Kamera Daun" "Kamera USB atau modul kamera; jumlah dan posisi ditetapkan saat desain" "Eksternal"
        dayaCadangan = softwareSystem "Sistem Daya Cadangan" "Panel surya, baterai, dan pengatur daya" "Eksternal"
        push = softwareSystem "Layanan Push Notifikasi" "Pengiriman notifikasi ke web dan aplikasi (teknologi ditetapkan saat desain)" "Eksternal"

        growsense = softwareSystem "GrowSense" "Memantau larutan nutrisi, mendeteksi kesehatan daun, mendosing nutrisi, dan menjaga operasi saat listrik padam" {

            web = container "Dashboard Web" "Dashboard, Kontrol, Setpoint, Riwayat, Notifikasi, Akun" "Next.js" "Web"
            seluler = container "Aplikasi Seluler" "Aplikasi tersendiri untuk pemantauan dan notifikasi" "Teknologi ditetapkan saat desain" "Seluler"

            backend = container "Backend" "REST API, pemrosesan telemetri, decision layer, dan pengendalian aktuator" "Next.js API, Node.js LTS" {
                api = component "API Controller" "Menerima permintaan dashboard dan aplikasi; FR-12 dashboard, FR-14 riwayat dan grafik historis, unduhan CSV dan JPEG" "REST, JSON/HTTPS"
                autentikasi = component "Pengelola Autentikasi" "FR-17: login, sesi 60 menit, penundaan login, RBAC Owner dan Viewer (Pengguna)" "Service"
                telemetri = component "Penerima Telemetri" "FR-01, FR-02: menerima telemetri dan status, membuat PembacaanSensor, memperbarui PerangkatKontrol dan Sensor" "MQTT Subscriber"
                pemantauan = component "Pengelola Pemantauan" "UC-01, FR-12, FR-16: status sensor ERROR, penanda data tidak terbaru, perangkat offline, grafik historis" "Service"
                deteksi = component "Pengelola Deteksi Daun" "FR-03, FR-04: menerima GambarDaun, meminta inferensi, menyimpan HasilDeteksi dan perluTinjauan" "Service"
                decision = component "Decision Layer" "FR-05, FR-07, FR-08: menetapkan StatusKeputusan, KeputusanTanaman, dan PenguncianDosing; membaca pemantauan dan konfigurasi" "Service"
                dosing = component "Pengelola Dosing" "FR-06, FR-11: siklus Dosing, persetujuan sesuai mode, penolakan saat PenguncianDosing aktif atau sensor kritis error. Batas dosis per siklus dan per hari (SEC-06) diterapkan di sini dan ditegakkan ulang oleh firmware" "Service"
                konfigurasi = component "Pengelola Konfigurasi" "FR-09, FR-10, FR-19: Setpoint per fase, modeOperasi InstalasiNFT, dan usulan fase otomatis (Could, tahap lanjutan)" "Service"
                aktuator = component "Pengendali Aktuator" "FR-06, FR-11: PerintahAktuator, QoS 1, balasan maksimal 5 detik; firmware menolak dosis di atas batas SEC-06" "MQTT Publisher"
                daya = component "Pengelola Daya" "UC-03, FR-15: StatusDaya dan KejadianPemadaman" "Service"
                notifikasi = component "Pengelola Notifikasi" "FR-13: membuat Notifikasi bertingkat (Info, Peringatan, Kritis) dan mencatat tanggapan Pemilik" "Service"
                dataset = component "Pengelola Dataset" "FR-18: koreksi label HasilDeteksi dan ekspor format YOLO (Should). FR-20 akses data terbuka anonim (Could, tahap lanjutan)" "Service"
                repo = component "Repositori Data" "FR-02: akses baca-tulis ke seluruh kelas domain" "Prisma ORM"
            }

            db = container "Database" "Pengguna, pembacaan sensor, deteksi, keputusan, dosing, setpoint, notifikasi, daya, metadata gambar" "PostgreSQL 15+" "Database"
            berkas = container "Penyimpanan Gambar" "Berkas gambar daun JPEG dengan referensi di database" "Berkas di server" "Database"
            mqtt = container "Broker MQTT" "Perantara pesan telemetri, status, dan perintah" "MQTT 3.1.1 atau 5, lokal" "Broker"
            inferensi = container "Unit Inferensi" "Deteksi 12 kelas kesehatan daun" "Python 3.10+, YOLOv8" "Inferensi"
            esp32 = container "Firmware ESP32-S3" "Membaca sensor, mengendalikan relay, klien MQTT; menolak perintah dosing di atas batas per siklus dan per hari (SEC-06) walaupun perintah berasal dari server" "Arduino framework atau ESP-IDF"
        }

        # Konteks
        pemilik -> growsense.web "Memantau, mengatur, dan mengontrol" "HTTPS"
        pemilik -> growsense.seluler "Memantau dan menerima notifikasi" "HTTPS"
        viewer -> growsense.web "Melihat data" "HTTPS"
        push -> pemilik "Mengantarkan notifikasi"

        # Perangkat dan edge
        growsense.esp32 -> instalasi "Membaca sensor, menggerakkan relay" "ADC, 1-Wire, I2C, GPIO"
        growsense.esp32 -> dayaCadangan "Membaca sinyal status daya"
        growsense.esp32 -> growsense.mqtt "Publish telemetri dan status, subscribe perintah" "MQTT"
        growsense.backend.aktuator -> growsense.esp32 "Mengirim perintah relay; firmware memeriksa batas SEC-06 sebelum menjalankan pompa" "MQTT QoS 1"
        kamera -> growsense.backend.deteksi "Mengunggah gambar JPEG" "HTTPS multipart"

        # Klien ke Backend
        growsense.web -> growsense.backend.api "Memanggil API" "JSON/HTTPS"
        growsense.seluler -> growsense.backend.api "Memanggil API" "JSON/HTTPS"

        # API Controller ke komponen
        growsense.backend.api -> growsense.backend.autentikasi "Memeriksa identitas dan peran"
        growsense.backend.api -> growsense.backend.pemantauan "Meminta nilai terkini dan grafik (FR-12, FR-14)"
        growsense.backend.api -> growsense.backend.konfigurasi "Mengubah setpoint dan mode"
        growsense.backend.api -> growsense.backend.dosing "Meminta dosing sekali"
        growsense.backend.api -> growsense.backend.aktuator "Kontrol manual pompa dan grow light"
        growsense.backend.api -> growsense.backend.decision "Mengonfirmasi penanganan (buka kunci dosing)"
        growsense.backend.api -> growsense.backend.notifikasi "Membaca daftar dan mencatat tanggapan"
        growsense.backend.api -> growsense.backend.dataset "Mengoreksi label dan mengekspor dataset (FR-18)"

        # Telemetri dan daya
        growsense.mqtt -> growsense.backend.telemetri "Meneruskan telemetri, status, dan ack" "MQTT"
        growsense.backend.telemetri -> growsense.backend.pemantauan "Menyerahkan pembacaan sensor"
        growsense.backend.telemetri -> growsense.backend.daya "Menyerahkan status daya"

        growsense.backend.pemantauan -> growsense.backend.notifikasi "Sensor error, level air rendah, perangkat offline"
        growsense.backend.daya -> growsense.backend.notifikasi "Peralihan daya, baterai rendah, pemulihan"

        # Deteksi daun
        growsense.backend.deteksi -> growsense.inferensi "Mengirim gambar, menerima deteksi" "HTTP, LAN"
        growsense.backend.deteksi -> growsense.berkas "Menyimpan gambar JPEG"
        growsense.backend.deteksi -> growsense.backend.decision "Menyerahkan HasilDeteksi"
        growsense.backend.deteksi -> growsense.backend.notifikasi "Inferensi gagal, gambar tanpa daun"
        growsense.backend.dataset -> growsense.berkas "Membaca gambar riwayat untuk dataset"

        # Decision layer
        growsense.backend.decision -> growsense.backend.pemantauan "Membaca pH, EC, level air terakhir"
        growsense.backend.decision -> growsense.backend.konfigurasi "Membaca setpoint dan mode"
        growsense.backend.decision -> growsense.backend.dosing "Memicu koreksi (DEFISIENSI_NPK, SEHAT di luar rentang)"
        growsense.backend.decision -> growsense.backend.notifikasi "Anjuran isolasi (PATOLOGI), tinjauan (DEFISIENSI_TIDAK_TERKONFIRMASI)"

        # Dosing: membaca penguncian dari decision layer (relasi yang sebelumnya belum digambar)
        growsense.backend.dosing -> growsense.backend.decision "Memeriksa PenguncianDosing sebelum setiap siklus"
        growsense.backend.dosing -> growsense.backend.konfigurasi "Membaca setpoint dan mode"
        growsense.backend.dosing -> growsense.backend.aktuator "Meminta eksekusi pompa dosing"
        growsense.backend.dosing -> growsense.backend.notifikasi "Hasil dosing"

        growsense.backend.konfigurasi -> growsense.backend.notifikasi "Setpoint di luar batas aman ditolak dengan pesan"

        growsense.backend.aktuator -> growsense.mqtt "Publish perintah (QoS 1)" "MQTT"
        growsense.backend.notifikasi -> push "Mengirim notifikasi" "Push"

        # Akses data
        growsense.backend.autentikasi -> growsense.backend.repo "Baca/tulis"
        growsense.backend.telemetri -> growsense.backend.repo "Baca/tulis"
        growsense.backend.pemantauan -> growsense.backend.repo "Baca/tulis"
        growsense.backend.deteksi -> growsense.backend.repo "Baca/tulis"
        growsense.backend.decision -> growsense.backend.repo "Baca/tulis"
        growsense.backend.dosing -> growsense.backend.repo "Baca/tulis"
        growsense.backend.konfigurasi -> growsense.backend.repo "Baca/tulis"
        growsense.backend.aktuator -> growsense.backend.repo "Baca/tulis"
        growsense.backend.daya -> growsense.backend.repo "Baca/tulis"
        growsense.backend.notifikasi -> growsense.backend.repo "Baca/tulis"
        growsense.backend.dataset -> growsense.backend.repo "Baca/tulis"
        growsense.backend.repo -> growsense.db "Membaca dan menulis" "SQL"
    }

    views {
        systemContext growsense "1-System-Context" "Konteks sistem GrowSense" {
            include *
            autoLayout lr
        }

        container growsense "2-Container" "Container GrowSense" {
            include *
            autoLayout lr
        }

        component growsense.backend "3-Component-Backend" "Komponen Backend GrowSense" {
            include *
            autoLayout tb
        }

        styles {
            element "Person" {
                shape Person
                background #1f4e79
                color #ffffff
            }
            element "Software System" {
                background #2e7d32
                color #ffffff
            }
            element "Eksternal" {
                background #757575
                color #ffffff
            }
            element "Container" {
                background #3f8f4f
                color #ffffff
            }
            element "Component" {
                background #7cb98a
                color #000000
            }
            element "Database" {
                shape Cylinder
            }
            element "Web" {
                shape WebBrowser
            }
            element "Seluler" {
                shape MobileDevicePortrait
            }
            element "Broker" {
                shape Pipe
            }
        }
    }
}

@startuml
title UC-01 Memantau Kondisi Larutan dan Lingkungan Tanaman
autonumber
participant "ESP32-S3" as esp
participant "Broker MQTT" as mqtt
participant "Penerima Telemetri" as tel
participant "Pengelola Pemantauan" as pem
database Database as db
participant "Pengelola Notifikasi" as notif
participant "Layanan Push" as push
actor Pemilik
participant "Dashboard Web" as web
participant "API Controller" as api
participant "Pengelola Autentikasi" as auth

esp -> esp : Pewaktu picu pembacaan (1 atau 10 menit)
esp -> esp : Baca sensor (pH, EC, suhu, level air, cahaya)
esp -> esp : Validasi rentang sensor
esp -> mqtt : Publish telemetri JSON
alt Koneksi broker terputus (4a)
esp -> esp : Ulangi pada siklus berikutnya
else Pesan terkirim
mqtt -> tel : Teruskan telemetri
activate tel
tel -> tel : Validasi skema pesan
alt Skema tidak sesuai (5a)
tel -> tel : Tolak pesan dan catat galat
else Pesan valid
tel -> pem : Serahkan pembacaan sensor
activate pem
pem -> db : Simpan PembacaanSensor (UTC)
opt Sensor di luar rentang (3a)
pem -> pem : Tandai sensor ERROR, hentikan aksi terkait
pem -> notif : Picu notifikasi sensor error
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Sensor error
deactivate notif
end
deactivate pem
end
deactivate tel
end

alt Belum login atau sesi tidak valid (6a)
Pemilik -> web : Buka dashboard
activate web
web -> api : Minta status terkini
activate api
api -> auth : Periksa sesi
activate auth
auth --> api : Sesi tidak valid
deactivate auth
api --> web : Perlu login
deactivate api
web --> Pemilik : Tampilkan form login
deactivate web
note right of web : Kredensial salah memunculkan pesan galat, 3 kali gagal menunda login 5 menit
else Sesi valid
Pemilik -> web : Buka dashboard
activate web
web -> api : Minta status terkini
activate api
api -> auth : Periksa sesi dan peran
activate auth
auth --> api : Peran Owner atau Viewer
deactivate auth
api -> pem : Minta nilai terkini
activate pem
pem -> db : Baca data terkini
db --> pem : Data terkini
alt Data lebih lama dari 2x interval (7a)
pem --> api : Data bertanda tidak terbaru
deactivate pem
else Perangkat tidak terhubung (7b)
pem -> notif : Picu notifikasi perangkat offline
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Perangkat offline
deactivate notif
pem --> api : Status offline
deactivate pem
else Data terbaru
pem --> api : Nilai terkini
deactivate pem
end
api --> web : Data dashboard
deactivate api
web --> Pemilik : Tampilkan nilai terkini dan status
deactivate web
Pemilik -> web : Pilih rentang grafik (1 jam sampai 30 hari)
activate web
web -> api : Minta grafik historis
activate api
api -> pem : Minta data historis
activate pem
pem -> db : Baca PembacaanSensor pada rentang
db --> pem : Data historis
alt Tidak ada data (9a)
pem --> api : Data kosong
deactivate pem
api --> web : Data kosong
deactivate api
web --> Pemilik : Tampilkan pesan data kosong
deactivate web
else Ada data
pem --> api : Data historis
deactivate pem
api --> web : Data grafik
deactivate api
web --> Pemilik : Tampilkan grafik historis
deactivate web
end
end
@enduml

@startuml
title UC-02 (bagian 1) Deteksi Kesehatan Daun dan Penetapan Status
autonumber
participant "Kamera Daun" as kam
participant "Pengelola Deteksi Daun" as det
participant "Unit Inferensi YOLOv8" as inf
database Database as db
participant "Decision Layer" as dec
participant "Pengelola Notifikasi" as notif
participant "Layanan Push" as push
actor Pemilik
participant "Dashboard Web" as web
participant "API Controller" as api

kam -> det : Unggah gambar JPEG (HTTPS)
activate det
det -> db : Simpan GambarDaun
det -> inf : Minta deteksi gambar
activate inf
alt Inferensi tidak tersedia (2a)
deactivate inf
det -> notif : Picu notifikasi inferensi gagal
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Inferensi tidak tersedia
deactivate notif
deactivate det
note right of det : Tanpa dosing berbasis deteksi, diulang pada jadwal berikutnya
else Inferensi berhasil
inf --> det : Deteksi per daun (12 kelas, keyakinan)
deactivate inf
det -> db : Simpan HasilDeteksi
alt Tidak ada daun terdeteksi (3a)
deactivate det
note right of det : Dicatat, UC berakhir sampai jadwal berikutnya
else Keyakinan di bawah 0,5 (3b)
det -> det : Tandai perluTinjauan
det -> notif : Picu notifikasi tinjauan
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Deteksi perlu tinjauan
deactivate notif
deactivate det
else Deteksi valid
det -> dec : Serahkan HasilDeteksi
activate dec
deactivate det
dec -> dec : Gabungkan dengan pH, EC, level air, setpoint
alt Status PATOLOGI (6a)
dec -> dec : Aktifkan PenguncianDosing
dec -> notif : Anjuran isolasi, dosing terkunci
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Anjuran isolasi tanaman
deactivate notif
note right of notif : Pengingat tiap 30 menit sampai dikonfirmasi
Pemilik -> web : Konfirmasi penanganan selesai
activate web
web -> api : Konfirmasi penanganan
activate api
api -> dec : Konfirmasi penanganan
deactivate api
deactivate web
dec -> dec : Buka kunci dosing dan catat
deactivate dec
else DEFISIENSI_TIDAK_TERKONFIRMASI (6b)
dec -> notif : Picu notifikasi tinjauan
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Tinjauan defisiensi
deactivate notif
deactivate dec
else SEHAT (6c)
dec -> dec : Pertahankan setpoint, koreksi sesuai mode
deactivate dec
note right of dec : Koreksi dilanjutkan pada bagian 2
else DEFISIENSI_NPK
dec -> dec : Teruskan ke pemeriksaan dosing
deactivate dec
note right of dec : Dilanjutkan pada bagian 2
end
end
end
@enduml

@startuml
title UC-02 (bagian 2) Dosing Adaptif - Pemeriksaan, Persetujuan, Eksekusi, Verifikasi
autonumber
participant "Decision Layer" as dec
participant "Pengelola Dosing" as dos
participant "Pengendali Aktuator" as akt
participant "Broker MQTT" as mqtt
participant "ESP32-S3" as esp
database Database as db
participant "Pengelola Notifikasi" as notif
participant "Layanan Push" as push
actor Pemilik
participant "Dashboard Web" as web
participant "API Controller" as api

dec -> dos : Minta koreksi (DEFISIENSI_NPK atau pH/EC di luar rentang)
activate dos
dos -> dos : Periksa kunci dosing, level air, sensor
alt Sensor kritis error (7a)
dos -> notif : Dosing dibatalkan, sensor ditandai
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Dosing dibatalkan, sensor error
deactivate notif
deactivate dos
else Dosing terkunci atau level air rendah (7b)
dos -> notif : Dosing ditolak beserta alasan
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Dosing ditolak
deactivate notif
deactivate dos
else Syarat terpenuhi
dos -> dos : Hitung dosis (batas SEC-06)
alt Mode Manual (9a)
dos -> notif : Rekomendasi dosing saja
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Rekomendasi dosing
deactivate notif
deactivate dos
else Mode Setengah AI atau Penuh AI
opt Mode Setengah AI
dos -> notif : Rekomendasi menunggu persetujuan
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Rekomendasi dosing
deactivate notif
Pemilik -> web : Setujui dosing
activate web
web -> api : Setujui dosing
activate api
api -> dos : Persetujuan pemilik
deactivate api
deactivate web
note right of dos : Ditolak atau lewat 30 menit membatalkan dosing (9b)
end
dos -> akt : Kirim perintah dosing
activate akt
akt -> mqtt : Publish PerintahAktuator (QoS 1)
activate mqtt
mqtt -> esp : Teruskan perintah
activate esp
esp -> esp : Cek batas SEC-06, aktifkan pompa
alt ESP32-S3 tidak membalas 5 detik (10a)
deactivate esp
deactivate mqtt
akt -> dos : Perintah gagal
deactivate akt
dos -> notif : Perintah dosing gagal
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Perintah dosing gagal
deactivate notif
deactivate dos
else Balasan diterima
esp --> mqtt : Balasan selesai
deactivate esp
mqtt --> akt : Balasan
deactivate mqtt
akt --> dos : Dosing selesai
deactivate akt
dos -> dos : Jeda pencampuran, baca ulang pH dan EC
dos -> db : Catat Dosing
dos -> notif : Hasil dosing
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Hasil dosing
deactivate notif
deactivate dos
note right of dos : Belum mendekati setpoint setelah 3 siklus, dosing dihentikan (11a)
end
end
end
@enduml

@startuml
title UC-03 Mempertahankan Operasi Saat Listrik Padam
autonumber
participant "Pengatur Daya" as pd
participant "Panel Surya dan Baterai" as bat
participant "ESP32-S3" as esp
participant "Pompa dan Grow Light" as beban
participant "Broker MQTT" as mqtt
participant "Penerima Telemetri" as tel
participant "Pengelola Daya" as daya
database Database as db
participant "Pengelola Notifikasi" as notif
participant "Layanan Push" as push
actor Pemilik

pd -> pd : Deteksi listrik utama padam
pd -> bat : Alihkan ke panel surya dan baterai
activate bat
bat --> esp : Daya tersedia tanpa restart
activate esp
esp -> beban : Pertahankan pompa dan grow light
esp -> mqtt : Publish status daya (cadangan)
alt Jaringan atau broker terputus (4a)
esp -> esp : Pertahankan jadwal terakhir, hentikan dosing (fail-safe)
note right of esp : Notifikasi dikirim setelah koneksi pulih
else Jaringan tersedia
mqtt -> tel : Teruskan status daya
activate tel
tel -> daya : Serahkan status daya
activate daya
daya -> db : Simpan StatusDaya dan KejadianPemadaman
daya -> notif : Picu notifikasi peralihan daya
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Listrik padam, beralih ke daya cadangan
deactivate notif
deactivate daya
deactivate tel
end
loop Selama listrik utama belum pulih (langkah 5)
pd -> bat : Baca kapasitas baterai dan keluaran panel
bat --> pd : Kapasitas dan keluaran
alt Kapasitas baterai di bawah 30 persen (5a)
pd -> esp : Tangguhkan beban non-prioritas
esp -> mqtt : Publish status baterai rendah
mqtt -> tel : Teruskan status baterai
activate tel
tel -> daya : Serahkan status baterai rendah
activate daya
daya -> notif : Picu peringatan baterai rendah
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Peringatan baterai rendah
deactivate notif
deactivate daya
deactivate tel
else Baterai habis sebelum listrik pulih (5b)
bat -> beban : Daya habis, beban prioritas mati
note right of daya : Dicatat, pemilik diberi tahu saat daya kembali
else Kapasitas cukup
note right of pd : Pemantauan berlanjut
end
end
pd -> pd : Deteksi listrik utama pulih
pd -> esp : Kembali ke daya utama
deactivate bat
esp -> mqtt : Publish status daya (utama)
deactivate esp
mqtt -> tel : Teruskan status daya
activate tel
tel -> daya : Serahkan status pemulihan
activate daya
daya -> db : Simpan KejadianPemadaman (durasi, kapasitas baterai)
daya -> notif : Picu notifikasi pemulihan
activate notif
notif -> push : Kirim notifikasi
push --> Pemilik : Listrik utama pulih
deactivate notif
deactivate daya
deactivate tel
@enduml

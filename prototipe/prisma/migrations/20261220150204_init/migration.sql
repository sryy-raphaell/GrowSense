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

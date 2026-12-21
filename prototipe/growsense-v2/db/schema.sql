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

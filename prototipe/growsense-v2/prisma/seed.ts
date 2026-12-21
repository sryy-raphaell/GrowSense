// Data uji prototipe UC-01. Jalankan ulang untuk menyegarkan waktu ("sekarang") dan mengosongkan data lama.
import bcrypt from "bcryptjs";
import { buatKlien } from "../src/lib/db";
import { META_SENSOR, URUTAN_SENSOR, type JenisSensorKode } from "../src/lib/domain/sensor";

export const AKUN_UJI = {
  owner: { email: "owner@contoh.id", nama: "Pemilik Uji", sandi: "Growsense#2026" },
  viewer: { email: "viewer@contoh.id", nama: "Viewer Uji (Dosen)", sandi: "Growsense#2026" },
};
export const DEVICE_ID = "esp32-nft-01";

const KELAS = [
  ...Array.from({ length: 8 }, (_, i) => ({
    kode: `PENYAKIT_HAMA_${i + 1}`, nama: `Penyakit atau hama ${i + 1} (nama belum disusun)`, kategori: "PENYAKIT_HAMA" as const,
  })),
  { kode: "DEFISIENSI_N", nama: "Defisiensi nitrogen (N)", kategori: "DEFISIENSI" as const },
  { kode: "DEFISIENSI_P", nama: "Defisiensi fosfor (P)", kategori: "DEFISIENSI" as const },
  { kode: "DEFISIENSI_K", nama: "Defisiensi kalium (K)", kategori: "DEFISIENSI" as const },
  { kode: "SEHAT", nama: "Sehat", kategori: "SEHAT" as const },
];

function nilaiAwal(jenis: JenisSensorKode, t: number): number {
  const hari = (2 * Math.PI * t) / 86400;
  switch (jenis) {
    case "PH": return 6.1 + 0.15 * Math.sin(hari) + (Math.random() - 0.5) * 0.06;
    case "TDS_EC": return 1.6 + 0.15 * Math.sin(hari + 1) + (Math.random() - 0.5) * 0.04;
    case "SUHU_AIR": return 24 + 1.5 * Math.sin(hari - 1) + (Math.random() - 0.5) * 0.2;
    case "LEVEL_AIR": return 30 - 2 * ((t % 604800) / 604800) + (Math.random() - 0.5) * 0.3;
    case "SUHU_UDARA": return 27 + 3 * Math.sin(hari - 1.5) + (Math.random() - 0.5) * 0.4;
    case "KELEMBAPAN": return 68 - 8 * Math.sin(hari - 1.5) + (Math.random() - 0.5) * 1;
    case "CAHAYA": return Math.max(0, 12000 * Math.max(0, Math.sin(hari - 1.2)) + (Math.random() - 0.5) * 200);
  }
}

export async function seed(url = process.env.DATABASE_URL, jumlahHari = 30) {
  const db = buatKlien(url);
  await db.$executeRawUnsafe(`TRUNCATE ${[
    "koreksi_label","persetujuan_berbagi","referensi_fase","notifikasi","kejadian_pemadaman","status_daya","penguncian_dosing","dosing",
    "keputusan_tanaman","setpoint","hasil_deteksi","kelas_kondisi","gambar_daun","perintah_aktuator","kalibrasi_pompa","aktuator",
    "pembacaan_sensor_jam","pembacaan_sensor","sensor","perangkat_kontrol","token_push","percobaan_login","sesi_login","pengguna",
    "instalasi_nft","jenis_tanaman",
  ].join(",")} RESTART IDENTITY CASCADE`);

  const selada = await db.jenisTanaman.create({ data: { nama: "Selada" } });
  const inst = await db.instalasiNft.create({
    data: { namaInstalasi: "Kebun NFT 1", modeOperasi: "MANUAL", jenisTanamanId: selada.id, tanggalTanam: new Date(Date.now() - 14 * 86400000) },
  });
  const hash = await bcrypt.hash(AKUN_UJI.owner.sandi, 10);
  await db.pengguna.createMany({
    data: [
      { instalasiId: inst.id, nama: AKUN_UJI.owner.nama, email: AKUN_UJI.owner.email, passwordHash: hash, peran: "OWNER" },
      { instalasiId: inst.id, nama: AKUN_UJI.viewer.nama, email: AKUN_UJI.viewer.email, passwordHash: hash, peran: "VIEWER" },
    ],
  });
  await db.setpoint.create({
    data: { instalasiId: inst.id, jenisTanamanId: selada.id, fase: "vegetatif", phMin: 5.5, phMaks: 6.5, ecMin: 1.2, ecMaks: 2.0 },
  });
  const sekarang = Date.now();
  const perangkat = await db.perangkatKontrol.create({
    data: { instalasiId: inst.id, idPerangkat: DEVICE_ID, statusKoneksi: "ONLINE", waktuTerakhirTerhubung: new Date(sekarang) },
  });
  await db.aktuator.createMany({
    data: [
      { perangkatId: perangkat.id, jenisAktuator: "POMPA_SIRKULASI", statusAktuator: "NYALA" },
      { perangkatId: perangkat.id, jenisAktuator: "POMPA_DOSING", statusAktuator: "MATI" },
      { perangkatId: perangkat.id, jenisAktuator: "GROW_LIGHT", statusAktuator: "NYALA" },
    ],
  });
  const barisSensor = [];
  for (const jenis of URUTAN_SENSOR) {
    const m = META_SENSOR[jenis];
    barisSensor.push({ perangkatId: perangkat.id, jenisSensor: jenis, satuan: m.satuan || "pH", intervalBacaDetik: m.intervalDetik, statusSensor: "NORMAL" as const });
  }
  await db.sensor.createMany({ data: barisSensor });
  const sensors = await db.sensor.findMany({ where: { perangkatId: perangkat.id } });

  // Riwayat: 24 jam terakhir pada interval asli, sebelumnya tiap 10 menit (ringkas untuk demo).
  const batas24 = sekarang - 86400000;
  const awal = sekarang - jumlahHari * 86400000;
  const data: { sensorId: string; nilai: number; waktuBaca: Date }[] = [];
  for (const s of sensors) {
    const jenis = s.jenisSensor as JenisSensorKode;
    const m = META_SENSOR[jenis];
    for (let t = awal; t <= sekarang; t += (t < batas24 ? 600 : m.intervalDetik) * 1000) {
      data.push({ sensorId: s.id, nilai: nilaiAwal(jenis, t / 1000), waktuBaca: new Date(t) });
    }
  }
  for (let i = 0; i < data.length; i += 5000) await db.pembacaanSensor.createMany({ data: data.slice(i, i + 5000) });

  await db.statusDaya.create({ data: { instalasiId: inst.id, sumberDaya: "LISTRIK_UTAMA", kapasitasBaterai: 100, waktuCatat: new Date(sekarang) } });
  await db.kelasKondisi.createMany({ data: KELAS });
  const gambar = await db.gambarDaun.create({
    data: { instalasiId: inst.id, waktuAmbil: new Date(sekarang - 120000), idKamera: "cam-01", namaBerkas: "contoh/daun-001.jpg" },
  });
  await db.hasilDeteksi.create({
    data: { gambarId: gambar.id, kelasKode: "SEHAT", keyakinan: 0.92, kotakX: 0.1, kotakY: 0.1, kotakLebar: 0.6, kotakTinggi: 0.6 },
  });
  const jumlah = await db.pembacaanSensor.count();
  await db.$disconnect();
  return { pembacaan: jumlah, sensor: sensors.length };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seed().then((r) => { console.log("Seed selesai:", r); }).catch((e) => { console.error(e); process.exit(1); });
}

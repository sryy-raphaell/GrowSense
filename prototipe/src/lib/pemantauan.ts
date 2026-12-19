// Pengelola Pemantauan (UC-01, FR-12, FR-14, FR-16): kondisi terkini, status data, dan riwayat.
import { db } from "./db";
import {
  META_SENSOR, URUTAN_SENSOR, formatNilai, perangkatOffline, statusTampil,
  type JenisSensorKode, type StatusTampil,
} from "./domain/sensor";
import { notifikasiKePemilik } from "./telemetri";

export const RENTANG = {
  "1j": { label: "1 jam", detik: 3600, bucketDetik: 0 },
  "24j": { label: "24 jam", detik: 86400, bucketDetik: 300 },
  "7h": { label: "7 hari", detik: 7 * 86400, bucketDetik: 1800 },
  "30h": { label: "30 hari", detik: 30 * 86400, bucketDetik: 7200 },
} as const;
export type KodeRentang = keyof typeof RENTANG;
export const KODE_RENTANG = Object.keys(RENTANG) as KodeRentang[];

export function rentangValid(x: string | undefined): KodeRentang {
  return x && x in RENTANG ? (x as KodeRentang) : "24j";
}
export function sensorValid(x: string | undefined): JenisSensorKode {
  return x && x in META_SENSOR ? (x as JenisSensorKode) : "PH";
}

/** Tandai perangkat OFFLINE bila tidak ada pesan terlalu lama, dan kirim notifikasi sekali saat transisi (langkah 7b). */
export async function perbaruiKoneksi(instalasiId: string, sekarang = new Date()) {
  const perangkat = await db.perangkatKontrol.findMany({ where: { instalasiId } });
  for (const p of perangkat) {
    const offline = perangkatOffline(p.waktuTerakhirTerhubung, sekarang);
    if (offline && p.statusKoneksi !== "OFFLINE") {
      await db.perangkatKontrol.update({ where: { id: p.id }, data: { statusKoneksi: "OFFLINE" } });
      await notifikasiKePemilik(
        instalasiId,
        {
          jenisKejadian: "PERANGKAT_OFFLINE",
          tingkat: "PERINGATAN",
          penyebab: `Perangkat ${p.idPerangkat} tidak mengirim data sejak ${p.waktuTerakhirTerhubung?.toISOString() ?? "awal"}.`,
          saranTindakan: "Periksa daya dan koneksi Wi-Fi perangkat.",
        },
        sekarang,
      );
    }
  }
}

export interface KartuSensor {
  jenis: JenisSensorKode;
  label: string;
  satuan: string;
  nilaiTeks: string | null;
  waktuBaca: Date | null;
  status: StatusTampil;
  target: string | null;
}

export interface DataDashboard {
  namaInstalasi: string;
  perangkat: { idPerangkat: string; offline: boolean; waktuTerakhir: Date | null } | null;
  kartu: KartuSensor[];
  aktuator: { jenis: string; status: string }[];
  daya: { sumber: string; kapasitasBaterai: number | null; waktu: Date } | null;
  deteksi: { kelas: string; keyakinan: number; waktu: Date } | null;
  jumlahMasalah: number;
  sekarang: Date;
}

const NAMA_AKTUATOR: Record<string, string> = {
  POMPA_SIRKULASI: "Pompa sirkulasi",
  POMPA_DOSING: "Pompa dosing",
  GROW_LIGHT: "Grow light",
};
export const NAMA_SUMBER_DAYA: Record<string, string> = {
  LISTRIK_UTAMA: "Listrik utama",
  PANEL_SURYA: "Panel surya",
  BATERAI: "Baterai",
};

export async function ambilDashboard(instalasiId: string, sekarang = new Date()): Promise<DataDashboard> {
  await perbaruiKoneksi(instalasiId, sekarang);
  const instalasi = await db.instalasiNft.findUniqueOrThrow({ where: { id: instalasiId } });
  const perangkat = await db.perangkatKontrol.findFirst({
    where: { instalasiId },
    include: { sensorList: true, aktuatorList: true },
  });
  const setpoint = instalasi.jenisTanamanId
    ? await db.setpoint.findFirst({
        where: { instalasiId, jenisTanamanId: instalasi.jenisTanamanId },
        orderBy: { waktuUbah: "desc" },
      })
    : null;

  const offline = perangkat ? perangkatOffline(perangkat.waktuTerakhirTerhubung, sekarang) : true;
  const kartu: KartuSensor[] = [];
  for (const jenis of URUTAN_SENSOR) {
    const meta = META_SENSOR[jenis];
    const sensor = perangkat?.sensorList.find((s) => s.jenisSensor === jenis);
    const terakhir = sensor
      ? await db.pembacaanSensor.findFirst({ where: { sensorId: sensor.id }, orderBy: { waktuBaca: "desc" } })
      : null;
    const status = statusTampil({
      statusSensor: (sensor?.statusSensor ?? "NORMAL") as "NORMAL" | "ERROR",
      waktuBaca: terakhir?.waktuBaca ?? null,
      intervalDetik: sensor?.intervalBacaDetik ?? meta.intervalDetik,
      sekarang,
      perangkatOffline: offline,
    });
    let target: string | null = null;
    if (setpoint && jenis === "PH") target = `Target ${formatNilai("PH", setpoint.phMin)} - ${formatNilai("PH", setpoint.phMaks)}`;
    if (setpoint && jenis === "TDS_EC") target = `Target ${formatNilai("TDS_EC", setpoint.ecMin)} - ${formatNilai("TDS_EC", setpoint.ecMaks)}`;
    kartu.push({
      jenis,
      label: meta.label,
      satuan: meta.satuan,
      nilaiTeks: status === "ERROR" || !terakhir ? null : formatNilai(jenis, terakhir.nilai),
      waktuBaca: terakhir?.waktuBaca ?? null,
      status,
      target,
    });
  }

  const daya = await db.statusDaya.findFirst({ where: { instalasiId }, orderBy: { waktuCatat: "desc" } });
  const hasil = await db.hasilDeteksi.findFirst({
    where: { gambar: { instalasiId } },
    orderBy: { gambar: { waktuAmbil: "desc" } },
    include: { gambar: true, kelas: true },
  });

  return {
    namaInstalasi: instalasi.namaInstalasi,
    perangkat: perangkat
      ? { idPerangkat: perangkat.idPerangkat, offline, waktuTerakhir: perangkat.waktuTerakhirTerhubung }
      : null,
    kartu,
    aktuator: (perangkat?.aktuatorList ?? []).map((a) => ({
      jenis: NAMA_AKTUATOR[a.jenisAktuator] ?? a.jenisAktuator,
      status: a.statusAktuator,
    })),
    daya: daya ? { sumber: daya.sumberDaya, kapasitasBaterai: daya.kapasitasBaterai, waktu: daya.waktuCatat } : null,
    deteksi: hasil ? { kelas: hasil.kelas.nama, keyakinan: hasil.keyakinan, waktu: hasil.gambar.waktuAmbil } : null,
    jumlahMasalah: kartu.filter((k) => k.status !== "NORMAL").length,
    sekarang,
  };
}

export interface TitikRiwayat {
  waktu: Date;
  rata: number;
  min: number;
  maks: number;
  n: number;
}

export async function ambilRiwayat(
  instalasiId: string, jenis: JenisSensorKode, rentang: KodeRentang, sekarang = new Date(),
): Promise<TitikRiwayat[]> {
  const sensor = await db.sensor.findFirst({ where: { jenisSensor: jenis, perangkat: { instalasiId } } });
  if (!sensor) return [];
  const cfg = RENTANG[rentang];
  const dari = new Date(sekarang.getTime() - cfg.detik * 1000);
  if (cfg.bucketDetik === 0) {
    const baris = await db.pembacaanSensor.findMany({
      where: { sensorId: sensor.id, waktuBaca: { gte: dari, lte: sekarang } },
      orderBy: { waktuBaca: "asc" },
    });
    return baris.map((b) => ({ waktu: b.waktuBaca, rata: b.nilai, min: b.nilai, maks: b.nilai, n: 1 }));
  }
  const baris = await db.$queryRaw<{ waktu: Date; rata: number; min: number; maks: number; n: bigint }[]>`
    SELECT date_bin(make_interval(secs => ${cfg.bucketDetik}::double precision), waktu_baca, TIMESTAMPTZ '2000-01-01 00:00:00+00') AS waktu,
           avg(nilai) AS rata, min(nilai) AS min, max(nilai) AS maks, count(*) AS n
    FROM pembacaan_sensor
    WHERE sensor_id = ${sensor.id}::uuid AND waktu_baca >= ${dari} AND waktu_baca <= ${sekarang}
    GROUP BY 1 ORDER BY 1`;
  return baris.map((b) => ({ waktu: b.waktu, rata: Number(b.rata), min: Number(b.min), maks: Number(b.maks), n: Number(b.n) }));
}

export async function ambilTargetSetpoint(instalasiId: string, jenis: JenisSensorKode) {
  if (jenis !== "PH" && jenis !== "TDS_EC") return null;
  const instalasi = await db.instalasiNft.findUnique({ where: { id: instalasiId } });
  if (!instalasi?.jenisTanamanId) return null;
  const sp = await db.setpoint.findFirst({
    where: { instalasiId, jenisTanamanId: instalasi.jenisTanamanId },
    orderBy: { waktuUbah: "desc" },
  });
  if (!sp) return null;
  return jenis === "PH" ? { min: sp.phMin, maks: sp.phMaks } : { min: sp.ecMin, maks: sp.ecMaks };
}

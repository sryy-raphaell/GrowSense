// Penerima Telemetri (FR-01, FR-02, FR-16): validasi skema, simpan PembacaanSensor, tandai sensor ERROR.
// Di rancangan, pesan datang lewat broker MQTT. Pada prototipe, simulator mengirim pesan yang sama
// (schema_version, device_id, ts, nilai sensor) melalui HTTP POST /api/telemetri.
import { z } from "zod";
import { db } from "./db";
import {
  META_SENSOR, URUTAN_SENSOR, nilaiValid, type JenisSensorKode,
} from "./domain/sensor";

const angka = z.number().nullable().optional();

export const SkemaTelemetri = z
  .object({
    schema_version: z.literal(1),
    device_id: z.string().min(1).max(64),
    ts: z.string().datetime({ offset: true }),
    ph: angka,
    ec: angka,
    suhu_air: angka,
    level_air: angka,
    suhu_udara: angka,
    kelembapan: angka,
    cahaya: angka,
  })
  .strict();

export type PesanTelemetri = z.infer<typeof SkemaTelemetri>;

export type HasilTerima =
  | { ok: true; disimpan: number; error: JenisSensorKode[]; dipulihkan: JenisSensorKode[] }
  | { ok: false; status: 400 | 404; galat: string };

const SENSOR_KRITIS: JenisSensorKode[] = ["PH", "TDS_EC", "LEVEL_AIR"];

export async function notifikasiKePemilik(
  instalasiId: string,
  data: { jenisKejadian: string; tingkat: "INFO" | "PERINGATAN" | "KRITIS"; penyebab: string; saranTindakan?: string },
  waktuKirim: Date,
) {
  const pemilik = await db.pengguna.findMany({ where: { instalasiId, peran: "OWNER" } });
  if (pemilik.length === 0) return 0;
  await db.notifikasi.createMany({
    data: pemilik.map((p) => ({
      penggunaId: p.id,
      jenisKejadian: data.jenisKejadian,
      tingkat: data.tingkat,
      penyebab: data.penyebab,
      saranTindakan: data.saranTindakan ?? null,
      waktuKirim,
    })),
  });
  return pemilik.length;
}

export async function terimaTelemetri(masukan: unknown, sekarang = new Date()): Promise<HasilTerima> {
  const parsed = SkemaTelemetri.safeParse(masukan);
  if (!parsed.success) {
    const galat = parsed.error.issues.map((i) => `${i.path.join(".") || "pesan"}: ${i.message}`).join("; ");
    console.warn(`[telemetri] pesan ditolak: ${galat}`); // FR-02: pesan tidak valid dicatat sebagai galat
    return { ok: false, status: 400, galat };
  }
  const pesan = parsed.data;
  const ts = new Date(pesan.ts);
  const perangkat = await db.perangkatKontrol.findUnique({
    where: { idPerangkat: pesan.device_id },
    include: { sensorList: true },
  });
  if (!perangkat) return { ok: false, status: 404, galat: `Perangkat ${pesan.device_id} tidak terdaftar` };

  const sensorPerJenis = new Map(perangkat.sensorList.map((s) => [s.jenisSensor as JenisSensorKode, s]));
  let disimpan = 0;
  const error: JenisSensorKode[] = [];
  const dipulihkan: JenisSensorKode[] = [];

  for (const jenis of URUTAN_SENSOR) {
    const meta = META_SENSOR[jenis];
    const kunci = meta.kunciPayload as keyof PesanTelemetri;
    if (!(kunci in pesan)) continue; // sensor ini tidak dibaca pada siklus ini
    const sensor = sensorPerJenis.get(jenis);
    if (!sensor) continue;
    const nilai = pesan[kunci] as number | null | undefined;

    if (nilaiValid(jenis, nilai)) {
      await db.pembacaanSensor.create({ data: { sensorId: sensor.id, nilai, waktuBaca: ts } });
      disimpan++;
      if (sensor.statusSensor === "ERROR") {
        await db.sensor.update({ where: { id: sensor.id }, data: { statusSensor: "NORMAL" } });
        dipulihkan.push(jenis);
      }
    } else {
      error.push(jenis);
      if (sensor.statusSensor !== "ERROR") {
        await db.sensor.update({ where: { id: sensor.id }, data: { statusSensor: "ERROR" } });
        await notifikasiKePemilik(
          perangkat.instalasiId,
          {
            jenisKejadian: "SENSOR_ERROR",
            tingkat: SENSOR_KRITIS.includes(jenis) ? "KRITIS" : "PERINGATAN",
            penyebab: `Sensor ${meta.label} mengirim nilai tidak valid (${nilai ?? "kosong"}); rentang valid ${meta.min} sampai ${meta.max} ${meta.satuan}.`.replace(/ \./, "."),
            saranTindakan: "Periksa sensor dan sambungannya. Aksi otomatis yang bergantung pada sensor ini dihentikan.",
          },
          sekarang,
        );
      }
    }
  }

  await db.perangkatKontrol.update({
    where: { id: perangkat.id },
    data: { statusKoneksi: "ONLINE", waktuTerakhirTerhubung: sekarang },
  });
  return { ok: true, disimpan, error, dipulihkan };
}

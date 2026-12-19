// Logika domain murni (tanpa akses basis data) untuk UC-01.
// Sumber aturan: SRS FR-01 (interval), FR-12 (data tidak terbaru), FR-16 (rentang valid).

export type JenisSensorKode =
  | "PH" | "TDS_EC" | "SUHU_AIR" | "LEVEL_AIR" | "SUHU_UDARA" | "KELEMBAPAN" | "CAHAYA";

// Tinggi tandon belum ditetapkan di SRS ("sesuai tinggi tandon"). Nilai ini adalah asumsi prototipe.
export const TINGGI_TANDON_CM = 40;

export interface MetaSensor {
  label: string;
  satuan: string;
  min: number;
  max: number;
  intervalDetik: number;
  desimal: number;
  kunciPayload: string;
}

export const META_SENSOR: Record<JenisSensorKode, MetaSensor> = {
  PH: { label: "pH", satuan: "", min: 0, max: 14, intervalDetik: 60, desimal: 1, kunciPayload: "ph" },
  TDS_EC: { label: "EC", satuan: "mS/cm", min: 0, max: 4, intervalDetik: 60, desimal: 2, kunciPayload: "ec" },
  SUHU_AIR: { label: "Suhu air", satuan: "°C", min: 5, max: 45, intervalDetik: 60, desimal: 1, kunciPayload: "suhu_air" },
  LEVEL_AIR: { label: "Level air", satuan: "cm", min: 0, max: TINGGI_TANDON_CM, intervalDetik: 60, desimal: 0, kunciPayload: "level_air" },
  SUHU_UDARA: { label: "Suhu udara", satuan: "°C", min: 0, max: 50, intervalDetik: 600, desimal: 1, kunciPayload: "suhu_udara" },
  KELEMBAPAN: { label: "Kelembapan", satuan: "%", min: 0, max: 100, intervalDetik: 600, desimal: 0, kunciPayload: "kelembapan" },
  CAHAYA: { label: "Cahaya", satuan: "lux", min: 0, max: 65535, intervalDetik: 600, desimal: 0, kunciPayload: "cahaya" },
};

export const URUTAN_SENSOR: JenisSensorKode[] = [
  "PH", "TDS_EC", "SUHU_AIR", "LEVEL_AIR", "SUHU_UDARA", "KELEMBAPAN", "CAHAYA",
];

/** FR-16: nilai valid bila bilangan terhingga di dalam rentang sensor. */
export function nilaiValid(jenis: JenisSensorKode, nilai: number | null | undefined): nilai is number {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return false;
  const m = META_SENSOR[jenis];
  return nilai >= m.min && nilai <= m.max;
}

/** FR-12: data tidak terbaru bila lebih lama dari dua kali interval pembacaan. */
export function dataTidakTerbaru(waktuBaca: Date, intervalDetik: number, sekarang: Date): boolean {
  return sekarang.getTime() - waktuBaca.getTime() > 2 * intervalDetik * 1000;
}

/** Asumsi prototipe: perangkat dianggap offline bila tidak ada pesan selama 3 kali interval terpendek. */
export const AMBANG_OFFLINE_DETIK = 3 * 60;

export function perangkatOffline(waktuTerakhirTerhubung: Date | null, sekarang: Date): boolean {
  if (!waktuTerakhirTerhubung) return true;
  return sekarang.getTime() - waktuTerakhirTerhubung.getTime() > AMBANG_OFFLINE_DETIK * 1000;
}

export type StatusTampil = "NORMAL" | "TIDAK_TERBARU" | "ERROR" | "OFFLINE" | "BELUM_ADA";

export function statusTampil(args: {
  statusSensor: "NORMAL" | "ERROR";
  waktuBaca: Date | null;
  intervalDetik: number;
  sekarang: Date;
  perangkatOffline?: boolean;
}): StatusTampil {
  if (args.statusSensor === "ERROR") return "ERROR";
  if (!args.waktuBaca) return "BELUM_ADA";
  if (args.perangkatOffline) return "OFFLINE";
  return dataTidakTerbaru(args.waktuBaca, args.intervalDetik, args.sekarang) ? "TIDAK_TERBARU" : "NORMAL";
}

export function formatNilai(jenis: JenisSensorKode, nilai: number): string {
  const m = META_SENSOR[jenis];
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: m.desimal, maximumFractionDigits: m.desimal }).format(nilai);
}

const FMT_JAM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
});
const FMT_TGL_JAM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hour12: false,
});

export const formatJam = (d: Date) => FMT_JAM.format(d);
export const formatTanggalJam = (d: Date) => FMT_TGL_JAM.format(d).replace(",", "");

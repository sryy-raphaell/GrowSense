import type { StatusTampil } from "@/lib/domain/sensor";

const TAMPIL: Record<StatusTampil, { kelas: string; teks: string }> = {
  NORMAL: { kelas: "ok", teks: "(OK) Normal" },
  TIDAK_TERBARU: { kelas: "warn", teks: "(!) Data tidak terbaru" },
  OFFLINE: { kelas: "warn", teks: "(!) Offline" },
  ERROR: { kelas: "err", teks: "(X) Sensor error" },
  BELUM_ADA: { kelas: "warn", teks: "(!) Belum ada data" },
};

// Status disampaikan lewat teks dan penanda, bukan warna saja (WCAG 1.4.1).
export function StatusChip({ status }: { status: StatusTampil }) {
  const t = TAMPIL[status];
  return <span className={`chip ${t.kelas}`}>{t.teks}</span>;
}
export const kelasKartu = (s: StatusTampil) => (s === "NORMAL" ? "" : s === "ERROR" ? "err" : "warn");

import { Ikon } from "@/components/Ikon";
import type { StatusTampil } from "@/lib/domain/sensor";

const TAMPIL: Record<StatusTampil, { kelas: string; teks: string }> = {
  NORMAL: { kelas: "ok", teks: "Normal" },
  TIDAK_TERBARU: { kelas: "warn", teks: "Data tidak terbaru" },
  OFFLINE: { kelas: "warn", teks: "Offline" },
  ERROR: { kelas: "err", teks: "Sensor error" },
  BELUM_ADA: { kelas: "warn", teks: "Belum ada data" },
};

// Status disampaikan lewat teks dan penanda, bukan warna saja (WCAG 1.4.1).
export function StatusChip({ status }: { status: StatusTampil }) {
  const t = TAMPIL[status];
  return <span className={`chip ${t.kelas}`}><Ikon nama={t.kelas === "ok" ? "cek" : t.kelas === "err" ? "silang" : "seru"} />{t.teks}</span>;
}
export const kelasKartu = (s: StatusTampil) => (s === "NORMAL" ? "" : s === "ERROR" ? "err" : "warn");

import { formatNilai, formatJam, type JenisSensorKode, META_SENSOR } from "@/lib/domain/sensor";
import type { TitikRiwayat } from "@/lib/pemantauan";

const W = 820, H = 300, KIRI = 56, KANAN = 16, ATAS = 16, BAWAH = 36;

export function GrafikGaris({
  titik, jenis, target, judul, deskripsi,
}: {
  titik: TitikRiwayat[];
  jenis: JenisSensorKode;
  target: { min: number; maks: number } | null;
  judul: string;
  deskripsi: string;
}) {
  const meta = META_SENSOR[jenis];
  const t0 = titik[0].waktu.getTime();
  const t1 = titik[titik.length - 1].waktu.getTime();
  const rentangT = Math.max(t1 - t0, 1);
  const nilai = titik.map((t) => t.rata);
  let lo = Math.min(...nilai, target?.min ?? Infinity);
  let hi = Math.max(...nilai, target?.maks ?? -Infinity);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.1;
  lo -= pad; hi += pad;
  const x = (t: number) => KIRI + ((t - t0) / rentangT) * (W - KIRI - KANAN);
  const y = (v: number) => ATAS + (1 - (v - lo) / (hi - lo)) * (H - ATAS - BAWAH);
  const garis = titik.map((p) => `${x(p.waktu.getTime()).toFixed(1)},${y(p.rata).toFixed(1)}`).join(" ");
  const yTick = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4);
  const xTick = [0, 1, 2, 3].map((i) => t0 + (rentangT * i) / 3);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="gr-judul gr-desk" focusable="false">
      <title id="gr-judul">{judul}</title>
      <desc id="gr-desk">{deskripsi}</desc>
      {target && <rect x={KIRI} width={W - KIRI - KANAN} y={y(target.maks)} height={y(target.min) - y(target.maks)} fill="#e6f2e8" />}
      {yTick.map((v, i) => (
        <g key={i}>
          <line x1={KIRI} x2={W - KANAN} y1={y(v)} y2={y(v)} stroke="#d1d5db" />
          <text x={KIRI - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#374151">{formatNilai(jenis, v).replace(/\.0+$/, "")}</text>
        </g>
      ))}
      {xTick.map((v, i) => (
        <text key={i} x={x(v)} y={H - 12} textAnchor="middle" fontSize="12" fill="#374151">{formatJam(new Date(v)).slice(0, 5)}</text>
      ))}
      {target && (
        <>
          <line x1={KIRI} x2={W - KANAN} y1={y(target.min)} y2={y(target.min)} stroke="#374151" strokeDasharray="6 4" />
          <text x={W - KANAN - 4} y={y(target.min) - 4} textAnchor="end" fontSize="12" fill="#1f2937">Target min {formatNilai(jenis, target.min)}</text>
          <line x1={KIRI} x2={W - KANAN} y1={y(target.maks)} y2={y(target.maks)} stroke="#374151" strokeDasharray="6 4" />
          <text x={W - KANAN - 4} y={y(target.maks) - 4} textAnchor="end" fontSize="12" fill="#1f2937">Target maks {formatNilai(jenis, target.maks)}</text>
        </>
      )}
      <polyline points={garis} fill="none" stroke="#216445" strokeWidth="2.5" />
      <text x={12} y={ATAS + 8} fontSize="12" fill="#374151" transform={`rotate(-90 12 ${ATAS + 60})`}>{meta.label}{meta.satuan ? ` (${meta.satuan})` : ""}</text>
    </svg>
  );
}

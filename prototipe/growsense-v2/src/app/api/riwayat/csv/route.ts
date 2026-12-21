import { cookies } from "next/headers";
import { NAMA_COOKIE, sesiDariToken } from "@/lib/auth";
import { META_SENSOR } from "@/lib/domain/sensor";
import { ambilRiwayat, rentangValid, sensorValid } from "@/lib/pemantauan";

export const dynamic = "force-dynamic";

// Unduh CSV hanya untuk Pemilik (FR-14, FR-17: endpoint kontrol menolak tanpa sesi atau Viewer).
export async function GET(req: Request) {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  const sesi = await sesiDariToken(token);
  if (!sesi) return new Response("Perlu login", { status: 401 });
  if (sesi.pengguna.peran !== "OWNER") return new Response("Unduhan hanya untuk Pemilik", { status: 403 });

  const url = new URL(req.url);
  const jenis = sensorValid(url.searchParams.get("sensor") ?? undefined);
  const rentang = rentangValid(url.searchParams.get("rentang") ?? undefined);
  const titik = await ambilRiwayat(sesi.pengguna.instalasiId, jenis, rentang);
  const meta = META_SENSOR[jenis];
  const baris = ["waktu_utc,sensor,satuan,rata,min,maks,jumlah_sampel"];
  for (const t of titik) {
    baris.push([t.waktu.toISOString(), meta.label, meta.satuan, t.rata.toFixed(3), t.min.toFixed(3), t.maks.toFixed(3), t.n].join(","));
  }
  return new Response(baris.join("\n") + "\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="riwayat-${jenis}-${rentang}.csv"`,
    },
  });
}

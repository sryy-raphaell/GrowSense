import { terimaTelemetri } from "@/lib/telemetri";

export const dynamic = "force-dynamic";

// Pengganti broker MQTT pada prototipe: simulator mengirim pesan telemetri yang sama lewat HTTP.
export async function POST(req: Request) {
  const token = process.env.TELEMETRY_TOKEN;
  if (!token || req.headers.get("x-device-token") !== token) {
    return Response.json({ galat: "Token perangkat tidak valid" }, { status: 401 });
  }
  let badan: unknown;
  try {
    badan = await req.json();
  } catch {
    return Response.json({ galat: "Badan permintaan bukan JSON yang valid" }, { status: 400 });
  }
  const hasil = await terimaTelemetri(badan);
  if (!hasil.ok) return Response.json({ galat: hasil.galat }, { status: hasil.status });
  return Response.json({ disimpan: hasil.disimpan, error: hasil.error, dipulihkan: hasil.dipulihkan });
}

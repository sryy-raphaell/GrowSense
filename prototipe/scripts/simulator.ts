// Simulator ESP32-S3: mengirim pesan telemetri ke endpoint prototipe (pengganti broker MQTT).
// Contoh:
//   npm run simulator -- --mode normal --interval 5
//   npm run simulator -- --mode error --sensor ph --once
//   npm run simulator -- --mode stale --umur-menit 6 --once
//   npm run simulator -- --mode offline        (tidak mengirim apa pun; tunggu sekitar 3 menit)
import { META_SENSOR, URUTAN_SENSOR } from "../src/lib/domain/sensor";

const argv = process.argv.slice(2);
const opsi = (nama: string, awal: string) => {
  const i = argv.indexOf(`--${nama}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : awal;
};
const ada = (nama: string) => argv.includes(`--${nama}`);

const mode = opsi("mode", "normal"); // normal | error | stale | offline
const url = opsi("url", "http://localhost:3000") + "/api/telemetri";
const device = opsi("device", "esp32-nft-01");
const interval = Number(opsi("interval", "5"));
const umurMenit = Number(opsi("umur-menit", "6"));
const sensorError = opsi("sensor", "ph"); // kunci payload yang dirusak pada mode error
const token = process.env.TELEMETRY_TOKEN ?? "";

const tengah: Record<string, number> = { ph: 6.1, ec: 1.6, suhu_air: 24, level_air: 30, suhu_udara: 27, kelembapan: 68, cahaya: 11000 };

function pesan(): Record<string, unknown> {
  const ts = mode === "stale" ? new Date(Date.now() - umurMenit * 60000) : new Date();
  const p: Record<string, unknown> = { schema_version: 1, device_id: device, ts: ts.toISOString() };
  for (const j of URUTAN_SENSOR) {
    const k = META_SENSOR[j].kunciPayload;
    const v = tengah[k];
    p[k] = Number((v + (Math.random() - 0.5) * v * 0.02).toFixed(2));
  }
  if (mode === "error") p[sensorError] = sensorError === "level_air" ? -5 : 99; // di luar rentang valid
  return p;
}

async function kirim() {
  if (mode === "offline") {
    console.log("[simulator] mode offline: tidak mengirim data. Tunggu ±3 menit lalu buka Dashboard.");
    return;
  }
  const p = pesan();
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-device-token": token }, body: JSON.stringify(p) });
  console.log(`[simulator] ${new Date().toLocaleTimeString("en-GB")} ${mode} -> ${res.status} ${await res.text()}`);
}

(async () => {
  await kirim();
  if (ada("once") || mode === "offline") return;
  setInterval(() => kirim().catch((e) => console.error(e.message)), interval * 1000);
})();

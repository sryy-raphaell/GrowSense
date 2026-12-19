// Pengujian integrasi UC-01 terhadap PostgreSQL sungguhan (TEST_DATABASE_URL).
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { siapkanDbUji } from "./setup";

siapkanDbUji();
const { db } = await import("@/lib/db");
const { seed, DEVICE_ID, AKUN_UJI } = await import("../prisma/seed");
const { terimaTelemetri } = await import("@/lib/telemetri");
const { ambilDashboard, ambilRiwayat } = await import("@/lib/pemantauan");
const { prosesLogin, sesiDariToken } = await import("@/lib/auth");

let instalasiId = "";
const pesan = (ts: Date, ubah: Record<string, unknown> = {}) => ({
  schema_version: 1, device_id: DEVICE_ID, ts: ts.toISOString(),
  ph: 6.2, ec: 1.8, suhu_air: 24.5, level_air: 30, suhu_udara: 27.1, kelembapan: 68, cahaya: 14200, ...ubah,
});
const kartu = async (jenis: string, sekarang = new Date()) =>
  (await ambilDashboard(instalasiId, sekarang)).kartu.find((k) => k.jenis === jenis)!;

beforeAll(async () => {
  await seed(process.env.TEST_DATABASE_URL, 2);
  instalasiId = (await db.instalasiNft.findFirstOrThrow()).id;
});
afterAll(async () => { await db.$disconnect(); });

describe("UC-01 langkah 1-5: telemetri (FR-01, FR-02, FR-16)", () => {
  it("TC-01 pesan valid disimpan, sensor NORMAL, perangkat ONLINE", async () => {
    const sebelum = await db.pembacaanSensor.count();
    const hasil = await terimaTelemetri(pesan(new Date()));
    expect(hasil).toMatchObject({ ok: true, disimpan: 7, error: [] });
    expect(await db.pembacaanSensor.count()).toBe(sebelum + 7);
    const d = await ambilDashboard(instalasiId);
    expect(d.perangkat?.offline).toBe(false);
    expect(d.kartu.every((k) => k.status === "NORMAL")).toBe(true);
    expect(d.kartu.find((k) => k.jenis === "PH")?.nilaiTeks).toBe("6,2");
  });

  it("TC-02 pH di luar rentang: sensor ERROR, nilai tidak disimpan, satu notifikasi KRITIS", async () => {
    const sebelum = await db.pembacaanSensor.count();
    const hasil = await terimaTelemetri(pesan(new Date(), { ph: 15.2 }));
    expect(hasil).toMatchObject({ ok: true, disimpan: 6, error: ["PH"] });
    expect(await db.pembacaanSensor.count()).toBe(sebelum + 6);
    const sensor = await db.sensor.findFirstOrThrow({ where: { jenisSensor: "PH" } });
    expect(sensor.statusSensor).toBe("ERROR");
    const notif = await db.notifikasi.findMany({ where: { jenisKejadian: "SENSOR_ERROR" } });
    expect(notif).toHaveLength(1);
    expect(notif[0].tingkat).toBe("KRITIS");
    const k = await kartu("PH");
    expect(k.status).toBe("ERROR");
    expect(k.nilaiTeks).toBeNull();
  });

  it("TC-03 kegagalan berulang tidak menggandakan notifikasi; pemulihan mengembalikan NORMAL", async () => {
    await terimaTelemetri(pesan(new Date(), { ph: null }));
    expect(await db.notifikasi.count({ where: { jenisKejadian: "SENSOR_ERROR" } })).toBe(1);
    const hasil = await terimaTelemetri(pesan(new Date(), { ph: 6.0 }));
    expect(hasil).toMatchObject({ ok: true, dipulihkan: ["PH"] });
    expect((await kartu("PH")).status).toBe("NORMAL");
  });

  it("TC-04 skema tidak valid ditolak (400) dan perangkat tidak dikenal 404", async () => {
    expect(await terimaTelemetri({ ...pesan(new Date()), device_id: undefined })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), kolom_asing: 1 })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), ts: "kemarin" })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), schema_version: 2 })).toMatchObject({ ok: false, status: 400 });
    expect(await terimaTelemetri({ ...pesan(new Date()), device_id: "tidak-ada" })).toMatchObject({ ok: false, status: 404 });
  });
});

describe("UC-01 langkah 7: status data (FR-12)", () => {
  it("TC-05 (7a) data lebih lama dari 2x interval ditandai tidak terbaru", async () => {
    const lama = new Date(Date.now() - 6 * 60000);
    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gt: new Date(lama.getTime() - 1000) } } });
    await terimaTelemetri(pesan(lama)); // perangkat online (pesan baru tiba) tetapi nilainya lama
    const d = await ambilDashboard(instalasiId);
    expect(d.perangkat?.offline).toBe(false);
    expect(d.kartu.find((k) => k.jenis === "PH")?.status).toBe("TIDAK_TERBARU");
    expect(d.kartu.find((k) => k.jenis === "SUHU_UDARA")?.status).toBe("NORMAL"); // interval 10 menit, 6 menit belum usang
    await terimaTelemetri(pesan(new Date()));
    expect((await kartu("PH")).status).toBe("NORMAL");
  });

  it("TC-06 (7b) perangkat tanpa pesan > 3 menit: OFFLINE, notifikasi sekali", async () => {
    const dulu = new Date(Date.now() - 10 * 60000);
    await db.perangkatKontrol.updateMany({ data: { waktuTerakhirTerhubung: dulu, statusKoneksi: "ONLINE" } });
    const d1 = await ambilDashboard(instalasiId);
    expect(d1.perangkat?.offline).toBe(true);
    expect(d1.kartu.find((k) => k.jenis === "PH")?.status).toBe("OFFLINE");
    expect(d1.kartu.find((k) => k.jenis === "PH")?.nilaiTeks).not.toBeNull(); // pembacaan terakhir tetap tampil
    await ambilDashboard(instalasiId);
    expect(await db.notifikasi.count({ where: { jenisKejadian: "PERANGKAT_OFFLINE" } })).toBe(1);
    expect((await db.perangkatKontrol.findFirstOrThrow()).statusKoneksi).toBe("OFFLINE");
    await terimaTelemetri(pesan(new Date()));
    expect((await ambilDashboard(instalasiId)).perangkat?.offline).toBe(false);
  });
});

describe("UC-01 langkah 6: login (FR-17)", () => {
  const owner = AKUN_UJI.owner;
  it("TC-07 login benar membuat sesi 60 menit; sesi kedaluwarsa ditolak", async () => {
    const t = new Date();
    const r = await prosesLogin(owner.email, owner.sandi, t);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect((r.kedaluwarsa.getTime() - t.getTime()) / 60000).toBe(60);
    expect((await sesiDariToken(r.token, t))?.pengguna.peran).toBe("OWNER");
    expect(await sesiDariToken(r.token, new Date(t.getTime() + 61 * 60000))).toBeNull();
    expect(await sesiDariToken("token-palsu", t)).toBeNull();
  });

  it("TC-08 (6a) tiga kali salah menunda login 5 menit; setelah itu berhasil", async () => {
    const email = "viewer@contoh.id";
    const t = new Date(Date.now() + 3600_000); // jendela waktu terpisah dari TC-07
    const a = await prosesLogin(email, "salah", t);
    expect(a).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 2 });
    const b = await prosesLogin(email, "salah", new Date(t.getTime() + 1000));
    expect(b).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 1 });
    const c = await prosesLogin(email, "salah", new Date(t.getTime() + 2000));
    expect(c).toMatchObject({ ok: false, alasan: "DITUNDA" });
    const d = await prosesLogin(email, AKUN_UJI.viewer.sandi, new Date(t.getTime() + 60_000)); // sandi benar tetap ditolak
    expect(d).toMatchObject({ ok: false, alasan: "DITUNDA" });
    const e = await prosesLogin(email, AKUN_UJI.viewer.sandi, new Date(t.getTime() + 2000 + 301_000));
    expect(e.ok).toBe(true);
  });

  it("TC-09 email tidak terdaftar memberi respons yang sama dengan sandi salah", async () => {
    const r = await prosesLogin("tidak-ada@contoh.id", "apa-saja", new Date(Date.now() + 7200_000));
    expect(r).toMatchObject({ ok: false, alasan: "SALAH", sisaPercobaan: 2 });
  });
});

describe("UC-01 langkah 9: riwayat (FR-14)", () => {
  it("TC-10 setiap rentang mengembalikan titik terurut; 1 jam memakai data mentah", async () => {
    const t1 = await ambilRiwayat(instalasiId, "PH", "1j");
    const t24 = await ambilRiwayat(instalasiId, "PH", "24j");
    expect(t1.length).toBeGreaterThan(20);
    expect(t1.length).toBeLessThanOrEqual(80);
    expect(t24.length).toBeGreaterThan(100);
    expect(t24.length).toBeLessThanOrEqual(290);
    for (const arr of [t1, t24]) {
      for (let i = 1; i < arr.length; i++) expect(arr[i].waktu.getTime()).toBeGreaterThanOrEqual(arr[i - 1].waktu.getTime());
      expect(arr.every((p) => p.min <= p.rata && p.rata <= p.maks)).toBe(true);
    }
  });

  it("TC-11 (9a) tidak ada data pada rentang: hasil kosong", async () => {
    await db.pembacaanSensor.deleteMany({});
    expect(await ambilRiwayat(instalasiId, "PH", "7h")).toEqual([]);
    expect(await ambilRiwayat(instalasiId, "PH", "1j")).toEqual([]);
  });
});

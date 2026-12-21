import { describe, expect, it } from "vitest";
import { dataTidakTerbaru, nilaiValid, perangkatOffline, statusTampil, TINGGI_TANDON_CM } from "@/lib/domain/sensor";
import { hitungStatusLogin, MAKS_GAGAL, TUNDA_DETIK } from "@/lib/domain/login";

const t0 = new Date("2026-12-13T07:00:00Z");
const detik = (n: number) => new Date(t0.getTime() + n * 1000);

describe("FR-16 rentang valid", () => {
  it("menerima nilai di dalam rentang dan batasnya", () => {
    expect(nilaiValid("PH", 6.2)).toBe(true);
    expect(nilaiValid("PH", 0)).toBe(true);
    expect(nilaiValid("PH", 14)).toBe(true);
  });
  it("menolak di luar rentang, null, NaN, dan tak hingga", () => {
    expect(nilaiValid("PH", 14.1)).toBe(false);
    expect(nilaiValid("PH", -0.1)).toBe(false);
    expect(nilaiValid("PH", null)).toBe(false);
    expect(nilaiValid("PH", Number.NaN)).toBe(false);
    expect(nilaiValid("TDS_EC", Infinity)).toBe(false);
    expect(nilaiValid("LEVEL_AIR", TINGGI_TANDON_CM + 1)).toBe(false);
  });
});

describe("FR-12 data tidak terbaru (lebih dari 2x interval)", () => {
  it("tepat 2x interval masih terbaru, lebih dari itu tidak", () => {
    expect(dataTidakTerbaru(t0, 60, detik(120))).toBe(false);
    expect(dataTidakTerbaru(t0, 60, detik(121))).toBe(true);
    expect(dataTidakTerbaru(t0, 600, detik(1200))).toBe(false);
    expect(dataTidakTerbaru(t0, 600, detik(1201))).toBe(true);
  });
  it("status tampil: ERROR menang atas offline dan usang", () => {
    const dasar = { waktuBaca: t0, intervalDetik: 60, sekarang: detik(500) };
    expect(statusTampil({ ...dasar, statusSensor: "ERROR", perangkatOffline: true })).toBe("ERROR");
    expect(statusTampil({ ...dasar, statusSensor: "NORMAL", perangkatOffline: true })).toBe("OFFLINE");
    expect(statusTampil({ ...dasar, statusSensor: "NORMAL" })).toBe("TIDAK_TERBARU");
    expect(statusTampil({ ...dasar, sekarang: detik(30), statusSensor: "NORMAL" })).toBe("NORMAL");
    expect(statusTampil({ ...dasar, waktuBaca: null, statusSensor: "NORMAL" })).toBe("BELUM_ADA");
  });
  it("perangkat offline setelah 3 menit tanpa pesan", () => {
    expect(perangkatOffline(t0, detik(179))).toBe(false);
    expect(perangkatOffline(t0, detik(181))).toBe(true);
    expect(perangkatOffline(null, t0)).toBe(true);
  });
});

describe("FR-17 penundaan login", () => {
  const gagal = (s: number) => ({ berhasil: false, waktu: detik(s) });
  it("tanpa riwayat: 3 percobaan tersisa", () => {
    expect(hitungStatusLogin([], t0)).toEqual({ ditunda: false, sisaDetik: 0, sisaPercobaan: MAKS_GAGAL });
  });
  it("dua gagal: sisa 1 percobaan", () => {
    expect(hitungStatusLogin([gagal(0), gagal(10)], detik(20)).sisaPercobaan).toBe(1);
  });
  it("tiga gagal beruntun: ditunda sampai 5 menit dari kegagalan terakhir", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), gagal(20)], detik(30));
    expect(s.ditunda).toBe(true);
    expect(s.sisaDetik).toBe(TUNDA_DETIK - 10);
  });
  it("setelah 5 menit penundaan berakhir dan hitungan mulai ulang", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), gagal(20)], detik(20 + TUNDA_DETIK + 1));
    expect(s.ditunda).toBe(false);
    expect(s.sisaPercobaan).toBe(MAKS_GAGAL);
  });
  it("login berhasil di antara kegagalan mereset hitungan", () => {
    const s = hitungStatusLogin([gagal(0), gagal(10), { berhasil: true, waktu: detik(20) }, gagal(25)], detik(30));
    expect(s.sisaPercobaan).toBe(2);
  });
});

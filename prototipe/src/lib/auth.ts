// Pengelola Autentikasi (FR-17): kredensial dibandingkan dengan hash, sesi 60 menit,
// penundaan login 5 menit setelah 3 kali gagal berturut-turut, peran Owner dan Viewer.
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { hitungStatusLogin, SESI_MENIT, TUNDA_DETIK } from "./domain/login";

export const NAMA_COOKIE = "gs_sesi";
const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
// Hash tiruan agar waktu respons sama untuk email yang tidak terdaftar.
const HASH_TIRUAN = bcrypt.hashSync("tidak-dipakai", 10);

export type HasilLogin =
  | { ok: true; token: string; kedaluwarsa: Date; penggunaId: string }
  | { ok: false; alasan: "SALAH"; sisaPercobaan: number }
  | { ok: false; alasan: "DITUNDA"; sisaDetik: number };

export async function prosesLogin(emailMentah: string, sandi: string, sekarang = new Date()): Promise<HasilLogin> {
  const email = emailMentah.trim().toLowerCase();
  const batas = new Date(sekarang.getTime() - (TUNDA_DETIK + 1) * 1000);
  const riwayat = await db.percobaanLogin.findMany({
    where: { emailDicoba: email, waktuPercobaan: { gte: batas } },
    orderBy: { waktuPercobaan: "desc" },
    take: 20,
  });
  const percobaan = riwayat.map((r) => ({ berhasil: r.berhasil, waktu: r.waktuPercobaan }));
  const sebelum = hitungStatusLogin(percobaan, sekarang);
  if (sebelum.ditunda) return { ok: false, alasan: "DITUNDA", sisaDetik: sebelum.sisaDetik };

  const pengguna = await db.pengguna.findUnique({ where: { email } });
  const cocok = await bcrypt.compare(sandi, pengguna?.passwordHash ?? HASH_TIRUAN);
  const berhasil = Boolean(pengguna) && cocok;
  await db.percobaanLogin.create({
    data: { penggunaId: pengguna?.id ?? null, emailDicoba: email, berhasil, waktuPercobaan: sekarang },
  });

  if (!berhasil || !pengguna) {
    const sesudah = hitungStatusLogin([...percobaan, { berhasil: false, waktu: sekarang }], sekarang);
    if (sesudah.ditunda) return { ok: false, alasan: "DITUNDA", sisaDetik: sesudah.sisaDetik };
    return { ok: false, alasan: "SALAH", sisaPercobaan: sesudah.sisaPercobaan };
  }

  const token = randomBytes(32).toString("base64url");
  const kedaluwarsa = new Date(sekarang.getTime() + SESI_MENIT * 60 * 1000);
  await db.sesiLogin.create({
    data: { penggunaId: pengguna.id, tokenHash: sha256(token), dibuatPada: sekarang, kedaluwarsaPada: kedaluwarsa },
  });
  return { ok: true, token, kedaluwarsa, penggunaId: pengguna.id };
}

export async function sesiDariToken(token: string | undefined | null, sekarang = new Date()) {
  if (!token) return null;
  const sesi = await db.sesiLogin.findFirst({
    where: { tokenHash: sha256(token), kedaluwarsaPada: { gt: sekarang } },
    include: { pengguna: true },
  });
  return sesi ? { sesiId: sesi.id, pengguna: sesi.pengguna } : null;
}

export async function akhiriSesiToken(token: string | undefined | null) {
  if (!token) return;
  await db.sesiLogin.deleteMany({ where: { tokenHash: sha256(token) } });
}

export function bisaKontrol(peran: "OWNER" | "VIEWER") {
  return peran === "OWNER";
}

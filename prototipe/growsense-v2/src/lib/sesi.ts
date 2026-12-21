// Penghubung sesi dengan cookie Next.js (hanya dipakai dari server component, action, dan route handler).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NAMA_COOKIE, akhiriSesiToken, sesiDariToken } from "./auth";

export async function setCookieSesi(token: string, kedaluwarsa: Date) {
  (await cookies()).set(NAMA_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: kedaluwarsa,
  });
}

export async function ambilSesi() {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  return sesiDariToken(token);
}

export async function wajibLogin() {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/login");
  return sesi;
}

export async function keluar() {
  const jar = await cookies();
  await akhiriSesiToken(jar.get(NAMA_COOKIE)?.value);
  jar.delete(NAMA_COOKIE);
}

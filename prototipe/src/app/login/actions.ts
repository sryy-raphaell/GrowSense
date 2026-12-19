"use server";
import { redirect } from "next/navigation";
import { prosesLogin } from "@/lib/auth";
import { setCookieSesi } from "@/lib/sesi";
import type { StateLogin } from "./state";

export async function masukAction(_prev: StateLogin, formData: FormData): Promise<StateLogin> {
  const email = String(formData.get("email") ?? "");
  const sandi = String(formData.get("sandi") ?? "");
  if (!email.trim() || !sandi) {
    return { jenis: "KOSONG", pesan: "Isi email dan kata sandi terlebih dahulu.", email, sisaDetik: 0 };
  }
  const hasil = await prosesLogin(email, sandi);
  if (hasil.ok) {
    await setCookieSesi(hasil.token, hasil.kedaluwarsa);
    redirect("/dashboard");
  }
  if (hasil.alasan === "DITUNDA") {
    return {
      jenis: "DITUNDA",
      pesan: "Terlalu banyak percobaan. Login ditunda sementara.",
      email,
      sisaDetik: hasil.sisaDetik,
    };
  }
  return {
    jenis: "SALAH",
    pesan: `Email atau kata sandi salah. Sisa percobaan: ${hasil.sisaPercobaan}. Periksa isian lalu coba lagi.`,
    email,
    sisaDetik: 0,
  };
}

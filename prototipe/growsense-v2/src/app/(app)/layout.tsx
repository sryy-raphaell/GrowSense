import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibLogin, keluar } from "@/lib/sesi";
import { Ikon } from "@/components/Ikon";
import { NavLink } from "@/components/NavLink";

async function keluarAction() {
  "use server";
  await keluar();
  redirect("/login");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { pengguna } = await wajibLogin();
  return (
    <>
      <header className="header">
        <div className="header-isi">
          <span className="logo"><Ikon nama="daun" />GrowSense</span>
          <nav className="nav" aria-label="Utama">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/riwayat">Riwayat</NavLink>
            <NavLink href="/notifikasi">Notifikasi</NavLink>
          </nav>
          <div className="akun">
            <span>{pengguna.nama} ({pengguna.peran === "OWNER" ? "Pemilik" : "Viewer"})</span>
            <Link className="tautan-header" href="/bantuan"><Ikon nama="bantuan" />Bantuan</Link>
            <form action={keluarAction}>
              <button type="submit" className="btn sekunder">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main id="konten" tabIndex={-1}>{children}</main>
    </>
  );
}

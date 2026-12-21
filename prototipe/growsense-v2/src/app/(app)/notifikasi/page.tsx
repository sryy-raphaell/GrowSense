import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/sesi";
import { db } from "@/lib/db";
import { formatTanggalJam } from "@/lib/domain/sensor";
import { Ikon } from "@/components/Ikon";

export const metadata = { title: "Notifikasi" };
export const dynamic = "force-dynamic";

async function tandaiDibaca(form: FormData) {
  "use server";
  const { pengguna } = await wajibLogin();
  // penggunaId ikut disaring agar notifikasi milik orang lain tidak bisa diubah.
  await db.notifikasi.updateMany({
    where: { id: String(form.get("id")), penggunaId: pengguna.id, waktuTanggapan: null },
    data: { waktuTanggapan: new Date() },
  });
  revalidatePath("/notifikasi");
}

export default async function Notifikasi() {
  const { pengguna } = await wajibLogin();
  const daftar = await db.notifikasi.findMany({ where: { penggunaId: pengguna.id }, orderBy: { waktuKirim: "desc" }, take: 50 });
  const belum = daftar.filter((n) => !n.waktuTanggapan).length;
  return (
    <>
      <p className="eyebrow">Pusat notifikasi</p>
      <h1>Notifikasi</h1>
      <p className="sub">Lihat pembaruan pemantauan dan peringatan dari kebun Anda.</p>
      {daftar.length === 0 ? (
        <div className="kosong">
          <span className="lencana" style={{ display: "inline-flex" }}><Ikon nama="lonceng" /></span>
          <h2>Belum ada notifikasi</h2>
          <p className="sub">Pembaruan dan peringatan kebun akan muncul di sini.</p>
        </div>
      ) : (
        <>
          <h2>Kotak masuk <span className="chip ok">{belum} belum dibaca</span></h2>
          {daftar.map((n) => (
            <article key={n.id} className="kartu notif">
              <span className="lencana"><Ikon nama="lonceng" /></span>
              <div>
                <p><strong>{n.penyebab}</strong></p>
                <p className="sub">{n.saranTindakan} · {formatTanggalJam(n.waktuKirim)} WIB</p>
              </div>
              {!n.waktuTanggapan && (
                <form action={tandaiDibaca}>
                  <input type="hidden" name="id" value={n.id} />
                  <button className="btn sekunder" type="submit"><Ikon nama="cek" />Tandai sudah dibaca</button>
                </form>
              )}
            </article>
          ))}
        </>
      )}
    </>
  );
}

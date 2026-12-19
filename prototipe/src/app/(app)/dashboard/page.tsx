import { wajibLogin } from "@/lib/sesi";
import { ambilDashboard, NAMA_SUMBER_DAYA } from "@/lib/pemantauan";
import { formatJam, formatTanggalJam } from "@/lib/domain/sensor";
import { StatusChip, kelasKartu } from "@/components/StatusChip";
import { AutoRefresh } from "@/components/AutoRefresh";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { pengguna } = await wajibLogin();
  const d = await ambilDashboard(pengguna.instalasiId);
  const offline = d.perangkat?.offline ?? true;
  const tidakTerbaru = d.kartu.filter((k) => k.status === "TIDAK_TERBARU");
  const error = d.kartu.filter((k) => k.status === "ERROR");
  const ringkasan = `Perangkat ${offline ? "offline" : "online"}. ${d.jumlahMasalah} sensor perlu perhatian.`;

  return (
    <>
      <h1>Dashboard</h1>

      <div className="strip">
        <span>{d.namaInstalasi}</span>
        <span>Perangkat: {offline ? "(!) Offline" : "(OK) Online"}</span>
        <span>
          Pembacaan terakhir: {d.perangkat?.waktuTerakhir ? `${formatJam(d.perangkat.waktuTerakhir)} WIB` : "belum ada"}
        </span>
        <span>Diperbarui tiap 1 menit (tampil {formatJam(d.sekarang)} WIB)</span>
        <AutoRefresh ringkasan={ringkasan} />
      </div>

      {offline && (
        <div className="banner warn" role="status" data-testid="banner-offline">
          (!) Perangkat tidak terhubung
          {d.perangkat?.waktuTerakhir ? ` sejak ${formatJam(d.perangkat.waktuTerakhir)} WIB` : ""}. Nilai di bawah adalah
          pembacaan terakhir. Notifikasi telah dikirim ke Pemilik.
        </div>
      )}
      {!offline && tidakTerbaru.length > 0 && (
        <div className="banner warn" role="status" data-testid="banner-tidak-terbaru">
          (!) Sebagian data lebih lama dari dua kali interval pembacaan: {tidakTerbaru.map((k) => k.label).join(", ")}.
          Waktu pembacaan terakhir ditampilkan pada kartu terkait.
        </div>
      )}
      {error.map((k) => (
        <div key={k.jenis} className="banner err" role="alert" data-testid="banner-error">
          (X) Sensor {k.label} error. Aksi otomatis yang bergantung pada sensor ini dihentikan sampai sensor pulih.
          Periksa sensor {k.label}.
        </div>
      ))}

      <h2>Kondisi terkini</h2>
      <ul className="grid" aria-label="Kondisi terkini sensor">
        {d.kartu.map((k) => (
          <li key={k.jenis}>
            <article className={`kartu ${kelasKartu(k.status)}`} aria-labelledby={`s-${k.jenis}`} data-testid={`kartu-${k.jenis}`}>
              <h3 id={`s-${k.jenis}`}>{k.label}</h3>
              <p className="nilai">
                {k.nilaiTeks ?? "--"}
                {k.nilaiTeks && k.satuan ? <small>{k.satuan}</small> : null}
              </p>
              <p><StatusChip status={k.status} /></p>
              {k.target && <p className="sub">{k.target}</p>}
              {k.status !== "NORMAL" && k.status !== "ERROR" && k.waktuBaca && (
                <p className="sub">Pembacaan terakhir {formatJam(k.waktuBaca)} WIB</p>
              )}
              {k.status === "ERROR" && <p className="sub">Nilai tidak ditampilkan</p>}
            </article>
          </li>
        ))}
        <li>
          <article className="kartu" aria-labelledby="s-daya" data-testid="kartu-DAYA">
            <h3 id="s-daya">Status daya</h3>
            <p className="nilai" style={{ fontSize: "1.4rem" }}>{d.daya ? NAMA_SUMBER_DAYA[d.daya.sumber] ?? d.daya.sumber : "--"}</p>
            {d.daya?.kapasitasBaterai != null && <p className="sub">Baterai {d.daya.kapasitasBaterai} %</p>}
            <p><span className="chip ok">(OK) Tercatat</span></p>
          </article>
        </li>
      </ul>

      <div className="dua-kolom">
        <section className="panel" aria-labelledby="h-aktuator">
          <h2 id="h-aktuator">Status aktuator</h2>
          <dl>
            {d.aktuator.map((a) => (
              <div key={a.jenis} style={{ display: "contents" }}>
                <dt>{a.jenis}</dt>
                <dd>{a.status}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel" aria-labelledby="h-deteksi">
          <h2 id="h-deteksi">Deteksi daun terbaru</h2>
          {d.deteksi ? (
            <dl>
              <dt>Waktu</dt><dd>{formatTanggalJam(d.deteksi.waktu)} WIB</dd>
              <dt>Kelas</dt><dd>{d.deteksi.kelas}</dd>
              <dt>Keyakinan</dt><dd>{Math.round(d.deteksi.keyakinan * 100)} %</dd>
            </dl>
          ) : (
            <p>Belum ada hasil deteksi.</p>
          )}
          <p className="gambar-ph" role="img" aria-label="Gambar daun terbaru belum tersedia pada prototipe">[Gambar daun belum tersedia pada prototipe]</p>
        </section>
      </div>
      <p className="sub">Nilai target mengikuti Setpoint aktif. Data ditampilkan dalam WIB.</p>
    </>
  );
}

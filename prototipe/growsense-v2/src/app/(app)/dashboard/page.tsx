import { wajibLogin } from "@/lib/sesi";
import { ambilDashboard, NAMA_SUMBER_DAYA } from "@/lib/pemantauan";
import { formatJam, formatTanggalJam } from "@/lib/domain/sensor";
import { StatusChip, kelasKartu } from "@/components/StatusChip";
import { Ikon } from "@/components/Ikon";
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
      <div className="hero">
        <div>
          <p className="eyebrow">Ringkasan kebun</p>
          <h1>{d.namaInstalasi}</h1>
          <p className="redup">Pemantauan larutan dan lingkungan tanaman</p>
        </div>
        <div className="kanan">
          <span className={`chip ${offline ? "warn" : "ok"}`}><Ikon nama={offline ? "seru" : "cek"} />Perangkat {offline ? "offline" : "online"}</span>
          <span>Pembacaan terakhir: {d.perangkat?.waktuTerakhir ? `${formatJam(d.perangkat.waktuTerakhir)} WIB` : "belum ada"}</span>
          <span className="redup">Data diperbarui tiap 1 menit</span>
          <AutoRefresh ringkasan={ringkasan} />
        </div>
      </div>

      {offline && (
        <div className="banner warn" role="status" data-testid="banner-offline">
          Perangkat tidak terhubung
          {d.perangkat?.waktuTerakhir ? ` sejak ${formatJam(d.perangkat.waktuTerakhir)} WIB` : ""}. Nilai di bawah adalah
          pembacaan terakhir. Notifikasi telah dikirim ke Pemilik.
        </div>
      )}
      {!offline && tidakTerbaru.length > 0 && (
        <div className="banner warn" role="status" data-testid="banner-tidak-terbaru">
          Sebagian data lebih lama dari dua kali interval pembacaan: {tidakTerbaru.map((k) => k.label).join(", ")}.
          Waktu pembacaan terakhir ditampilkan pada kartu terkait.
        </div>
      )}
      {error.map((k) => (
        <div key={k.jenis} className="banner err" role="alert" data-testid="banner-error">
          Sensor {k.label} error. Aksi otomatis yang bergantung pada sensor ini dihentikan sampai sensor pulih.
          Periksa sensor {k.label}.
        </div>
      ))}

      <div className="judul-baris">
        <h2>Kondisi terkini</h2>
        <span className="sub">{d.kartu.length + 1} indikator pemantauan</span>
      </div>
      <ul className="grid" aria-label="Kondisi terkini sensor">
        {d.kartu.map((k) => (
          <li key={k.jenis}>
            <article className={`kartu ${kelasKartu(k.status)}`} aria-labelledby={`s-${k.jenis}`} data-testid={`kartu-${k.jenis}`}>
              <div className="kartu-atas">
                <h3 id={`s-${k.jenis}`}>{k.label}</h3>
                <span className="lencana"><Ikon nama={k.jenis} /></span>
              </div>
              <p className="nilai">
                {k.nilaiTeks ?? "--"}
                {k.nilaiTeks && k.satuan ? <small>{k.satuan}</small> : null}
              </p>
              <div className="kartu-bawah">
                <StatusChip status={k.status} />
                {k.target && <p className="sub">{k.target}</p>}
              </div>
              {k.status !== "NORMAL" && k.status !== "ERROR" && k.waktuBaca && (
                <p className="sub">Pembacaan terakhir {formatJam(k.waktuBaca)} WIB</p>
              )}
              {k.status === "ERROR" && <p className="sub">Nilai tidak ditampilkan</p>}
            </article>
          </li>
        ))}
        <li>
          <article className="kartu" aria-labelledby="s-daya" data-testid="kartu-DAYA">
            <div className="kartu-atas">
              <h3 id="s-daya">Status daya</h3>
              <span className="lencana"><Ikon nama="daya" /></span>
            </div>
            <p className="nilai" style={{ fontSize: "1.4rem" }}>{d.daya ? NAMA_SUMBER_DAYA[d.daya.sumber] ?? d.daya.sumber : "--"}</p>
            {d.daya?.kapasitasBaterai != null && <p className="sub">Baterai {d.daya.kapasitasBaterai} %</p>}
            <p><span className="chip ok"><Ikon nama="cek" />Tercatat</span></p>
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
                <dd><span className={`chip ${/MATI|OFF/i.test(a.status) ? "mati" : "ok"}`}>{a.status}</span></dd>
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

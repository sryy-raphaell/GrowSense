import { wajibLogin } from "@/lib/sesi";
import {
  RENTANG, KODE_RENTANG, ambilRiwayat, ambilTargetSetpoint, rentangValid, sensorValid,
} from "@/lib/pemantauan";
import { META_SENSOR, URUTAN_SENSOR, formatNilai, formatTanggalJam } from "@/lib/domain/sensor";
import { GrafikGaris } from "@/components/GrafikGaris";
import { TabelRiwayat } from "@/components/TabelRiwayat";

export const metadata = { title: "Riwayat" };
export const dynamic = "force-dynamic";

export default async function Riwayat({ searchParams }: { searchParams: Promise<{ sensor?: string; rentang?: string }> }) {
  const { pengguna } = await wajibLogin();
  const sp = await searchParams;
  const jenis = sensorValid(sp.sensor);
  const rentang = rentangValid(sp.rentang);
  const meta = META_SENSOR[jenis];
  const titik = await ambilRiwayat(pengguna.instalasiId, jenis, rentang);
  const target = await ambilTargetSetpoint(pengguna.instalasiId, jenis);
  const bisaUnduh = pengguna.peran === "OWNER";
  const label = `${meta.label} ${RENTANG[rentang].label} terakhir`;
  const baris = titik.map((t) => ({
    waktu: formatTanggalJam(t.waktu),
    rata: formatNilai(jenis, t.rata),
    min: formatNilai(jenis, t.min),
    maks: formatNilai(jenis, t.maks),
    n: t.n,
  }));
  const qs = `sensor=${jenis}&rentang=${rentang}`;

  return (
    <>
      <p className="eyebrow">Pemantauan kebun</p>
      <h1>Riwayat dan grafik</h1>
      <p className="sub">Pantau perubahan sensor dalam rentang waktu pilihan.</p>

      <form method="get" className="filter" aria-label="Filter riwayat">
        <div className="bidang">
          <label htmlFor="sensor">Sensor</label>
          <select id="sensor" name="sensor" defaultValue={jenis}>
            {URUTAN_SENSOR.map((j) => (
              <option key={j} value={j}>{META_SENSOR[j].label}</option>
            ))}
          </select>
        </div>
        <fieldset className="rentang">
          <legend>Rentang waktu</legend>
          <div className="radio-grup">
            {KODE_RENTANG.map((k) => (
              <label key={k}>
                <input type="radio" name="rentang" value={k} defaultChecked={k === rentang} />
                {RENTANG[k].label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn">Tampilkan</button>
      </form>

      {titik.length === 0 ? (
        <div className="banner info" role="status" data-testid="data-kosong">
          Tidak ada data pada rentang ini. Coba pilih rentang yang lebih panjang atau periksa koneksi perangkat di Dashboard.
        </div>
      ) : (
        <>
          <div className="chart-wrap" data-testid="grafik">
            <h2>Tren {meta.label}</h2>
            <p className="sub">{RENTANG[rentang].label} terakhir · {meta.label} terakhir: <strong>{formatNilai(jenis, titik[titik.length - 1].rata)} {meta.satuan}</strong></p>
            <GrafikGaris
              titik={titik}
              jenis={jenis}
              target={target}
              judul={`Grafik garis ${label}`}
              deskripsi={`${titik.length} titik data. Nilai terakhir ${formatNilai(jenis, titik[titik.length - 1].rata)} ${meta.satuan}. Terendah ${formatNilai(jenis, Math.min(...titik.map((t) => t.min)))}, tertinggi ${formatNilai(jenis, Math.max(...titik.map((t) => t.maks)))}. Data lengkap tersedia pada tabel.`}
            />
          </div>
          <div className="aksi">
            <TabelRiwayat baris={baris} satuan={meta.satuan} label={label} />
            {bisaUnduh ? (
              <a className="btn sekunder" href={`/api/riwayat/csv?${qs}`}>Unduh CSV</a>
            ) : null}
          </div>
          {!bisaUnduh && <p className="sub">Unduhan hanya tersedia untuk Pemilik.</p>}
        </>
      )}
    </>
  );
}

import Link from "next/link";

export const metadata = { title: "Bantuan" };

export default function Bantuan() {
  return (
    <>
      <header className="header">
        <div className="header-isi">
          <span className="logo">GrowSense</span>
          <nav className="nav" aria-label="Utama">
            <Link className="tautan-header" href="/dashboard">Dashboard</Link>
          </nav>
          <Link className="tautan-header" href="/bantuan" aria-current="page">Bantuan</Link>
        </div>
      </header>
      <main id="konten" tabIndex={-1}>
        <h1>Bantuan</h1>
        <h2>Arti status pada kartu sensor</h2>
        <ul>
          <li><strong>(OK) Normal</strong>: pembacaan terbaru dan di dalam rentang valid.</li>
          <li><strong>(!) Data tidak terbaru</strong>: pembacaan terakhir lebih lama dari dua kali interval pembacaan sensor.</li>
          <li><strong>(!) Offline</strong>: perangkat tidak mengirim data. Nilai yang tampil adalah pembacaan terakhir.</li>
          <li><strong>(X) Sensor error</strong>: nilai di luar rentang valid atau tidak terbaca. Aksi otomatis yang bergantung pada sensor ini dihentikan.</li>
        </ul>
        <h2>Login</h2>
        <p>Setelah 3 kali salah berturut-turut, login ditunda 5 menit. Sesi berlaku 60 menit.</p>
        <p><Link href="/dashboard">Kembali ke Dashboard</Link></p>
      </main>
    </>
  );
}

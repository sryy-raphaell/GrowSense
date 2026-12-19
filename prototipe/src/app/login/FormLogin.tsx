"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { masukAction } from "./actions";
import { stateAwal } from "./state";

function format(detik: number) {
  const m = Math.floor(detik / 60), s = detik % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FormLogin() {
  const [state, aksi, pending] = useActionState(masukAction, stateAwal);
  const [tampil, setTampil] = useState(false);
  const [sisa, setSisa] = useState(state.sisaDetik);
  const galatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSisa(state.sisaDetik);
    if (state.jenis !== "AWAL") galatRef.current?.focus(); // pindahkan fokus ke pesan galat (3.3.1)
  }, [state]);

  useEffect(() => {
    if (sisa <= 0) return;
    const id = setInterval(() => setSisa((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sisa > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const ditunda = state.jenis === "DITUNDA" && sisa > 0;
  const adaGalat = state.jenis === "KOSONG" || state.jenis === "SALAH" || state.jenis === "DITUNDA";

  return (
    <form action={aksi} className="form" aria-labelledby="judul-login">
      <p className="merek">GrowSense</p>
      <h1 id="judul-login">Masuk ke dashboard</h1>

      {adaGalat && (
        <div
          ref={galatRef}
          id="galat-login"
          tabIndex={-1}
          role="alert"
          className={`banner ${state.jenis === "DITUNDA" ? "warn" : "err"}`}
        >
          {state.jenis === "DITUNDA"
            ? `(!) ${state.pesan} ${sisa > 0 ? "Coba lagi setelah hitung mundur selesai." : "Anda dapat mencoba lagi sekarang."}`
            : `(X) ${state.pesan}`}
        </div>
      )}

      <div className="bidang">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required
          defaultValue={state.email} aria-invalid={adaGalat || undefined}
          aria-describedby={adaGalat ? "galat-login" : undefined} />
      </div>
      <div className="bidang">
        <label htmlFor="sandi">Kata sandi</label>
        <input id="sandi" name="sandi" type={tampil ? "text" : "password"} autoComplete="current-password" required
          aria-invalid={adaGalat || undefined} aria-describedby={adaGalat ? "galat-login" : undefined} />
        <div className="cek">
          <input id="tampil" type="checkbox" checked={tampil} onChange={(e) => setTampil(e.target.checked)} />
          <label htmlFor="tampil" style={{ margin: 0, fontWeight: 400 }}>Tampilkan kata sandi</label>
        </div>
      </div>

      <button type="submit" className="btn" style={{ width: "100%" }} disabled={pending || ditunda}>
        {ditunda ? `Masuk (tersedia dalam ${format(sisa)})` : pending ? "Memproses..." : "Masuk"}
      </button>

      <div className="bantuan-baris">
        <Link href="/bantuan">Bantuan</Link>
      </div>
    </form>
  );
}

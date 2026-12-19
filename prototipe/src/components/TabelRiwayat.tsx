"use client";
import { useId, useState } from "react";

export interface BarisTabel { waktu: string; rata: string; min: string; maks: string; n: number }

/** Alternatif teks untuk grafik (WCAG 1.1.1, 1.3.1). Tombol memakai aria-expanded dan aria-controls. */
export function TabelRiwayat({ baris, satuan, label }: { baris: BarisTabel[]; satuan: string; label: string }) {
  const [buka, setBuka] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" className="btn" aria-expanded={buka} aria-controls={id} onClick={() => setBuka((b) => !b)}>
        {buka ? "Sembunyikan tabel" : "Tampilkan sebagai tabel"}
      </button>
      <div id={id} hidden={!buka} style={{ marginTop: "1rem" }}>
        {buka && (
          <div className="tabel-wrap" role="region" aria-label={`Tabel data ${label}`} tabIndex={0}>
            <table>
              <caption>Data {label} ({baris.length} baris)</caption>
              <thead>
                <tr>
                  <th scope="col">Waktu (WIB)</th>
                  <th scope="col">Rata-rata{satuan ? ` (${satuan})` : ""}</th>
                  <th scope="col">Minimum</th>
                  <th scope="col">Maksimum</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.waktu}>
                    <th scope="row">{b.waktu}</th>
                    <td>{b.rata}</td><td>{b.min}</td><td>{b.maks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

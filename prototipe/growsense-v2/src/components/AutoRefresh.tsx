"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Pembaruan otomatis tanpa muat ulang halaman (FR-12).
 * - Dapat dijeda (WCAG 2.2.2).
 * - Pengumuman ke pembaca layar hanya saat ringkasan status berubah (WCAG 4.1.3), bukan tiap pembaruan.
 */
export function AutoRefresh({ intervalDetik = 60, ringkasan }: { intervalDetik?: number; ringkasan: string }) {
  const router = useRouter();
  const [aktif, setAktif] = useState(true);
  const [pengumuman, setPengumuman] = useState("");
  const sebelumnya = useRef(ringkasan);

  useEffect(() => {
    if (!aktif) return;
    const id = setInterval(() => router.refresh(), intervalDetik * 1000);
    return () => clearInterval(id);
  }, [aktif, intervalDetik, router]);

  useEffect(() => {
    if (sebelumnya.current !== ringkasan) {
      sebelumnya.current = ringkasan;
      setPengumuman(ringkasan);
    }
  }, [ringkasan]);

  return (
    <>
      <button type="button" className="btn sekunder" aria-pressed={!aktif} onClick={() => setAktif((a) => !a)}>
        {aktif ? "Jeda pembaruan otomatis" : "Lanjutkan pembaruan otomatis"}
      </button>
      <div role="status" aria-live="polite" className="sr-only">{pengumuman}</div>
    </>
  );
}

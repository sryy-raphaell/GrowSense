// Aturan penundaan login FR-17: setelah 3 kali gagal berturut-turut, tunda login 5 menit (usulan SRS).
export const MAKS_GAGAL = 3;
export const TUNDA_DETIK = 5 * 60;
export const SESI_MENIT = 60;

export interface Percobaan {
  berhasil: boolean;
  waktu: Date;
}

export interface StatusLogin {
  ditunda: boolean;
  sisaDetik: number;
  sisaPercobaan: number;
}

/**
 * Hitung status penundaan dari riwayat percobaan satu email.
 * Hanya kegagalan beruntun setelah keberhasilan terakhir dan dalam jendela 5 menit terakhir yang dihitung.
 */
export function hitungStatusLogin(percobaan: Percobaan[], sekarang: Date): StatusLogin {
  const urut = [...percobaan].sort((a, b) => b.waktu.getTime() - a.waktu.getTime());
  const gagalBeruntun: Percobaan[] = [];
  for (const p of urut) {
    if (p.berhasil) break;
    if (sekarang.getTime() - p.waktu.getTime() > TUNDA_DETIK * 1000) break;
    gagalBeruntun.push(p);
  }
  const jumlah = gagalBeruntun.length;
  if (jumlah >= MAKS_GAGAL) {
    const terakhir = gagalBeruntun[0].waktu.getTime();
    const sisa = Math.ceil((terakhir + TUNDA_DETIK * 1000 - sekarang.getTime()) / 1000);
    return { ditunda: sisa > 0, sisaDetik: Math.max(sisa, 0), sisaPercobaan: 0 };
  }
  return { ditunda: false, sisaDetik: 0, sisaPercobaan: MAKS_GAGAL - jumlah };
}

export function formatSisa(detik: number): string {
  const m = Math.floor(detik / 60);
  const s = detik % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

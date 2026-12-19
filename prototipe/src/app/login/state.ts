export interface StateLogin {
  jenis: "AWAL" | "KOSONG" | "SALAH" | "DITUNDA";
  pesan: string;
  email: string;
  sisaDetik: number;
}
export const stateAwal: StateLogin = { jenis: "AWAL", pesan: "", email: "", sisaDetik: 0 };

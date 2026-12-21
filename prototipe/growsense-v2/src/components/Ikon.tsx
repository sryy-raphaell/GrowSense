const P = {
  daun: "M12 20v-8M12 12C12 8 9 6 4 6c0 5 3 7 8 6ZM12 12c0-3 3-5 8-5 0 4-3 6-8 5Z",
  bantuan: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01",
  cek: "m5 12 5 5L20 7",
  seru: "M12 4 2.5 20h19L12 4ZM12 10v4M12 17h.01",
  silang: "M6 6l12 12M18 6 6 18",
  PH: "M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.4 2h11.2a1.5 1.5 0 0 0 1.4-2L14 9V3",
  TDS_EC: "M13 2 4 14h7l-1 8 10-13h-7V2Z",
  suhu: "M14 14V5a2 2 0 0 0-4 0v9a4 4 0 1 0 4 0Z",
  air: "M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11Z",
  angin: "M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7",
  matahari: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  daya: "M3 7h15v10H3V7ZM21 10v4M7 12h6",
  lonceng: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 21h4",
};

export function Ikon({ nama }: { nama: string }) {
  // Cocokkan kode sensor dengan bentuk ikon.
  const kunci = nama in P ? nama : /SUHU_AIR/.test(nama) ? "suhu" : /SUHU/.test(nama) ? "angin" : /CAHAYA/.test(nama) ? "matahari" : "air";
  return (
    <svg className="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[kunci as keyof typeof P]} />
    </svg>
  );
}

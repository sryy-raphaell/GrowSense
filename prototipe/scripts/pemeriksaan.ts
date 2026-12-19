// Pemeriksaan alur UC-01 pada aplikasi yang berjalan (build produksi) dan pemeriksaan aksesibilitas otomatis.
// Jalankan: npm run build && npm run pemeriksaan   (basis data sudah di-seed)
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import axe from "axe-core";
import { JSDOM } from "jsdom";
import { prosesLogin, NAMA_COOKIE } from "../src/lib/auth";
import { db } from "../src/lib/db";
import { AKUN_UJI } from "../prisma/seed";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const TOKEN = process.env.TELEMETRY_TOKEN ?? "";
const hasil: { id: string; deskripsi: string; diharapkan: string; teramati: string; lulus: boolean }[] = [];
const catat = (id: string, deskripsi: string, diharapkan: string, teramati: string, lulus: boolean) => {
  hasil.push({ id, deskripsi, diharapkan, teramati, lulus });
  console.log(`${lulus ? "LULUS" : "GAGAL"} ${id}: ${teramati}`);
};

async function pastikanPortBebas() {
  try { await fetch(`${BASE}/bantuan`); } catch { return; }
  throw new Error(`Port ${PORT} sudah dipakai server lain; hentikan dahulu agar build terbaru yang diperiksa.`);
}
async function tunggu() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`${BASE}/bantuan`); if (r.ok) return; } catch { /* belum siap */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server tidak siap");
}
const get = (p: string, token?: string) =>
  fetch(BASE + p, { redirect: "manual", headers: token ? { cookie: `${NAMA_COOKIE}=${token}` } : {} });
const kirim = (body: unknown, token: string | null = TOKEN) =>
  fetch(`${BASE}/api/telemetri`, { method: "POST", headers: { "content-type": "application/json", ...(token ? { "x-device-token": token } : {}) }, body: JSON.stringify(body) });
const pesan = (ubah: Record<string, unknown> = {}, ts = new Date()) => ({
  schema_version: 1, device_id: "esp32-nft-01", ts: ts.toISOString(),
  ph: 6.2, ec: 1.8, suhu_air: 24.5, level_air: 30, suhu_udara: 27.1, kelembapan: 68, cahaya: 14200, ...ubah,
});

async function axeHtml(nama: string, html: string, url: string) {
  const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(axe.source);
  const r = await (dom.window as unknown as { axe: typeof axe }).axe.run(dom.window.document as unknown as Element, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false } }, // jsdom tidak menghitung tata letak; kontras diperiksa terpisah
  });
  const pelanggaran = r.violations.map((v) => `${v.id} (${v.nodes.length})`);
  catat(`A11Y-${nama}`, `axe-core pada ${nama}`, "0 pelanggaran", pelanggaran.length ? pelanggaran.join(", ") : `0 pelanggaran, ${r.passes.length} aturan lulus`, pelanggaran.length === 0);
}

function luminans(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const rasio = (a: string, b: string) => { const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

(async () => {
  await pastikanPortBebas();
  // Jalankan Next langsung dengan node (bukan lewat npx) agar proses dapat dimatikan dengan bersih.
  const server = spawn(process.execPath, [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { env: { ...process.env, NODE_ENV: "production" }, stdio: "ignore" });
  try {
    await tunggu();
    const owner = await prosesLogin(AKUN_UJI.owner.email, AKUN_UJI.owner.sandi);
    const viewer = await prosesLogin(AKUN_UJI.viewer.email, AKUN_UJI.viewer.sandi);
    if (!owner.ok || !viewer.ok) throw new Error("login uji gagal");

    // Alur utama
    const tanpaSesi = await get("/dashboard");
    catat("E2E-01", "Buka dashboard tanpa sesi (6a)", "Dialihkan ke /login", `${tanpaSesi.status} -> ${tanpaSesi.headers.get("location")}`, tanpaSesi.status >= 300 && tanpaSesi.status < 400 && (tanpaSesi.headers.get("location") ?? "").includes("/login"));

    await kirim(pesan());
    const dNormal = await (await get("/dashboard", owner.token)).text();
    catat("E2E-02", "Dashboard setelah telemetri normal", "Kartu pH 6,2 dengan (OK) Normal, tanpa banner", `pH: ${/kartu-PH[\s\S]*?6,2/.test(dNormal)}, OK: ${dNormal.includes("(OK) Normal")}, banner: ${dNormal.includes("data-testid=\"banner-")}`, /6,2/.test(dNormal) && dNormal.includes("(OK) Normal") && !dNormal.includes("data-testid=\"banner-"));

    const rTanpaToken = await kirim(pesan(), null);
    const rTokenSalah = await kirim(pesan(), "salah");
    catat("E2E-03", "Telemetri tanpa atau dengan token salah", "401", `${rTanpaToken.status} dan ${rTokenSalah.status}`, rTanpaToken.status === 401 && rTokenSalah.status === 401);

    const rError = await kirim(pesan({ ph: 99 }));
    const bError = await rError.json();
    const dError = await (await get("/dashboard", owner.token)).text();
    catat("E2E-04", "Alternatif 3a: pH 99 dikirim", "200 dengan error [PH]; kartu (X) Sensor error; banner alert", `${rError.status} ${JSON.stringify(bError)}; kartu error: ${dError.includes("(X) Sensor error")}; banner: ${dError.includes("banner-error")}`, rError.status === 200 && bError.error?.[0] === "PH" && dError.includes("(X) Sensor error") && dError.includes("banner-error"));
    await axeHtml("dashboard-sensor-error", dError, `${BASE}/dashboard`);

    const rPulih = await (await kirim(pesan())).json();
    catat("E2E-05", "Pemulihan sensor setelah nilai valid", "dipulihkan [PH]", JSON.stringify(rPulih), rPulih.dipulihkan?.[0] === "PH");

    const lama = new Date(Date.now() - 6 * 60000);
    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gt: new Date(lama.getTime() - 1000) } } }); // buang pembacaan yang lebih baru
    const rUsang = await kirim(pesan({}, lama));
    const dUsang = await (await get("/dashboard", owner.token)).text();
    catat("E2E-06", "Alternatif 7a: pesan dengan cap waktu 6 menit lalu", "Banner tidak terbaru dan chip (!) Data tidak terbaru", `${rUsang.status}; banner: ${dUsang.includes("banner-tidak-terbaru")}; chip: ${dUsang.includes("(!) Data tidak terbaru")}`, dUsang.includes("banner-tidak-terbaru") && dUsang.includes("(!) Data tidak terbaru"));
    await axeHtml("dashboard-data-tidak-terbaru", dUsang, `${BASE}/dashboard`);

    await db.perangkatKontrol.updateMany({ data: { waktuTerakhirTerhubung: new Date(Date.now() - 10 * 60000) } });
    const dOffline = await (await get("/dashboard", owner.token)).text();
    catat("E2E-07", "Alternatif 7b: tanpa pesan 10 menit", "Banner offline, chip (!) Offline, nilai terakhir tetap tampil", `banner: ${dOffline.includes("banner-offline")}; chip: ${dOffline.includes("(!) Offline")}`, dOffline.includes("banner-offline") && dOffline.includes("(!) Offline"));
    await axeHtml("dashboard-offline", dOffline, `${BASE}/dashboard`);
    await kirim(pesan());

    // Riwayat
    const rOwner = await (await get("/riwayat?sensor=PH&rentang=24j", owner.token)).text();
    const rViewer = await (await get("/riwayat?sensor=PH&rentang=24j", viewer.token)).text();
    catat("E2E-08", "Riwayat pH 24 jam", "Grafik tampil; Pemilik melihat Unduh CSV, Viewer tidak", `grafik: ${rOwner.includes("data-testid=\"grafik\"")}; CSV pemilik: ${rOwner.includes("Unduh CSV")}; CSV viewer: ${rViewer.includes("Unduh CSV")}`, rOwner.includes("data-testid=\"grafik\"") && rOwner.includes("Unduh CSV") && !rViewer.includes("Unduh CSV"));
    await axeHtml("riwayat", rOwner, `${BASE}/riwayat`);

    const csvOwner = await get("/api/riwayat/csv?sensor=PH&rentang=1j", owner.token);
    const csvViewer = await get("/api/riwayat/csv?sensor=PH&rentang=1j", viewer.token);
    const csvTanpa = await get("/api/riwayat/csv?sensor=PH&rentang=1j");
    const isiCsv = await csvOwner.text();
    catat("E2E-09", "Unduh CSV menurut peran", "Pemilik 200 (text/csv), Viewer 403, tanpa sesi 401", `${csvOwner.status} ${csvOwner.headers.get("content-type")} (${isiCsv.split("\n").length - 2} baris); ${csvViewer.status}; ${csvTanpa.status}`, csvOwner.status === 200 && (csvOwner.headers.get("content-type") ?? "").includes("text/csv") && csvViewer.status === 403 && csvTanpa.status === 401);

    await db.pembacaanSensor.deleteMany({ where: { waktuBaca: { gte: new Date(Date.now() - 7 * 86400000) } } });
    const rKosong = await (await get("/riwayat?sensor=PH&rentang=1j", owner.token)).text();
    catat("E2E-10", "Alternatif 9a: tidak ada data pada rentang", "Pesan data kosong, tanpa grafik", `pesan: ${rKosong.includes("data-testid=\"data-kosong\"")}; grafik: ${rKosong.includes("data-testid=\"grafik\"")}`, rKosong.includes("data-testid=\"data-kosong\"") && !rKosong.includes("data-testid=\"grafik\""));
    await axeHtml("riwayat-kosong", rKosong, `${BASE}/riwayat`);

    const login = await (await get("/login")).text();
    await axeHtml("login", login, `${BASE}/login`);
    const lbl = /<label[^>]*for="email"[^>]*>Email<\/label>/.test(login) && /<label[^>]*for="sandi"[^>]*>Kata sandi<\/label>/.test(login);
    catat("E2E-11", "Formulir login", "Label terhubung ke isian; autocomplete username dan current-password", `label: ${lbl}; autocomplete: ${/autocomplete="username"/i.test(login) && /autocomplete="current-password"/i.test(login)}`, lbl && /autocomplete="current-password"/i.test(login) && /autocomplete="username"/i.test(login));
    await axeHtml("bantuan", await (await get("/bantuan")).text(), `${BASE}/bantuan`);
    // Formulir login dikirim tanpa JavaScript (progressive enhancement) melalui server action sungguhan.
    const dec = (t: string) => t.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    const tersembunyi = [...login.matchAll(/<input type="hidden"([^>]*)>/g)].map((m) => [
      dec(m[1].match(/name="([^"]*)"/)?.[1] ?? ""), dec(m[1].match(/value="([^"]*)"/)?.[1] ?? ""),
    ] as [string, string]);
    const kirimLogin = async (email: string, sandi: string) => {
      const fd = new FormData();
      for (const [k, v] of tersembunyi) fd.append(k, v);
      fd.append("email", email); fd.append("sandi", sandi);
      const r = await fetch(`${BASE}/login`, { method: "POST", body: fd, redirect: "manual" });
      return { status: r.status, cookie: r.headers.get("set-cookie") ?? "", html: r.status === 200 ? await r.text() : "" };
    };
    const g1 = await kirimLogin(AKUN_UJI.viewer.email, "salah-1");
    const g2 = await kirimLogin(AKUN_UJI.viewer.email, "salah-2");
    const pesanG = (h: string) => h.match(/\((?:X|!)\)[^<]*/)?.[0] ?? "(tidak ada pesan)";
    catat("E2E-12", "Login salah dua kali (6a)", "Pesan galat dengan sisa percobaan 2 lalu 1, role=alert", `${pesanG(g1.html)} | ${pesanG(g2.html)}; alert: ${g1.html.includes('role="alert"')}`, pesanG(g1.html).includes("Sisa percobaan: 2") && pesanG(g2.html).includes("Sisa percobaan: 1") && g1.html.includes('role="alert"'));
    await axeHtml("login-galat", g1.html, `${BASE}/login`);
    const g3 = await kirimLogin(AKUN_UJI.viewer.email, "salah-3");
    const g4 = await kirimLogin(AKUN_UJI.viewer.email, AKUN_UJI.viewer.sandi);
    catat("E2E-13", "Percobaan ketiga salah, lalu sandi benar saat ditunda", "Login ditunda; sandi benar tetap ditolak; tanpa cookie sesi", `${pesanG(g3.html)} | ${pesanG(g4.html)}; cookie: ${g4.cookie.includes(NAMA_COOKIE)}`, pesanG(g3.html).includes("Terlalu banyak percobaan") && pesanG(g3.html).includes("hitung mundur") && g3.html.includes("tersedia dalam") && pesanG(g4.html).includes("Terlalu banyak percobaan") && !g4.cookie.includes(NAMA_COOKIE));
    await axeHtml("login-ditunda", g3.html, `${BASE}/login`);
    const ok = await kirimLogin(AKUN_UJI.owner.email, AKUN_UJI.owner.sandi);
    const kuki = ok.cookie.match(new RegExp(`${NAMA_COOKIE}=([^;]+)`))?.[1];
    const setelah = kuki ? await get("/dashboard", kuki) : null;
    catat("E2E-14", "Login benar sebagai Pemilik lewat formulir", "Dialihkan (3xx) dengan cookie sesi HttpOnly; Dashboard terbuka (200)", `${ok.status}; HttpOnly: ${/httponly/i.test(ok.cookie)}; dashboard: ${setelah?.status}`, ok.status >= 300 && ok.status < 400 && /httponly/i.test(ok.cookie) && setelah?.status === 200);


    // Kontras warna (WCAG 1.4.3 teks 4,5:1; 1.4.11 komponen 3:1)
    const pasangan: [string, string, string, number][] = [
      ["Teks utama pada latar putih", "#111827", "#ffffff", 4.5], ["Teks sekunder pada putih", "#4b5563", "#ffffff", 4.5],
      ["Teks tombol primer", "#ffffff", "#1f4e79", 4.5], ["Tautan pada putih", "#1f4e79", "#ffffff", 4.5],
      ["Chip OK", "#14532d", "#dcfce7", 4.5], ["Chip peringatan", "#78350f", "#fef3c7", 4.5], ["Chip error", "#7f1d1d", "#fee2e2", 4.5],
      ["Banner info", "#1e3a8a", "#eff6ff", 4.5], ["Tombol nonaktif", "#1f2937", "#d1d5db", 4.5],
      ["Teks pada header", "#111827", "#d1d5db", 4.5], ["Teks pada kartu peringatan", "#111827", "#fffbeb", 4.5],
      ["Garis isian (komponen) pada putih", "#374151", "#ffffff", 3], ["Garis kartu pada putih", "#6b7280", "#ffffff", 3], ["Fokus pada putih", "#1d4ed8", "#ffffff", 3],
    ];
    for (const [n, f, b, min] of pasangan) {
      const r = rasio(f, b);
      catat(`KONTRAS-${n.slice(0, 18)}`, `${n} (${f} pada ${b})`, `>= ${min}:1`, `${r.toFixed(2)}:1`, r >= min);
    }
  } finally {
    server.kill("SIGTERM");
    await db.$disconnect();
  }
  const md = ["| ID | Pemeriksaan | Diharapkan | Teramati | Hasil |", "| --- | --- | --- | --- | --- |",
    ...hasil.map((h) => `| ${h.id} | ${h.deskripsi} | ${h.diharapkan} | ${h.teramati.replace(/\|/g, "/")} | ${h.lulus ? "Lulus" : "Gagal"} |`)].join("\n");
  writeFileSync("docs/hasil-pemeriksaan-otomatis.md", `# Hasil pemeriksaan otomatis\n\nDihasilkan oleh \`npm run pemeriksaan\` pada ${new Date().toISOString()}.\n\n${md}\n`);
  console.log(`\nRingkasan: ${hasil.filter((h) => h.lulus).length}/${hasil.length} lulus`);
  process.exit(hasil.every((h) => h.lulus) ? 0 : 1);
})();

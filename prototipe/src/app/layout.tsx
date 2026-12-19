import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GrowSense", template: "%s - GrowSense" },
  description: "Prototipe UC-01: memantau kondisi larutan dan lingkungan tanaman",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a className="lewati" href="#konten">Lewati ke konten utama</a>
        {children}
      </body>
    </html>
  );
}

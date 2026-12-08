import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PEATGUARD — Monitoring Lahan Gambut",
  description:
    "Sistem Peringatan Dini dan Pemantauan Kebakaran Lahan Gambut Berbasis IoT — Kelompok 6 ITS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="paper-grain font-sans antialiased bg-ocean-deep text-ink selection:bg-marigold/40">
        {children}
      </body>
    </html>
  );
}

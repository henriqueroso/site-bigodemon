import type { Metadata } from "next";
import { Geist, Geist_Mono, Silkscreen } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cobblemon League — Hall da Fama & Pokédex",
  description: "Rankings, atividades ao vivo e sorteio Monotype em duplas da Cobblemon League.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${silkscreen.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#050a12] text-[#e6f1f8]">
        {children}
      </body>
    </html>
  );
}
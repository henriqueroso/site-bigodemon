import type { Metadata } from "next";
import { Silkscreen, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const grotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bigodemon — Ranking da Cobblemon League",
  description: "Rankings, atividade ao vivo, perfis de treinadores e duplas da Cobblemon League.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${silkscreen.variable} ${grotesk.variable} ${spaceMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#060d13] text-[#e6f4f8]">
        {children}
      </body>
    </html>
  );
}

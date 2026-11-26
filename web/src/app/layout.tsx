import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";
import { Geist, Geist_Mono } from "next/font/google";
import Bandeau from "@/components/Bandeau";
import Entete from "@/components/Entete";
import PiedDePage from "@/components/PiedDePage";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Studio Pirouette",
    template: "%s | Studio Pirouette",
  },
  description:
    "Studio Pirouette : cours de danse pour enfants et adultes. Consultez nos cours et inscrivez-vous en ligne.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider localization={frFR}>
      <html
        lang="fr"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col">
          <Entete />
          <Bandeau />
          <main className="flex-1">{children}</main>
          <PiedDePage />
        </body>
      </html>
    </ClerkProvider>
  );
}

import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";
import { Poppins } from "next/font/google";
import Bandeau from "@/components/Bandeau";
import Banniere from "@/components/Banniere";
import Entete from "@/components/Entete";
import PiedDePage from "@/components/PiedDePage";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "800"],
  style: ["normal", "italic"],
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
      <html lang="fr" className={`${poppins.variable} h-full antialiased`}>
        <body className="flex min-h-full flex-col bg-fond">
          <Entete />
          <Banniere />
          <Bandeau />
          <main className="flex-1">{children}</main>
          <PiedDePage />
        </body>
      </html>
    </ClerkProvider>
  );
}

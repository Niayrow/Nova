import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "NovaShift | Le Convertisseur Stellaire",
  description: "Convertissez instantanément vos vidéos et images dans votre navigateur avec NovaShift. Transformation vers MP3, WAV, WebP, Favicon, et plus. Sécurisé, rapide et gratuit.",
  keywords: ["convertisseur", "mp3", "wav", "webp", "favicon", "vidéo", "audio", "image", "en ligne", "gratuit", "navigateur"],
  authors: [{ name: "NovaShift" }],
  creator: "NovaShift",
  publisher: "NovaShift",
  openGraph: {
    title: "NovaShift | Le Convertisseur Stellaire",
    description: "Convertissez instantanément vos vidéos et images dans votre navigateur avec NovaShift, sans quitter votre appareil.",
    url: "https://novashift.app", // Remplacez par votre vrai domaine quand dispo
    siteName: "NovaShift",
    locale: "fr_FR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NovaShift | Le Convertisseur Stellaire",
    description: "Convertissez instantanément vos vidéos et images dans votre navigateur avec NovaShift.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

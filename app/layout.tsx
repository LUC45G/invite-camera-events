import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { parseInstallationConfig } from "@/lib/installation-config";
import "./globals.css";

const serif = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const sans = Jost({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const title = "Cumpleaños de Rodolfo 🎉";
const description = "Compartí tus fotos de la fiesta y reviví los mejores momentos.";
const image = { url: "/photos/link-preview.jpg", width: 1200, height: 630, alt: "Velas de cumpleaños encendidas sobre una torta" };

export const metadata: Metadata = {
  metadataBase: new URL(`https://${parseInstallationConfig(process.env).EVENT_HOSTNAME}`),
  title,
  description,
  openGraph: { type: "website", locale: "es_AR", title, description, url: "/", siteName: "Cumpleaños de Rodolfo", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${serif.variable} ${sans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

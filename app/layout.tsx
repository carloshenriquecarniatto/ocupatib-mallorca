import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import PwaRegistration from "./pwa-registration";
import "./globals.css";

export const metadata: Metadata = {
  title: "OcupaTIB Mallorca | Inca → UIB",
  description: "Painel demonstrativo de relatos de ocupação no trajeto de Inca à UIB.",
  icons: {
    icon: "/icons/icon-192.png",
    apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180" },
  },
};

export const viewport: Viewport = { themeColor: "#172c30" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt"><body>{children}<PwaRegistration /></body></html>;
}

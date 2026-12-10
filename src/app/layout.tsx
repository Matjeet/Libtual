import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { InlineScript } from "@/components/atoms/InlineScript";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from "@/lib/seo";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// metadataBase: las URL relativas (canonical, Open Graph) se completan con la del sitio. El título y la descripción
// son los de la portada; cada página pública define los suyos con pageMetadata (el título se completa con "| Libtual").
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: "%s | Libtual" },
  description: HOME_DESCRIPTION,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-pt-17 antialiased 2xl:scroll-pt-22`}
      // El script de abajo agrega data-theme antes de que React hidrate.
      // scroll-pt: al enfocar o saltar a un elemento, el navegador lo deja debajo del header fijo (65 px de alto; ×1.3 desde 2xl), con unos px de aire.
      suppressHydrationWarning
      // La portada usa desplazamiento suave: así Next lo desactiva al cambiar de página y la nueva empieza arriba al instante.
      data-scroll-behavior="smooth"
    >
      <head>
        {/* Aplica el modo de color guardado antes de pintar, para que no se vea un instante el del sistema. */}
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

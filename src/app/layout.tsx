import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import "@fontsource/young-serif/400.css";
import "@fontsource/schibsted-grotesk/400.css";
import "@fontsource/schibsted-grotesk/700.css";
import "@/styles/app.css";
import "@/styles/app-extra.css";
import "@/styles/landing.css";
import "@/styles/app-mobile.css";
import "@/styles/app-next.css";
import { THEME_INIT_SCRIPT } from "@/lib/themeScript";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "Trendy · Compra e intercambio seguro en Cali",
    template: "%s · Trendy",
  },
  description:
    "Trendy: vende o intercambia objetos en desuso en Cali con puntos de encuentro seguros.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#1A3272",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script del <head> cambia data-theme y class
    // de <html> antes de que React hidrate.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {/*
          Providers lee el segmento de la ruta (portada o resto de la app, enlace activo del
          menú). En rutas dinámicas como /producto/[id] ese dato no existe al construir la
          página, y Next exige un <Suspense> encima. En las rutas estáticas no cambia nada.
        */}
        <Suspense
          fallback={
            <div className="pg-app">
              <div className="page-loading" role="status" aria-label="Cargando" />
            </div>
          }
        >
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "@fontsource/young-serif/400.css";
import "@fontsource/schibsted-grotesk/400.css";
import "@fontsource/schibsted-grotesk/700.css";
import "@/styles/app.css";
import "@/styles/app-extra.css";
import "@/styles/landing.css";
import "@/styles/app-mobile.css";
import { THEME_INIT_SCRIPT } from "@/lib/themeScript";

export const metadata: Metadata = {
  title: "Trendy",
  description: "Marketplace hiperlocal de segunda mano",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script del <head> cambia data-theme y class
    // de <html> antes de que React hidrate.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trendy",
  description: "Marketplace hiperlocal de segunda mano",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

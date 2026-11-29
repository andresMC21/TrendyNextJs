import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <main id="contenido" className="view on wrap">
      <div className="empty">
        <img src="/img/chaqueta.webp" alt="" />
        <h2 style={{ marginTop: 10 }}>No encontramos esta página</h2>
        <p className="mu" style={{ margin: "0 0 16px" }}>
          Puede que el enlace esté mal escrito o que la publicación ya no exista.
        </p>
        <Link className="btn" href="/explorar">Explorar productos</Link>
      </div>
    </main>
  );
}

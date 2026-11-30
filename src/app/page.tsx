import Link from 'next/link';
import { LandingProductos } from '@/components/LandingProductos';
import { PageMotion } from '@/components/PageMotion';
import { SiRol } from '@/components/SiRol';

export default function Landing() {
  return (
    <main id="contenido">
      <section className="hero">
        <div className="wrap">
          <PageMotion>
            <div style={{ display: 'grid', gap: 40, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'center' }}>
              <div>
                <p className="kick">Compra e intercambio en tu barrio</p>
                <h1>Dale una segunda vida a lo que ya no usas</h1>
                <p className="lead">
                  Publica, encuentra lo que buscas cerca de ti y cierra el intercambio en un punto de encuentro seguro de Cali.
                </p>
                <div className="acts" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  <Link className="btn" href="/explorar">
                    Explorar productos
                  </Link>
                  <SiRol
                    fallback={
                      <Link className="btn2" href="/registro">
                        Crear cuenta
                      </Link>
                    }
                  >
                    <Link className="btn2" href="/inicio">
                      Ir a mi inicio
                    </Link>
                  </SiRol>
                </div>
              </div>
              <LandingProductos />
            </div>
          </PageMotion>
        </div>
      </section>
    </main>
  );
}

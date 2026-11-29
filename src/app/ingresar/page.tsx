import type { Metadata } from 'next';
import { Shelf } from '@/components/Shelf';
import { IngresarForm } from './IngresarForm';

export const metadata: Metadata = { title: 'Ingresar' };

/** HU-02 · Iniciar sesión. */
export default function Page() {
  return (
    <main id="contenido" className="view on wrap" data-view="ingresar">
      <div className="auth">
        <aside className="vitrina">
          <p className="eb">Tu barrio, otra vez</p>
          <h2>Lo cotidiano, con un <em>nuevo comienzo.</em></h2>
          <p className="lead">Un lugar para encontrar lo que necesitas y darle otra vida a lo que ya no usas, cerca de ti en Cali.</p>
          <Shelf items={[['lampara', 4, 92, -3], ['libros', 24, 110, 2], ['camara', 46, 84, -4], ['planta', 64, 78, 3], ['audifonos', 80, 80, -5]]} />
        </aside>
        <IngresarForm />
      </div>
    </main>
  );
}

import type { Metadata } from 'next';
import { RegistroForm } from './RegistroForm';

export const metadata: Metadata = { title: 'Crear cuenta' };

/** HU-01 · Crear una cuenta. */
export default function Page() {
  return (
    <main id="contenido" className="view on wrap" data-view="registro">
      <div className="auth">
        <aside className="vitrina">
          <p className="eb">Tu cuenta Trendy</p>
          <h2>Vende o intercambia <em>sin miedo.</em></h2>
          <p className="lead">Para caleños que quieren darle salida a lo que no usan, con gente de su propio barrio.</p>
          <ul className="perks">
            <li><span className="n">1</span><span><b>Publica en minutos</b>Descripción, precio y fotos de tus objetos.</span></li>
            <li><span className="n">2</span><span><b>Encuentra cerca</b>Objetos de tu mismo barrio, ordenados por distancia.</span></li>
            <li><span className="n">3</span><span><b>Encuentros seguros</b>Puntos sugeridos según el riesgo de la zona.</span></li>
          </ul>
          <div className="trust" style={{ marginTop: 28 }}><span className="chip">Sin verificar</span><span>Tu cuenta empieza <b>sin verificar</b>. Después puedes verificar tu identidad para dar más confianza.</span></div>
        </aside>
        <RegistroForm />
      </div>
    </main>
  );
}

import type { Product } from '@/lib/api';

const POSICIONES = [
  { top: '4%', left: '2%', rotate: -6 },
  { top: '10%', left: '46%', rotate: 5 },
  { top: '48%', left: '14%', rotate: 4 },
  { top: '52%', left: '52%', rotate: -4 },
];

/** Montón de fotos de productos con un poco de rotación, para la portada. */
export function Scatter({ products }: { products: Product[] }) {
  return (
    <div aria-hidden="true" style={{ position: 'relative', minHeight: 380, width: '100%' }}>
      {products.slice(0, POSICIONES.length).map((p, i) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            width: '44%',
            top: POSICIONES[i].top,
            left: POSICIONES[i].left,
            transform: `rotate(${POSICIONES[i].rotate}deg)`,
            border: '2px solid var(--ink)',
            borderRadius: 14,
            background: 'var(--sf)',
            padding: 6,
            boxShadow: '4px 4px 0 #F77F00',
          }}
        >
          {p.photoUrl && <img src={p.photoUrl} alt="" style={{ width: '100%', aspectRatio: '9/7', objectFit: 'cover', borderRadius: 8, display: 'block' }} />}
        </div>
      ))}
    </div>
  );
}

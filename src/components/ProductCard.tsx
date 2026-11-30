'use client';

import Link from 'next/link';
import type { Product } from '@/lib/api';
import { nombreBarrio } from '@/lib/barrios';
import { CONDICION, distancia } from '@/lib/format';
import { useFavoritos } from '@/lib/useFavoritos';
import { Heart, PriceTag } from '@/components/PriceTag';
import { SiRol } from '@/components/SiRol';

type ProductCardProps = {
  product: Product;
  /** Vista previa (formulario de publicar): sin enlace ni favorito. */
  preview?: boolean;
  /** Si se pasa, el corazón llama a esta función en lugar de alternar el favorito directamente. */
  onFavorite?: (product: Product) => void;
};

export function ProductCard({ product, preview = false, onFavorite }: ProductCardProps) {
  const { isFavorite, toggle } = useFavoritos();
  const fav = isFavorite(product.id);

  const body = (
    <>
      <div className="ph">
        {product.photoUrl ? <img src={product.photoUrl} alt={product.title} loading="lazy" /> : <span className="noph">Sin foto</span>}
      </div>
      <PriceTag price={product.price} />
      <div className="cardtop">
        <span className="cond">{CONDICION[product.condition] ?? product.condition}</span>
        <span>{nombreBarrio(product.neighborhoodId)}</span>
      </div>
      <h3>{product.title}</h3>
      {product.distanceKm !== undefined && <small>A {distancia(product.distanceKm)}</small>}
    </>
  );

  return (
    <article className="card" data-testid="product-card">
      {preview ? (
        <div className="card-link">{body}</div>
      ) : (
        <Link className="card-link" href={`/producto/${product.id}`}>
          {body}
        </Link>
      )}
      {!preview && (
        <SiRol>
          <button
            type="button"
            className="fav card-fav"
            aria-pressed={fav}
            aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            data-testid="fav-button"
            onClick={() => (onFavorite ? onFavorite(product) : void toggle(product.id, product))}
          >
            <Heart />
          </button>
        </SiRol>
      )}
    </article>
  );
}

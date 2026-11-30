import type { GeoPoint, Product, ProductCondition } from '@/lib/api';

export type ProductFormValues = {
  photoUrl: string;
  title: string;
  description: string;
  category: string;
  condition: ProductCondition | '';
  neighborhoodId: string;
  location: GeoPoint | null;
  price: string;
  acceptsBarter: boolean;
};

export const EMPTY_PRODUCT: ProductFormValues = {
  photoUrl: '',
  title: '',
  description: '',
  category: '',
  condition: '',
  neighborhoodId: '',
  location: null,
  price: '',
  acceptsBarter: false,
};

/** Convierte un producto de la API en los valores iniciales del formulario (modo edición). */
export function productToFormValues(p: Product): ProductFormValues {
  return {
    photoUrl: p.photoUrl ?? '',
    title: p.title,
    description: p.description ?? '',
    category: p.category,
    condition: p.condition as ProductCondition,
    neighborhoodId: p.neighborhoodId,
    location: p.location ?? null,
    price: p.price ? String(p.price) : '',
    acceptsBarter: Boolean(p.acceptsBarter),
  };
}

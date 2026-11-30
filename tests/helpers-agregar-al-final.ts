export function makeProduct(extra: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    title: 'Silla de oficina',
    description: 'En buen estado',
    price: 85000,
    acceptsBarter: false,
    category: 'hogar',
    condition: 'USADO',
    status: 'AVAILABLE',
    neighborhoodId: 'granada',
    photoUrl: '/images/products/silla.jpg',
    ...extra,
  };
}

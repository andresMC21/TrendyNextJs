import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProductCard } from '@/components/ProductCard';
import { useSessionStore } from '@/stores/sessionStore';
import { jsonResponse, makeProduct, makeUser, mockFetch } from '../../helpers';

describe('ProductCard', () => {
  it('muestra el precio formateado en la etiqueta', () => {
    render(<ProductCard product={makeProduct({ price: 85000 })} />);
    expect(screen.getByText('$85')).toBeInTheDocument();
    expect(screen.getByText('MIL')).toBeInTheDocument();
  });

  it('muestra "Gratis" cuando el precio es 0', () => {
    render(<ProductCard product={makeProduct({ price: 0 })} />);
    expect(screen.getByText('Gratis')).toBeInTheDocument();
  });

  it('enlaza al detalle del producto y muestra el barrio', () => {
    render(<ProductCard product={makeProduct({ id: 'abc', neighborhoodId: 'san-fernando' })} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/producto/abc');
    expect(screen.getByText('San Fernando')).toBeInTheDocument();
  });

  it('oculta el corazón a los invitados', () => {
    render(<ProductCard product={makeProduct()} />);
    expect(screen.queryByTestId('fav-button')).not.toBeInTheDocument();
  });

  it('muestra el corazón cuando hay sesión', async () => {
    mockFetch().mockResolvedValue(jsonResponse(200, []));
    useSessionStore.setState({ token: 'jwt', user: makeUser(), loading: false });
    render(<ProductCard product={makeProduct()} />);
    expect(await screen.findByTestId('fav-button')).toBeInTheDocument();
  });
});

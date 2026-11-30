import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductForm } from '@/components/ProductForm';
import type { ProductFormValues } from '@/lib/productForm';

const valido: ProductFormValues = {
  photoUrl: 'data:image/jpeg;base64,AAAA',
  title: 'Silla de oficina',
  description: 'Cómoda y en buen estado.',
  category: 'hogar',
  condition: 'USADO',
  neighborhoodId: 'granada',
  location: { lat: 3.4516, lng: -76.532 },
  price: '85000',
  acceptsBarter: false,
};

describe('ProductForm', () => {
  it('un envío vacío muestra los errores bajo cada campo y no llama a onSubmit', async () => {
    const onSubmit = vi.fn();
    render(<ProductForm submitLabel="Publicar" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }));

    expect(screen.getByText('Agrega una fotografía del producto.')).toBeInTheDocument();
    expect(screen.getByText('Escribe un título (mínimo 3 caracteres).')).toBeInTheDocument();
    expect(screen.getByText('Elige una categoría.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('un envío válido llama a onSubmit con el cuerpo listo para la API', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ProductForm initial={valido} submitLabel="Publicar" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ title: 'Silla de oficina', price: 85000, neighborhoodId: 'granada', condition: 'USADO' });
  });

  it('muestra el error al salir de un campo inválido, sin esperar al envío', async () => {
    render(<ProductForm submitLabel="Publicar" onSubmit={vi.fn()} />);
    const titulo = screen.getByLabelText('Título');
    await userEvent.type(titulo, 'ab');
    await userEvent.tab();
    expect(screen.getByText('Escribe un título (mínimo 3 caracteres).')).toBeInTheDocument();
  });
});

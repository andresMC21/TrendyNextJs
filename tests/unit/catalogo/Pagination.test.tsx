import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '@/components/Pagination';

describe('Pagination', () => {
  it('en la primera página deshabilita "anterior"', () => {
    render(<Pagination page={1} total={30} limit={12} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeEnabled();
  });

  it('en la última página deshabilita "siguiente"', () => {
    render(<Pagination page={3} total={30} limit={12} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });

  it('llama a onChange con la página elegida', async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} total={30} limit={12} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('no se muestra si todo cabe en una sola página', () => {
    const { container } = render(<Pagination page={1} total={5} limit={12} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

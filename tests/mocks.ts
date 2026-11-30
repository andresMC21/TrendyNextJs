import { vi } from 'vitest';

export const router = { replace: vi.fn(), push: vi.fn() };
export const nav = {
  segment: 'explorar' as string | null,
  pathname: '/',
  search: '', // p. ej. 'q=silla&page=2'
  params: {} as Record<string, string>,
};

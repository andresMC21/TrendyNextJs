import { vi } from 'vitest';

export const router = { replace: vi.fn(), push: vi.fn() };
export const nav = { segment: 'explorar' as string | null };

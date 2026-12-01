import { vi } from 'vitest';
import type { Product, Transaction, UserProfile, UserRole } from '@/lib/api';

export function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status < 400,
    status,
    statusText: 'x',
    text: async () => JSON.stringify(body),
  } as Response;
}

export function makeUser(role: UserRole[] = ['USER'], extra: Partial<UserProfile> = {}): UserProfile {
  return {
    id: '1',
    email: 'ana@trendy.local',
    fullName: 'Ana',
    info: null,
    avatar: null,
    photoUrl: null,
    role,
    verificationStatus: 'UNVERIFIED',
    isActive: true,
    reviewsCount: 0,
    createdAt: '2026-01-01T00:00:00Z',
    ...extra,
  };
}

export function makeJwt(secondsFromNow: number): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + secondsFromNow;
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: '1', exp })}.firma`;
}

export function getCookie(name: string): string | null {
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1));
  }
  return null;
}

export function mockFetch() {
  const fn = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fn);
  return fn;
}

export function sentBody(fn: ReturnType<typeof mockFetch>, call = 0): Record<string, unknown> {
  return JSON.parse(String(fn.mock.calls[call][1]?.body));
}

export function sentUrl(fn: ReturnType<typeof mockFetch>, call = 0): string {
  return String(fn.mock.calls[call][0]);
}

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

/** Transacción entre la compradora 'b1' y el vendedor 's1'. */
export function makeTransaction(extra: Partial<Transaction> = {}): Transaction {
  return {
    id: 't1',
    productId: 'p1',
    buyerId: 'b1',
    sellerId: 's1',
    status: 'PENDING',
    message: null,
    buyer: { id: 'b1', fullName: 'María Compradora' },
    seller: { id: 's1', fullName: 'Camilo Vendedor' },
    ...extra,
  };
}

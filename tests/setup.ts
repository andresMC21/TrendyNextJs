import '@testing-library/jest-dom/vitest';
import { createElement, type AnchorHTMLAttributes } from 'react';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { useProductStore } from '@/stores/productStore';
import { useSessionStore } from '@/stores/sessionStore';
import { nav, router } from './mocks';

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSelectedLayoutSegment: () => nav.segment,
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useParams: () => nav.params,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    createElement('a', { href, ...rest }, children),
}));

function clearCookies() {
  for (const part of document.cookie.split('; ')) {
    const name = part.split('=')[0];
    if (name) document.cookie = `${name}=; path=/; max-age=0`;
  }
}

beforeEach(() => {
  router.replace.mockClear();
  router.push.mockClear();
  nav.segment = 'explorar';
  nav.pathname = '/';
  nav.search = '';
  nav.params = {};
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearCookies();
  window.history.replaceState({}, '', '/');
  useProductStore.setState(useProductStore.getInitialState());
  useSessionStore.setState({ token: null, user: null, isNewAccount: false, loading: true });
});

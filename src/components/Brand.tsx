'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { useTheme } from '@/lib/theme';
import { useSession } from '@/stores/sessionStore';
import { Avatar } from './Avatar';
import { SiRol } from './SiRol';

/**
 * Enlace del menú: queda activo cuando la ruta actual es esa o una hija suya
 * (p. ej. /transacciones/123 activa "Transacciones").
 *
 * Se compara el primer segmento de la ruta y no la URL completa, a propósito:
 * usePathname() en el layout hace fallar el build en rutas dinámicas (/producto/[id]).
 */
function NavLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  const active = segment === href.slice(1);
  const classes = [className, active ? 'active' : ''].filter(Boolean).join(' ');
  return (
    <Link href={href} className={classes || undefined} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  );
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link href={to} className="logo" aria-label="Trendy, ir al inicio">
      Trendy
    </Link>
  );
}

/** Lámpara de la cabecera: alterna el modo claro y oscuro. */
export function Lamp() {
  const { theme, toggle } = useTheme();
  const night = theme === 'dark';
  return (
    <button className="lamp" type="button" aria-pressed={night} onClick={toggle}>
      <span>{night ? 'Enciende el día' : 'Baja la luz'}</span>
      <svg width="44" height="50" viewBox="0 0 60 66" aria-hidden="true">
        <line x1="30" y1="0" x2="30" y2="9" stroke="currentColor" strokeWidth="2" />
        <path d="M10 30 Q30 2 50 30 Z" fill="#F77F00" stroke="#003049" strokeWidth="2.2" />
        <rect x="8" y="29" width="44" height="5" rx="2.5" fill="#003049" />
        <ellipse cx="30" cy="36" rx="8" ry="4" fill="#FCBF49" stroke="#003049" strokeWidth="1.6" />
        <g className="cord">
          <line x1="44" y1="34" x2="44" y2="54" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="44" cy="58" r="5" fill="#FCBF49" stroke="#003049" strokeWidth="1.6" />
        </g>
      </svg>
    </button>
  );
}

/**
 * Cabecera con el menú. Providers la monta una sola vez para todas las páginas:
 * las páginas NO deben renderizar su propio <Header />.
 */
export function Header({ land = false }: { land?: boolean }) {
  const { user, logout } = useSession();
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const enAuth = segment === 'ingresar' || segment === 'registro';
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <header className={scrolled ? 'scrolled' : undefined}>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <div className="wrap">
        <Logo to={user ? '/inicio' : '/'} />
        <nav className="main" aria-label="Principal">
          <Lamp />
          <NavLink href="/explorar">Explorar</NavLink>
          <SiRol
            fallback={
              <>
                {!enAuth && <NavLink className="hide" href="/ingresar">Ingresar</NavLink>}
                <Link className={land ? undefined : 'btn2 cta'} href="/registro">Crear cuenta</Link>
              </>
            }
          >
            {(user) => (
            <>
              <NavLink className="hide" href="/publicar">Publicar</NavLink>
              <NavLink className="hide" href="/transacciones">Transacciones</NavLink>
              <div className="me-menu" ref={menu}>
                <button type="button" className="me-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Tu cuenta" onClick={() => setOpen((v) => !v)}>
                  <Avatar name={user.fullName} photoUrl={user.photoUrl} avatar={user.avatar} />
                </button>
                {open && (
                  <div className="me-pop" role="menu" onClick={() => setOpen(false)}>
                    <div className="me-who"><b>{user.fullName}</b><span>{user.email}</span></div>
                    <Link role="menuitem" href="/inicio">Inicio</Link>
                    <Link role="menuitem" href="/perfil">Mi perfil</Link>
                    <Link role="menuitem" href="/mis-publicaciones">Mis publicaciones</Link>
                    <Link role="menuitem" href="/favoritos">Favoritos</Link>
                    <Link role="menuitem" className="only-m" href="/publicar">Publicar</Link>
                    <Link role="menuitem" className="only-m" href="/transacciones">Transacciones</Link>
                    <SiRol roles={['ADMIN']}><Link role="menuitem" href="/admin/usuarios">Administrar usuarios</Link></SiRol>
                    <SiRol roles={['ADMIN', 'MODERATOR']}><Link role="menuitem" href="/moderacion/verificaciones">Verificaciones</Link></SiRol>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        // logout() limpia cookies y estado de forma síncrona; después se navega.
                        void logout();
                        router.replace('/');
                      }}
                    >
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </>
            )}
          </SiRol>
        </nav>
      </div>
    </header>
  );
}

/** Viñeta naranja. */
export function Dot() {
  return <span className="dot" aria-hidden="true" />;
}

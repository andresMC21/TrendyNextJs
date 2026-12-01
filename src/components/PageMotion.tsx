import type { ReactNode } from 'react';

/** Entrada suave de una sección. Solo CSS: el contenido se ve aunque falle el JS. */
export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <div className="pm">
      <style>{`@keyframes pm-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:no-preference){.pm{animation:pm-in .55s ease both}}`}</style>
      {children}
    </div>
  );
}

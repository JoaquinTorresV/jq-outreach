'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const I = (d: string): ReactNode => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>
);

type Item = { href: string; label: string; icon: ReactNode };
const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Operación',
    items: [
      { href: '/', label: 'Resumen', icon: I('M3 12l9-8 9 8M5 10v10h14V10') },
      { href: '/pipeline', label: 'Pipeline', icon: I('M4 5h4v14H4zM10 5h4v10h-4zM16 5h4v7h-4z') },
      { href: '/contacts', label: 'Contactos', icon: I('M16 18v-1a4 4 0 00-8 0v1M12 11a3 3 0 100-6 3 3 0 000 6z') },
      { href: '/manual', label: 'Cola manual', icon: I('M4 4l16 8-16 8 3-8-3-8z') },
    ],
  },
  {
    title: 'Datos',
    items: [
      { href: '/import', label: 'Importar', icon: I('M12 16V4m0 0L8 8m4-4l4 4M4 20h16') },
      { href: '/templates', label: 'Plantillas', icon: I('M4 5h16v10H9l-4 4V5z') },
      { href: '/telefonos', label: 'Teléfonos', icon: I('M15.5 14.5l2.3 2.3a1 1 0 010 1.4l-1 1a2 2 0 01-2.3.4 16 16 0 01-7.3-7.3 2 2 0 01.4-2.3l1-1a1 1 0 011.4 0L14.5 13M14 6l6 6M20 6l-6 6') },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { href: '/errors', label: 'Errores', icon: I('M12 9v4m0 4h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6A2 2 0 0022 18L13.7 3.9a2 2 0 00-3.4 0z') },
      { href: '/accounts', label: 'Números', icon: I('M15 5h3a1 1 0 011 1v12a1 1 0 01-1 1h-3M9 5H6a1 1 0 00-1 1v12a1 1 0 001 1h3M12 8v8') },
      { href: '/settings', label: 'Ajustes', icon: I('M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 13a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1A1.7 1.7 0 006 19.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00-1.2-2.9H2a2 2 0 110-4h.1A1.7 1.7 0 004.7 6l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9.5A1.7 1.7 0 0011 2.1V2a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9.5a1.7 1.7 0 001.2 1.5H22a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z') },
    ],
  },
];

export default function Nav({ errors }: { errors: number }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <div className="nav-group">{g.title}</div>
          {g.items.map((i) => {
            const active = i.href === '/' ? path === '/' : path.startsWith(i.href);
            return (
              <Link key={i.href} href={i.href} className={active ? 'active' : ''}>
                {i.icon}
                <span className="lbl">{i.label}</span>
                {i.href === '/errors' && errors > 0 ? <span className="count">{errors}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

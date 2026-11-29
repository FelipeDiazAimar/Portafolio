import { Inter, JetBrains_Mono } from 'next/font/google';
import '@/styles/globals.css';

// SF Pro (la fuente de Apple) no se puede empaquetar en una web: el CSS la pide primero y Inter, su equivalente libre, la reemplaza donde no esté.
const respaldo = Inter({ subsets: ['latin'], variable: '--fda-respaldo', display: 'swap' });
const codigo = JetBrains_Mono({ subsets: ['latin'], variable: '--fda-codigo', display: 'swap' });

// Layout aparte del portafolio: /fda es una herramienta privada, sin portada, header ni escenas 3D.
export const metadata = {
  title: 'Mis CVs',
  description: 'Mis currículums, uno por cada trabajo.',
  robots: { index: false, follow: false },
};

export const viewport = { width: 'device-width', initialScale: 1 };

const TEMA = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})();`;

export default function FdaLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${respaldo.variable} ${codigo.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body style={{ background: "var(--color-bg)" }}>{children}</body>
    </html>
  );
}

import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import '@/styles/globals.css';

const titulos = Bricolage_Grotesque({ subsets: ['latin'], variable: '--fda-titulos', display: 'swap' });
const interfaz = Instrument_Sans({ subsets: ['latin'], variable: '--fda-interfaz', display: 'swap' });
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
    <html lang="es" suppressHydrationWarning className={`${titulos.variable} ${interfaz.variable} ${codigo.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body style={{ background: "var(--color-bg)" }}>{children}</body>
    </html>
  );
}

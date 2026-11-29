import { Inter } from 'next/font/google';
import '@/styles/globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

// Layout aparte del portafolio: /fda es una herramienta privada, sin portada, header ni escenas 3D.
export const metadata = {
  title: 'FDA — CVs',
  description: 'Administración privada de CVs.',
  robots: { index: false, follow: false },
};

export const viewport = { width: 'device-width', initialScale: 1 };

const TEMA = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})();`;

export default function FdaLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning className={inter.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body style={{ background: "var(--color-bg)" }}>{children}</body>
    </html>
  );
}

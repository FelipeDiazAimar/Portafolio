/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@portafolio/ui', '@portafolio/config'],
  // Chromium (PDF de los CVs) no se empaqueta: se carga tal cual desde node_modules.
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
  // Las rutas /cv/* leen el CV base del repo y lanzan Chromium: hay que llevarlos al bundle de la función.
  outputFileTracingIncludes: {
    '/cv/[id]': ['./src/data/cvs/**'],
    '/cv/[id]/pdf': ['./src/data/cvs/**', '../../node_modules/@sparticuz/chromium/bin/**'],
  },
  async rewrites() {
    return {
      // El link histórico del CV sigue vivo: ahora entrega el CV oficial (el que se marca en /fda).
      beforeFiles: [
        { source: '/CV-Felipe-Diaz-Aimar.pdf', destination: '/cv/oficial/pdf' },
        { source: '/CV-Felipe-Diaz-Aimar-EN.pdf', destination: '/cv/oficial-en/pdf' },
      ],
    };
  },
  // La sección Contacto vive en la página principal (#contacto); la ruta vieja, con un formulario
  // que enviaba a un endpoint inexistente, redirige ahí.
  async redirects() {
    return [
      { source: '/contacto', destination: '/#contacto', permanent: false },
      // "Sobre mí" también vive en la página principal (el reel de hitos)
      { source: '/sobre-mi', destination: '/#sobre-mi', permanent: false },
      // /cv a secas = el CV oficial, en HTML
      { source: '/cv', destination: '/cv/oficial', permanent: false },
      { source: '/cv/en', destination: '/cv/oficial-en', permanent: false },
    ];
  },
};

module.exports = nextConfig;

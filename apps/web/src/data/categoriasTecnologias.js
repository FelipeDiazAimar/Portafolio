// Categorías de las tecnologías (para filtrar el xilófono de Habilidades). Cada tecnología del
// catálogo (data/tecnologias.js) va en exactamente una categoría.
export const CATEGORIAS = [
  { id: 'lenguajes', nombre: 'Lenguajes', tecnologias: ['typescript', 'javascript', 'python', 'c', 'go', 'php', 'css'] },
  {
    id: 'frontend',
    nombre: 'Frontend',
    tecnologias: [
      'nextjs', 'react', 'vite', 'tailwind', 'shadcn', 'mui', 'zustand', 'tanstack', 'radix',
      'reacthookform', 'zod', 'reactrouter', 'axios', 'recharts', 'expo', 'electron', 'angular',
    ],
  },
  { id: 'animacion', nombre: '3D y animación', tecnologias: ['framer', 'gsap', 'threejs', 'webgl', 'lenis', 'godot'] },
  { id: 'backend', nombre: 'Backend', tecnologias: ['node', 'express', 'socketio', 'flask', 'jwt', 'sequelize', 'nestjs', 'dotnet'] },
  { id: 'datos', nombre: 'Datos', tecnologias: ['supabase', 'postgresql', 'mysql', 'sqlite', 'sqlserver', 'firebase', 'awss3'] },
  { id: 'ia', nombre: 'IA', tecnologias: ['gemini', 'openrouter', 'genkit', 'mcp', 'claude', 'opencv'] },
  { id: 'integraciones', nombre: 'Integraciones', tecnologias: ['sap', 'mercadopago', 'whatsapp', 'activedirectory'] },
  { id: 'infra', nombre: 'Infra y DevOps', tecnologias: ['docker', 'vercel', 'render', 'cloudflare', 'kubernetes', 'git', 'github'] },
  { id: 'calidad', nombre: 'Calidad', tecnologias: ['vitest', 'testinglibrary', 'prettier', 'eslint'] },
];

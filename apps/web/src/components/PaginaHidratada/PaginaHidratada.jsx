'use client';

// Va al final de cada página: su efecto corre cuando la página ya se hidrató entera, y avisa a lo
// que vive en el layout y espera para tocar el DOM de la página (ver lib/hidratacion.js).
import { useEffect } from 'react';
import { marcarPaginaHidratada } from '@/lib/hidratacion.js';

export default function PaginaHidratada() {
  useEffect(() => {
    marcarPaginaHidratada();
  }, []);
  return null;
}

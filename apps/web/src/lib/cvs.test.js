// Tests de las utilidades del ABM de CVs y de la validación del servicio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { conBase, nombreArchivo, slug, mensajeCompartir, enlaceWhatsApp, fechaCorta } from './cvs.js';

const { limpiar } = createRequire(import.meta.url)('../../../api/src/services/cvs.service.js');

test('slug saca acentos y símbolos', () => {
  assert.equal(slug('Dario Martínez Computación S.A.'), 'dario-martinez-computacion-s-a');
});

test('nombreArchivo: el oficial va sin sufijo, el resto con empresa', () => {
  assert.equal(nombreArchivo({ oficial: true, empresa: 'Acme' }), 'CV-Felipe-Diaz-Aimar.pdf');
  assert.equal(nombreArchivo({ oficial: true, idioma: 'en' }), 'CV-Felipe-Diaz-Aimar-EN.pdf');
  assert.equal(nombreArchivo({ empresa: 'Acme SA' }, 'html'), 'CV-Felipe-Diaz-Aimar-acme-sa.html');
  assert.equal(nombreArchivo({ titulo: 'Para Globant' }), 'CV-Felipe-Diaz-Aimar-para-globant.pdf');
});

test('conBase inserta <base> en el head y no duplica', () => {
  const html = '<html><head><title>x</title></head><body></body></html>';
  const con = conBase(html, 'https://aimarfelipe.vercel.app/');
  assert.match(con, /<head>\n<base href="https:\/\/aimarfelipe\.vercel\.app\/">/);
  assert.equal(conBase(con, 'https://otro.com'), con);
  assert.match(conBase('<p>suelto</p>', 'https://a.com'), /^<base href="https:\/\/a\.com\/">/);
});

test('mensaje para compartir incluye puesto, empresa y enlace', () => {
  const { asunto, texto } = mensajeCompartir({ puesto: 'Dev', empresa: 'Acme' }, 'https://x/cv/1/pdf');
  assert.equal(asunto, 'CV Felipe Diaz Aimar — Dev en Acme');
  assert.match(texto, /para Dev en Acme: https:\/\/x\/cv\/1\/pdf$/);
  assert.ok(enlaceWhatsApp(texto).startsWith('https://wa.me/?text='));
  assert.equal(fechaCorta('2026-11-29'), '29/11/2026');
});

test('validación del servicio: alta completa y parcial', () => {
  assert.throws(() => limpiar({ html: '<p>x</p>' }), /titulo/);
  assert.throws(() => limpiar({ titulo: 'a' }), /html/);
  assert.throws(() => limpiar({ titulo: 'a', html: 'x', estado: 'enviado' }), /estado/);
  assert.throws(() => limpiar({ titulo: 'a', html: 'x', fecha: '29/11/2026' }), /fecha/);
  assert.deepEqual(limpiar({ titulo: ' CV ', html: '<p>x</p>' }), { titulo: 'CV', html: '<p>x</p>' });
  assert.deepEqual(limpiar({ estado: 'rubro' }, { parcial: true }), { estado: 'rubro' });
  assert.throws(() => limpiar({ titulo: '  ' }, { parcial: true }), /titulo/);
});

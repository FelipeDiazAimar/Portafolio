// Dónde están, en la ventana, los huecos (contraformas) de la "o" y de la "b" de "Hablemos.".
// El avioncito del email pasa por dentro de ellos en sus rizos (ver rutaAvion.js).
//
// Se mide sobre el texto real: el rectángulo de cada letra sale de un Range del DOM y la
// forma de la tinta (dónde empieza el trazo, cuánto mide una "x") de las métricas del mismo
// tipo de letra en un canvas.
export function medirHuecosTitulo(titulo) {
  if (!titulo) return null;
  // Las letras pueden estar repartidas en varios nodos de texto (TextoPartido arma un span por
  // letra para la aparición): se recorren todos y se arma el texto completo con su nodo de origen.
  // (Antes sólo se miraba el primer hijo y, con las letras en spans, no se medía nada: el avión no
  // pasaba por las letras.)
  const caracteres = [];
  const caminante = document.createTreeWalker(titulo, NodeFilter.SHOW_TEXT);
  for (let n = caminante.nextNode(); n; n = caminante.nextNode()) {
    for (let k = 0; k < n.data.length; k += 1) caracteres.push({ nodo: n, offset: k, letra: n.data[k] });
  }
  const texto = caracteres.map((c) => c.letra).join('');
  const indiceB = texto.indexOf('b');
  const indiceO = texto.lastIndexOf('o');
  if (indiceB < 0 || indiceO < 0) return null;

  const estilo = getComputedStyle(titulo);
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = estilo.letterSpacing;
  const tamano = parseFloat(estilo.fontSize);
  const metricasX = ctx.measureText('x');
  // La caja de texto de un Range empieza a una altura de ascenso de la línea base.
  const ascenso = metricasX.fontBoundingBoxAscent ?? tamano * 0.97;
  const alturaX = metricasX.actualBoundingBoxAscent ?? tamano * 0.55;
  const rango = document.createRange();

  // fraccionX: dónde cae el centro del hueco dentro de la tinta de la letra (0 = borde izquierdo).
  function medir(indice, fraccionX) {
    const { nodo, offset } = caracteres[indice];
    rango.setStart(nodo, offset);
    rango.setEnd(nodo, offset + 1);
    const caja = rango.getBoundingClientRect();
    const tinta = ctx.measureText(texto[indice]);
    const izquierda = caja.left - tinta.actualBoundingBoxLeft;
    const ancho = tinta.actualBoundingBoxLeft + tinta.actualBoundingBoxRight;
    return {
      x: izquierda + ancho * fraccionX,
      y: caja.top + ascenso - alturaX / 2,
      radio: tamano * 0.115,
    };
  }

  // La "o" es simétrica; en la "b" el hueco queda a la derecha del palo.
  return [medir(indiceO, 0.5), medir(indiceB, 0.6)];
}

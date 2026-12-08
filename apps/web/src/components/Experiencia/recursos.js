// Carga de assets reales del pasillo (Poly Haven, ver data/pasilloAssets.js):
// - modelos .glb optimizados (meshopt + WebP), con caché: cada id se baja una sola vez y se
//   clona para cada aparición (comparte geometría y materiales);
// - texturas PBR (diffuse, normal, ARM) para pisos, paredes y estanterías.
// Todo es asíncrono: la escena se arma enseguida y las cosas aparecen cuando llegan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { memoriaJusta } from '@/lib/hidratacion.js';

const BASE = '/pasillo';

// En celulares las texturas se suben a la mitad de lado (¼ de memoria): con las de 1024 px el
// pasillo pasaba ~450 MB al crearse y ~900 MB recorriéndolo, y el teléfono cerraba la pestaña.
const LADO_MAX_LIVIANO = 512;
// los modelos (objetos sueltos, chicos en pantalla) son la mayoría de las texturas: más chicos todavía
const LADO_MODELO_LIVIANO = 256;

// Devuelve la imagen achicada a `max` px de lado (en un lienzo) o la misma si ya entra. Cierra el
// ImageBitmap original, que el recolector no libera solo.
function achicar(imagen, max) {
  const w = imagen?.width ?? 0;
  const h = imagen?.height ?? 0;
  if (!w || !h || Math.max(w, h) <= max) return imagen;
  const k = max / Math.max(w, h);
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(w * k));
  lienzo.height = Math.max(1, Math.round(h * k));
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close?.();
  return lienzo;
}

// `medidaDe(id)`: medidas reales [ancho, alto, fondo] (m) según Poly Haven, para corregir modelos
// que vienen exportados en otra escala (p. ej. steel_frame_shelves_01 viene ×10).
export function crearRecursos(renderer, medidaDe = () => null, { antesDeTexturas = null } = {}) {
  const cargador = new GLTFLoader();
  cargador.setMeshoptDecoder(MeshoptDecoder);
  const texturas = new THREE.TextureLoader();
  const modelos = new Map(); // id -> Promise<Object3D normalizado>
  const juegos = new Map(); // id -> Promise<{ map, normalMap, arm }>
  const anisotropia = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let destruido = false;
  const liviano = memoriaJusta();
  // lo ya cargado, para liberarlo en el acto al destruir (ver destruir)
  const modelosListos = new Set();
  const texturasListas = new Set();

  // Modelo con la base en y = 0 y centrado en x/z; sombras activadas.
  function modelo(id) {
    if (!modelos.has(id)) {
      modelos.set(
        id,
        cargador.loadAsync(`${BASE}/m/${id}.glb`).then((gltf) => {
          const raiz = gltf.scene;
          raiz.updateMatrixWorld(true);
          let caja = new THREE.Box3().setFromObject(raiz);
          const real = medidaDe(id);
          if (real) {
            const tam = caja.getSize(new THREE.Vector3());
            const factor = Math.max(...real) / Math.max(tam.x, tam.y, tam.z);
            if (factor > 1.4 || factor < 0.7) {
              raiz.scale.multiplyScalar(factor);
              raiz.updateMatrixWorld(true);
              caja = new THREE.Box3().setFromObject(raiz);
            }
          }
          const centro = caja.getCenter(new THREE.Vector3());
          const envoltorio = new THREE.Group();
          raiz.position.sub(new THREE.Vector3(centro.x, caja.min.y, centro.z));
          envoltorio.add(raiz);
          envoltorio.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            const lista = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of lista) {
              for (const clave of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
                const t = m[clave];
                if (!t) continue;
                t.anisotropy = anisotropia;
                // (la misma textura puede estar en varias claves: se achica una sola vez)
                if (liviano && !t.userData.achicada && t.image) {
                  t.userData.achicada = true;
                  const chica = achicar(t.image, LADO_MODELO_LIVIANO);
                  if (chica !== t.image) {
                    t.image = chica;
                    t.needsUpdate = true;
                  }
                }
              }
              // el vidrio de Poly Haven viene con transmisión, que obliga a dibujar toda la escena otra
              // vez en cada cuadro (la mitad del costo del pasillo): pasa a vidrio transparente
              // común, que con el mapa de entorno sigue reflejando
              if (m.transmission > 0) {
                m.transmission = 0;
                m.transparent = true;
                m.opacity = Math.min(m.opacity, 0.28);
                m.depthWrite = false;
              } else if (m.side === THREE.DoubleSide && !m.transparent && !m.alphaTest) {
                // las caras traseras de lo opaco no se ven: no se dibujan
                m.side = THREE.FrontSide;
              }
            }
          });
          envoltorio.userData.medidas = caja.getSize(new THREE.Vector3());
          modelosListos.add(envoltorio);
          return envoltorio;
        }),
      );
    }
    return modelos.get(id);
  }

  async function instancia(id) {
    const plantilla = await modelo(id);
    if (destruido) return null;
    const copia = plantilla.clone(true);
    copia.userData.medidas = plantilla.userData.medidas;
    copia.userData.id = id;
    return copia;
  }

  // Las texturas de pisos, paredes y estantes se decodifican fuera del hilo principal
  // (createImageBitmap): con <img>, el navegador las decodificaba al subirlas a la GPU, en el hilo
  // principal, y varias juntas trababan la página ~0,7 s. Misma orientación que TextureLoader
  // (volteada en el bitmap, sin flipY) y sin premultiplicar ni convertir colores (normales y ARM son
  // datos, no color).
  const bitmaps = typeof createImageBitmap === 'function' ? new THREE.ImageBitmapLoader() : null;
  bitmaps?.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  function cargarTextura(url, color) {
    return new Promise((resolver) => {
      const listo = (t) => {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = anisotropia;
        if (color) t.colorSpace = THREE.SRGBColorSpace;
        texturasListas.add(t);
        resolver(t);
      };
      if (bitmaps) {
        bitmaps.load(
          url,
          (imagen) => {
            const t = new THREE.Texture(liviano ? achicar(imagen, LADO_MAX_LIVIANO) : imagen);
            t.flipY = false;
            t.needsUpdate = true;
            listo(t);
          },
          undefined,
          () => resolver(null),
        );
        return;
      }
      texturas.load(
        url,
        (t) => {
          if (liviano) t.image = achicar(t.image, LADO_MAX_LIVIANO);
          listo(t);
        },
        undefined,
        () => resolver(null),
      );
    });
  }

  function juego(id) {
    if (!juegos.has(id)) {
      juegos.set(
        id,
        Promise.all([cargarTextura(`${BASE}/t/${id}_diff.webp`, true), cargarTextura(`${BASE}/t/${id}_nor.webp`), cargarTextura(`${BASE}/t/${id}_arm.webp`)]).then(([map, normalMap, arm]) => ({ map, normalMap, arm })),
      );
    }
    return juegos.get(id);
  }

  // Material PBR que se completa cuando llegan las texturas (mientras, color liso).
  // Con las texturas el material pasa a otra variante de shader. `antesDeTexturas(prueba, material)`
  // (opcional) compila esa variante con una copia antes de aplicarlas: si no, el primer cuadro que
  // lo dibuja la compila de forma sincrónica y traba la página.
  function materialPBR(id, { color = '#9a9a9a', vertexColors = false, escalaNormal = 1, rugosidad = 1, metal = 1 } = {}) {
    const material = new THREE.MeshStandardMaterial({ color, vertexColors, roughness: 0.8, metalness: 0 });
    juego(id).then(async ({ map, normalMap, arm }) => {
      if (destruido) return;
      const aplicar = (m) => {
        if (map) {
          m.map = map;
          m.color.set('#ffffff');
        }
        if (normalMap) {
          m.normalMap = normalMap;
          m.normalScale.set(escalaNormal, escalaNormal);
        }
        if (arm) {
          m.aoMap = arm;
          m.roughnessMap = arm;
          m.metalnessMap = arm;
          m.roughness = rugosidad;
          m.metalness = metal;
        }
        m.needsUpdate = true;
      };
      if (antesDeTexturas) {
        // la copia lleva el mismo shader inyectado (construcción) y no se libera: así su programa
        // queda en la caché para el material real
        const prueba = material.clone();
        prueba.onBeforeCompile = material.onBeforeCompile;
        prueba.customProgramCacheKey = material.customProgramCacheKey;
        aplicar(prueba);
        await Promise.resolve(antesDeTexturas(prueba, material)).catch(() => {});
        if (destruido) return;
      }
      aplicar(material);
    });
    return material;
  }

  // Libera un modelo de la memoria (GPU y caché): la próxima vez se vuelve a pedir (sale de la caché
  // HTTP). Las imágenes de GLTFLoader son ImageBitmap, que el recolector no libera solo.
  function liberarModelo(raiz) {
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const clave in m) {
          const t = m[clave];
          if (!t?.isTexture) continue;
          t.dispose();
          if (typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) t.image.close();
        }
        m.dispose();
      }
    });
  }
  function olvidar(id) {
    const pendiente = modelos.get(id);
    if (!pendiente) return;
    modelos.delete(id);
    pendiente
      .then((m) => {
        modelosListos.delete(m);
        liberarModelo(m);
      })
      .catch(() => {});
  }

  return {
    instancia,
    plantilla: modelo,
    olvidar,
    precargar: (ids) => Promise.all(ids.map((id) => modelo(id).catch(() => null))),
    materialPBR,
    // Libera en el acto lo ya cargado: el renderer se destruye enseguida después (renderer.dispose
    // olvida qué texturas subió) y un dispose posterior, en un .then, ya no las borraba de la GPU:
    // quedaban ~200 MB colgados cada vez que el celular soltaba el pasillo. Lo que todavía se está
    // bajando no llegó a la GPU: con `destruido` no se usa.
    destruir() {
      destruido = true;
      for (const m of modelosListos) liberarModelo(m);
      modelosListos.clear();
      for (const t of texturasListas) {
        t.dispose();
        if (typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) t.image.close();
      }
      texturasListas.clear();
    },
  };
}

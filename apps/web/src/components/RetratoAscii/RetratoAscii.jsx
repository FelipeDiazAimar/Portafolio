'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePortfolio } from '@/contexto/ProveedorPortfolio.jsx';
import { esTactil, prefiereMovimientoReducido } from '@/lib/entrada.js';
import { trasBienvenida } from '@/lib/bienvenida.js';
import RevelarEsqueleto from '@/components/RayosX/RevelarEsqueleto.jsx';
import ZonaTactil from '@/components/RayosX/ZonaTactil.jsx';
import MediotonoRetrato, { MEDIOTONO } from './MediotonoRetrato.jsx';
import AjustesMediotono, { quiereAjustarMediotono } from './AjustesMediotono.jsx';
import styles from './RetratoAscii.module.css';

const RUTA_RETRATO = '/retrato.png';
// Medidas reales del archivo. Tienen que coincidir con el `aspect-ratio` de `.marco`: el revelado
// del esqueleto cubre la caja entera y se calibra en fracciones de ella.
const ANCHO_RETRATO = 1792;
const ALTO_RETRATO = 2390;
// Mismo valor que en NombreAscii: la foto aparece al irse la portada de Bienvenida (src/lib/bienvenida.js).
const DEMORA_INICIO_MS = 350;
// Lo que tarda la foto en apagarse al pasar al fondo de esqueletos (.apagado: 0,35 s + 1,2 s).
const APAGADO_MS = 1600;
// Cuántas alturas de pantalla de scroll tarda el retrato en apagarse del todo.
const ALTURAS_PARA_DESVANECER = 0.85;

// Retrato del hero. Aparece con un fundido al irse el splash; al pasar el mouse por encima se
// revela un esqueleto en rayos X (RevelarEsqueleto).
// `rayosX`: el hero pasó al fondo de esqueletos (la foto se funde). `alDispararRayosX`: lo pide el
// revelado tras unos segundos con el cursor sobre la foto.
export default function RetratoAscii({ rayosX = false, alDispararRayosX }) {
  const { seccionActiva } = usePortfolio();
  const refMarco = useRef(null);
  const [tactil, setTactil] = useState(false);
  // Entrada: la foto se arma primero con puntos de medio tono (MediotonoRetrato) y después aparece la
  // foto real. `fotoLista`: ya se ve la foto (y se puede revelar el esqueleto); `mediotono`: el canvas
  // de los puntos sigue montado (se va al terminar su salida).
  const [fotoLista, setFotoLista] = useState(false);
  const [mediotono, setMediotono] = useState(false);
  // ?ajustarMediotono: panel con sliders; los puntos quedan armados mientras se ajustan
  const [ajustando, setAjustando] = useState(false);
  const [ajustes, setAjustes] = useState(MEDIOTONO);
  const [repetir, setRepetir] = useState(0);
  const [verFoto, setVerFoto] = useState(false);
  const [mostrandoFoto, setMostrandoFoto] = useState(false);
  useEffect(() => {
    setTactil(esTactil());
    setAjustando(quiereAjustarMediotono());
  }, []);
  const cambiarAjustes = (nuevos) => {
    setAjustes(nuevos);
    setMostrandoFoto(false);
    setFotoLista(false);
  };
  const repetirEntrada = () => {
    setMostrandoFoto(verFoto);
    setFotoLista(false);
    setMediotono(true);
    setRepetir((n) => n + 1);
  };
  // El revelado sigue montado mientras la foto se apaga: si se desmontaba enseguida, lo revelado
  // desaparecía y la foto volvía a verse ENTERA durante el fundido. Va dentro del marco, así que se
  // apaga junto con la foto; recién después se suelta (libera su memoria de video).
  const [revelarVivo, setRevelarVivo] = useState(!rayosX);
  useEffect(() => {
    if (!rayosX) {
      setRevelarVivo(true);
      return undefined;
    }
    const t = setTimeout(() => setRevelarVivo(false), APAGADO_MS);
    return () => clearTimeout(t);
  }, [rayosX]);

  useEffect(() => {
    const demora = prefiereMovimientoReducido() ? 0 : DEMORA_INICIO_MS;
    return trasBienvenida(() => {
      if (prefiereMovimientoReducido()) setFotoLista(true);
      else setMediotono(true);
    }, demora);
  }, []);

  // El retrato se difumina con el scroll. Se escribe una variable CSS directo en el nodo, sin
  // estado de React: cambia en cada cuadro de scroll.
  useEffect(() => {
    const marco = refMarco.current;
    if (!marco) return undefined;
    let cuadro = 0;
    function actualizar() {
      cuadro = 0;
      const progreso = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * ALTURAS_PARA_DESVANECER)));
      marco.style.setProperty('--desvanecido', progreso.toFixed(3));
    }
    function alScrollear() {
      if (!cuadro) cuadro = requestAnimationFrame(actualizar);
    }
    actualizar();
    window.addEventListener('scroll', alScrollear, { passive: true });
    return () => {
      window.removeEventListener('scroll', alScrollear);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  return (
    <div className={`${styles.marco} ${rayosX ? styles.apagado : ''}`} ref={refMarco}>
      <Image
        src={RUTA_RETRATO}
        alt=""
        width={ANCHO_RETRATO}
        height={ALTO_RETRATO}
        priority
        className={`${styles.foto} ${fotoLista ? styles.revelada : ''}`}
      />
      {/* Hover: debajo del cursor aparece el esqueleto (rayos X). */}
      {/* Táctil: capa que deja pintar con el dedo (la foto) y mover el fondo de esqueletos */}
      {mediotono && (
        <MediotonoRetrato
          src={RUTA_RETRATO}
          alPasarAFoto={() => setFotoLista(true)}
          alTerminar={() => !ajustando && setMediotono(false)}
          ajustes={ajustando ? ajustes : null}
          fijo={ajustando && !mostrandoFoto}
          repetir={repetir}
        />
      )}
      {ajustando && <AjustesMediotono ajustes={ajustes} alCambiar={cambiarAjustes} alRepetir={repetirEntrada} verFoto={verFoto} alVerFoto={setVerFoto} />}
      {tactil && fotoLista && seccionActiva === 'inicio' && !prefiereMovimientoReducido() && <ZonaTactil modo={rayosX ? 'fondo' : 'foto'} refMarco={refMarco} />}
      {fotoLista && <RevelarEsqueleto refMarco={refMarco} activo={revelarVivo && seccionActiva === 'inicio'} alDisparar={alDispararRayosX} />}
    </div>
  );
}

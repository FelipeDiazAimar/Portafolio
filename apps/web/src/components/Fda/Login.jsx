'use client';

import { useState } from 'react';
import Ico from './Iconos.jsx';
import { entrar } from './api.js';
import styles from './Fda.module.css';

export default function Login({ habilitado, alEntrar }) {
  const [password, setPassword] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    if (!password || enviando) return;
    setEnviando(true);
    setError('');
    try {
      await entrar(password);
      alEntrar();
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className={`${styles.tema} ${styles.login}`}>
      <div className={styles.loginEscena}>
      {/* tres hojas A4 sobre la mesa, en abanico: el mismo papel que se edita adentro */}
      <div className={styles.loginMesa} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${styles.hojita} ${styles[`hojita${i}`]}`}>
            <span className={styles.hojitaLado}>
              <i className={styles.hojitaFoto} />
              <i /><i /><i /><i />
            </span>
            <span className={styles.hojitaCuerpo}>
              <b /><i /><i /><i /><b /><i /><i /><i /><i /><b /><i /><i />
            </span>
          </div>
        ))}
      </div>

      <form className={styles.loginCaja} onSubmit={enviar}>
        <div className={styles.loginMarca}>
          <span className={`${styles.logo} ${styles.loginLogo}`} aria-hidden="true">C</span>
          <span className={styles.loginPrivado}><Ico nombre="candado" tam={13} /> Acceso privado</span>
        </div>
        <div>
          <h1>Mis CVs</h1>
          <p className={styles.loginLema}>Un currículum para cada trabajo, siempre a mano.</p>
        </div>

        {habilitado ? (
          <>
            <label className={styles.loginCampo}>
              Contraseña
              <span className={styles.loginClave}>
                <input
                  type={ver ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  aria-invalid={Boolean(error)}
                />
                <button type="button" className={styles.circular} onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña'} aria-pressed={ver}>
                  <Ico nombre={ver ? 'ojoNo' : 'ojo'} />
                </button>
              </span>
            </label>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="submit" className={`${styles.primario} ${styles.loginEntrar}`} disabled={enviando || !password}>
              {enviando ? 'Entrando…' : <>Entrar <Ico nombre="adelante" tam={16} /></>}
            </button>
          </>
        ) : (
          <p className={styles.error} role="alert">
            El acceso está apagado: falta definir <code>FDA_PASSWORD</code> en el servidor (apps/api/.env o variables de Vercel).
          </p>
        )}
      </form>
      </div>
    </div>
  );
}

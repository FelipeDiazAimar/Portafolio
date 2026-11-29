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
      {/* una hoja A4 asomando detrás: el papel sobre la mesa, igual que dentro del ABM */}
      <div className={styles.loginHoja} aria-hidden="true" />

      <form className={styles.loginCaja} onSubmit={enviar}>
        <span className={`${styles.logo} ${styles.loginLogo}`} aria-hidden="true">C</span>
        <div>
          <h1>Mis CVs</h1>
          <p className={styles.tenue}>Un currículum para cada trabajo, siempre a mano.</p>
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
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
          </>
        ) : (
          <p className={styles.error} role="alert">
            El acceso está apagado: falta definir <code>FDA_PASSWORD</code> en el servidor (apps/api/.env o variables de Vercel).
          </p>
        )}
      </form>
    </div>
  );
}

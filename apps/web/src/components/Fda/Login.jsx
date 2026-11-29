'use client';

import { useState } from 'react';
import { entrar } from './api.js';
import styles from './Fda.module.css';

export default function Login({ habilitado, alEntrar }) {
  const [password, setPassword] = useState('');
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
    <div className={styles.login}>
      <form className={styles.loginCaja} onSubmit={enviar}>
        <h1>FDA</h1>
        <p className={styles.tenue}>Administración de CVs</p>
        {habilitado ? (
          <>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              autoComplete="current-password"
              autoFocus
              aria-label="Contraseña"
            />
            <button type="submit" className={styles.primario} disabled={enviando || !password}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
            {error && <p className={styles.error} role="alert">{error}</p>}
          </>
        ) : (
          <p className={styles.error} role="alert">
            El ABM está apagado: falta definir <code>FDA_PASSWORD</code> en el servidor (apps/api/.env o variables de Vercel).
          </p>
        )}
      </form>
    </div>
  );
}

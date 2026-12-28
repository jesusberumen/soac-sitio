// Pantalla para entrar a editar. Ocupa toda la ventana, sin menú ni pie del sitio.
import { useRef, useState } from 'react';
import { Logotipo } from '../piezas.jsx';
import { medida } from '../fotos.js';
import { Icono } from './iconos.jsx';

export function Acceso({ clave, entrar, sitio, foto }) {
  const [valor, setValor] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const campo = useRef(null);
  const revisar = (e) => {
    e.preventDefault();
    if (valor === clave) return entrar();
    setError(valor ? 'La contraseña no coincide. Revisa las mayúsculas y vuelve a intentar.' : 'Escribe la contraseña.');
    campo.current.focus(); campo.current.select();
  };
  return (
    <main className="ed-acceso">
      {foto && <img className="ed-acceso-foto" src={medida(foto, 1600)} alt="" />}
      <div className="ed-acceso-lado">
        <div className="ed-acceso-marca">
          <Logotipo s={sitio} className="ed-acceso-logo" />
          <p><strong>{sitio.nombre}</strong>{sitio.nombreLargo}</p>
        </div>
        <form onSubmit={revisar} noValidate>
          <h1>Editar el sitio</h1>
          <p>Entra para cambiar los textos, las fotos y los eventos de la página.</p>
          <label htmlFor="ed-clave">Contraseña</label>
          <div className="ed-clave">
            <input ref={campo} id="ed-clave" type={visible ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" spellCheck="false" autoFocus
              value={valor} aria-invalid={!!error} aria-describedby={error ? 'ed-clave-error' : undefined}
              onChange={(e) => { setValor(e.target.value); setError(''); }} />
            <button type="button" className="ed-icono" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => setVisible(!visible)}><Icono nombre={visible ? 'ojoCerrado' : 'ojo'} /></button>
          </div>
          {error && <p id="ed-clave-error" className="ed-error" role="alert">{error}</p>}
          <button className="boton">Entrar</button>
        </form>
        <a className="ed-acceso-volver" href="#/inicio">Volver al sitio</a>
      </div>
    </main>
  );
}

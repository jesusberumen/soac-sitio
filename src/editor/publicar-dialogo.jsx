// Ventana para publicar: pide la clave la primera vez, muestra el avance y resuelve errores y conflictos.
import { useEffect, useRef, useState } from 'react';
import { leerClave, guardarClave, olvidarClave, ENLACE_CLAVE } from '../publicar.js';
import { Dialogo } from './dialogo.jsx';
import { Choques } from './choques.jsx';

export function DialogoPublicar({ cerrar, ...datos }) {
  const { publicacion: { fase, choques }, hayCambios } = datos;
  const caja = useRef(null);
  // Al cambiar de paso desaparece el botón que se pulsó; el foco se queda en la ventana.
  useEffect(() => { if (document.activeElement === document.body) caja.current.focus(); }, [fase]);
  const titulo = fase === 'conflicto' ? (choques.length ? 'Elige qué versión se queda' : 'Hay una versión más reciente')
    : fase === 'error' ? 'No se pudo publicar'
      : fase === 'subiendo' || (fase === 'esperando' && !hayCambios) ? 'Publicando'
        : fase === 'listo' && !hayCambios ? 'Cambios publicados' : 'Publicar cambios';
  return (
    <Dialogo titulo={titulo} cerrar={cerrar} ancho={fase === 'conflicto' ? 620 : undefined}>
      <div className="ed-pasos" ref={caja} tabIndex="-1"><Paso {...datos} cerrar={cerrar} /></div>
    </Dialogo>
  );
}

function Paso({ publicacion, hayCambios, publicar, usarReciente, respaldar, cerrar }) {
  const { fase, texto, tipo, choques, elecciones } = publicacion;
  const [conClave, setConClave] = useState(() => !!leerClave());

  if (!window.isSecureContext) {
    return <p>Para publicar, abre el sitio con <strong>https://</strong> al inicio de la dirección. Así tu clave viaja protegida.</p>;
  }
  if (fase === 'conflicto' && choques.length) return <Choques {...{ choques, elecciones, publicar, cerrar }} key={choques[0].clave} />;
  // Un borrador tan viejo que ya no se encuentra de qué versión salió.
  if (fase === 'conflicto') {
    return (
      <>
        <p role="alert">{texto} Puede que otra persona haya publicado. Elige con qué versión te quedas:</p>
        <div className="ed-opcion">
          <button type="button" className="boton ed-boton" onClick={() => { respaldar(); usarReciente(); cerrar(); }}>Abrir la versión reciente</button>
          <p>Tus cambios salen de la página, pero antes se descarga una copia para que no los pierdas.</p>
        </div>
        <div className="ed-opcion">
          <button type="button" className="boton fantasma ed-boton" onClick={() => publicar({ forzar: true })}>Publicar la mía</button>
          <p>Reemplaza por completo lo que publicó la otra persona.</p>
        </div>
      </>
    );
  }
  if (fase === 'subiendo') {
    return (
      <>
        <p role="status">{texto}</p>
        <div className="ed-avance" />
        <p className="ed-nota">No cierres la página hasta que termine.</p>
      </>
    );
  }
  if (!hayCambios && fase !== 'error') {
    return (
      <>
        <p role="status">{texto || 'No hay nada pendiente: lo que ves aquí ya está publicado.'}</p>
        {fase === 'esperando' && <div className="ed-avance" />}
        <div className="ed-botones">
          <button type="button" className="boton ed-boton" onClick={cerrar}>{fase === 'esperando' ? 'Seguir editando' : 'Cerrar'}</button>
          {fase === 'listo' && <a className="boton fantasma ed-boton" href={location.pathname} target="_blank" rel="noopener">Ver el sitio</a>}
        </div>
        {fase === 'nada' && conClave && <Olvidar listo={() => setConClave(false)} />}
      </>
    );
  }
  const malaClave = fase === 'error' && tipo === 'clave';
  return (
    <>
      {fase === 'error'
        ? <p className="ed-error" role="alert">{texto}</p>
        : <p role="status">{fase === 'nada' ? 'Lo que cambiaste quedará a la vista de todos en uno o dos minutos.' : 'La publicación anterior ya se envió. Después hiciste más cambios, que todavía no se publican.'}</p>}
      {conClave && !malaClave
        ? (
          <>
            <div className="ed-botones">
              <button type="button" className="boton ed-boton" data-foco onClick={() => publicar()}>{fase === 'error' ? 'Publicar otra vez' : 'Publicar ahora'}</button>
              <button type="button" className="boton fantasma ed-boton" onClick={cerrar}>Seguir editando</button>
            </div>
            <Olvidar listo={() => setConClave(false)} />
          </>
        )
        : (
          <>
            <PedirClave alGuardar={() => { setConClave(true); publicar(); }} />
            {malaClave && leerClave() && <button type="button" className="ed-enlace" onClick={() => publicar()}>Probar otra vez con la clave guardada</button>}
          </>
        )}
    </>
  );
}

function Olvidar({ listo }) {
  return <button type="button" className="ed-enlace" onClick={() => { olvidarClave(); listo(); }}>Olvidar la clave en este equipo</button>;
}

function PedirClave({ alGuardar }) {
  const [clave, setClave] = useState('');
  const [recordar, setRecordar] = useState(false);
  const guardar = (e) => {
    e.preventDefault();
    try { guardarClave(clave, recordar); } catch { guardarClave(clave, false); } // sin espacio para recordarla
    alGuardar();
  };
  return (
    <form className="ed-pasos" onSubmit={guardar}>
      <div className="ed-campo">
        <label htmlFor="ed-clave-publicar">Clave de publicación</label>
        <input id="ed-clave-publicar" data-foco type="password" autoComplete="off" required pattern=".*\S.*" title="Pega la clave de publicación" value={clave} onChange={(e) => setClave(e.target.value)} />
        <small>No es la contraseña con la que entraste. Es un texto largo que empieza con “github_pat_” y te lo da quien administra la cuenta de GitHub del sitio.</small>
      </div>
      <details className="ed-ayuda">
        <summary>Yo administro la cuenta: cómo crear la clave</summary>
        <ol>
          <li><a href={ENLACE_CLAVE} target="_blank" rel="noreferrer">Abre esta página de GitHub</a> e inicia sesión.</li>
          <li>En “Repository access” elige “Only select repositories” y marca soac-sitio.</li>
          <li>Pulsa el botón verde del final, copia la clave y pégala aquí. GitHub la muestra una sola vez.</li>
        </ol>
      </details>
      <label className="ed-casilla"><input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} /> Recordarla en este equipo (solo si es tuyo)</label>
      <button className="boton ed-boton">Guardar clave y publicar</button>
    </form>
  );
}

import { useState, useRef } from 'react';
import { SECCIONES, CAMPOS_ENCABEZADO } from './esquema.js';
import { SeccionGoogle } from './guia-google.jsx';
import { BotonGoogle, usaAcceso } from './google.jsx';
import { armarSitio, leerSitio, leerClave, guardarClave, olvidarClave, ENLACE_CLAVE } from './publicar.js';

// ---------- utilidades ----------

function descargar(nombre, texto, tipo) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Reduce la foto al ancho indicado y la guarda como JPEG dentro del contenido.
function leerImagen(archivo, ancho = 1400) {
  return new Promise((ok, mal) => {
    const lector = new FileReader();
    lector.onerror = mal;
    lector.onload = () => {
      const img = new Image();
      img.onerror = mal;
      img.onload = () => {
        const esc = Math.min(1, ancho / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const png = archivo.type === 'image/png' || archivo.type === 'image/svg+xml';
        ok(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.82));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

// ---------- campos ----------

function Campo({ campo, valor, cambiar }) {
  const id = useRef('c' + Math.random().toString(36).slice(2)).current;
  const etiqueta = <label htmlFor={id}>{campo.etiqueta}</label>;
  switch (campo.tipo) {
    case 'parrafo':
      return <div className="campo">{etiqueta}<textarea id={id} rows={campo.filas || 4} value={valor || ''} onChange={(e) => cambiar(e.target.value)} /></div>;
    case 'fecha':
      return <div className="campo">{etiqueta}<input id={id} type="date" value={valor || ''} onChange={(e) => cambiar(e.target.value)} /></div>;
    case 'hora':
      return <div className="campo">{etiqueta}<input id={id} type="time" value={valor || ''} onChange={(e) => cambiar(e.target.value)} /></div>;
    case 'opciones':
      return (
        <div className="campo">{etiqueta}
          <select id={id} value={valor || ''} onChange={(e) => cambiar(e.target.value)}>
            {campo.valores.map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
      );
    case 'color':
      return <div className="campo campo-color">{etiqueta}<input id={id} type="color" value={valor || '#000000'} onChange={(e) => cambiar(e.target.value)} /></div>;
    case 'grupo':
      return (
        <fieldset className="campo lista">
          <legend>{campo.etiqueta}</legend>
          {campo.campos.map((c) => <Campo key={c.clave} campo={c} valor={valor?.[c.clave]} cambiar={(v) => cambiar({ ...valor, [c.clave]: v })} />)}
        </fieldset>
      );
    case 'imagen':
      return <CampoImagen id={id} campo={campo} etiqueta={etiqueta} valor={valor} cambiar={cambiar} />;
    case 'frases':
      return <CampoFrases campo={campo} valor={valor || []} cambiar={cambiar} />;
    case 'lista':
      return <EditorLista campos={campo.campos} nuevo={campo.nuevo} titulo={campo.titulo} etiqueta={campo.etiqueta} valor={valor || []} cambiar={cambiar} />;
    default:
      return <div className="campo">{etiqueta}<input id={id} type={campo.tipoInput || 'text'} value={valor || ''} onChange={(e) => cambiar(e.target.value)} /></div>;
  }
}

function CampoImagen({ id, campo, etiqueta, valor, cambiar }) {
  const [error, setError] = useState('');
  const esArchivo = valor && /^(data:|fotos\/)/.test(valor);
  return (
    <div className="campo">
      {etiqueta}
      <div className="campo-imagen">
        <div className="miniatura">{valor ? <img src={valor} alt="" /> : <span>Sin imagen</span>}</div>
        <div>
          <label className="boton chico">
            Subir foto
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files[0]; if (!f) return;
              try { cambiar(await leerImagen(f, campo.ancho)); setError(''); } catch { setError('No se pudo leer la imagen.'); }
              e.target.value = '';
            }} />
          </label>
          {valor && <button type="button" className="boton chico fantasma" onClick={() => cambiar('')}>Quitar</button>}
          <input id={id} type="url" placeholder="o pega el enlace de una imagen" value={esArchivo ? '' : valor || ''} onChange={(e) => cambiar(e.target.value)} />
          <small>Medida recomendada: {campo.medida}</small>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function CampoFrases({ campo, valor, cambiar }) {
  const set = (i, v) => cambiar(valor.map((x, j) => (j === i ? v : x)));
  return (
    <fieldset className="campo">
      <legend>{campo.etiqueta}</legend>
      {valor.map((f, i) => (
        <div className="frase" key={i}>
          <input value={f} onChange={(e) => set(i, e.target.value)} aria-label={`${campo.etiqueta} ${i + 1}`} />
          <button type="button" className="icono" title="Quitar" onClick={() => cambiar(valor.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      <button type="button" className="boton chico fantasma" onClick={() => cambiar([...valor, ''])}>Agregar línea</button>
    </fieldset>
  );
}

function EditorLista({ campos, nuevo, titulo, etiqueta, valor, cambiar, ordenar }) {
  const [abierto, setAbierto] = useState(null);
  const indices = valor.map((_, i) => i);
  if (ordenar) indices.sort((a, b) => ordenar(valor[a], valor[b]));
  const set = (i, item) => cambiar(valor.map((x, j) => (j === i ? item : x)));
  const mover = (i, d) => {
    const j = i + d; if (j < 0 || j >= valor.length) return;
    const copia = [...valor]; [copia[i], copia[j]] = [copia[j], copia[i]]; cambiar(copia); setAbierto(j);
  };
  return (
    <fieldset className="campo lista">
      {etiqueta && <legend>{etiqueta}</legend>}
      {valor.length === 0 && <p className="vacio">Todavía no hay elementos.</p>}
      {indices.map((i) => {
        const item = valor[i];
        return (
          <div className={'item' + (abierto === i ? ' abierto' : '')} key={i}>
            <div className="item-cabeza">
              <button type="button" className="item-titulo" onClick={() => setAbierto(abierto === i ? null : i)} aria-expanded={abierto === i}>
                {titulo(item) || 'Sin título'}
              </button>
              {!ordenar && <>
                <button type="button" className="icono" title="Subir" onClick={() => mover(i, -1)}>↑</button>
                <button type="button" className="icono" title="Bajar" onClick={() => mover(i, 1)}>↓</button>
              </>}
              <button type="button" className="icono peligro" title="Borrar" onClick={() => {
                if (confirm(`¿Borrar "${titulo(item) || 'este elemento'}"?`)) { cambiar(valor.filter((_, j) => j !== i)); setAbierto(null); }
              }}>×</button>
            </div>
            {abierto === i && (
              <div className="item-cuerpo">
                {campos.map((c) => <Campo key={c.clave} campo={c} valor={item[c.clave]} cambiar={(v) => set(i, { ...item, [c.clave]: v })} />)}
              </div>
            )}
          </div>
        );
      })}
      <button type="button" className="boton chico" onClick={() => { cambiar([...valor, { ...nuevo }]); setAbierto(valor.length); }}>
        Agregar
      </button>
    </fieldset>
  );
}

// ---------- panel ----------

export function PanelAdmin({ contenido, calendario, persona, setPersona, conGoogle, setContenido, completar, publicado, publicacion, publicar, usarReciente, cerrar, salir, seccionInicial }) {
  const [elegida, setTab] = useState(seccionInicial || 'inicio');
  const [aviso, setAviso] = useState('');
  // Un editor no ve la conexión con Google. Aunque la cambiara, google/Codigo.gs ignora ese cambio.
  const secciones = SECCIONES.filter((s) => s.clave !== 'google' || !conGoogle || persona?.rol !== 'editor');
  const sec = secciones.find((s) => s.clave === elegida) || secciones[0];
  const tab = sec.clave;
  const valor = contenido[tab];
  const cambiar = (v) => setContenido({ ...contenido, [tab]: v });
  const hayCambios = JSON.stringify(contenido) !== JSON.stringify(publicado);
  const respaldar = () => descargar(`soac-contenido-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(contenido, null, 2), 'application/json');
  const notificar = (t) => { setAviso(t); setTimeout(() => setAviso(''), 4000); };

  return (
    <aside className="panel" aria-label="Panel de administración">
      <header className="panel-cabeza">
        <div>
          <strong>Panel de edición</strong>
          <span className={'estado-cambios' + (hayCambios ? ' pendiente' : '')}>
            {hayCambios ? 'Tienes cambios sin publicar' : 'Sin cambios pendientes'}
          </span>
          {persona && <span className="quien">{persona.correo}, {persona.rol}</span>}
        </div>
        <button type="button" className="icono" onClick={cerrar} title="Cerrar panel">×</button>
      </header>

      <nav className="panel-tabs">
        {secciones.map((s) => (
          <button type="button" key={s.clave} className={s.clave === tab ? 'activo' : ''} onClick={() => setTab(s.clave)}>{s.nombre}</button>
        ))}
      </nav>

      <div className="panel-cuerpo">
        {tab === 'eventos' && calendario.fase === 'listo' && <p className="nota">Los eventos nuevos se agregan en Google Calendar. Aquí solo agrega los que lleven fotos, con el mismo nombre y fecha.</p>}
        {contenido.encabezados[tab] && (
          <Campo key={'enc' + tab} campo={{ tipo: 'grupo', etiqueta: 'Encabezado de la página', campos: CAMPOS_ENCABEZADO }} valor={contenido.encabezados[tab]}
            cambiar={(v) => setContenido({ ...contenido, encabezados: { ...contenido.encabezados, [tab]: v } })} />
        )}
        {sec.esLista
          ? <EditorLista campos={sec.campos} nuevo={sec.nuevo} titulo={sec.titulo} valor={valor} cambiar={cambiar} ordenar={sec.ordenar} />
          : sec.campos.filter((c) => c.clave !== 'claveAdmin' || !conGoogle).map((c) => <Campo key={tab + c.clave} campo={c} valor={valor[c.clave]}
            cambiar={(v) => cambiar({ ...valor, [c.clave]: v, ...(tab === 'google' && { acceso: false }) })} />)}
        {tab === 'google' && <SeccionGoogle google={valor} cambiar={cambiar} calendario={calendario} persona={persona} setPersona={setPersona} />}
        {tab === 'sitio' && !conGoogle && (
          <p className="nota">La contraseña solo evita que un visitante abra el panel por accidente. Cualquiera que lea el código del archivo puede verla, así que no reutilices una contraseña importante.</p>
        )}
      </div>

      <footer className="panel-pie">
        <Publicar google={contenido.google} accesoGoogle={conGoogle ? publicado.google : contenido.google} conGoogle={conGoogle} persona={persona} setPersona={setPersona} hayCambios={hayCambios} publicacion={publicacion} publicar={publicar} respaldar={respaldar} usarReciente={usarReciente} />
        <details className="panel-mas">
        <summary>Más opciones</summary>
        <div className="panel-acciones">
          <button type="button" className="boton fantasma" onClick={() => descargar('index.html', armarSitio(contenido, leerSitio(document.documentElement.outerHTML)), 'text/html')}>
            Descargar copia del sitio
          </button>
          <button type="button" className="boton fantasma" onClick={respaldar}>
            Respaldo (.json)
          </button>
          <label className="boton fantasma">
            Cargar respaldo
            <input type="file" accept="application/json,.json" hidden onChange={(e) => {
              const f = e.target.files[0]; if (!f) return;
              f.text().then((t) => {
                try {
                  const datos = JSON.parse(t);
                  if (!datos.sitio || !datos.inicio) throw new Error();
                  setContenido(completar(datos)); notificar('Respaldo cargado.');
                } catch { notificar('Ese archivo no es un respaldo válido de SOAC.'); }
              });
              e.target.value = '';
            }} />
          </label>
          <button type="button" className="boton fantasma" disabled={!hayCambios} onClick={() => {
            if (confirm('Se perderán los cambios que no has publicado. ¿Continuar?')) { setContenido(publicado); notificar('Volviste a la versión publicada.'); }
          }}>Descartar cambios</button>
          <button type="button" className="boton fantasma" onClick={salir}>Cerrar sesión</button>
        </div>
        </details>
        {aviso && <p className="aviso-panel" role="status">{aviso}</p>}
      </footer>
    </aside>
  );
}

// Botón de publicar y todo lo que puede pasar después: pedir la clave, avance, error o conflicto.
function Publicar({ google, accesoGoogle, conGoogle, persona, setPersona, hayCambios, publicacion, publicar, respaldar, usarReciente }) {
  const [pidiendo, setPidiendo] = useState(false);
  const [clave, setClave] = useState('');
  const [recordar, setRecordar] = useState(false);
  const [conClave, setConClave] = useState(() => !!leerClave());
  const { fase, texto, tipo } = publicacion;
  const ocupado = fase === 'subiendo';
  const pedirClave = pidiendo || (fase === 'error' && tipo === 'clave');

  if (!window.isSecureContext) {
    return <p className="nota">Para publicar, abre el sitio con <strong>https://</strong> al inicio de la dirección. Así tu clave viaja protegida.</p>;
  }
  if (fase === 'conflicto') {
    return (
      <div className="publicar" role="alert">
        <p><strong>{texto}</strong> Puede que otra persona haya publicado. Si publicas lo tuyo, reemplazas esa versión completa.</p>
        <button type="button" className="boton" onClick={() => { respaldar(); usarReciente(); }}>Descargar respaldo de lo mío y abrir la versión reciente</button>
        <button type="button" className="boton fantasma" onClick={() => publicar(true)}>Publicar lo mío de todos modos</button>
      </div>
    );
  }
  // Con cuentas de Google no se pide clave. Si la sesión terminó, se entra otra vez sin perder los cambios.
  if (conGoogle || (persona && usaAcceso(google))) {
    return (
      <div className="publicar">
        {texto && <p className={fase === 'error' ? 'error' : 'aviso-panel'} role="status">{texto}</p>}
        {persona
          ? <button type="button" className="boton" disabled={!hayCambios || ocupado || !google.acceso} onClick={() => publicar()}>{ocupado ? 'Publicando…' : 'Publicar cambios'}</button>
          : <BotonGoogle google={accesoGoogle} alEntrar={setPersona} />}
        {!google.acceso && <p className="nota">Cambiaste la conexión con Google. Vuelve a probar el acceso en la sección Google antes de publicar.</p>}
      </div>
    );
  }
  return (
    <div className="publicar">
      {texto && <p className={fase === 'error' ? 'error' : 'aviso-panel'} role="status">{texto}</p>}
      {pedirClave ? (
        <form onSubmit={(e) => { e.preventDefault(); guardarClave(clave.trim(), recordar); setClave(''); setPidiendo(false); setConClave(true); publicar(); }}>
          <div className="campo">
            <label htmlFor="clave-publicar">Clave de publicación</label>
            <input id="clave-publicar" type="password" autoComplete="off" autoFocus required value={clave} onChange={(e) => setClave(e.target.value)} placeholder="github_pat_…" />
            <small>Te la da quien administra la cuenta de GitHub. Si eres tú, <a href={ENLACE_CLAVE} target="_blank" rel="noreferrer">créala aquí</a>: en “Repository access” elige solo soac-sitio.</small>
          </div>
          <label className="recordar"><input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} /> Recordarla en este equipo (solo si es tuyo)</label>
          <button className="boton">Guardar clave y publicar</button>
          {pidiendo && <button type="button" className="boton fantasma" onClick={() => setPidiendo(false)}>Cancelar</button>}
        </form>
      ) : (
        <>
          <button type="button" className="boton" disabled={!hayCambios || ocupado} onClick={() => (leerClave() ? publicar() : setPidiendo(true))}>
            {ocupado ? 'Publicando…' : 'Publicar cambios'}
          </button>
          {conClave && !ocupado && <button type="button" className="enlace" onClick={() => { olvidarClave(); setConClave(false); }}>Olvidar la clave en este equipo</button>}
        </>
      )}
    </div>
  );
}

export function Acceso({ clave, google, entrar }) {
  const [valor, setValor] = useState('');
  const [error, setError] = useState(false);
  if (google) {
    return (
      <section className="ancho pagina acceso">
        <form onSubmit={(e) => e.preventDefault()}>
          <h1>Acceso de administración</h1>
          <p>Entra con la cuenta de Google que te dieron de alta.</p>
          <BotonGoogle google={google} alEntrar={entrar} />
        </form>
      </section>
    );
  }
  return (
    <section className="ancho pagina acceso">
      <form onSubmit={(e) => { e.preventDefault(); if (valor === clave) entrar(null); else setError(true); }}>
        <h1>Acceso de administración</h1>
        <div className="campo">
          <label htmlFor="clave">Contraseña</label>
          <input id="clave" type="password" autoFocus value={valor} onChange={(e) => { setValor(e.target.value); setError(false); }} />
        </div>
        {error && <p className="error">Contraseña incorrecta.</p>}
        <button className="boton">Entrar</button>
      </form>
    </section>
  );
}

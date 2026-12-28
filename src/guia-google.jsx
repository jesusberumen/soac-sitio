// Sección "Google" del panel: conexión de la cuenta, accesos de administradores y editores, y guía de uso.
import { useEffect, useRef, useState } from 'react';
import CODIGO from '../google/Codigo.gs';
import { BotonGoogle, esCliente, esConexion, guardarSesion, pedirAGoogle } from './google.jsx';
import { ENLACE_CLAVE } from './publicar.js';

function EstadoGoogle({ conexion, estado }) {
  if (!conexion?.trim()) return <p className="nota">Todavía no hay conexión. El sitio funciona igual, pero los formularios abren el correo del visitante y no se guardan en ningún lado.</p>;
  if (!esConexion(conexion)) return <p className="error" role="alert">Esa dirección no es la correcta. Debe empezar con https://script.google.com/ y terminar en /exec.</p>;
  if (estado.fase === 'cargando') return <p className="aviso-panel" role="status">Probando la conexión…</p>;
  if (estado.fase === 'error') return <p className="error" role="alert">{estado.error || 'Google no respondió. Revisa que en “Quién tiene acceso” hayas elegido “Cualquier usuario”.'}</p>;
  return <p className="aviso-panel" role="status">Conectado. Los registros se guardan en la hoja “SOAC - Registros”.</p>;
}

export function SeccionGoogle({ google, cambiar, estado, persona, setPersona }) {
  const conectado = estado.fase === 'listo';
  const [aviso, setAviso] = useState('');
  const vencida = (e) => { if (e.tipo === 'sesion') { guardarSesion(null); setPersona(null); } };
  const probado = (p) => {
    setPersona(p);
    if (p.rol !== 'administrador') { setAviso('Entraste como editor. Para activar el acceso debe probarlo un administrador.'); return; }
    setAviso('');
    if (!google.acceso) cambiar({ ...google, acceso: true });
  };
  return (
    <>
      <EstadoGoogle conexion={google.conexion} estado={estado} />
      {conectado && (
        <fieldset className="campo lista">
          <legend>Quién puede editar</legend>
          {!esCliente(google.clienteId) ? <p>Falta el identificador de cliente. Está en la primera parte de la guía.</p>
            : persona?.rol === 'administrador' && google.acceso ? <Accesos persona={persona} vencida={vencida} />
              : <>
                <p>{google.acceso ? 'Entra otra vez para ver y cambiar los accesos.' : 'Entra con la cuenta de Google de la SOAC para activar el acceso. Desde que publiques ese cambio, el panel pedirá una cuenta de Google en lugar de la contraseña.'}</p>
                <BotonGoogle google={google} alEntrar={probado} />
                {aviso && <p className="error" role="alert">{aviso}</p>}
              </>}
        </fieldset>
      )}
      {(estado.disponible || google.calendario) && (
        <label className="recordar"><input type="checkbox" checked={!!google.calendario} onChange={(e) => cambiar({ ...google, calendario: e.target.checked })} /> Mostrar también los eventos de Google Calendar</label>
      )}
      <Guia key={String(conectado)} conectado={conectado} clienteId={google.clienteId} />
    </>
  );
}

function Accesos({ persona, vencida }) {
  const [datos, setDatos] = useState(null);
  const [estado, setEstado] = useState({ ocupado: true });
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState('editor');
  const [clave, setClave] = useState('');
  const pedir = async (accion, extra, listo) => {
    setEstado({ ocupado: true });
    try {
      setDatos(await pedirAGoogle(persona.conexion, accion, { ...extra, sesion: persona.sesion }));
      setEstado({ texto: listo });
      return true;
    } catch (e) { setEstado({ error: e.message }); vencida(e); return false; }
  };
  useEffect(() => { pedir('accesos'); }, [persona.sesion]);
  const { ocupado, texto, error } = estado;
  return (
    <div className="accesos">
      <p>Un administrador edita y decide quién entra. Un editor cambia el contenido y publica. Estos cambios valen al momento, sin publicar.</p>
      {datos && (
        <ul>
          {datos.accesos.map((a) => (
            <li key={a.correo}>
              <span>{a.correo}</span>
              {a.fijo ? <small>Cuenta principal</small> : <>
                <select aria-label={`Acceso de ${a.correo}`} value={a.rol} disabled={ocupado} onChange={(e) => pedir('guardarAcceso', { correo: a.correo, rol: e.target.value }, 'Acceso cambiado.')}>
                  <option value="editor">Editor</option><option value="administrador">Administrador</option>
                </select>
                <button type="button" className="icono peligro" title={`Quitar a ${a.correo}`} disabled={ocupado} onClick={() => { if (confirm(`¿Quitar el acceso a ${a.correo}?`)) pedir('guardarAcceso', { correo: a.correo, rol: '' }, 'Acceso quitado.'); }}>×</button>
              </>}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={async (e) => { e.preventDefault(); if (await pedir('guardarAcceso', { correo, rol }, 'Listo. Esa persona ya puede entrar con su cuenta de Google.')) setCorreo(''); }}>
        <div className="campo"><label htmlFor="acceso-correo">Agregar a una persona</label>
          <input id="acceso-correo" type="email" required placeholder="correo de su cuenta de Google" value={correo} onChange={(e) => setCorreo(e.target.value)} /></div>
        <select aria-label="Tipo de acceso" value={rol} onChange={(e) => setRol(e.target.value)}><option value="editor">Editor</option><option value="administrador">Administrador</option></select>
        <button className="boton chico" disabled={ocupado}>Agregar</button>
      </form>
      {texto && <p className="aviso-panel" role="status">{texto}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {datos && (
        <details className="guia" open={!datos.clave}>
          <summary>{datos.clave ? 'Clave de GitHub guardada' + (datos.vence ? `, vence el ${datos.vence.split('-').reverse().join('/')}` : '') : 'Falta la clave de GitHub para publicar'}</summary>
          <p>Se guarda una vez en la cuenta de Google y sirve para todos. Los editores no la ven. <a href={ENLACE_CLAVE} target="_blank" rel="noreferrer">Créala aquí</a> con la cuenta dueña del repositorio: en “Repository access” elige solo soac-sitio.</p>
          <form onSubmit={async (e) => { e.preventDefault(); if (await pedir('guardarClave', { clave }, 'Clave guardada y probada.')) setClave(''); }}>
            <input type="password" aria-label="Clave de GitHub" autoComplete="off" required placeholder="github_pat_…" value={clave} onChange={(e) => setClave(e.target.value)} />
            <button className="boton chico" disabled={ocupado}>Guardar clave</button>
          </form>
        </details>
      )}
    </div>
  );
}

function Guia({ conectado, clienteId }) {
  const caja = useRef(null);
  const [copiado, setCopiado] = useState(false);
  const listo = esCliente(clienteId);
  const codigo = listo ? CODIGO.replace("const CLIENTE_ID = '';", `const CLIENTE_ID = '${clienteId.trim()}';`) : CODIGO;
  useEffect(() => setCopiado(false), [codigo]);
  const copiar = () => { caja.current.select(); setCopiado(document.execCommand('copy')); };
  const externo = (href, texto) => <a href={href} target="_blank" rel="noopener">{texto}</a>;
  return (
    <>
      <details className="guia" open={!conectado}>
        <summary>Cómo conectar la cuenta (una sola vez)</summary>
        <p>Hazlo en una computadora, en una ventana de incógnito donde solo esté abierta la cuenta de Google de la SOAC.</p>
        <h4>Primera parte: identificador para entrar con Google</h4>
        <ol>
          <li>Abre {externo('https://console.cloud.google.com/auth/clients', 'Google Auth Platform')} y crea un proyecto llamado “SOAC sitio”. No pide tarjeta.</li>
          <li>Pulsa “Comenzar”. Escribe el nombre SOAC y el correo de la SOAC, y en público elige “Externo”. Puede quedarse en modo de prueba.</li>
          <li>En “Clientes” crea uno de tipo “Aplicación web”. En “Orígenes autorizados de JavaScript” agrega <strong>https://soac.mx</strong> y <strong>https://www.soac.mx</strong>.</li>
          <li>Copia el identificador de cliente, que termina en .apps.googleusercontent.com, y pégalo arriba.</li>
        </ol>
        <h4>Segunda parte: base de datos y permisos</h4>
        <ol>
          <li>Copia este código. {listo ? 'Ya incluye tu identificador.' : <strong>Antes pega arriba el identificador de cliente, para que el código lo incluya.</strong>}
            <textarea ref={caja} readOnly rows="4" value={codigo} aria-label="Código para Apps Script" />
            <button type="button" className="boton chico" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar código'}</button>
          </li>
          <li>Abre {externo('https://script.google.com/create', 'un proyecto nuevo de Apps Script')}, borra lo que trae, pega el código y guarda.</li>
          <li>Arriba, junto a “Ejecutar”, elige <strong>instalar</strong> y pulsa Ejecutar. Google pedirá permiso y avisará que no verificó la aplicación: es tu propio código. Entra a “Configuración avanzada”, luego “Ir a…”, y permite el acceso.</li>
          <li>Te llegará un correo con el enlace de la hoja “SOAC - Registros”. Esa hoja es la base de datos del sitio.</li>
          <li>Pulsa Implementar, “Nueva implementación”, y en el engrane elige “Aplicación web”. En “Ejecutar como” deja tu cuenta y en “Quién tiene acceso” elige <strong>Cualquier usuario</strong> (no la opción que pide cuenta de Google). Pulsa Implementar.</li>
          <li>Copia la dirección de la aplicación web, que termina en /exec, y pégala arriba.</li>
        </ol>
        <h4>Tercera parte: activar</h4>
        <ol>
          <li>Cuando diga “Conectado”, entra con Google en “Quién puede editar”.</li>
          <li>Guarda ahí la clave de GitHub y agrega a las personas que van a editar.</li>
          <li>Pulsa “Publicar cambios”.</li>
        </ol>
      </details>
      <details className="guia" open={conectado}>
        <summary>Uso diario</summary>
        <ul>
          <li><strong>Agregar un evento:</strong> hazlo en la sección Eventos de este panel y publica.</li>
          <li><strong>Recibir registros a un evento:</strong> en ese evento elige “Abierto” en “Registro en el sitio”. La gente se anota con su nombre y correo, sin cuenta de Google.</li>
          <li><strong>Ver registros:</strong> están en la hoja “SOAC - Registros”, con una pestaña por formulario. No cambies los títulos de las columnas; puedes agregar otras.</li>
          <li><strong>Compartir la hoja:</strong> hazlo desde Google. Quien la abra verá datos personales. El acceso a este panel es aparte.</li>
        </ul>
      </details>
    </>
  );
}

// Conexión con la cuenta de Google de la SOAC (google/Codigo.gs): manda los formularios
// a la hoja de registros, maneja el acceso de administradores y editores y, si se activa, lee un calendario.
import { useState, useEffect, useRef } from 'react';

export const esConexion = (u) => /^https:\/\/script\.google\.com\/(a\/(macros\/)?[\w.-]+\/)?(macros\/)?s\/[\w-]+\/exec$/.test((u || '').trim());

// Google Calendar guarda las descripciones con HTML; aquí se vuelven texto simple.
function aTexto(html) {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '$&\n'), 'text/html');
  doc.querySelectorAll('script, style').forEach((x) => x.remove());
  doc.querySelectorAll('a[href]').forEach((a) => { if (!/https?:\/\//.test(a.textContent)) a.textContent += ` ${a.getAttribute('href')}`; });
  return doc.body.textContent.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

// Una línea "Registro: abierto" en la descripción activa el formulario; "Registro: https://…" pone ese enlace.
export function leerEvento(e) {
  const texto = aTexto(e.descripcion || '');
  const linea = /^[ \t]*registro[ \t]*:[ \t]*(.+)$/im.exec(texto);
  const enlace = linea && /https?:\/\/\S+/.exec(linea[1])?.[0];
  const abierto = !!linea && !enlace && /^(abierto|s[ií])\b/i.test(linea[1]);
  const quitar = enlace || abierto;
  return {
    ...e, tipo: '', imagen: '', credito: '', fotos: [], enlace: enlace || '', registro: abierto ? 'Abierto' : 'Cerrado',
    descripcion: (quitar ? texto.replace(linea[0], '') : texto).replace(/\n{3,}/g, '\n\n').trim(),
  };
}

const igual = (a, b) => a.fecha === b.fecha && a.titulo.trim().toLowerCase() === b.titulo.trim().toLowerCase();

// Junta los eventos del panel con los del calendario. Si uno está en ambos (mismo nombre y fecha),
// los datos salen del calendario y las fotos, del panel.
export function unirEventos(panel, calendario) {
  const usados = new Set();
  const unidos = panel.map((p) => {
    const g = calendario.find((x) => igual(x, p));
    if (!g) return p;
    usados.add(g);
    return { ...g, lugar: g.lugar || p.lugar, descripcion: g.descripcion || p.descripcion, enlace: g.enlace || p.enlace, tipo: p.tipo, imagen: p.imagen, credito: p.credito, fotos: p.fotos };
  });
  return [...unidos, ...calendario.filter((g) => !usados.has(g))];
}

// Estado de la conexión. Solo consulta a Google si hace falta: con el calendario activo, o para el panel.
// fase: 'sin' (no hay conexión), 'cargando', 'listo' o 'error'. disponible: hay un calendario que se puede activar.
export function useConexion(conexion, activa) {
  const url = activa ? (conexion || '').trim() : '';
  const [estado, setEstado] = useState({ fase: esConexion(url) ? 'cargando' : 'sin', eventos: [] });
  useEffect(() => {
    if (!esConexion(url)) { setEstado({ fase: 'sin', eventos: [] }); return; }
    const corte = new AbortController();
    let vigente = true;
    const reloj = setTimeout(() => corte.abort(), 25000);
    setEstado({ fase: 'cargando', eventos: [] });
    fetch(url, { signal: corte.signal }).then((r) => r.json()).then((d) => {
      if (!d.ok) throw Object.assign(new Error(), { publico: d.error });
      const eventos = d.eventos.map(leerEvento);
      if (vigente) setEstado({ fase: 'listo', eventos, disponible: !!d.calendario });
    }).catch((e) => { if (vigente) setEstado({ fase: 'error', eventos: [], error: e.publico }); }).finally(() => clearTimeout(reloj));
    return () => { vigente = false; clearTimeout(reloj); corte.abort(); };
  }, [url]);
  return estado;
}

// Sin encabezados a propósito: así el navegador no hace una consulta previa, que Apps Script no contesta.
export async function enviarAGoogle(conexion, formulario, datos) {
  const r = await fetch(conexion.trim(), { method: 'POST', body: JSON.stringify({ ...datos, formulario }) });
  const d = await r.json();
  if (!d.ok) throw new Error(d.error || 'envío');
}

// ---------- acceso al panel con cuenta de Google ----------

export const esCliente = (id) => /^[\w-]+\.apps\.googleusercontent\.com$/.test((id || '').trim());
// "acceso" solo se enciende después de que un administrador probó entrar, para no dejar a nadie fuera.
export const usaAcceso = (g) => !!g?.acceso && esConexion(g.conexion) && esCliente(g.clienteId);

const LLAVE_SESION = 'soac-sesion';
export const leerSesion = () => { try { return JSON.parse(sessionStorage.getItem(LLAVE_SESION)); } catch { return null; } };
export const guardarSesion = (s) => (s ? sessionStorage.setItem(LLAVE_SESION, JSON.stringify(s)) : sessionStorage.removeItem(LLAVE_SESION));

// Pide una acción a google/Codigo.gs, que es quien revisa los permisos.
export async function pedirAGoogle(conexion, accion, datos) {
  let d;
  try {
    d = await (await fetch(conexion.trim(), { method: 'POST', body: JSON.stringify({ ...datos, accion }) })).json();
  } catch { throw Object.assign(new Error('Google no respondió. Revisa tu internet y vuelve a intentar.'), { tipo: 'red' }); }
  if (!d.ok) throw Object.assign(new Error(d.error || 'Google no pudo completar la acción.'), { tipo: d.tipo || 'google', reciente: d.reciente });
  return d;
}

let carga;
const cargarGoogle = () => (carga ||= new Promise((ok, mal) => {
  document.head.append(Object.assign(document.createElement('script'), {
    src: 'https://accounts.google.com/gsi/client', async: true, onload: () => ok(window.google.accounts.id),
    onerror: () => { carga = null; mal(new Error()); },
  }));
}));

// Botón oficial "Acceder con Google". Al terminar entrega la persona: { sesion, correo, rol, conexion }.
export function BotonGoogle({ google, alEntrar }) {
  const caja = useRef(null);
  const [estado, setEstado] = useState({});
  const entregar = useRef(alEntrar); entregar.current = alEntrar;
  const { conexion, clienteId } = google;
  useEffect(() => {
    let vigente = true;
    if (!window.isSecureContext) return;
    cargarGoogle().then((id) => {
      if (!vigente) return;
      id.initialize({
        client_id: clienteId.trim(),
        callback: async ({ credential }) => {
          setEstado({ texto: 'Revisando tu acceso…' });
          try {
            const { sesion, correo, rol } = await pedirAGoogle(conexion, 'entrar', { credencial: credential });
            if (!vigente) return;
            setEstado({});
            const persona = { sesion, correo, rol, conexion }; // la sesión solo sirve en la conexión que la dio
            guardarSesion(persona);
            entregar.current(persona);
          } catch (e) { if (vigente) setEstado({ error: e.message }); }
        },
      });
      id.renderButton(caja.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'es-419' });
    }).catch(() => { if (vigente) setEstado({ error: 'No se pudo cargar el acceso de Google. Revisa tu internet o si algún bloqueador lo impide.' }); });
    return () => { vigente = false; };
  }, [conexion, clienteId]);
  if (!window.isSecureContext) return <p className="nota">Para entrar con Google, abre el sitio con <strong>https://</strong> al inicio de la dirección.</p>;
  return (
    <div className="boton-google">
      <div ref={caja} />
      {estado.texto && <p className="aviso-panel" role="status">{estado.texto}</p>}
      {estado.error && <p className="error" role="alert">{estado.error}</p>}
    </div>
  );
}

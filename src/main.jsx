import { useState, useEffect, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Inicio, Nosotros, Proyectos, Eventos, Comunidad, Registro, Alianzas, Galeria, Merchandising, Contacto, PiePagina } from './paginas.jsx';
import { PanelAdmin, Acceso } from './admin.jsx';
import { Logotipo } from './piezas.jsx';
import { SECCIONES } from './esquema.js';
import { esConexion, enviarAGoogle, guardarSesion, leerSesion, pedirAGoogle, unirEventos, usaAcceso, useConexion } from './google.jsx';
import { huella, publicar, publicarConGoogle, esperarEnLinea, leerClave, olvidarClave } from './publicar.js';

// El contenido publicado viaja dentro del mismo index.html.
const PUBLICADO = JSON.parse(document.getElementById('soac-contenido').textContent);
// Cambia este nombre cuando cambie la estructura del contenido, para no mezclar borradores viejos.
const CLAVE_BORRADOR = 'soac-borrador-3';
const CLAVE_SESION = 'soac-admin';
// Versión publicada sobre la que se hizo el borrador; evita encimar cambios de otra persona.
const CLAVE_BASE = 'soac-base';
// { huella, hora }: lo último que se publicó desde aquí y todavía no se ve en línea, si no se ha editado después.
const CLAVE_EN_CAMINO = 'soac-en-camino';
// Si el sitio publicado ya usa cuentas de Google, la contraseña deja de servir.
const CON_GOOGLE = usaAcceso(PUBLICADO.google);
const SIN_CALENDARIO = { fase: 'sin', eventos: [] };
const NOMBRES = { ...Object.fromEntries(SECCIONES.map((x) => [x.clave, x.nombre])), encabezados: 'Encabezados' };

function borrarBorrador() { [CLAVE_BORRADOR, CLAVE_BASE, CLAVE_EN_CAMINO].forEach((k) => localStorage.removeItem(k)); }
function leerEnCamino() { try { return JSON.parse(localStorage.getItem(CLAVE_EN_CAMINO)); } catch { return null; } }
{
  // Si lo publicado desde aquí ya está en línea (o ya pasó tiempo de sobra), el borrador sale sobrando.
  const e = leerEnCamino();
  if (!localStorage.getItem(CLAVE_BORRADOR) || (e && (e.huella === huella(PUBLICADO) || Date.now() - e.hora > 15 * 60000))) borrarBorrador();
}

const RUTAS = [
  ['inicio', 'Inicio', Inicio, 'inicio'],
  ['nosotros', 'Quiénes Somos', Nosotros, 'nosotros'],
  ['proyectos', 'Ejes y Proyectos', Proyectos, 'proyectos'],
  ['eventos', 'Eventos Sociales', Eventos, 'eventos'],
  ['comunidad', 'Comunidad', Comunidad, 'comunidad'],
  ['alianzas', 'Alianzas', Alianzas, 'alianzas'],
  ['galeria', 'Galería', Galeria, 'galeria'],
  ['merchandising', 'Merchandising', Merchandising, 'merchandising'],
  ['contacto', 'Contacto', Contacto, 'contacto'],
];
const OCULTAS = { unete: [Registro, 'comunidad'] };

const esObjeto = (x) => x && typeof x === 'object' && !Array.isArray(x);
// Rellena con lo publicado lo que le falte a un borrador o respaldo de una versión anterior.
function completar(datos, base = PUBLICADO) {
  const r = { ...datos };
  for (const k in base) {
    if (r[k] === undefined || Array.isArray(r[k]) !== Array.isArray(base[k])) r[k] = base[k];
    else if (esObjeto(base[k])) r[k] = completar(esObjeto(r[k]) ? r[k] : {}, base[k]);
    else if (Array.isArray(base[k]) && esObjeto(base[k][0])) r[k] = r[k].filter(esObjeto);
  }
  return r;
}
function leerBorrador() {
  try { const b = localStorage.getItem(CLAVE_BORRADOR); return b ? completar(JSON.parse(b)) : null; } catch { return null; }
}
const rutaActual = () => (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];

function App() {
  const [ruta, setRuta] = useState(rutaActual());
  const [admin, setAdmin] = useState(() => sessionStorage.getItem(CLAVE_SESION) === '1' && (!CON_GOOGLE || !!leerSesion()));
  const [persona, setPersona] = useState(leerSesion); // quien entró con Google: { sesion, correo, rol, conexion }
  const [contenido, setContenidoBase] = useState(() => (admin && leerBorrador()) || PUBLICADO);
  // Con qué se compara para saber si hay cambios sin publicar.
  const [referencia, setReferencia] = useState(() => (leerEnCamino() && leerBorrador()) || PUBLICADO);
  const [publicacion, setPublicacion] = useState({ fase: 'nada' });
  const vuelta = useRef(0); // para ignorar el aviso de una publicación si ya empezó otra
  const vigente = useRef(contenido); vigente.current = contenido;
  const [panel, setPanel] = useState(false);
  const [menu, setMenu] = useState(false);
  const conCalendario = !!contenido.google.calendario;
  const estadoGoogle = useConexion(contenido.google.conexion, conCalendario || admin);
  // Lo que ven las páginas: los eventos del panel y, solo si se activó, los de Google Calendar.
  const calendario = conCalendario ? estadoGoogle : SIN_CALENDARIO;
  const visible = useMemo(() => ({ ...contenido, eventos: unirEventos(contenido.eventos, calendario.eventos) }), [contenido, calendario]);

  useEffect(() => {
    const f = () => { setRuta(rutaActual()); setMenu(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  useEffect(() => { document.title = `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`; }, [contenido.sitio]);

  const setContenido = (c) => {
    setContenidoBase(c);
    setPublicacion((p) => (p.fase === 'listo' || p.fase === 'error' ? { fase: 'nada' } : p));
    try {
      if (JSON.stringify(c) === JSON.stringify(PUBLICADO) && referencia === PUBLICADO) borrarBorrador();
      else {
        if (!localStorage.getItem(CLAVE_BORRADOR) && !localStorage.getItem(CLAVE_BASE)) localStorage.setItem(CLAVE_BASE, huella(PUBLICADO));
        localStorage.removeItem(CLAVE_EN_CAMINO);
        localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(c));
      }
    } catch {
      alert('El navegador no tiene espacio para guardar más cambios. Usa fotos más ligeras o enlaces a imágenes, y publica lo que llevas para no perderlo.');
    }
  };

  const publicarCambios = async (forzar = false) => {
    const enviado = contenido, esta = ++vuelta.current;
    const avisar = (texto) => setPublicacion({ fase: 'subiendo', texto });
    let final;
    try {
      const base = localStorage.getItem(CLAVE_BASE) || huella(PUBLICADO);
      final = persona && (CON_GOOGLE || usaAcceso(enviado.google))
        ? await publicarConGoogle({ conexion: persona.conexion, sesion: persona.sesion, contenido: enviado, base, forzar, avisar })
        : await publicar({ clave: leerClave(), contenido: enviado, base, forzar, nombres: NOMBRES, avisar });
    } catch (e) {
      if (e.tipo === 'clave') olvidarClave();
      if (e.tipo === 'sesion') { guardarSesion(null); setPersona(null); }
      setPublicacion({ fase: e.tipo === 'conflicto' ? 'conflicto' : 'error', tipo: e.tipo, reciente: e.reciente, texto: e.tipo ? e.message : 'Algo falló al publicar. Tus cambios siguen guardados en este navegador.' });
      return;
    }
    const meta = huella(final);
    setReferencia(enviado);
    localStorage.setItem(CLAVE_BASE, meta);
    if (vigente.current === enviado) {
      try {
        localStorage.setItem(CLAVE_EN_CAMINO, JSON.stringify({ huella: meta, hora: Date.now() }));
      } catch { /* sin espacio: al recargar se verá como borrador */ }
    }
    setPublicacion({ fase: 'esperando', texto: 'Cambios guardados. GitHub los está poniendo en línea; suele tardar uno o dos minutos. Ya puedes cerrar la página.' });
    const enLinea = await esperarEnLinea(meta);
    if (vuelta.current !== esta) return;
    if (enLinea && vigente.current === enviado) {
      // Las fotos ya son archivos del sitio: se suelta el borrador para liberar espacio.
      setContenidoBase(final); setReferencia(final); localStorage.removeItem(CLAVE_BORRADOR);
    }
    setPublicacion({ fase: 'listo', texto: enLinea ? 'Listo: los cambios ya están en línea.' : 'Los cambios están guardados, pero GitHub tarda más de lo normal en mostrarlos. Revisa el sitio en unos minutos.' });
  };
  // Tras un conflicto: abandona el borrador y sigue desde lo que está publicado.
  const usarReciente = () => {
    const c = completar(publicacion.reciente);
    setContenidoBase(c); setReferencia(c);
    localStorage.removeItem(CLAVE_BORRADOR); localStorage.removeItem(CLAVE_EN_CAMINO);
    localStorage.setItem(CLAVE_BASE, huella(publicacion.reciente));
    setPublicacion({ fase: 'nada' });
  };

  // Envía un formulario: a la hoja de Google si está conectada, o a Formspree (u otro servicio); si no, abre el correo del visitante.
  const enviar = async (asunto, datos, formulario = 'mensajes') => {
    const s = contenido.sitio;
    if (esConexion(contenido.google.conexion)) {
      await enviarAGoogle(contenido.google.conexion, formulario, formulario === 'mensajes' ? { asunto, ...datos } : datos);
      return 'enviado';
    }
    if (s.formularioEndpoint) {
      const r = await fetch(s.formularioEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: `[${s.nombre}] ${asunto}`, ...datos }),
      });
      if (!r.ok) throw new Error('envío');
      return 'enviado';
    }
    const cuerpo = Object.entries(datos).map(([k, v]) => `${k}: ${v}`).join('\n');
    location.href = `mailto:${s.correo}?subject=${encodeURIComponent(`[${s.nombre}] ${asunto}`)}&body=${encodeURIComponent(cuerpo)}`;
    return 'correo';
  };

  const entrar = (quien) => {
    if (quien) setPersona(quien);
    sessionStorage.setItem(CLAVE_SESION, '1'); setAdmin(true);
    const b = leerBorrador(); if (b) setContenidoBase(b);
    setPanel(true); location.hash = '#/inicio';
  };
  const salir = () => {
    if (persona) pedirAGoogle(persona.conexion, 'salir', { sesion: persona.sesion }).catch(() => {});
    guardarSesion(null); setPersona(null);
    sessionStorage.removeItem(CLAVE_SESION); setAdmin(false); setPanel(false); setContenidoBase(referencia);
  };

  let Pagina, seccion;
  const r = RUTAS.find((x) => x[0] === ruta);
  if (r) { Pagina = r[2]; seccion = r[3]; }
  else if (OCULTAS[ruta]) [Pagina, seccion] = OCULTAS[ruta];
  else if (ruta !== 'admin') { Pagina = Inicio; seccion = 'inicio'; }

  const s = contenido.sitio;
  const colores = { '--marino': s.colores.marino, '--dorado': s.colores.dorado, '--cielo': s.colores.cielo };
  return (
    <div className={'sitio' + (panel ? ' con-panel' : '')} style={colores}>
      <a href="#contenido" className="saltar" onClick={(e) => { e.preventDefault(); document.getElementById('contenido').focus(); }}>Saltar al contenido</a>
      <header className="barra">
        <a href="#/inicio" className="marca" aria-label={`${s.nombre}, inicio`}>
          <Logotipo s={s} className="marca-logo" />
          <span><strong>{s.nombre}</strong><small>{s.nombreLargo}</small></span>
        </a>
        <button type="button" className="menu-boton" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
          {menu ? 'Cerrar' : 'Menú'}
        </button>
        <nav id="menu" className={menu ? 'abierto' : ''}>
          {RUTAS.map(([clave, nombre]) => (
            <a key={clave} href={`#/${clave}`} aria-current={ruta === clave ? 'page' : undefined}>{nombre}</a>
          ))}
          <a href="#/unete" className="boton dorado chico">Únete</a>
        </nav>
      </header>

      {admin && !panel && (
        <button type="button" className="abrir-panel" onClick={() => setPanel(true)}>Editar esta página</button>
      )}

      <main id="contenido" tabIndex="-1">
        {ruta === 'admin' && !admin ? <Acceso clave={s.claveAdmin} google={CON_GOOGLE ? PUBLICADO.google : null} entrar={entrar} />
          : ruta === 'admin' ? <p className="ancho pagina">Ya iniciaste sesión. Usa el botón “Editar esta página”.</p>
            : <Pagina key={ruta} c={visible} enviar={enviar} admin={admin} calendario={calendario} />}
      </main>

      <PiePagina c={contenido} rutas={RUTAS} />

      {admin && panel && (
        <PanelAdmin key={seccion} persona={persona} setPersona={setPersona} conGoogle={CON_GOOGLE} contenido={contenido} estadoGoogle={estadoGoogle} setContenido={setContenido} completar={completar} publicado={referencia}
          publicacion={publicacion} publicar={publicarCambios} usarReciente={usarReciente}
          cerrar={() => setPanel(false)} salir={salir} seccionInicial={seccion} />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

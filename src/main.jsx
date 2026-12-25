import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Inicio, Nosotros, Proyectos, Eventos, Comunidad, Registro, Alianzas, Galeria, Merchandising, Contacto, PiePagina } from './paginas.jsx';
import { PanelAdmin, Acceso } from './admin.jsx';
import { Logotipo } from './piezas.jsx';

// El contenido publicado viaja dentro del mismo index.html.
const PUBLICADO = JSON.parse(document.getElementById('soac-contenido').textContent);
// Cambia este nombre cuando cambie la estructura del contenido, para no mezclar borradores viejos.
const CLAVE_BORRADOR = 'soac-borrador-2';
const CLAVE_SESION = 'soac-admin';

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
  const [admin, setAdmin] = useState(() => sessionStorage.getItem(CLAVE_SESION) === '1');
  const [contenido, setContenidoBase] = useState(() => (admin && leerBorrador()) || PUBLICADO);
  const [panel, setPanel] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const f = () => { setRuta(rutaActual()); setMenu(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  useEffect(() => { document.title = `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`; }, [contenido.sitio]);

  const setContenido = (c) => {
    setContenidoBase(c);
    try {
      if (JSON.stringify(c) === JSON.stringify(PUBLICADO)) localStorage.removeItem(CLAVE_BORRADOR);
      else localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(c));
    } catch {
      alert('El navegador no tiene espacio para guardar más cambios. Usa fotos más ligeras o enlaces a imágenes, y descarga el sitio para no perder lo que llevas.');
    }
  };

  // Envía un formulario: a Formspree (u otro servicio) si hay dirección configurada; si no, abre el correo del visitante.
  const enviar = async (asunto, datos) => {
    const s = contenido.sitio;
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

  const entrar = () => {
    sessionStorage.setItem(CLAVE_SESION, '1'); setAdmin(true);
    const b = leerBorrador(); if (b) setContenidoBase(b);
    setPanel(true); location.hash = '#/inicio';
  };
  const salir = () => { sessionStorage.removeItem(CLAVE_SESION); setAdmin(false); setPanel(false); setContenidoBase(PUBLICADO); };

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
        {ruta === 'admin' && !admin ? <Acceso clave={s.claveAdmin} entrar={entrar} />
          : ruta === 'admin' ? <p className="ancho pagina">Ya iniciaste sesión. Usa el botón “Editar esta página”.</p>
            : <Pagina key={ruta} c={contenido} enviar={enviar} admin={admin} />}
      </main>

      <PiePagina c={contenido} rutas={RUTAS} />

      {admin && panel && (
        <PanelAdmin key={seccion} contenido={contenido} setContenido={setContenido} completar={completar} publicado={PUBLICADO}
          cerrar={() => setPanel(false)} salir={salir} seccionInicial={seccion} />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

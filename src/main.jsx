import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Inicio, Nosotros, Proyectos, Eventos, Comunidad, Registro, Alianzas, Galeria, Merchandising, Contacto, PiePagina } from './paginas.jsx';
import { Logotipo } from './piezas.jsx';
import { SECCIONES } from './esquema.js';
import { cargarFotos, limpiarFotos } from './almacen.js';
import { publicar, esperarEnLinea, huella, leerClave, olvidarClave } from './publicar.js';
import { Sitio, enviarA, vieneDe } from './editor/contexto.js';
import { revisarBorrador, useBorrador } from './editor/borrador.js';
import { crearAcciones } from './editor/acciones.js';
import { Acceso } from './editor/acceso.jsx';
import { Editor } from './editor/editor.jsx';
import { Icono } from './editor/iconos.jsx';

const CLAVE_SESION = 'soac-admin', CLAVE_GUIA = 'soac-guia-vista';
const NOMBRES = { ...Object.fromEntries(SECCIONES.map((x) => [x.clave, x.nombre])), encabezados: 'Encabezados', rotulos: 'Títulos', secciones: 'Orden de secciones' };
// Dentro de la vista de celular el sitio solo muestra lo que le manda la ventana del editor.
const ES_VISTA = new URLSearchParams(location.search).has('vista') && parent !== window;
if (!ES_VISTA) revisarBorrador();

const RUTAS = [
  ['inicio', 'Inicio', Inicio],
  ['nosotros', 'Quiénes Somos', Nosotros],
  ['proyectos', 'Ejes y Proyectos', Proyectos],
  ['eventos', 'Eventos Sociales', Eventos],
  ['comunidad', 'Comunidad', Comunidad],
  ['alianzas', 'Alianzas', Alianzas],
  ['galeria', 'Galería', Galeria],
  ['merchandising', 'Merchandising', Merchandising],
  ['contacto', 'Contacto', Contacto],
];
// Página sin lugar en el menú: se llega con el botón Únete.
const OCULTA = ['unete', 'Únete', Registro];

const rutaActual = () => (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];

function App() {
  const [ruta, setRuta] = useState(rutaActual());
  const [admin, setAdmin] = useState(() => !ES_VISTA && sessionStorage.getItem(CLAVE_SESION) === '1');
  const [editando, setEditando] = useState(admin);
  const [ventana, abrir] = useState(null); // la que está abierta: { tipo, … }
  const [aviso, setAviso] = useState(null); // { texto, error, deshacer }
  const [publicacion, setPublicacion] = useState({ fase: 'nada' });
  const [menu, setMenu] = useState(false);
  const [, setFotosListas] = useState(0);
  const vuelta = useRef(0); // para ignorar el aviso de una publicación si ya empezó otra

  const avisar = (texto, opciones) => setAviso({ texto, ...opciones });
  const borrador = useBorrador({
    conBorrador: admin,
    alCambiar: () => { setAviso(null); setPublicacion((p) => (['listo', 'error', 'conflicto'].includes(p.fase) ? { fase: 'nada' } : p)); },
    sinEspacio: () => avisar('Este navegador ya no puede guardar más cambios. Publica lo que llevas para no perderlo.', { error: true }),
  });
  const { contenido, referencia, vigente } = borrador;

  useEffect(() => {
    const f = () => { setRuta(rutaActual()); setMenu(false); abrir(null); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => { document.title = `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`; }, [contenido.sitio]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.error ? 12000 : 7000);
    return () => clearTimeout(t);
  }, [aviso]);
  // Las fotos del borrador están guardadas en este navegador y tardan un momento en leerse.
  const traerFotos = (c) => cargarFotos(c).then(() => setFotosListas((n) => n + 1));
  useEffect(() => {
    if (ES_VISTA) {
      const recibir = (e) => {
        if (vieneDe(e, parent) && e.data?.soac === 'contenido') { borrador.mostrar(e.data.contenido); traerFotos(e.data.contenido); }
      };
      addEventListener('message', recibir);
      enviarA(parent, { soac: 'lista' });
      return () => removeEventListener('message', recibir);
    }
    if (admin) { traerFotos(vigente.current); limpiarFotos(vigente.current); borrador.ponerAlDia(); }
  }, []);

  // opciones: elecciones y forzar (ver publicar.js).
  const publicarCambios = async (opciones) => {
    borrador.guardar();
    const enviado = vigente.current, esta = ++vuelta.current;
    let r;
    try {
      r = await publicar({ ...opciones, clave: leerClave(), contenido: enviado, bases: borrador.bases(), alIntentar: borrador.alIntentar, nombres: NOMBRES, avisar: (texto) => setPublicacion({ fase: 'subiendo', texto }) });
    } catch (e) {
      if (e.tipo === 'clave') olvidarClave();
      if (!e.tipo) console.error(e);
      setPublicacion({ fase: e.tipo === 'conflicto' ? 'conflicto' : 'error', tipo: e.tipo, reciente: e.reciente, choques: e.choques, elecciones: opciones?.elecciones, texto: e.tipo ? e.message : 'Algo falló al publicar. Tus cambios siguen guardados en este navegador.' });
      return;
    }
    const { final, ajenas } = r, puesto = borrador.enviado(enviado, r);
    if (ajenas.length) traerFotos(vigente.current);
    const nota = ajenas.length ? ` También se conservó lo que se publicó mientras editabas (${ajenas.join(', ')}).` : '';
    setPublicacion({ fase: 'esperando', texto: 'Cambios guardados. Se verán en el sitio en uno o dos minutos. Ya puedes cerrar la página.' + nota });
    const enLinea = await esperarEnLinea(huella(final));
    if (vuelta.current !== esta) return;
    if (enLinea && vigente.current === puesto) borrador.enLinea(final);
    setPublicacion({ fase: 'listo', texto: enLinea ? 'Listo: los cambios ya están en línea.' : 'Los cambios están guardados, pero tardan más de lo normal en mostrarse. Revisa el sitio en unos minutos.' });
  };
  const usarReciente = () => { borrador.adoptar(publicacion.reciente); setPublicacion({ fase: 'nada' }); };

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
    sessionStorage.setItem(CLAVE_SESION, '1');
    borrador.retomar(); traerFotos(vigente.current);
    setAdmin(true); setEditando(true); limpiarFotos(vigente.current); borrador.ponerAlDia(); location.hash = '#/inicio';
    // hashchange cierra las ventanas; la guía se abre después.
    if (!localStorage.getItem(CLAVE_GUIA)) setTimeout(() => { abrir({ tipo: 'guia' }); localStorage.setItem(CLAVE_GUIA, '1'); }, 50);
  };
  const salir = () => {
    borrador.guardar();
    if (borrador.hayCambios) avisar('Tus cambios quedaron guardados en este navegador, sin publicar. Los verás al volver a entrar.');
    sessionStorage.removeItem(CLAVE_SESION);
    abrir(null); setAdmin(false); setEditando(false); borrador.mostrar(referencia);
  };

  // Cambia entre editar y ver como visitante sin perder de vista lo que se estaba leyendo.
  const alternar = () => {
    const titulos = () => [...document.querySelectorAll('main :is(h1, h2, h3)')];
    const lejos = (x) => Math.abs(x.getBoundingClientRect().top - innerHeight / 3);
    const cerca = titulos().sort((a, b) => lejos(a) - lejos(b))[0], texto = cerca?.textContent, antes = cerca?.getBoundingClientRect().top;
    abrir(null); setEditando(!editando);
    requestAnimationFrame(() => {
      const mismo = titulos().find((x) => x.textContent === texto);
      if (mismo) scrollBy({ top: mismo.getBoundingClientRect().top - antes, behavior: 'instant' });
    });
  };

  const s = contenido.sitio;
  const colores = { '--marino': s.colores.marino, '--dorado': s.colores.dorado, '--cielo': s.colores.cielo };
  if (ruta === 'admin' && !admin && !ES_VISTA) return <div className="sitio" style={colores}><Acceso clave={s.claveAdmin} entrar={entrar} sitio={s} foto={contenido.inicio.foto} /></div>;

  const [pagina, , Pagina] = [...RUTAS, OCULTA].find((x) => x[0] === ruta) || RUTAS[0];
  const ed = admin && editando ? crearAcciones({ vigente, cambiar: borrador.cambiar, avisar, abrir }) : null;
  return (
    <Sitio.Provider value={{ c: contenido, ed }}>
      <div className={'sitio' + (ed ? ' editando' : '')} style={colores}>
        {ed && <Editor {...{ borrador, pagina, ventana, abrir, publicacion, usarReciente, salir }} publicar={publicarCambios} verComoVisitante={alternar} />}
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
              <a key={clave} href={`#/${clave}`} aria-current={pagina === clave ? 'page' : undefined}>{nombre}</a>
            ))}
            <a href="#/unete" className="boton dorado chico">Únete</a>
          </nav>
        </header>

        <main id="contenido" tabIndex="-1"><Pagina key={pagina} c={contenido} enviar={enviar} /></main>
        <PiePagina c={contenido} rutas={RUTAS} />

        {admin && !editando && <button type="button" className="boton ed-volver" onClick={alternar}>Seguir editando</button>}
        {aviso && <Aviso {...aviso} deshacer={aviso.deshacer && borrador.deshacer} cerrar={() => setAviso(null)} />}
      </div>
    </Sitio.Provider>
  );
}

// Con una ventana abierta, lo que está fuera de ella no se puede pulsar: el aviso va dentro.
function Aviso({ texto, error, deshacer, cerrar }) {
  const [ventana, setVentana] = useState(null);
  useLayoutEffect(() => setVentana(document.querySelector('dialog[open]')));
  const aviso = (
    <div className={'ed-aviso' + (error ? ' error' : '')} role={error ? 'alert' : 'status'}>
      <span>{texto}</span>
      {deshacer && <button type="button" onClick={() => { deshacer(); cerrar(); }}>Deshacer</button>}
      <button type="button" className="ed-icono" aria-label="Cerrar aviso" onClick={cerrar}><Icono nombre="cerrar" /></button>
    </div>
  );
  return ventana ? createPortal(aviso, ventana) : aviso;
}

createRoot(document.getElementById('root')).render(<App />);

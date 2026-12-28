// Piezas que comparten varias páginas: fotos, encabezados, visor, Instagram y formularios.
import { Fragment, useState, useEffect, useRef } from 'react';
import { medida } from './fotos.js';
import { useSitio, leer } from './editor/contexto.js';
import { Texto, Lista, NotaEdicion } from './editor/pagina.jsx';
import { Imagen, FotoPagina } from './editor/foto-pagina.jsx';

export function Logotipo({ s, className }) {
  return s.logo
    ? <img src={medida(s.logo, 320)} alt="" className={className} />
    : <span className={'logo-texto ' + (className || '')} aria-hidden="true">{s.nombre}</span>;
}

// Foto con su crédito, si lo tiene. credito: en qué campo está.
export function Foto({ ruta, clave = 'imagen', credito = 'credito', siempre, ...resto }) {
  const { c, ed } = useSitio();
  const dueno = leer(c, ruta);
  if (!dueno[clave] && !siempre && !ed) return null;
  return (
    <figure>
      <FotoPagina ruta={ruta} clave={clave} siempre={siempre} className="foto" {...resto} />
      {dueno[clave] && dueno[credito] && <Texto ruta={`${ruta}.${credito}`} como="figcaption" className="credito" />}
    </figure>
  );
}

export function Encabezado({ pagina }) {
  const { c, ed } = useSitio();
  const ruta = `encabezados.${pagina}`;
  return (
    <header className={'encabezado' + (leer(c, ruta).foto || ed ? ' con-foto' : '')}>
      <div><Texto ruta={`${ruta}.titulo`} como="h1" vacio="Título de la página" /><Texto ruta={`${ruta}.texto`} como="p" vacio="Texto breve (opcional)" /></div>
      <FotoPagina ruta={ruta} clave="foto" className="encabezado-foto" sizes="(max-width: 860px) 100vw, 56vw" loading={undefined} />
    </header>
  );
}

// Lista de títulos con su texto, en columnas.
export function Puntos({ ruta, titulo = 'titulo', texto = 'texto', agregar }) {
  return (
    <Lista ruta={ruta} className="puntos" agregar={agregar} cuadricula>
      {(x, r) => <><Texto ruta={`${r}.${titulo}`} como="h3" vacio="Título" /><Texto ruta={`${r}.${texto}`} largo vacio="Escribe el texto" /></>}
    </Lista>
  );
}

export function Visor({ fotos, indice, cambiar }) {
  const caja = useRef(null);
  const f = fotos[indice];
  const ir = (d) => cambiar((indice + d + fotos.length) % fotos.length);
  useEffect(() => {
    const antes = document.activeElement;
    caja.current?.focus();
    return () => antes?.focus?.();
  }, []);
  const teclas = (e) => {
    if (e.key === 'Escape') cambiar(null);
    if (e.key === 'ArrowRight') ir(1);
    if (e.key === 'ArrowLeft') ir(-1);
    if (e.key === 'Tab') { // el foco se queda dentro del visor
      const b = [...caja.current.querySelectorAll('button')];
      const sig = b[(b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + b.length) % b.length];
      e.preventDefault(); sig.focus();
    }
  };
  return (
    <div className="visor" role="dialog" aria-modal="true" aria-label={f.pie || 'Foto'} tabIndex="-1" ref={caja} onKeyDown={teclas} onClick={() => cambiar(null)}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={medida(f.imagen, 1920)} alt={f.pie || ''} />
        <figcaption>{f.pie}{f.credito && <small className="credito">{f.credito}</small>}</figcaption>
        <div className="visor-botones">
          {fotos.length > 1 && <><button type="button" onClick={() => ir(-1)}>Anterior</button><button type="button" onClick={() => ir(1)}>Siguiente</button></>}
          <button type="button" onClick={() => cambiar(null)}>Cerrar</button>
        </div>
      </figure>
    </div>
  );
}

// ---------- Instagram ----------

const TAMANO_IG = '(max-width: 860px) 50vw, 34vw';
const enInstagram = (u) => /^https:\/\/(www\.)?instagram\.com\/[^/?#]+/.test(u || '');

// Publicaciones recientes con el diseño del sitio. Con una conexión de behold.so se actualizan solas;
// sin ella, o si falla, se muestran las fotos elegidas en la página.
function usePublicaciones(g) {
  const [vivas, setVivas] = useState(null);
  useEffect(() => {
    setVivas(null);
    if (!/^https:\/\/feeds\.behold\.so\/\w+/.test(g.conexion || '')) return;
    const corte = new AbortController();
    fetch(g.conexion, { signal: corte.signal }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
      const lista = (d.posts || []).map((p) => ({
        imagen: p.sizes?.medium?.mediaUrl || p.thumbnailUrl || p.mediaUrl,
        pie: (p.altText || p.prunedCaption || p.caption || '').slice(0, 140),
        enlace: p.permalink,
      })).filter((p) => p.imagen);
      if (lista.length) setVivas(lista);
    }).catch(() => {});
    return () => corte.abort();
  }, [g.conexion]);
  return { fotos: (vivas || g.fotos.filter((f) => f.imagen)).slice(0, 4), vivas: !!vivas };
}

export function Instagram() {
  const { c, ed } = useSitio();
  const g = c.instagram;
  const { fotos, vivas } = usePublicaciones(g);
  if (!enInstagram(g.perfil) && !ed) return null;
  const usuario = (g.perfil || '').split('?')[0].replace(/\/$/, '').split('/').pop();
  const foto = (f, i) => <Imagen src={f.imagen} encuadre={f.encuadre} alt={f.pie || 'Publicación en Instagram'} indice={i} className="ig-imagen" sizes={TAMANO_IG} loading="lazy" />;
  if (ed) {
    return (
      <section className="instagram fotos-4">
        <div className="ig-perfil">
          <Texto ruta="instagram.titulo" como="h2" vacio="Título" />
          <span>{usuario ? `@${usuario}` : 'Sin perfil: esta sección no se muestra'}</span>
          <NotaEdicion>{vivas ? 'Estas fotos llegan solas de Instagram. La conexión se cambia en Ajustes.' : 'El perfil se cambia en Ajustes.'}</NotaEdicion>
        </div>
        {vivas ? fotos.map((f, i) => <div key={i} className="ig-foto">{foto(f, i)}</div>) : (
          <Lista ruta="instagram.fotos" como={Fragment} elemento="div" claseElemento="ig-foto" agregar="Agregar fotos" fotos maximo={4} cuadricula>
            {(f, r) => <FotoPagina ruta={r} sinQuitar className="ig-imagen"alt={f.pie} sizes={TAMANO_IG} />}
          </Lista>
        )}
      </section>
    );
  }
  return (
    <section className={'instagram fotos-' + fotos.length} aria-label={g.titulo}>
      <a className="ig-perfil" href={g.perfil} target="_blank" rel="noopener">
        <h2>{g.titulo}</h2>
        <span>@{usuario}</span>
      </a>
      {fotos.map((f, i) => <a key={i} className="ig-foto" href={enInstagram(f.enlace) ? f.enlace : g.perfil} target="_blank" rel="noopener">{foto(f, i)}</a>)}
    </section>
  );
}

// ---------- Formulario genérico ----------

// boton: ruta del texto del botón.
export function Formulario({ campos, asunto, enviar, boton = 'rotulos.botonEnviar' }) {
  const { c, ed } = useSitio();
  const [estado, setEstado] = useState('listo');
  if (estado === 'enviado') return <p className="exito" role="status">Gracias. Recibimos tu mensaje y te escribiremos pronto.</p>;
  if (estado === 'correo') return <p className="exito" role="status">Se abrió tu aplicación de correo con el mensaje listo. Solo falta que lo envíes.</p>;
  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const datos = Object.fromEntries(new FormData(e.target));
      setEstado('enviando');
      try { setEstado(await enviar(asunto, datos)); } catch { setEstado('error'); }
    }}>
      {campos.map((f) => (
        <div className="campo" key={f.n}>
          <label htmlFor={'f-' + f.n}>{f.l}{f.req && <span aria-hidden="true"> *</span>}</label>
          {f.area ? <textarea id={'f-' + f.n} name={f.n} rows="5" required={f.req} />
            : f.opciones ? <select id={'f-' + f.n} name={f.n}>{f.opciones.map((o) => <option key={o}>{o}</option>)}</select>
              : <input id={'f-' + f.n} name={f.n} type={f.t || 'text'} required={f.req} />}
        </div>
      ))}
      {estado === 'error' && <p className="error" role="alert">No se pudo enviar. Intenta de nuevo o escríbenos directo por correo.</p>}
      {ed ? <Texto ruta={boton} className="boton" vacio="Texto del botón" obligatorio />
        : <button className="boton" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : leer(c, boton)}</button>}
    </form>
  );
}

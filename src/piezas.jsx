// Piezas que comparten varias páginas: fotos, encabezados, visor, Instagram y formularios.
import { useState, useEffect, useRef } from 'react';
import { DibujoRelleno } from './vectores.jsx';
import { medida } from './fotos.js';

export const parrafos = (t = '') => t.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);

export function Logotipo({ s, className }) {
  return s.logo
    ? <img src={s.logo} alt="" className={className} />
    : <span className={'logo-texto ' + (className || '')} aria-hidden="true">{s.nombre}</span>;
}

// Imagen que, si falta o no carga, deja un dibujo técnico en su lugar.
export function Imagen({ src, alt = '', ancho = 1200, indice = 0, ...resto }) {
  const [fallo, setFallo] = useState(null);
  if (!src || fallo === src) return <DibujoRelleno indice={indice} />;
  return <img src={medida(src, ancho)} alt={alt} onError={() => setFallo(src)} {...resto} />;
}

export function Foto({ src, credito, className, alt, ancho, indice }) {
  return (
    <figure className={'foto ' + (className || '')}>
      <Imagen src={src} alt={alt} ancho={ancho} indice={indice} loading="lazy" />
      {credito && src && <figcaption className="credito">{credito}</figcaption>}
    </figure>
  );
}

export function Encabezado({ e }) {
  return (
    <header className={'encabezado' + (e.foto ? ' con-foto' : '')}>
      <div><h1>{e.titulo}</h1>{e.texto && <p>{e.texto}</p>}</div>
      {e.foto && <img src={medida(e.foto, 1400)} alt="" />}
    </header>
  );
}

// Lista de { titulo, texto } en columnas.
export function Puntos({ lista }) {
  return <ul className="puntos">{lista.map((x, i) => <li key={i}><h3>{x.titulo}</h3><p>{x.texto}</p></li>)}</ul>;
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

const enInstagram = (u) => /^https:\/\/(www\.)?instagram\.com\/[^/?#]+/.test(u || '');

// Publicaciones recientes con el diseño del sitio. Con una conexión de behold.so se actualizan solas;
// sin ella, o si falla, se muestran las fotos elegidas en el panel.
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
  return (vivas || g.fotos.filter((f) => f.imagen)).slice(0, 4);
}

export function Instagram({ c }) {
  const g = c.instagram;
  const fotos = usePublicaciones(g);
  if (!enInstagram(g.perfil)) return null;
  const usuario = g.perfil.split('?')[0].replace(/\/$/, '').split('/').pop();
  return (
    <section className={'instagram fotos-' + fotos.length} aria-label={g.titulo}>
      <a className="ig-perfil" href={g.perfil} target="_blank" rel="noopener">
        <h2>{g.titulo}</h2>
        <span>@{usuario}</span>
      </a>
      {fotos.map((f, i) => (
        <a key={i} className="ig-foto" href={enInstagram(f.enlace) ? f.enlace : g.perfil} target="_blank" rel="noopener">
          <img src={f.imagen} alt={f.pie || 'Publicación en Instagram'} loading="lazy" />
        </a>
      ))}
    </section>
  );
}

// ---------- Formulario genérico ----------

export function Formulario({ campos, asunto, formulario, extra, enviar, boton = 'Enviar', exito = 'Gracias. Recibimos tu mensaje y te escribiremos pronto.' }) {
  const [estado, setEstado] = useState('listo');
  if (estado === 'enviado') return <p className="exito" role="status">{exito}</p>;
  if (estado === 'correo') return <p className="exito" role="status">Se abrió tu aplicación de correo con el mensaje listo. Solo falta que lo envíes.</p>;
  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const datos = { ...extra, ...Object.fromEntries(new FormData(e.target)) };
      setEstado('enviando');
      try { setEstado(await enviar(asunto, datos, formulario)); } catch { setEstado('error'); }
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
      <button className="boton" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : boton}</button>
    </form>
  );
}

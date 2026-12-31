// Fotos de la página: se ven con su encuadre y, al editar, se cambian con un clic o soltando un archivo encima.
import { useRef, useState } from 'react';
import { prepararFoto } from '../almacen.js';
import { atributosFoto, medida } from '../fotos.js';
import { DibujoRelleno } from '../vectores.jsx';
import { useSitio, leer } from './contexto.js';
import { Dialogo } from './dialogo.jsx';
import { Icono } from './iconos.jsx';

// encuadre: { x, y, zoom }, con x e y de 0 a 100: qué punto de la foto se conserva al recortarla.
const estiloEncuadre = (e) => e && { objectPosition: `${e.x}% ${e.y}%`, transform: e.zoom > 1 ? `scale(${e.zoom})` : undefined, transformOrigin: `${e.x}% ${e.y}%` };

// Si la foto falta o no carga, deja un dibujo técnico en su lugar.
export function Imagen({ src, encuadre, alt = '', ancho = 1280, sizes = '(max-width: 860px) 100vw, 50vw', indice = 0, className = '', children, ...resto }) {
  const [fallo, setFallo] = useState(null);
  const zoom = encuadre?.zoom || 1;
  // Acercada, la foto necesita más pixeles: se agrandan los anchos de sizes, no los de sus condiciones.
  const atributos = atributosFoto(src || '', ancho * zoom, sizes.replace(/(\([^)]*\))|([\d.]+)(vw|px)/g, (_, si, n, u) => si || n * zoom + u));
  const falta = !atributos.src || fallo === atributos.src;
  return (
    <span className={`marco ${className}`}>
      {falta ? <DibujoRelleno indice={indice} /> : <img {...atributos} alt={alt} style={estiloEncuadre(encuadre)} onError={() => setFallo(atributos.src)} {...resto} />}
      {children}
    </span>
  );
}

// La foto guardada en `${ruta}.${clave}`. siempre: sin foto, el visitante ve un dibujo en vez de nada.
// sinQuitar: la foto es todo el elemento, así que solo se quita con él.
export function FotoPagina({ ruta, clave = 'imagen', siempre, sinQuitar, className = '', ...resto }) {
  const { c, ed } = useSitio();
  const dueno = leer(c, ruta), src = dueno[clave];
  if (ed) return <FotoEditable {...{ ruta, clave, src, dueno, sinQuitar, className, resto }} />;
  return src || siempre ? <Imagen src={src} encuadre={dueno.encuadre} className={className} loading="lazy" {...resto} /> : null;
}

function FotoEditable({ ruta, clave, src, dueno, sinQuitar, className, resto }) {
  const { ed } = useSitio();
  const archivo = useRef(null), caja = useRef(null);
  const [encima, setEncima] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const usar = async (f) => {
    if (!f || preparando) return;
    setPreparando(true);
    const colocar = ed.fotoPara(ruta, clave);
    try { colocar(await prepararFoto(f)); } catch (e) { ed.avisar(e.message, { error: true }); }
    setPreparando(false);
  };
  const elegir = () => archivo.current.click();
  const encuadrar = () => { 
    const { width, height } = caja.current.getBoundingClientRect(), img = caja.current.querySelector('img');
    if (!img) return;
    // Sin encuadre propio, se parte del que ya se ve: los retratos, por ejemplo, se recortan más arriba.
    const [x, y] = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
    ed.encuadrar({ ruta, clave, proporcion: width / height, inicial: dueno.encuadre || { x, y, zoom: 1 } });
  };
  const zona = {
    onDragOver: (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setEncima(true); } },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setEncima(false); },
    onDrop: (e) => {
      e.preventDefault(); setEncima(false);
      const { files } = e.dataTransfer;
      if (files.length > 1) ed.avisar(sinQuitar ? 'Para agregar varias fotos, suéltalas en el botón de agregar que está debajo.' : 'Aquí va una sola foto. Suelta solo la que quieras usar.', { error: true });
      else usar(files[0]);
    },
  };
  const mensaje = preparando ? 'Preparando la foto…' : encima ? 'Suéltala aquí' : null;
  return (
    <span ref={caja} className={`ed-foto-pagina ${className}`} {...zona}>
      <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { usar(e.target.files[0]); e.target.value = ''; }} />
      {src
        ? (
          <>
            <Imagen src={src} encuadre={dueno.encuadre} {...resto} loading={undefined} draggable={false} onClick={elegir} />
            {!mensaje && (
              <span className="ed-foto-botones">
                <button type="button" onClick={elegir}><Icono nombre="foto" />Cambiar</button>
                <button type="button" aria-label="Encuadrar" title="Encuadrar" onClick={encuadrar}><Icono nombre="encuadre" /></button>
                {!sinQuitar && <button type="button" aria-label="Quitar foto" title="Quitar foto" onClick={() => ed.cambiarFoto(ruta, clave, '')}><Icono nombre="quitar" /></button>}
              </span>
            )}
          </>
        )
        : <button type="button" className="marco ed-sin-foto" onClick={elegir}><Icono nombre="foto" /><span>Agregar foto</span></button>}
      {mensaje && <span className="ed-foto-mensaje" role="status">{mensaje}</span>}
    </span>
  );
}

// ---------- encuadre ----------

const entre = (n, min, max) => Math.min(max, Math.max(min, n));

export function Encuadre({ ruta, clave, proporcion, inicial, cerrar }) {
  const { c, ed } = useSitio();
  const dueno = leer(c, ruta);
  const [e, setE] = useState(inicial);
  const caja = useRef(null), agarre = useRef(null);
  const mover = (dx, dy, desde = e) => {
    const { width, height } = caja.current.getBoundingClientRect(), img = caja.current.querySelector('img');
    if (!img?.naturalWidth) return;
    const cubre = Math.max(width / img.naturalWidth, height / img.naturalHeight) * desde.zoom;
    // Cuánto sobra de la foto en cada sentido: si no sobra nada, no hay hacia dónde moverla.
    const sobraX = img.naturalWidth * cubre - width, sobraY = img.naturalHeight * cubre - height;
    setE({ ...desde, x: sobraX > 1 ? Math.round(entre(desde.x - (dx / sobraX) * 100, 0, 100)) : desde.x, y: sobraY > 1 ? Math.round(entre(desde.y - (dy / sobraY) * 100, 0, 100)) : desde.y });
  };
  const flechas = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] };
  return (
    <Dialogo titulo="Encuadrar la foto" cerrar={cerrar} ancho={720}>
      <div className="ed-pasos">
        <p id="ed-encuadre-ayuda">Arrastra la foto para elegir qué parte se ve. Acércala si no se mueve.</p>
        <div ref={caja} className="ed-encuadre" style={{ aspectRatio: proporcion, '--proporcion': proporcion }} tabIndex="0" data-foco role="group" aria-label="Foto" aria-describedby="ed-encuadre-ayuda"
          onPointerDown={(ev) => { ev.preventDefault(); caja.current.focus(); caja.current.setPointerCapture(ev.pointerId); agarre.current = { x: ev.clientX, y: ev.clientY, desde: e }; }}
          onPointerMove={(ev) => { const a = agarre.current; if (a) mover(ev.clientX - a.x, ev.clientY - a.y, a.desde); }}
          onPointerUp={() => { agarre.current = null; }} onPointerCancel={() => { agarre.current = null; }}
          onKeyDown={(ev) => { const f = flechas[ev.key]; if (f) { ev.preventDefault(); mover(...f); } }}>
          <img src={medida(dueno[clave], 1280)} alt="" draggable="false" style={estiloEncuadre(e)} />
        </div>
        <label className="ed-zoom">Acercar <input type="range" min="1" max="3" step="0.05" value={e.zoom} onChange={(ev) => setE({ ...e, zoom: Number(ev.target.value) })} /></label>
        <p className="ed-nota">En celular la foto puede recortarse un poco distinto, pero conserva el punto que elijas.</p>
        <div className="ed-botones">
          <button type="button" className="boton ed-boton" onClick={() => { ed.poner(`${ruta}.encuadre`, e); cerrar(); }}>Guardar encuadre</button>
          <button type="button" className="boton fantasma ed-boton" onClick={() => setE({ x: 50, y: 50, zoom: 1 })}>Centrar</button>
        </div>
      </div>
    </Dialogo>
  );
}

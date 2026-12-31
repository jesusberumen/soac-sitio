// Piezas editables que usan las páginas. Para un visitante producen el HTML de siempre;
// al editar, el mismo HTML con lo necesario para escribir, mover, agregar y quitar ahí mismo.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { useSitio, leer, idDe, nombreDe, nombreSeccion, ordenSecciones, partirRuta, reordenar } from './contexto.js';
import { Ordenable, useArrastre, Asa } from './ordenable.jsx';
import { FotoPagina } from './foto-pagina.jsx';
import { Icono } from './iconos.jsx';

// ---------- textos ----------

const parrafos = (t) => t.split(/\n\s*\n/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>);

// Texto que se edita con un clic. largo: admite varios párrafos. vacio: qué se lee al editar cuando no hay nada escrito.
// obligatorio: si se deja vacío, regresa lo que decía.
export function Texto({ ruta, como: E = 'span', largo, vacio = 'Escribe aquí', obligatorio, className }) {
  const { c, ed } = useSitio();
  const valor = leer(c, ruta) || '';
  if (ed) return <TextoEditable {...{ valor, largo, vacio, obligatorio, className }} E={largo ? 'div' : E} cambiar={(v) => ed.poner(ruta, v)} />;
  if (!valor.trim()) return null;
  return largo ? parrafos(valor) : <E className={className}>{valor}</E>;
}

const escrito = (el) => el.innerText.replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\n+$/, '');

function TextoEditable({ E, valor, largo, vacio, obligatorio, className, cambiar }) {
  const el = useRef(null), alEntrar = useRef(''), puesto = useRef(null), tocado = useRef(false);
  useLayoutEffect(() => {
    try { el.current.contentEditable = 'plaintext-only'; } catch { el.current.contentEditable = 'true'; }
  }, []);
  // React no toca el texto mientras se escribe, para no mover el cursor; solo cuando cambia por fuera, como al deshacer.
  const mostrar = () => { el.current.textContent = puesto.current = valor; };
  useLayoutEffect(() => { if (valor !== puesto.current || !valor) mostrar(); }, [valor]);
  const escribir = () => {
    tocado.current = true;
    puesto.current = escrito(el.current).replace(/\n{3,}/g, '\n\n');
    cambiar(puesto.current);
  };
  const pegar = (e) => {
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\t/g, ' ').replace(/\n{3,}/g, '\n\n');
    document.execCommand('insertText', false, largo ? t : t.replace(/\s*\n\s*/g, ' ').trim());
  };
  return (
    <E ref={el} className={`${className || ''} ed-texto${largo ? ' ed-largo' : ''}`} role="textbox" aria-multiline={!!largo} aria-label={vacio} tabIndex={0} data-vacio={vacio} spellCheck
      onInput={escribir}
      onFocus={() => { alEntrar.current = valor; tocado.current = false; }}
      onBlur={() => { if (obligatorio && !valor.trim()) cambiar(alEntrar.current); else if (el.current.innerText !== valor) mostrar(); }} onPaste={pegar}
      onKeyDown={(e) => {
        // Sin nada escrito todavía, Ctrl+Z deshace el último cambio de la página (ver useAtajos).
        if (!tocado.current && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') return el.current.blur();
        if (e.key === 'Escape' || (e.key === 'Enter' && !largo && !e.nativeEvent.isComposing)) { e.preventDefault(); el.current.blur(); }
        e.stopPropagation();
      }} />
  );
}

// Botón o enlace cuyo texto se edita. Al editar no navega.
export function Enlace({ ruta, className, vacio = 'Texto del botón', ...resto }) {
  const { c, ed } = useSitio();
  if (ed) return <Texto ruta={ruta} className={className} vacio={vacio} obligatorio />;
  const E = resto.href ? 'a' : 'button';
  return <E type={resto.href ? undefined : 'button'} className={className} {...resto}>{leer(c, ruta)}</E>;
}

// Dato que no se escribe directo, como una fecha: al editar, un clic abre los detalles del elemento.
export function Dato({ ruta, children }) {
  const { ed } = useSitio();
  return ed ? <button type="button" className="ed-dato" title="Cambiar" onClick={() => ed.detalles(ruta)}>{children}</button> : children;
}

export const NotaEdicion = ({ children }) => (useSitio().ed ? <p className="ed-nota-pagina">{children}</p> : null);

// ---------- elementos y listas ----------

function Herramientas({ ruta, arrastre }) {
  const { c, ed } = useSitio();
  const [lista] = partirRuta(ruta);
  const nombre = nombreDe(lista, leer(c, ruta));
  return (
    <div className="ed-herr">
      {arrastre && <Asa asa={arrastre} nombre={nombre} />}
      <button type="button" aria-label={`Detalles de ${nombre}`} title="Detalles" onClick={() => ed.detalles(ruta)}><Icono nombre="detalles" /></button>
      <button type="button" aria-label={`Quitar ${nombre}`} title="Quitar" onClick={() => ed.quitar(ruta)}><Icono nombre="quitar" /></button>
    </div>
  );
}

// Elemento con herramientas pero sin orden propio (los eventos se acomodan por fecha).
export function Elemento({ ruta, como: L = 'li', className = '', children }) {
  const { ed } = useSitio();
  return <L className={ed ? `${className} ed-elemento` : className || undefined} data-ruta={ed ? ruta : undefined}>{children}{ed && <Herramientas ruta={ruta} />}</L>;
}

function ElementoMovible({ id, ruta, L, className = '', children }) {
  const a = useArrastre(id);
  // Con mouse también se arrastra tomándolo de su foto; con el dedo eso desplaza la página.
  const desdeFoto = (e) => { if (e.pointerType === 'mouse' && e.target.tagName === 'IMG') a.asa.onPointerDown(e); };
  return <L {...a.caja} onPointerDown={desdeFoto} data-ruta={ruta} className={`${className} ed-elemento${a.tomado ? ' ed-tomado' : ''}`}>{children}<Herramientas ruta={ruta} arrastre={a} /></L>;
}

const VACIA = [];

// children(elemento, ruta, indice) dibuja cada uno. agregar: texto del botón.
// fotos: la lista es de fotos y se agregan eligiendo o soltando varias. maximo: cuántas caben.
export function Lista(props) {
  const { c, ed } = useSitio();
  const { ruta, como: E = 'ul', elemento: L = 'li', className, claseElemento, mostrar = () => true, children } = props;
  if (ed) return <ListaEditable {...props} />;
  const dentro = (leer(c, ruta) || VACIA).map((x, i) => mostrar(x) && <L key={i} className={claseElemento}>{children(x, `${ruta}.${i}`, i)}</L>);
  return E === Fragment ? dentro : <E className={className}>{dentro}</E>;
}

function ListaEditable({ ruta, como: E = 'ul', elemento: L = 'li', className, claseElemento, agregar, fotos, maximo = Infinity, cuadricula, children }) {
  const { c, ed } = useSitio();
  const lista = leer(c, ruta) || VACIA, ids = lista.map(idDe);
  const dentro = lista.map((x, i) => (
    <ElementoMovible key={ids[i]} id={ids[i]} ruta={`${ruta}.${i}`} L={L} className={claseElemento}>{children(x, `${ruta}.${i}`, i)}</ElementoMovible>
  ));
  return (
    <>
      <Ordenable ids={ids} cuadricula={cuadricula} nombre={(id) => nombreDe(ruta, lista[ids.indexOf(id)])} mover={(de, a) => ed.poner(ruta, reordenar(lista, de, a))}>
        {E === Fragment ? dentro : <E className={className}>{dentro}</E>}
      </Ordenable>
      {lista.length < maximo && (fotos
        ? <AgregarFotos ruta={ruta} texto={agregar} caben={maximo - lista.length} />
        : <BotonAgregar texto={agregar} onClick={() => ed.agregar(ruta)} />)}
    </>
  );
}

export const BotonAgregar = ({ texto, ...resto }) => <button type="button" className="ed-agregar" {...resto}><Icono nombre="agregar" />{texto}</button>;

function AgregarFotos({ ruta, texto, caben }) {
  const { ed } = useSitio();
  const archivos = useRef(null);
  const [encima, setEncima] = useState(false);
  const [avance, setAvance] = useState('');
  const usar = async (lista) => {
    const elegidas = [...lista].slice(0, caben), sobran = lista.length > caben;
    if (!elegidas.length) return;
    if (avance) return ed.avisar('Espera a que terminen las fotos anteriores y agrega estas después.', { error: true });
    await ed.agregarFotos(ruta, elegidas, (n) => setAvance(`Preparando foto ${n} de ${elegidas.length}…`));
    setAvance('');
    if (sobran) ed.avisar(`Aquí ya no caben más fotos. Se ${caben > 1 ? `agregaron las primeras ${caben}` : 'agregó la primera'}.`, { error: true });
  };
  return (
    <>
      <input ref={archivos} type="file" accept="image/*" multiple={caben > 1} hidden onChange={(e) => { usar(e.target.files); e.target.value = ''; }} />
      <BotonAgregar texto={avance || (encima ? 'Suéltalas aquí' : `${texto} o suéltalas aquí`)} data-encima={encima || undefined} aria-disabled={!!avance}
        onClick={() => !avance && archivos.current.click()}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); usar(e.dataTransfer.files); }} />
    </>
  );
}

// ---------- secciones de una página ----------

// partes: { id: contenido }. El orden y cuáles se ocultan salen de contenido.secciones.
export function Secciones({ pagina, partes }) {
  const { c, ed } = useSitio();
  const orden = ordenSecciones(c, pagina);
  const dibujar = (s) => (s.bloque ? <Bloque ruta={`secciones.${pagina}.${c.secciones?.[pagina]?.indexOf(s)}`} /> : partes[s.id]);
  if (!ed) return orden.filter((s) => !s.oculta && (!s.bloque || s.titulo || s.texto || s.foto)).map((s) => <Fragment key={s.id}>{dibujar(s)}</Fragment>);
  return orden.map((s, i) => <SeccionEditable key={s.id} {...{ pagina, s, i }} total={orden.length}>{dibujar(s)}</SeccionEditable>);
}

function SeccionEditable({ pagina, s, i, total, children }) {
  const { ed } = useSitio();
  const caja = useRef(null);
  const nombre = nombreSeccion(pagina, s);
  const mover = (d) => { ed.moverSeccion(pagina, i, i + d); requestAnimationFrame(() => caja.current?.scrollIntoView({ block: 'center' })); };
  const boton = (icono, texto, hacer, puede = true) => <button type="button" aria-label={`${texto}: ${nombre}`} title={texto} aria-disabled={!puede} onClick={() => puede && hacer()}><Icono nombre={icono} /></button>;
  return (
    <div className={'ed-seccion' + (s.oculta ? ' oculta' : '')} ref={caja}>
      <div className="ed-seccion-barra" role="group" aria-label={`Sección ${nombre}`}>
        <span>{s.oculta ? `Oculta: ${nombre}` : nombre}</span>
        {boton('subir', 'Subir sección', () => mover(-1), i > 0)}
        {boton('bajar', 'Bajar sección', () => mover(1), i < total - 1)}
        {s.bloque && !s.oculta && s.foto && boton('lados', 'Pasar la foto al otro lado', () => ed.cambiarSeccion(pagina, s.id, { fotoIzquierda: !s.fotoIzquierda }))}
        {boton(s.oculta ? 'ojo' : 'ojoCerrado', s.oculta ? 'Mostrar sección' : 'Ocultar sección', () => ed.cambiarSeccion(pagina, s.id, { oculta: !s.oculta }))}
        {s.bloque && boton('quitar', 'Quitar sección', () => ed.quitarSeccion(pagina, s.id))}
      </div>
      {!s.oculta && children}
      <button type="button" className="ed-entre" onClick={() => ed.agregarSeccion(pagina, i + 1)}><Icono nombre="agregar" />Agregar sección aquí</button>
    </div>
  );
}

// Sección que agrega quien edita: título, texto y una foto opcional.
function Bloque({ ruta }) {
  const { c, ed } = useSitio();
  const b = leer(c, ruta);
  const conFoto = b.foto || ed;
  return (
    <section className="banda">
      <div className={'ancho' + (conFoto ? ' dos-col centrado' : '') + (b.fotoIzquierda ? ' foto-izquierda' : '')}>
        <div>
          <Texto ruta={`${ruta}.titulo`} como="h2" vacio="Título de la sección" />
          <div className="destacado"><Texto ruta={`${ruta}.texto`} largo vacio="Escribe el texto de esta sección" /></div>
        </div>
        {conFoto && <FotoPagina ruta={ruta} clave="foto" className="foto" />}
      </div>
    </section>
  );
}

// Lo que dos personas cambiaron a la vez: muestra las dos versiones y pide elegir una de cada pareja.
import { Imagen } from './foto-pagina.jsx';
import { SECCIONES, SECCIONES_PAGINA } from '../esquema.js';

const SUELTOS = { titulo: 'Título', subtitulo: 'Subtítulo', texto: 'Texto', foto: 'Foto', imagen: 'Foto', fecha: 'Fecha', oculta: 'Visible u oculta', fotoIzquierda: 'Lado de la foto', aviso: 'Aviso', mision: 'Misión', vision: 'Visión', direccion: 'Dirección', horario: 'Horario' };
const pagina = (clave) => SECCIONES.find((s) => s.clave === clave)?.nombre || (clave === 'unete' ? 'Únete' : clave === 'nosotros' ? 'Quiénes Somos' : 'Títulos y botones');

// Dónde está: la página, el elemento si es de una lista, y el dato.
function describir({ ruta, elemento, tipo }) {
  const [primera, ...resto] = ruta.filter((k) => typeof k === 'string');
  if (primera === 'secciones') {
    const [p, dato] = resto;
    return [`Secciones de ${p === 'proyectos' ? 'Ejes y Proyectos' : pagina(p)}`, tipo !== 'orden' && elemento && (elemento.titulo || SECCIONES_PAGINA[p]?.[elemento.id]), tipo === 'orden' ? 'Orden' : tipo === 'valor' && SUELTOS[dato]];
  }
  if (primera === 'encabezados') return [resto[0] === 'proyectos' ? 'Ejes y Proyectos' : pagina(resto[0]), 'Encabezado', SUELTOS[resto[1]]];
  let e = SECCIONES.find((s) => s.clave === primera), deLista = e?.titulo && e;
  let etiqueta = '';
  for (const k of resto) {
    e = e?.campos?.find((x) => x.clave === k);
    if (e?.tipo === 'lista') deLista = e;
    etiqueta = e?.etiqueta || SUELTOS[k] || 'Texto';
  }
  const nombre = tipo !== 'orden' && elemento && (deLista?.titulo?.(elemento) || 'Sin nombre');
  return [pagina(primera), nombre, tipo === 'orden' ? `Orden${etiqueta ? ` de ${etiqueta.toLowerCase()}` : ''}` : tipo === 'valor' && etiqueta];
}

// De dos textos largos interesa lo distinto, resaltado, con algo de lo que lo rodea.
function distinto(texto, otro) {
  const a = texto.split(/(\s+)/), b = otro.split(/(\s+)/);
  // comunes[i][j]: cuántas palabras seguidas o salteadas comparten a desde i y b desde j.
  const comunes = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) comunes[i][j] = a[i] === b[j] ? comunes[i + 1][j + 1] + 1 : Math.max(comunes[i + 1][j], comunes[i][j + 1]);
  const trozos = [];
  const poner = (t, cambio) => { const u = trozos.at(-1); if (u?.cambio === cambio) u.t += t; else trozos.push({ t, cambio }); };
  for (let i = 0, j = 0; i < a.length;) {
    if (a[i] === b[j]) { poner(a[i++], false); j++; } else if (j < b.length && comunes[i][j + 1] >= comunes[i + 1][j]) j++; else poner(a[i++], true);
  }
  return trozos.map(({ t, cambio }, n) => {
    if (cambio) return <mark key={n}>{t}</mark>;
    const ini = n ? t.slice(0, 50) : '', fin = n < trozos.length - 1 || !n ? t.slice(-50) : '';
    return t.length > 120 ? `${ini}…${fin}` : t;
  });
}

const dia = (f) => new Date(`${f}T12:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

const Foto = ({ de, ...resto }) => <Imagen src={de.imagen || de.foto || de.logo} encuadre={de.encuadre} ancho={640} {...resto} />;

function Valor({ valor: v, otro, tipo, dato, elemento, ruta }) {
  if (tipo === 'quitado') return v === undefined ? 'Quitarlo' : 'Conservarlo, con sus cambios';
  if (tipo === 'orden') {
    // Basta con el principio de la lista: el primer lugar distinto y unos pocos más.
    const desde = Math.max(0, v.findIndex((x, i) => x !== otro[i]) - 1), nombre = (x) => x.titulo || x.nombre || x.cargo || x.red || x.pie || SECCIONES_PAGINA[ruta[1]]?.[x.id] || 'Sin nombre';
    return <ol className="ed-choque-orden" start={desde + 1}>{v.slice(desde, desde + 5).map((i) => <li key={i}>{elemento[i].imagen && !elemento[i].titulo ? <Foto de={elemento[i]} alt={nombre(elemento[i])} /> : nombre(elemento[i])}</li>)}</ol>;
  }
  if (dato === 'oculta') return v ? 'Oculta' : 'Visible';
  if (dato === 'fotoIzquierda') return v ? 'Foto a la izquierda' : 'Foto a la derecha';
  if (dato === 'fecha') return v.fecha ? dia(v.fecha) + (v.fechaFin ? ` al ${dia(v.fechaFin)}` : '') : 'Sin fecha';
  if (v && typeof v === 'object') {
    const foto = v.imagen || v.foto || v.logo, credito = v.credito || v.creditoFoto;
    return <>{foto ? <span className="ed-choque-foto"><Foto de={v} /></span> : 'Sin foto'}{credito && <small>Crédito: {credito}</small>}</>;
  }
  if (!v) return 'En blanco';
  if (/^#[0-9a-f]{6}$/i.test(v)) return <><i className="ed-choque-color" style={{ background: v }} /> {v}</>;
  if (['foto', 'imagen', 'logo'].includes(dato)) return <span className="ed-choque-foto"><Foto de={{ foto: v }} /></span>;
  return distinto(String(v), String(otro ?? ''));
}

// elecciones: las que ya se hicieron, si al publicar apareció otra pareja.
export function Choques({ choques, elecciones, publicar, cerrar }) {
  const enviar = (e) => { e.preventDefault(); const d = new FormData(e.target); publicar({ elecciones: { ...elecciones, ...Object.fromEntries(choques.map((x, i) => [x.clave, d.get(`c${i}`)])) } }); };
  return (
    <form className="ed-pasos" onSubmit={enviar}>
      <p role="alert">{choques.length > 1 ? `Mientras editabas se publicaron cambios en ${choques.length} cosas que tú también cambiaste.` : 'Mientras editabas se publicó un cambio en algo que tú también cambiaste.'} Elige cuál se queda. Lo demás se conserva, lo tuyo y lo que ya está publicado.</p>
      {choques.map((x, i) => {
        const donde = describir(x).filter(Boolean), dato = x.ruta.at(-1);
        const opcion = (quien, titulo, v, otro) => (
          <label className="ed-version">
            <input type="radio" name={`c${i}`} value={quien} required />
            <span><strong>{titulo}</strong><span className="ed-version-valor"><Valor valor={v} otro={otro} tipo={x.tipo} dato={dato} elemento={x.elemento} ruta={x.ruta} /></span></span>
          </label>
        );
        return (
          <fieldset key={x.clave} className="ed-choque">
            <legend>{donde.join(' · ')}</legend>
            {opcion('mio', 'La tuya', x.mio, x.suyo)}
            {opcion('suyo', 'La que ya está publicada', x.suyo, x.mio)}
          </fieldset>
        );
      })}
      <div className="ed-botones">
        <button className="boton ed-boton">Publicar con lo que elegí</button>
        <button type="button" className="boton fantasma ed-boton" onClick={cerrar}>Seguir editando</button>
      </div>
    </form>
  );
}

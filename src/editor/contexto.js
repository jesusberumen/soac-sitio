// Lo que comparten las páginas y el editor: el contenido a la vista y, solo al editar, cómo cambiarlo.
import { createContext, useContext } from 'react';
import { SECCIONES, SECCIONES_PAGINA } from '../esquema.js';

// { c: contenido, ed: null | acciones de edición (ver Editor en editor.jsx) }
export const Sitio = createContext(null);
export const useSitio = () => useContext(Sitio);

// Mensajes entre el editor y la vista de celular. Un archivo abierto con doble clic no tiene origen que comparar.
const esArchivo = location.protocol === 'file:';
export const enviarA = (ventana, datos) => ventana.postMessage(datos, esArchivo ? '*' : location.origin);
export const vieneDe = (e, ventana) => e.source === ventana && (esArchivo || e.origin === location.origin);

// Una ruta señala un dato del contenido: "nosotros.directiva.3.nombre".
export const leer = (obj, ruta) => ruta.split('.').reduce((o, k) => o?.[k], obj);

// Los elementos de las listas no guardan un id. Se les pone una marca que heredan sus copias al editarlos,
// para reconocerlos aunque cambien de lugar.
const marcas = new WeakMap();
let siguiente = 1;
export function idDe(x) {
  if (!marcas.has(x)) marcas.set(x, `e${siguiente++}`);
  return marcas.get(x);
}
// Devuelve una función que da la ruta actual del mismo elemento en otro contenido, o null si ya no está.
export function seguir(obj, ruta) {
  const partes = ruta.split('.');
  let o = obj;
  const ids = partes.map((k) => { o = o?.[k]; return /^\d+$/.test(k) ? idDe(o) : null; });
  return (actual) => {
    let a = actual;
    const r = partes.map((k, i) => { const j = ids[i] ? (a || []).findIndex((x) => idDe(x) === ids[i]) : k; a = a?.[j]; return j; });
    return r.includes(-1) ? null : r.join('.');
  };
}
export function poner(obj, ruta, valor) {
  const [k, ...resto] = Array.isArray(ruta) ? ruta : ruta.split('.');
  const copia = Array.isArray(obj) ? [...obj] : { ...obj };
  if (marcas.has(obj)) marcas.set(copia, marcas.get(obj));
  copia[k] = resto.length ? poner(copia[k], resto, valor) : valor;
  return copia;
}
export const partirRuta = (ruta) => { const n = ruta.lastIndexOf('.'); return [ruta.slice(0, n), ruta.slice(n + 1)]; };
export const reordenar = (lista, de, a) => { const r = [...lista]; r.splice(a, 0, ...r.splice(de, 1)); return r; };

// Campos, plantilla y título de una lista, según esquema.js: "eventos.2.fotos" -> la galería de un evento.
export function esquemaDe(ruta) {
  const [primera, ...resto] = ruta.split('.').filter((k) => !/^\d+$/.test(k));
  return resto.reduce((e, k) => e.campos.find((x) => x.clave === k), SECCIONES.find((s) => s.clave === primera));
}
export const nombreDe = (rutaLista, elemento) => esquemaDe(rutaLista).titulo(elemento) || 'este elemento';

// Orden guardado de una página. Una sección que el contenido todavía no conozca va al final.
export function ordenSecciones(c, pagina) {
  const conocidas = SECCIONES_PAGINA[pagina], guardadas = c.secciones?.[pagina] || [];
  return [
    ...guardadas.filter((s) => s.bloque || conocidas[s.id]),
    ...Object.keys(conocidas).filter((id) => !guardadas.some((s) => s.id === id)).map((id) => ({ id })),
  ];
}
export const nombreSeccion = (pagina, s) => (s.bloque ? s.titulo || 'Sección sin título' : SECCIONES_PAGINA[pagina][s.id]);

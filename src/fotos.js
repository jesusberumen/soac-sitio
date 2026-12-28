// Direcciones de cada foto según el ancho en que se muestra. También se usa al compilar, en Node.
import { ANCHOS, datosLocal, urlLocal } from './almacen.js';

const UNSPLASH = /^https:\/\/images\.unsplash\.com\//;
// Las que publica el panel llevan su medida en el nombre: fotos/<id>-3840x2560.webp, y junto a ella …-640.webp, etc.
const PUBLICADA = /^(fotos\/[0-9a-f]+-(\d+)x\d+)(\.\w+)$/;

const deUnsplash = (url, ancho) => `${url.split('?')[0]}?w=${ancho}&q=75&fm=jpg&fit=max`;

// [[ancho, url]…] de menor a mayor; vacío si la foto solo existe en un tamaño.
function versiones(url) {
  if (UNSPLASH.test(url)) return [...ANCHOS, 2560].map((a) => [a, deUnsplash(url, a)]);
  const local = datosLocal(url);
  if (local) return local.versiones.map((a) => [a, urlLocal(url, a)]);
  const [, nombre, ancho, ext] = url.match(PUBLICADA) || [];
  return nombre ? [...ANCHOS.filter((a) => a < ancho).map((a) => [a, `${nombre}-${a}${ext}`]), [Number(ancho), url]] : [];
}

export function medida(url = '', ancho = 1200) {
  if (UNSPLASH.test(url)) return deUnsplash(url, ancho);
  if (url.startsWith('local:')) return urlLocal(url, ancho);
  return versiones(url).find(([a]) => a >= ancho)?.[1] ?? url;
}

// Atributos de <img>. ancho: tamaño de referencia para src; sizes: el espacio que ocupa en la página.
export function atributosFoto(url = '', ancho = 1200, sizes) {
  const src = medida(url, ancho), lista = versiones(url);
  return lista.length < 2 ? { src } : { src, srcSet: lista.map(([a, u]) => `${u} ${a}w`).join(', '), sizes };
}

// Publica desde el panel: guarda el contenido en el repositorio de GitHub con un solo commit
// y GitHub Pages actualiza el sitio. La clave (token) la escribe cada editor en su navegador;
// NUNCA debe escribirse en este código ni en el contenido, porque el repositorio es público.
import { documentoHTML } from './plantilla.js';
import { juntar, iguales } from './editor/juntar.js';
import { esLocal, buscarTextos, cambiarTextos, leerFoto, aDataURL } from './almacen.js';

const REPO = { dueno: 'jesusberumen', nombre: 'soac-sitio', rama: 'main' };
const API = `https://api.github.com/repos/${REPO.dueno}/${REPO.nombre}`;

export const ENLACE_CLAVE = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({
  name: 'Panel del sitio SOAC', description: 'Publicar cambios desde el panel de soac-sitio',
  target_name: REPO.dueno, expires_in: '366', contents: 'write',
});

// ---------- clave ----------

const LLAVE = 'soac-clave-publicacion';
export const leerClave = () => localStorage.getItem(LLAVE) || sessionStorage.getItem(LLAVE) || '';
export const olvidarClave = () => { localStorage.removeItem(LLAVE); sessionStorage.removeItem(LLAVE); };
export const guardarClave = (clave, recordar) => { olvidarClave(); (recordar ? localStorage : sessionStorage).setItem(LLAVE, clave); };

// ---------- comparación ----------

// Resumen corto del contenido, para saber si dos versiones son iguales.
export function huella(contenido) {
  const t = JSON.stringify(contenido);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
}

export function leerSitio(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const parte = (id) => doc.getElementById(id)?.textContent.trim() || '';
  return { css: parte('soac-css'), js: parte('soac-app'), contenido: JSON.parse(parte('soac-datos')) };
}

export function armarSitio(contenido, { css, js }) {
  return documentoHTML({
    titulo: `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`,
    descripcion: contenido.sitio.descripcionCorta || '',
    imagen: contenido.inicio.foto, css, contenido, js,
  });
}

// ---------- GitHub ----------

export class ErrorPublicar extends Error {
  constructor(tipo, mensaje, extra) { super(mensaje); this.tipo = tipo; Object.assign(this, extra); }
}

const ESPERAR = 'GitHub pide esperar un momento. Intenta de nuevo en unos minutos.';

async function pedir(clave, ruta, { cuerpo, metodo, crudo } = {}) {
  let r;
  try {
    r = await fetch(API + ruta, {
      method: metodo || (cuerpo ? 'POST' : 'GET'), cache: 'no-store',
      headers: { Authorization: `Bearer ${clave}`, Accept: crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
      body: cuerpo && JSON.stringify(cuerpo),
    });
  } catch { throw new ErrorPublicar('red', 'No hay conexión con GitHub. Revisa tu internet y vuelve a intentar.'); }
  if (r.status === 401) throw new ErrorPublicar('clave', 'La clave no es válida o ya venció. Pega una nueva.');
  if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after')))) throw new ErrorPublicar('limite', ESPERAR);
  // El límite por muchas subidas seguidas a veces solo se reconoce por el texto.
  if (r.status === 403 && /rate limit/i.test(await r.text())) throw new ErrorPublicar('limite', ESPERAR);
  if (r.status === 403 || r.status === 404) throw new ErrorPublicar('clave', 'La clave no tiene permiso para publicar. Debe incluir el repositorio soac-sitio con permiso Contents: Read and write.');
  if (r.status === 413 || (r.status === 422 && ruta === '/git/blobs')) throw new ErrorPublicar('foto', 'GitHub no aceptó una foto por ser demasiado pesada. Cámbiala por una más ligera y vuelve a publicar.');
  if (r.status === 409 || r.status === 422) throw new ErrorPublicar('choque', 'El sitio cambió mientras se publicaba. Pulsa Publicar otra vez.');
  if (!r.ok) throw new ErrorPublicar('github', `GitHub no respondió bien (error ${r.status}). Intenta de nuevo en unos minutos.`);
  return crudo ? r.text() : r.json();
}

const EXTENSION = { jpeg: 'jpg', png: 'png', webp: 'webp', gif: 'gif', 'svg+xml': 'svg' };
const FOTO = /^data:image\/(jpeg|png|webp|gif|svg\+xml);base64,(.+)$/s;

// Archivos ya subidos en esta visita: si la publicación se corta, el siguiente intento sigue donde se quedó.
const subidos = new Map();

// Sube las fotos nuevas y devuelve el contenido con sus rutas. Cada foto «local:» son varios archivos:
// el máster (el que queda en el contenido) y sus versiones chicas, con el nombre que espera fotos.js.
async function subirFotos({ clave, contenido, padre, nombres, avisar }) {
  const rutas = new Map(), archivos = [], pendientes = [];
  const locales = buscarTextos(contenido, esLocal);
  const enSitio = new Set(locales.length ? (await pedir(clave, `/git/trees/${padre}?recursive=1`)).tree.map((x) => x.path) : []);
  for (const ref of locales) {
    const foto = await leerFoto(ref);
    if (!foto) throw fotoPerdida(contenido, ref, nombres);
    const nombre = `fotos/${foto.id}-${foto.ancho}x${foto.alto}`;
    rutas.set(ref, `${nombre}.${foto.ext}`);
    const partes = Object.entries(foto.versiones)
      .map(([a, blob]) => ({ path: `${nombre}${Number(a) === foto.ancho ? '' : `-${a}`}.${foto.ext}`, blob }))
      .filter((x) => !enSitio.has(x.path));
    if (partes.length) pendientes.push({ ref, partes });
  }
  for (const dato of buscarTextos(contenido, (v) => FOTO.test(v))) pendientes.push({ dato });

  const subir = async (base64) => (await pedir(clave, '/git/blobs', { cuerpo: { content: base64, encoding: 'base64' } })).sha;
  const agregar = (path, sha) => archivos.push({ path, mode: '100644', type: 'blob', sha });
  for (const [i, { ref, partes, dato }] of pendientes.entries()) {
    avisar(`Subiendo foto ${i + 1} de ${pendientes.length}…`);
    if (dato) {
      const [, tipo, base64] = dato.match(FOTO);
      const sha = await subir(base64);
      rutas.set(dato, `fotos/${sha.slice(0, 16)}.${EXTENSION[tipo]}`);
      agregar(rutas.get(dato), sha);
    } else for (const { path, blob } of partes) {
      if (!subidos.has(path)) {
        const url = await aDataURL(blob).catch(() => { throw fotoPerdida(contenido, ref, nombres); });
        subidos.set(path, await subir(url.split(',')[1]));
      }
      agregar(path, subidos.get(path));
    }
  }
  return { final: cambiarTextos(contenido, rutas), rutas, archivos };
}

function fotoPerdida(contenido, ref, nombres) {
  const k = Object.keys(contenido).find((x) => JSON.stringify(contenido[x]).includes(ref));
  return new ErrorPublicar('foto', `Falta el archivo de una foto en “${nombres[k] || k}”: este navegador ya no lo tiene. Vuelve a subirla o quítala, y publica otra vez.`);
}

// La publicación más reciente de la que parte el borrador. Hay que buscarla si no se sabe si el último intento llegó,
// o si el borrador es de antes y solo guardó la huella.
async function buscarBase(clave, bases) {
  const lista = await pedir(clave, `/commits?sha=${REPO.rama}&path=src/contenido.json&per_page=40`);
  for (const { sha } of lista) {
    const datos = JSON.parse(await pedir(clave, `/contents/src/contenido.json?ref=${sha}`, { crudo: true }));
    const base = bases.find((b) => b.huella === huella(datos));
    if (base) return base.datos || datos;
  }
  return bases[0].datos;
}

// Si alguien publica justo en medio, se vuelve a empezar con lo suyo incluido.
export async function publicar(opciones) {
  for (let intento = 1; ; intento++) {
    try { return await intentar(opciones); } catch (e) { if (e.tipo !== 'choque' || intento === 3) throw e; }
  }
}

// bases: publicaciones de las que parte el contenido. huella dice cuál es y datos, qué tenía de ella el borrador. Si el sitio ya tiene otra, se junta lo de ambos.
// Si los dos cambiaron lo mismo se detiene con un error 'conflicto' y sus choques; elecciones los resuelve (ver juntar.js).
// Devuelve final, lo que quedó en el sitio, y junto, lo mismo con las fotos como están en este navegador;
// datos es lo que se mandó, sin lo ajeno.
async function intentar({ clave, contenido, bases, elecciones, forzar, nombres = {}, avisar = () => {}, alIntentar = () => {} }) {
  avisar('Conectando con GitHub…');
  const padre = (await pedir(clave, `/git/ref/heads/${REPO.rama}`)).object.sha;
  // El código sale del repositorio y no de esta pestaña, que puede tener una versión vieja.
  const actual = leerSitio(await pedir(clave, `/contents/index.html?ref=${padre}`, { crudo: true }));
  const reciente = actual.contenido, nombrar = (k) => nombres[k] || k;
  const distintas = (a, b) => Object.keys({ ...a, ...b }).filter((k) => !iguales(a[k], b[k])).map(nombrar);
  let junto = contenido, ajenas = [];
  const misma = bases.find((b) => b.huella === huella(reciente));
  // Aunque sea la misma, al borrador le puede faltar lo ajeno que se juntó al enviarla.
  if (!forzar && !(misma && (!misma.datos || iguales(misma.datos, reciente)))) {
    const base = misma?.datos || (bases.length === 1 && bases[0].datos) || await buscarBase(clave, bases);
    if (!base) throw new ErrorPublicar('conflicto', 'El sitio publicado cambió desde que empezaste a editar.', { reciente, choques: [] });
    const r = juntar(base, contenido, reciente, elecciones);
    if (r.choques.length) throw new ErrorPublicar('conflicto', '', { reciente, choques: r.choques });
    junto = r.contenido; ajenas = distintas(base, reciente);
  }
  const { final, rutas, archivos } = await subirFotos({ clave, contenido: junto, padre, nombres, avisar });
  const datos = cambiarTextos(contenido, rutas), listo = { final, junto, datos, ajenas, elegido: !!elecciones };
  if (huella(final) === huella(reciente)) return listo;

  avisar('Guardando cambios…');
  const { tree } = await pedir(clave, `/git/commits/${padre}`);
  const arbol = await pedir(clave, '/git/trees', { cuerpo: { base_tree: tree.sha, tree: [
    ...archivos,
    { path: 'src/contenido.json', mode: '100644', type: 'blob', content: JSON.stringify(final, null, 2) + '\n' },
    { path: 'index.html', mode: '100644', type: 'blob', content: armarSitio(final, actual) },
  ] } });
  const commit = await pedir(clave, '/git/commits', { cuerpo: { message: `Actualizar desde el panel: ${distintas(final, reciente).join(', ')}`, tree: arbol.sha, parents: [padre] } });
  alIntentar({ huella: huella(final), datos });
  await pedir(clave, `/git/refs/heads/${REPO.rama}`, { metodo: 'PATCH', cuerpo: { sha: commit.sha, force: false } });
  return listo;
}

// Lo que ven los visitantes en este momento, sin pasar por la memoria del navegador.
export async function leerEnLinea() {
  const r = await fetch(`${location.pathname}?v=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('sin respuesta');
  return leerSitio(await r.text()).contenido;
}

// Espera a que GitHub Pages muestre la versión nueva. Devuelve false si tarda más de lo normal.
export async function esperarEnLinea(meta) {
  for (let i = 0; i < 45; i++) {
    await new Promise((ok) => setTimeout(ok, 8000));
    try {
      if (huella(await leerEnLinea()) === meta) {
        // El navegador guarda la página unos minutos; así "Ver el sitio" ya abre la nueva.
        await fetch(location.pathname, { cache: 'reload' });
        return true;
      }
    } catch { /* se vuelve a intentar */ }
  }
  return false;
}

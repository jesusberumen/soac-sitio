// Publica desde el panel: guarda el contenido en el repositorio de GitHub con un solo commit
// y GitHub Pages actualiza el sitio. La clave (token) la escribe cada editor en su navegador;
// NUNCA debe escribirse en este código ni en el contenido, porque el repositorio es público.
import { documentoHTML } from './plantilla.js';
import { pedirAGoogle } from './google.jsx';

export const REPO = { dueno: 'jesusberumen', nombre: 'soac-sitio', rama: 'main' };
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
  return { css: parte('soac-css'), js: parte('soac-app'), contenido: JSON.parse(parte('soac-contenido')) };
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
  if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after')))) throw new ErrorPublicar('limite', 'GitHub pide esperar un momento. Intenta de nuevo en unos minutos.');
  if (r.status === 403 || r.status === 404) throw new ErrorPublicar('clave', 'La clave no tiene permiso para publicar. Debe incluir el repositorio soac-sitio con permiso Contents: Read and write.');
  if (r.status === 409 || r.status === 422) throw new ErrorPublicar('choque', 'El sitio cambió mientras se publicaba. Pulsa Publicar otra vez.');
  if (!r.ok) throw new ErrorPublicar('github', `GitHub no respondió bien (error ${r.status}). Intenta de nuevo en unos minutos.`);
  return crudo ? r.text() : r.json();
}

const EXTENSION = { jpeg: 'jpg', png: 'png', webp: 'webp', gif: 'gif', 'svg+xml': 'svg' };
const FOTO = /^data:image\/(jpeg|png|webp|gif|svg\+xml);base64,(.+)$/s;

// Sube cada foto nueva como archivo y devuelve el contenido con su ruta (fotos/….jpg).
async function subirFotos(clave, contenido, avisar) {
  const nuevas = new Set();
  JSON.stringify(contenido, (_, v) => { if (typeof v === 'string' && FOTO.test(v)) nuevas.add(v); return v; });
  const rutas = new Map(), archivos = new Map();
  let n = 0;
  for (const dato of nuevas) {
    avisar(`Subiendo foto ${++n} de ${nuevas.size}…`);
    const [, tipo, base64] = dato.match(FOTO);
    const { sha } = await pedir(clave, '/git/blobs', { cuerpo: { content: base64, encoding: 'base64' } });
    const path = `fotos/${sha.slice(0, 16)}.${EXTENSION[tipo]}`;
    rutas.set(dato, path);
    archivos.set(path, { path, mode: '100644', type: 'blob', sha });
  }
  const final = JSON.parse(JSON.stringify(contenido, (_, v) => rutas.get(v) ?? v));
  return { final, archivos: [...archivos.values()] };
}

// base: huella de la versión sobre la que se editó. Si el sitio ya tiene otra, se detiene
// con un error 'conflicto' en lugar de borrar el trabajo de alguien más.
export async function publicar({ clave, contenido, base, forzar, nombres = {}, avisar = () => {} }) {
  avisar('Conectando con GitHub…');
  const padre = (await pedir(clave, `/git/ref/heads/${REPO.rama}`)).object.sha;
  // El código sale del repositorio y no de esta pestaña, que puede tener una versión vieja.
  const actual = leerSitio(await pedir(clave, `/contents/index.html?ref=${padre}`, { crudo: true }));
  if (!forzar && huella(actual.contenido) !== base) {
    throw new ErrorPublicar('conflicto', 'El sitio publicado cambió desde que empezaste a editar.', { reciente: actual.contenido });
  }
  const { final, archivos } = await subirFotos(clave, contenido, avisar);
  if (huella(final) === huella(actual.contenido)) return final;

  avisar('Guardando cambios…');
  const cambiadas = Object.keys(final).filter((k) => JSON.stringify(final[k]) !== JSON.stringify(actual.contenido[k])).map((k) => nombres[k] || k);
  const { tree } = await pedir(clave, `/git/commits/${padre}`);
  const arbol = await pedir(clave, '/git/trees', { cuerpo: { base_tree: tree.sha, tree: [
    ...archivos,
    { path: 'src/contenido.json', mode: '100644', type: 'blob', content: JSON.stringify(final, null, 2) + '\n' },
    { path: 'index.html', mode: '100644', type: 'blob', content: armarSitio(final, actual) },
  ] } });
  const commit = await pedir(clave, '/git/commits', { cuerpo: { message: `Actualizar desde el panel: ${cambiadas.join(', ')}`, tree: arbol.sha, parents: [padre] } });
  await pedir(clave, `/git/refs/heads/${REPO.rama}`, { metodo: 'PATCH', cuerpo: { sha: commit.sha, force: false } });
  return final;
}

// Con cuenta de Google: el permiso se revisa y la clave de GitHub se usa en google/Codigo.gs, no aquí.
export async function publicarConGoogle({ conexion, sesion, contenido, base, forzar, avisar = () => {} }) {
  avisar('Publicando… con fotos puede tardar un minuto.');
  return (await pedirAGoogle(conexion, 'publicar', { sesion, contenido, base, forzar })).contenido;
}

// Espera a que GitHub Pages muestre la versión nueva. Devuelve false si tarda más de lo normal.
export async function esperarEnLinea(meta, { cada = 8000, intentos = 45 } = {}) {
  for (let i = 0; i < intentos; i++) {
    await new Promise((ok) => setTimeout(ok, cada));
    try {
      const r = await fetch(`${location.pathname}?v=${Date.now()}`, { cache: 'no-store' });
      if (r.ok && huella(leerSitio(await r.text()).contenido) === meta) return true;
    } catch { /* se vuelve a intentar */ }
  }
  return false;
}

// Fotos que todavía no se publican. En el contenido van como «local:<id>» y sus archivos
// viven en IndexedDB, porque el borrador de localStorage solo admite unos 5 MB.
const LADO_MAXIMO = 3840;
const LADO_SVG = 1600;
export const ANCHOS = [640, 1280, 1920];
const EXTENSION = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const LOCAL = /^local:[0-9a-f]{16}$/;
export const esLocal = (v) => typeof v === 'string' && LOCAL.test(v);

export class ErrorFoto extends Error {}

// ---------- recorrer el contenido ----------

export function buscarTextos(contenido, cumple) {
  const hallados = new Set();
  JSON.stringify(contenido, (_, v) => { if (typeof v === 'string' && cumple(v)) hallados.add(v); return v; });
  return [...hallados];
}
export const cambiarTextos = (contenido, mapa) => JSON.parse(JSON.stringify(contenido, (_, v) => mapa.get(v) ?? v));

// ---------- IndexedDB ----------

const memoria = new Map(); // id -> registro, más las URLs de objeto ya creadas
let disponible = typeof indexedDB !== 'undefined';
// false: alguna foto solo está en memoria y se pierde al cerrar la página.
export const almacenDisponible = () => disponible;

let base;
function abrirBase() {
  base ??= new Promise((ok, mal) => {
    const p = indexedDB.open('soac-fotos', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('fotos', { keyPath: 'id' });
    p.onsuccess = () => { p.result.onclose = () => { base = null; }; ok(p.result); };
    p.onerror = () => mal(p.error);
  }).catch((e) => { base = null; disponible = false; throw e; });
  return base;
}

async function operar(modo, accion) {
  const db = await abrirBase();
  return new Promise((ok, mal) => {
    const t = db.transaction('fotos', modo);
    const p = accion(t.objectStore('fotos'));
    t.oncomplete = () => ok(p.result);
    t.onabort = () => mal(t.error);
  });
}

async function guardar(registro) {
  if (!memoria.has(registro.id)) memoria.set(registro.id, { ...registro, urls: {} });
  try { await operar('readwrite', (s) => s.put(registro)); } catch { disponible = false; }
}

// El registro completo, con sus archivos, o null si se perdió.
export async function leerFoto(ref) {
  const id = ref.slice(6);
  if (!memoria.has(id)) {
    try {
      const r = await operar('readonly', (s) => s.get(id));
      if (r) memoria.set(id, { ...r, urls: {} });
    } catch { /* se trata como perdida */ }
  }
  return memoria.get(id) ?? null;
}

export async function cargarFotos(contenido) {
  await Promise.all(buscarTextos(contenido, esLocal).map(leerFoto));
}

// Las recientes se respetan: pueden ser de otra pestaña o volver al deshacer un cambio.
export async function limpiarFotos(contenido) {
  const usadas = new Set(buscarTextos(contenido, esLocal).map((ref) => ref.slice(6)));
  const limite = Date.now() - 24 * 3600000;
  try {
    await operar('readwrite', (s) => {
      const p = s.openCursor();
      p.onsuccess = () => {
        const c = p.result;
        if (!c) return;
        if (!usadas.has(c.key) && c.value.creada < limite) c.delete();
        c.continue();
      };
      return p;
    });
  } catch { /* se limpia la próxima vez */ }
}

// ---------- mostrar ----------

const anchosDe = (foto) => Object.keys(foto.versiones).map(Number).sort((a, b) => a - b);

export function datosLocal(ref) {
  const foto = esLocal(ref) && memoria.get(ref.slice(6));
  return foto ? { ancho: foto.ancho, alto: foto.alto, versiones: anchosDe(foto) } : null;
}

export function urlLocal(ref, ancho = Infinity) {
  const foto = esLocal(ref) && memoria.get(ref.slice(6));
  if (!foto) return '';
  const a = anchosDe(foto).find((x) => x >= ancho) ?? foto.ancho;
  return foto.urls[a] ??= URL.createObjectURL(foto.versiones[a]);
}

// ---------- preparar ----------

const DEMASIADO = 'La foto es demasiado grande para este equipo. Guarda una copia más chica (unos 4000 px de ancho) y súbela.';

// Se fija el tamaño del SVG porque sin él unos navegadores lo dibujan diminuto y otros nada.
async function ajustarSVG(archivo) {
  const svg = new DOMParser().parseFromString(await archivo.text(), 'image/svg+xml').documentElement;
  const caja = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const ancho = caja[2] || parseFloat(svg.getAttribute('width')) || 300, alto = caja[3] || parseFloat(svg.getAttribute('height')) || 150;
  const escala = LADO_SVG / Math.max(ancho, alto);
  if (!caja[2]) svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  svg.setAttribute('width', Math.round(ancho * escala)); svg.setAttribute('height', Math.round(alto * escala));
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
}

// Se abre con <img> y no con createImageBitmap: respeta la orientación EXIF en todos los navegadores.
async function abrirImagen(archivo) {
  const nombre = archivo.name || '';
  const fuente = archivo.type === 'image/svg+xml' || /\.svg$/i.test(nombre) ? await ajustarSVG(archivo) : archivo;
  const img = new Image();
  img.src = URL.createObjectURL(fuente);
  try {
    await img.decode();
    return img;
  } catch {
    const marca = await archivo.slice(4, 12).text().catch(() => '');
    if (/\.hei[cf]$/i.test(nombre) || /^image\/hei[cf]/.test(archivo.type) || /^ftyp(hei|hev|mif1|msf1)/.test(marca)) {
      throw new ErrorFoto('Este navegador no abre fotos HEIC de iPhone. Ábrela en tu teléfono o computadora y expórtala como JPG, o pide que te la manden en JPG. Para que el iPhone las tome así: Ajustes > Cámara > Formatos > “Más compatible”.');
    }
    if (img.naturalWidth) throw new ErrorFoto('No se pudo abrir la foto completa: está dañada o es demasiado grande para este equipo. Prueba con otra copia o guárdala más chica.');
    if (archivo.type.startsWith('image/')) throw new ErrorFoto('No se pudo abrir la foto: el archivo está dañado o en un formato que el navegador no conoce. Prueba con una copia en JPG o PNG.');
    throw new ErrorFoto('Ese archivo no es una imagen. Elige una foto en JPG, PNG o WebP.');
  } finally { URL.revokeObjectURL(img.src); }
}

function dibujar(fuente, ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const x = c.getContext('2d');
  if (!x) throw new ErrorFoto(DEMASIADO);
  x.imageSmoothingQuality = 'high';
  x.drawImage(fuente, 0, 0, ancho, alto);
  return c;
}

const codificar = (lienzo, tipo) => new Promise((ok, mal) => {
  lienzo.toBlob((b) => (b ? ok(b) : mal(new ErrorFoto(DEMASIADO))), tipo, tipo === 'image/jpeg' ? 0.88 : 0.86);
});

function esOpaca(lienzo) {
  const { data } = lienzo.getContext('2d').getImageData(0, 0, lienzo.width, lienzo.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return false;
  return true;
}

// Nombre según los bytes del máster: la misma foto no se duplica, ni al volver de un respaldo.
async function identificar(blob) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const x of new Uint8Array(await blob.arrayBuffer())) {
    a = Math.imul(a ^ x, 2654435761); b = Math.imul(b ^ x, 1597334677);
  }
  return [a, b].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

// conservar: el archivo ya es un máster nuestro (viene de un respaldo) y no debe perder calidad otra vez.
async function procesar(archivo, conservar) {
  const img = await abrirImagen(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala)), alto = Math.max(1, Math.round(img.naturalHeight * escala));
  let lienzo = dibujar(img, ancho, alto);

  let master = await codificar(lienzo, 'image/webp');
  // Safari entrega PNG cuando no sabe hacer WebP.
  if (master.type !== 'image/webp') master = await codificar(lienzo, esOpaca(lienzo) ? 'image/jpeg' : 'image/png');
  // Las versiones comparten extensión con el máster, así que solo se conserva si es el mismo formato.
  if (conservar && escala === 1 && archivo.type === master.type) master = archivo;

  const versiones = { [ancho]: master };
  // Cada versión sale de la anterior: reducir por pasos evita bordes dentados.
  for (const a of ANCHOS.filter((x) => x < ancho).reverse()) {
    const menor = dibujar(lienzo, a, Math.max(1, Math.round(alto * a / ancho)));
    lienzo.width = 0; // el iPhone tiene poca memoria para lienzos y tarda en soltarla
    lienzo = menor;
    versiones[a] = await codificar(lienzo, master.type);
  }
  lienzo.width = 0;
  const id = await identificar(master);
  await guardar({ id, ancho, alto, ext: EXTENSION[master.type], versiones, creada: Date.now() });
  return `local:${id}`;
}

// De una en una, aunque se suelten muchas: varias fotos de 24 MP abiertas a la vez tiran la pestaña en un teléfono.
let cola = Promise.resolve();
export function prepararFoto(archivo, conservar = false) {
  const turno = cola.then(() => procesar(archivo, conservar));
  cola = turno.catch(() => {});
  return turno;
}

// ---------- respaldos ----------

export const aDataURL = (blob) => new Promise((ok, mal) => {
  const l = new FileReader();
  l.onload = () => ok(l.result); l.onerror = () => mal(l.error);
  l.readAsDataURL(blob);
});

export async function incrustarFotos(contenido) {
  const datos = new Map();
  for (const ref of buscarTextos(contenido, esLocal)) {
    const foto = await leerFoto(ref);
    if (foto) datos.set(ref, await aDataURL(foto.versiones[foto.ancho]));
  }
  return cambiarTextos(contenido, datos);
}

export async function extraerFotos(contenido) {
  const refs = new Map();
  for (const dato of buscarTextos(contenido, (v) => v.length > 200 * 1024 && v.startsWith('data:image/'))) {
    try { refs.set(dato, await prepararFoto(await (await fetch(dato)).blob(), true)); } catch { /* se queda como venía */ }
  }
  return cambiarTextos(contenido, refs);
}

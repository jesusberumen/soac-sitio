// Junta dos ediciones hechas a la vez: compara cada una con la versión de la que partieron (base) y conserva
// lo que cambió cada quien. Solo cuando las dos cambiaron lo mismo de forma distinta hay que preguntar.
import { heredar } from './marcas.js';

const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Un campo que falta, uno en blanco y una lista sin nada son lo mismo.
const vacio = (x) => x === undefined || x === null || x === '' || (Array.isArray(x) && !x.length);
export function iguales(a, b) {
  if (a === b || (vacio(a) && vacio(b))) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => iguales(x, b[i]));
  return esObjeto(a) && esObjeto(b) && [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => iguales(a[k], b[k]));
}

// Datos que solo tienen sentido juntos: el encuadre y el crédito son de su foto, y el último día es de su fecha.
const UNIDOS = [['imagen', 'foto', 'logo', 'encuadre', 'credito', 'creditoFoto'], ['fecha', 'fechaFin']];

// ---------- reconocer los elementos de una lista ----------

const ES_FOTO = /^(local:|fotos\/|https?:|data:)/;
const palabras = (t) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
// De 0 a 1: cuánto se parecen dos valores.
function parecido(a, b) {
  if (iguales(a, b)) return 1;
  if (ES_FOTO.test(a) || ES_FOTO.test(b)) return 0; // otra foto, aunque sus nombres se parezcan
  if (typeof a === 'string' && typeof b === 'string') {
    const x = palabras(a), y = palabras(b), comunes = [...x].filter((p) => y.has(p)).length;
    return comunes / (Math.max(x.size, y.size) || 1);
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.filter((x) => b.some((y) => iguales(x, y))).length / Math.max(a.length, b.length, 1);
  return 0;
}
// Lo que identifica a un elemento pesa más que un dato que muchos comparten, como el tipo o el álbum.
const PESO = { titulo: 4, nombre: 4, red: 4, url: 4, imagen: 4, foto: 3, logo: 3, cargo: 2, texto: 2, descripcion: 2, resumen: 2, fotos: 2, pie: 2, encuadre: 0 };
function semejanza(a, b) {
  if (!esObjeto(a) || !esObjeto(b)) return iguales(a, b) ? 1 : 0;
  if (a.id || b.id) return a.id === b.id ? 1 : 0;
  let suma = 0, total = 0;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (vacio(a[k]) && vacio(b[k])) continue;
    const p = (PESO[k] ?? 1) / (vacio(a[k]) || vacio(b[k]) ? 2 : 1); // llenar un hueco cambia menos que sustituir
    total += p; suma += p * parecido(a[k], b[k]);
  }
  return total ? suma / total : 1;
}

// Para cada elemento de la base, su lugar en la otra lista, o -1 si lo quitaron.
function emparejar(base, otra) {
  const pares = base.map(() => -1), usados = new Set();
  const unir = (i, j) => { pares[i] = j; usados.add(j); };
  const libre = (i, j) => pares[i] < 0 && !usados.has(j);
  base.forEach((x, i) => { if (i < otra.length && iguales(x, otra[i])) unir(i, i); });
  base.forEach((x, i) => { if (pares[i] < 0) { const j = otra.findIndex((y, n) => libre(i, n) && iguales(x, y)); if (j >= 0) unir(i, j); } });
  const candidatos = [];
  base.forEach((x, i) => otra.forEach((y, j) => { if (libre(i, j)) candidatos.push({ i, j, s: semejanza(x, y) }); }));
  candidatos.sort((a, b) => b.s - a.s || Math.abs(a.i - a.j) - Math.abs(b.i - b.j));
  for (const { i, j, s } of candidatos) if (s >= 0.3 && libre(i, j)) unir(i, j);
  return pares;
}

// ---------- juntar ----------

// elecciones: { [clave del choque]: 'mio' | 'suyo' }. Devuelve { contenido, choques }; mientras no se elige, queda lo mío.
// Cada choque es { clave, ruta, tipo, mio, suyo, elemento }, con tipo 'valor', 'quitado' u 'orden'
// (en este, mio y suyo son lugares de la lista original, que va en elemento).
export function juntar(base, mio, suyo, elecciones = {}) {
  const choques = [];
  const elegir = (tipo, ruta, m, s, elemento) => {
    const clave = JSON.stringify([tipo, ruta, m ?? null, s ?? null]);
    if (!elecciones[clave]) choques.push({ clave, ruta, tipo, mio: m, suyo: s, elemento });
    return elecciones[clave] === 'suyo' ? s : m;
  };

  const valor = (b, m, s, ruta, elemento) => {
    if (iguales(s, b) || iguales(m, s)) return m;
    if (iguales(m, b)) return s;
    if (esObjeto(m) && esObjeto(s) && ruta.at(-1) !== 'encuadre') return objeto(esObjeto(b) ? b : {}, m, s, ruta, elemento);
    if ([b, m, s].every((x) => Array.isArray(x) || vacio(x))) return lista(b || [], m || [], s || [], ruta);
    return elegir('valor', ruta, m, s, elemento);
  };

  const objeto = (b, m, s, ruta, elemento) => {
    const r = heredar({ ...m }, m);
    const claves = new Set([...Object.keys(m), ...Object.keys(s)]);
    const usar = (k, v) => { if (v === undefined) delete r[k]; else r[k] = v; };
    for (const grupo of UNIDOS) {
      const de = (x) => Object.fromEntries(grupo.filter((k) => !vacio(x[k])).map((k) => [k, x[k]]));
      if (grupo.filter((k) => claves.has(k) || !vacio(b[k])).length < 2) continue;
      const gb = de(b), gm = de(m), gs = de(s);
      const v = iguales(gs, gb) || iguales(gm, gs) ? m : iguales(gm, gb) ? s : elegir('valor', [...ruta, grupo.find((k) => claves.has(k))], gm, gs, elemento) === gs ? s : m;
      for (const k of grupo) { if (claves.has(k)) usar(k, v[k]); claves.delete(k); }
    }
    for (const k of claves) usar(k, valor(b[k], m[k], s[k], [...ruta, k], elemento));
    return r;
  };

  const lista = (b, m, s, ruta) => {
    const enM = emparejar(b, m), enS = emparejar(b, s);
    const deM = new Map(enM.map((j, i) => [j, i])), deS = new Map(enS.map((j, i) => [j, i]));
    const queda = new Map(); // lugar en la base -> elemento junto
    b.forEach((x, i) => {
      const a = m[enM[i]], c = s[enS[i]], lugar = [...ruta, i];
      if (enM[i] >= 0 && enS[i] >= 0) queda.set(i, valor(x, a, c, lugar, x));
      else if (enM[i] >= 0 || enS[i] >= 0) {
        // Lo quitó una persona. Si la otra no lo tocó, se quita; si lo cambió, hay que preguntar.
        const y = a ?? c, r = iguales(y, x) ? undefined : elegir('quitado', lugar, a, c, x);
        if (r !== undefined) queda.set(i, r);
      }
    });
    // Orden: el de quien lo cambió.
    const comunes = b.map((_, i) => i).filter((i) => enM[i] >= 0 && enS[i] >= 0);
    const segun = (en) => [...comunes].sort((i, j) => en[i] - en[j]);
    const oM = segun(enM), oS = segun(enS);
    let mia = true;
    if (iguales(oM, comunes)) mia = iguales(oS, comunes);
    else if (!iguales(oS, comunes) && !iguales(oM, oS)) mia = elegir('orden', ruta, oM, oS, b) === oM;
    const [guia, deG, otra, deO] = mia ? [m, deM, s, deS] : [s, deS, m, deM];
    const orden = guia.map((x, j) => (deG.has(j) ? { i: deG.get(j) } : { x }));
    // Lo que solo está en la otra lista entra después del mismo vecino que tenía ahí.
    const nuevos = orden.filter((o) => o.x).map((o) => o.x);
    let antes = -1;
    otra.forEach((x, j) => {
      const i = deO.get(j), ya = i !== undefined ? orden.findIndex((o) => o.i === i) : -1;
      if (ya >= 0) { antes = ya; return; }
      if (i === undefined) {
        const n = nuevos.findIndex((y) => iguales(x, y));
        if (n >= 0) { antes = orden.findIndex((o) => o.x === nuevos[n]); nuevos.splice(n, 1); return; } // los dos agregaron lo mismo
      }
      orden.splice(++antes, 0, i === undefined ? { x } : { i });
    });
    return orden.filter((o) => o.x !== undefined || queda.has(o.i)).map((o) => (o.x !== undefined ? o.x : queda.get(o.i)));
  };

  // Una foto que se publicó desde aquí se llama «local:<id>» en mi borrador y «fotos/<id>-…» en lo publicado.
  const rutas = new Map();
  for (const [, ruta, id] of JSON.stringify([base, suyo]).matchAll(/"(fotos\/([0-9a-f]{16})-[^"]+)"/g)) rutas.set(`local:${id}`, ruta);
  const usadas = new Map(); // las que se cambian para comparar, y se regresan al final porque aún pueden no verse en línea
  const publicadas = (x) => cambiar(x, (t) => { const r = rutas.get(t); if (r) usadas.set(r, t); return r ?? t; });
  const contenido = objeto(base, publicadas(mio), suyo, []);
  return { contenido: usadas.size ? cambiar(contenido, (t) => usadas.get(t) ?? t) : contenido, choques };
}

// Copia con otros textos; lo que no cambia sigue siendo el mismo objeto, con su marca.
function cambiar(x, hacer) {
  if (typeof x === 'string') return hacer(x);
  if (!x || typeof x !== 'object') return x;
  const r = Array.isArray(x) ? [] : {};
  let otro = false;
  for (const k of Object.keys(x)) { r[k] = cambiar(x[k], hacer); if (r[k] !== x[k]) otro = true; }
  return otro ? heredar(r, x) : x;
}

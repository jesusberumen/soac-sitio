// El borrador: lo que se está editando, su historial para deshacer y su copia en este navegador.
import { useEffect, useRef, useState } from 'react';
import { huella, leerEnLinea } from '../publicar.js';
import { juntar } from './juntar.js';

// El contenido publicado viaja dentro del mismo index.html.
const PUBLICADO = JSON.parse(document.getElementById('soac-datos').textContent);
// Cambia este nombre cuando cambie la estructura del contenido, para no mezclar borradores viejos.
const CLAVE_BORRADOR = 'soac-borrador-3';
// Versión publicada sobre la que se hizo el borrador; evita encimar cambios de otra persona.
const CLAVE_BASE = 'soac-base';
// { huella, datos }: el contenido del que salió el borrador, para saber qué cambió cada quien. Vale si su huella es la de CLAVE_BASE.
const CLAVE_BASE_DATOS = 'soac-base-datos';
// Igual, de la última publicación que se intentó y de la que no se supo si llegó.
const CLAVE_INTENTO = 'soac-intento';
// { huella, hora }: lo último que se publicó desde aquí y todavía no se ve en línea, si no se ha editado después.
const CLAVE_EN_CAMINO = 'soac-en-camino';

const TODO = [CLAVE_BORRADOR, CLAVE_BASE, CLAVE_BASE_DATOS, CLAVE_EN_CAMINO, CLAVE_INTENTO];
const borrar = (...claves) => claves.forEach((k) => localStorage.removeItem(k));
const leerEnCamino = () => { try { return JSON.parse(localStorage.getItem(CLAVE_EN_CAMINO)); } catch { return null; } };

const esObjeto = (x) => x && typeof x === 'object' && !Array.isArray(x);
// Rellena con lo publicado lo que le falte a un borrador o respaldo de una versión anterior.
export function completar(datos, base = PUBLICADO) {
  const r = { ...datos };
  for (const k in base) {
    if (k === 'encuadre') continue; // si falta es porque se cambió la foto, no porque el borrador sea viejo
    if (typeof r[k] !== typeof base[k] || Array.isArray(r[k]) !== Array.isArray(base[k])) r[k] = base[k];
    else if (esObjeto(base[k])) r[k] = completar(esObjeto(r[k]) ? r[k] : {}, base[k]);
    else if (Array.isArray(base[k]) && esObjeto(base[k][0])) r[k] = r[k].filter(esObjeto);
  }
  return r;
}
function leerBorrador() {
  try { const b = localStorage.getItem(CLAVE_BORRADOR); return b ? completar(JSON.parse(b)) : null; } catch { return null; }
}

// { huella, datos }: datos es null en los borradores de antes, que solo guardaban la huella.
function leerBase() {
  const h = localStorage.getItem(CLAVE_BASE);
  if (!h || !localStorage.getItem(CLAVE_BORRADOR)) return null;
  if (h === huella(PUBLICADO)) return { huella: h, datos: PUBLICADO };
  try { const b = JSON.parse(localStorage.getItem(CLAVE_BASE_DATOS)); if (b?.huella === h) return b; } catch { /* se busca en GitHub al publicar */ }
  return { huella: h, datos: null };
}
const leerIntento = () => { try { return JSON.parse(localStorage.getItem(CLAVE_INTENTO)); } catch { return null; } };
const guardarBase = (b) => {
  if (b.datos) localStorage.setItem(CLAVE_BASE_DATOS, JSON.stringify(b));
  localStorage.setItem(CLAVE_BASE, b.huella);
};

// Al abrir: si lo publicado desde aquí ya está en línea (o ya pasó tiempo de sobra), el borrador sale sobrando.
export function revisarBorrador() {
  const e = leerEnCamino();
  if (!localStorage.getItem(CLAVE_BORRADOR) || (e && (e.huella === huella(PUBLICADO) || Date.now() - e.hora > 15 * 60000))) borrar(...TODO);
}

export function useBorrador({ conBorrador, alCambiar, sinEspacio }) {
  const [contenido, setContenido] = useState(() => (conBorrador && leerBorrador()) || PUBLICADO);
  // Con qué se compara para saber si hay cambios sin publicar.
  const [referencia, setReferencia] = useState(() => (leerEnCamino() && leerBorrador()) || PUBLICADO);
  const vigente = useRef(contenido), refe = useRef(referencia), espera = useRef(0);
  const historial = useRef({ pasado: [], futuro: [], clave: null, hora: 0 });
  const h = historial.current;
  // La versión sobre la que edita esta pestaña. No basta con leerla del navegador: otra pestaña pudo cambiarla.
  const base = useRef(null), intento = useRef(null);
  if (!base.current && conBorrador && leerBase()) intento.current = leerIntento();
  base.current ??= (conBorrador && leerBase()) || { huella: huella(PUBLICADO), datos: PUBLICADO };

  const guardar = () => {
    if (!espera.current) return;
    clearTimeout(espera.current); espera.current = 0;
    const texto = JSON.stringify(vigente.current);
    try {
      if (refe.current === PUBLICADO && texto === JSON.stringify(PUBLICADO)) return borrar(...TODO);
      guardarBase(base.current);
      borrar(CLAVE_EN_CAMINO);
      localStorage.setItem(CLAVE_BORRADOR, texto);
    } catch { sinEspacio(); }
  };
  const mostrar = (c) => { vigente.current = c; setContenido(c); };
  const editado = (c) => {
    mostrar(c); alCambiar();
    clearTimeout(espera.current); espera.current = setTimeout(guardar, 300);
  };
  const fijarReferencia = (c) => { refe.current = c; setReferencia(c); };

  useEffect(() => { addEventListener('pagehide', guardar); return () => removeEventListener('pagehide', guardar); });

  return {
    contenido, referencia, vigente, guardar, mostrar,
    // Al entrar: sigue con lo que se dejó pendiente en este navegador.
    retomar() {
      const b = leerBorrador();
      if (b) { base.current = leerBase() || base.current; intento.current = leerIntento(); mostrar(b); }
    },
    // Versiones de las que parte el borrador: { huella, datos }. Cuenta la del último intento, por si GitHub la guardó
    // pero se cortó la conexión antes de saberlo.
    bases: () => [base.current, intento.current].filter(Boolean),
    alIntentar(b) {
      intento.current = b;
      try { localStorage.setItem(CLAVE_INTENTO, JSON.stringify(b)); } catch { /* queda en memoria */ }
    },
    // clave: los cambios seguidos con la misma clave, como teclear en un texto, se deshacen juntos.
    cambiar(hacer, clave = null) {
      const antes = vigente.current, c = hacer(antes), hora = Date.now();
      if (c === antes) return;
      if (!clave || h.clave !== clave || hora - h.hora > 1500) h.pasado = [...h.pasado.slice(-99), { c: antes, pagina: location.hash }];
      Object.assign(h, { futuro: [], clave, hora });
      editado(c);
    },
    deshacer() {
      if (!h.pasado.length) return;
      const { c, pagina } = h.pasado.pop();
      h.futuro.push({ c: vigente.current, pagina }); h.clave = null;
      location.hash = pagina; // el cambio se ve donde se hizo
      editado(c);
    },
    rehacer() {
      if (!h.futuro.length) return;
      const { c, pagina } = h.futuro.pop();
      h.pasado.push({ c: vigente.current, pagina }); h.clave = null;
      location.hash = pagina;
      editado(c);
    },
    hayCambios: contenido !== referencia && JSON.stringify(contenido) !== JSON.stringify(referencia),
    puedeDeshacer: h.pasado.length > 0, puedeRehacer: h.futuro.length > 0,

    // Ya está en GitHub; falta que se vea en línea. c es lo que se envió y junto es eso más lo que otra persona publicó mientras tanto:
    // se pone también en lo que se siguió editando y en el historial, para que deshacer no borre lo ajeno.
    // Devuelve lo que quedó a la vista si no hay nada más que publicar.
    enviado(c, { junto, final, datos: enviado, elegido }) {
      const meta = huella(final), alDia = vigente.current === c;
      let datos = final;
      if (junto !== c) {
        const r = juntar(c, vigente.current, junto);
        if (!alDia && r.choques.length) datos = enviado; // se preguntará al publicar lo que falta
        else {
          const pasos = [...h.pasado, ...h.futuro].map((paso) => [paso, juntar(c, paso.c, junto)]);
          if (elegido || pasos.some(([, x]) => x.choques.length)) Object.assign(h, { pasado: [], futuro: [] });
          else for (const [paso, x] of pasos) paso.c = x.contenido;
          mostrar(alDia ? junto : r.contenido);
        }
        h.clave = null;
      }
      clearTimeout(espera.current); espera.current = 0;
      fijarReferencia(junto); base.current = { huella: meta, datos }; intento.current = null; borrar(CLAVE_INTENTO);
      try {
        localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(vigente.current));
        guardarBase(base.current);
        if (alDia) localStorage.setItem(CLAVE_EN_CAMINO, JSON.stringify({ huella: meta, hora: Date.now() }));
      } catch { /* sin espacio: al recargar se verá como borrador */ }
      return alDia ? junto : null;
    },
    // Ya se ve en línea: las fotos son archivos del sitio y el borrador sobra.
    enLinea(final) { mostrar(final); fijarReferencia(final); borrar(CLAVE_BORRADOR); },
    // Sin nada pendiente: la página abierta pudo salir de la memoria del navegador y ser vieja.
    async ponerAlDia() {
      if (localStorage.getItem(CLAVE_BORRADOR) || vigente.current !== PUBLICADO) return;
      const enLinea = await leerEnLinea().catch(() => null);
      if (enLinea && vigente.current === PUBLICADO && !localStorage.getItem(CLAVE_BORRADOR) && huella(enLinea) !== huella(PUBLICADO)) this.adoptar(enLinea);
    },
    // Abandona el borrador y sigue desde lo que publicó otra persona.
    adoptar(reciente) {
      clearTimeout(espera.current); espera.current = 0;
      const c = completar(reciente);
      mostrar(c); fijarReferencia(c); Object.assign(h, { pasado: [], futuro: [], clave: null });
      borrar(...TODO); intento.current = null;
      base.current = { huella: huella(reciente), datos: reciente };
    },
  };
}

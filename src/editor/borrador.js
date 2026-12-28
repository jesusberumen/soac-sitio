// El borrador: lo que se está editando, su historial para deshacer y su copia en este navegador.
import { useEffect, useRef, useState } from 'react';
import { huella } from '../publicar.js';

// El contenido publicado viaja dentro del mismo index.html.
const PUBLICADO = JSON.parse(document.getElementById('soac-datos').textContent);
// Cambia este nombre cuando cambie la estructura del contenido, para no mezclar borradores viejos.
const CLAVE_BORRADOR = 'soac-borrador-3';
// Versión publicada sobre la que se hizo el borrador; evita encimar cambios de otra persona.
const CLAVE_BASE = 'soac-base';
// { huella, hora }: lo último que se publicó desde aquí y todavía no se ve en línea, si no se ha editado después.
const CLAVE_EN_CAMINO = 'soac-en-camino';

const borrar = (...claves) => claves.forEach((k) => localStorage.removeItem(k));
const leerEnCamino = () => { try { return JSON.parse(localStorage.getItem(CLAVE_EN_CAMINO)); } catch { return null; } };

const esObjeto = (x) => x && typeof x === 'object' && !Array.isArray(x);
// Rellena con lo publicado lo que le falte a un borrador o respaldo de una versión anterior.
export function completar(datos, base = PUBLICADO) {
  const r = { ...datos };
  for (const k in base) {
    if (typeof r[k] !== typeof base[k] || Array.isArray(r[k]) !== Array.isArray(base[k])) r[k] = base[k];
    else if (esObjeto(base[k])) r[k] = completar(esObjeto(r[k]) ? r[k] : {}, base[k]);
    else if (Array.isArray(base[k]) && esObjeto(base[k][0])) r[k] = r[k].filter(esObjeto);
  }
  return r;
}
function leerBorrador() {
  try { const b = localStorage.getItem(CLAVE_BORRADOR); return b ? completar(JSON.parse(b)) : null; } catch { return null; }
}

// Al abrir: si lo publicado desde aquí ya está en línea (o ya pasó tiempo de sobra), el borrador sale sobrando.
export function revisarBorrador() {
  const e = leerEnCamino();
  if (!localStorage.getItem(CLAVE_BORRADOR) || (e && (e.huella === huella(PUBLICADO) || Date.now() - e.hora > 15 * 60000))) borrar(CLAVE_BORRADOR, CLAVE_BASE, CLAVE_EN_CAMINO);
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
  base.current ??= (conBorrador && localStorage.getItem(CLAVE_BORRADOR) && localStorage.getItem(CLAVE_BASE)) || huella(PUBLICADO);

  const guardar = () => {
    if (!espera.current) return;
    clearTimeout(espera.current); espera.current = 0;
    const texto = JSON.stringify(vigente.current);
    try {
      if (refe.current === PUBLICADO && texto === JSON.stringify(PUBLICADO)) return borrar(CLAVE_BORRADOR, CLAVE_BASE, CLAVE_EN_CAMINO);
      localStorage.setItem(CLAVE_BASE, base.current);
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
      if (b) { base.current = localStorage.getItem(CLAVE_BASE) || base.current; mostrar(b); }
    },
    // Versiones del sitio que se pueden reemplazar sin borrar el trabajo de nadie. Cuenta la del último intento,
    // por si GitHub la guardó pero se cortó la conexión antes de saberlo.
    bases: () => [base.current, intento.current],
    alIntentar(meta) { intento.current = meta; },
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

    // Ya está en GitHub; falta que se vea en línea.
    enviado(c, final) {
      const meta = huella(final);
      fijarReferencia(c); base.current = meta;
      try {
        localStorage.setItem(CLAVE_BASE, meta);
        if (vigente.current === c) localStorage.setItem(CLAVE_EN_CAMINO, JSON.stringify({ huella: meta, hora: Date.now() }));
      } catch { /* sin espacio: al recargar se verá como borrador */ }
      return meta;
    },
    // Ya se ve en línea: las fotos son archivos del sitio y el borrador sobra.
    enLinea(final) { mostrar(final); fijarReferencia(final); borrar(CLAVE_BORRADOR); },
    // Abandona el borrador y sigue desde lo que publicó otra persona.
    adoptar(reciente) {
      clearTimeout(espera.current); espera.current = 0;
      const c = completar(reciente);
      mostrar(c); fijarReferencia(c); Object.assign(h, { pasado: [], futuro: [], clave: null });
      borrar(CLAVE_BORRADOR, CLAVE_EN_CAMINO);
      base.current = huella(reciente);
    },
  };
}

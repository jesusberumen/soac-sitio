// Conexión con la cuenta de Google de la SOAC (google/Codigo.gs): lee los eventos del calendario
// y manda los formularios a la hoja de registros.
import { useState, useEffect } from 'react';

export const esConexion = (u) => /^https:\/\/script\.google\.com\/(a\/(macros\/)?[\w.-]+\/)?(macros\/)?s\/[\w-]+\/exec$/.test((u || '').trim());

// Google Calendar guarda las descripciones con HTML; aquí se vuelven texto simple.
function aTexto(html) {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '$&\n'), 'text/html');
  doc.querySelectorAll('script, style').forEach((x) => x.remove());
  doc.querySelectorAll('a[href]').forEach((a) => { if (!/https?:\/\//.test(a.textContent)) a.textContent += ` ${a.getAttribute('href')}`; });
  return doc.body.textContent.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

// Una línea "Registro: abierto" en la descripción activa el formulario; "Registro: https://…" pone ese enlace.
export function leerEvento(e) {
  const texto = aTexto(e.descripcion || '');
  const linea = /^[ \t]*registro[ \t]*:[ \t]*(.+)$/im.exec(texto);
  const enlace = linea && /https?:\/\/\S+/.exec(linea[1])?.[0];
  const abierto = !!linea && !enlace && /^(abierto|s[ií])\b/i.test(linea[1]);
  const quitar = enlace || abierto;
  return {
    ...e, tipo: '', imagen: '', credito: '', fotos: [], enlace: enlace || '', registro: abierto,
    descripcion: (quitar ? texto.replace(linea[0], '') : texto).replace(/\n{3,}/g, '\n\n').trim(),
  };
}

const igual = (a, b) => a.fecha === b.fecha && a.titulo.trim().toLowerCase() === b.titulo.trim().toLowerCase();

// Junta los eventos del panel con los del calendario. Si uno está en ambos (mismo nombre y fecha),
// los datos salen del calendario y las fotos, del panel.
export function unirEventos(panel, calendario) {
  const usados = new Set();
  const unidos = panel.map((p) => {
    const g = calendario.find((x) => igual(x, p));
    if (!g) return p;
    usados.add(g);
    return { ...g, lugar: g.lugar || p.lugar, descripcion: g.descripcion || p.descripcion, enlace: g.enlace || p.enlace, tipo: p.tipo, imagen: p.imagen, credito: p.credito, fotos: p.fotos };
  });
  return [...unidos, ...calendario.filter((g) => !usados.has(g))];
}

// fase: 'sin' (no hay conexión), 'cargando', 'listo' o 'error'.
export function useCalendario(conexion) {
  const url = (conexion || '').trim();
  const [estado, setEstado] = useState({ fase: esConexion(url) ? 'cargando' : 'sin', eventos: [] });
  useEffect(() => {
    if (!esConexion(url)) { setEstado({ fase: 'sin', eventos: [] }); return; }
    const corte = new AbortController();
    let vigente = true;
    const reloj = setTimeout(() => corte.abort(), 25000);
    setEstado({ fase: 'cargando', eventos: [] });
    fetch(url, { signal: corte.signal }).then((r) => r.json()).then((d) => {
      if (!d.ok) throw Object.assign(new Error(), { publico: d.error });
      const eventos = d.eventos.map(leerEvento);
      if (vigente) setEstado({ fase: 'listo', eventos });
    }).catch((e) => { if (vigente) setEstado({ fase: 'error', eventos: [], error: e.publico }); }).finally(() => clearTimeout(reloj));
    return () => { vigente = false; clearTimeout(reloj); corte.abort(); };
  }, [url]);
  return estado;
}

// Sin encabezados a propósito: así el navegador no hace una consulta previa, que Apps Script no contesta.
export async function enviarAGoogle(conexion, formulario, datos) {
  const r = await fetch(conexion.trim(), { method: 'POST', body: JSON.stringify({ ...datos, formulario }) });
  const d = await r.json();
  if (!d.ok) throw new Error(d.error || 'envío');
}

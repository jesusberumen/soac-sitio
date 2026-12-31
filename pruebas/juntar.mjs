// Juntar dos ediciones hechas a la vez, con el contenido publicado. Uso: node pruebas/juntar.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { juntar, iguales } from '../src/editor/juntar.js';

const base = JSON.parse(readFileSync(new URL('../src/contenido.json', import.meta.url)));
const copia = (hacer) => { const c = structuredClone(base); hacer(c); return c; };
const prueba = (nombre, hacer) => { hacer(); console.log('✓', nombre); };
// Las dos ediciones se conservan sin preguntar: el resultado es el mismo que haciéndolas una tras otra.
const conviven = (nombre, a, b) => prueba(nombre, () => {
  for (const [x, y] of [[a, b], [b, a]]) {
    const r = juntar(base, copia(x), copia(y));
    assert.deepEqual(r.choques, []); assert.ok(iguales(r.contenido, copia((c) => { a(c); b(c); })), 'no quedó lo de ambos');
  }
});
const chocan = (nombre, a, b, tipo, dato) => prueba(nombre, () => {
  const m = copia(a), s = copia(b), { choques } = juntar(base, m, s);
  assert.deepEqual(choques.map((x) => x.tipo), [tipo]);
  for (const quien of ['mio', 'suyo']) {
    const r = juntar(base, m, s, { [choques[0].clave]: quien });
    assert.deepEqual(r.choques, []); assert.deepEqual(dato(r.contenido) ?? null, dato(quien === 'mio' ? m : s) ?? null);
  }
});
const evento = (titulo, fecha) => ({ titulo, fecha, fechaFin: '', hora: '', lugar: '', tipo: 'Conferencia', descripcion: '', enlace: '', imagen: '', credito: '', fotos: [] });
const nueva = (n) => ({ imagen: `local:${String(n).padStart(16, '0')}`, pie: '' });

prueba('sin cambios de nadie, y los mismos cambios en los dos lados', () => {
  const c = copia((x) => { x.eventos.push(evento('Igual', '2027-01-01')); x.inicio.titulo = 'Igual'; });
  assert.ok(iguales(juntar(base, structuredClone(base), base).contenido, base));
  const r = juntar(base, c, structuredClone(c)); assert.deepEqual(r.choques, []); assert.ok(iguales(r.contenido, c));
});
conviven('textos de páginas distintas', (c) => { c.inicio.titulo = 'Otro'; }, (c) => { c.nosotros.mision = 'Otra'; });
conviven('campos distintos del mismo evento', (c) => { c.eventos[0].lugar = 'Aquí'; }, (c) => { c.eventos[0].descripcion = 'Corta'; });
conviven('uno edita FAMEX y otro quita un evento anterior', (c) => { c.eventos.find((e) => /FAMEX/i.test(e.titulo)).lugar = 'Santa Lucía'; }, (c) => { c.eventos = c.eventos.filter((e) => e.titulo !== base.eventos[0].titulo); });
conviven('uno agrega fotos a un evento y otro cambia su título', (c) => { c.eventos[1].fotos.push(nueva(1), nueva(2)); }, (c) => { c.eventos[1].titulo += ' 2026'; });
conviven('uno quita una foto de la galería y otro escribe el pie de otra', (c) => { c.eventos[0].fotos = c.eventos[0].fotos.filter((f) => f.imagen !== base.eventos[0].fotos[3].imagen); }, (c) => { c.eventos[0].fotos.find((f) => f.imagen === base.eventos[0].fotos[7].imagen).pie = 'Nuevo'; });
conviven('uno ordena a los directivos y otro cambia un cargo', (c) => { const p = c.nosotros.directiva.findIndex((x) => x.nombre === base.nosotros.directiva[0].nombre); c.nosotros.directiva.push(...c.nosotros.directiva.splice(p, 1)); }, (c) => { c.nosotros.directiva.find((x) => x.nombre === base.nosotros.directiva[1].nombre).cargo = 'Otro cargo'; });
conviven('uno oculta una sección y otro agrega otra', (c) => { c.secciones.inicio.find((s) => s.id === 'instagram').oculta = true; }, (c) => { c.secciones.inicio.push({ id: 'b1', bloque: true, titulo: 'Nueva', texto: '', foto: '' }); });
prueba('los dos agregan un evento', () => {
  const r = juntar(base, copia((c) => c.eventos.push(evento('Mío', '2027-02-01'))), copia((c) => c.eventos.push(evento('Suyo', '2027-03-01'))));
  assert.deepEqual(r.choques, []); assert.deepEqual(r.contenido.eventos.slice(base.eventos.length).map((e) => e.titulo).sort(), ['Mío', 'Suyo']);
});
chocan('el mismo texto', (c) => { c.inicio.titulo = 'A'; }, (c) => { c.inicio.titulo = 'B'; }, 'valor', (c) => c.inicio.titulo);
chocan('la foto con su encuadre', (c) => { c.inicio.foto = nueva(3).imagen; delete c.inicio.encuadre; }, (c) => { c.inicio.encuadre = { x: 1, y: 1, zoom: 2 }; }, 'valor', (c) => [c.inicio.foto, c.inicio.encuadre]);
chocan('uno lo quita y otro lo edita', (c) => { c.eventos.splice(2, 1); }, (c) => { c.eventos[2].lugar = 'Allá'; }, 'quitado', (c) => c.eventos.find((e) => e.titulo === base.eventos[2].titulo)?.lugar);
chocan('los dos cambian el orden', (c) => { c.ejes.reverse(); }, (c) => { c.ejes.push(c.ejes.shift()); }, 'orden', (c) => c.ejes.map((e) => e.titulo));
prueba('la foto que uno quita y la que otro agrega no se confunden', () => {
  const otra = 'fotos/00000000000000bb-1600x1200.webp', quitar = (c) => { c.eventos[0].fotos.splice(3, 1); };
  const r = juntar(base, copia(quitar), copia((c) => { quitar(c); c.eventos[0].fotos.push({ imagen: otra, pie: '' }); }));
  assert.deepEqual(r.choques, []); assert.equal(r.contenido.eventos[0].fotos.at(-1).imagen, otra);
  const pie = juntar(base, copia((c) => { c.eventos[0].fotos[3].pie = 'Mío'; }), copia((c) => { quitar(c); c.eventos[0].fotos.push({ imagen: otra, pie: '' }); }));
  assert.deepEqual(pie.choques.map((x) => x.tipo), ['quitado']); assert.equal(pie.contenido.eventos[0].fotos.at(-1).pie, '');
});
prueba('una foto publicada desde aquí es la misma aunque el borrador la tenga como local', () => {
  const ruta = 'fotos/00000000000000aa-1000x800.webp', local = 'local:00000000000000aa';
  const b = copia((c) => { c.eventos[0].fotos.push({ imagen: ruta, pie: '' }); });
  const s = structuredClone(b); s.eventos[0].fotos.shift(); s.eventos[0].fotos.at(-1).pie = 'De ella';
  const m = structuredClone(b); m.eventos[0].fotos.at(-1).imagen = local; m.inicio.titulo = 'Mío';
  const r = juntar(b, m, s); assert.deepEqual(r.choques, []); assert.equal(r.contenido.inicio.titulo, 'Mío');
  assert.deepEqual(r.contenido.eventos[0].fotos.at(-1), { imagen: local, pie: 'De ella' }); assert.equal(r.contenido.eventos[0].fotos.length, s.eventos[0].fotos.length);
});

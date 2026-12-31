// node pruebas/fotos.mjs [parte del nombre]: prueba el manejo de fotos en un navegador, con GitHub simulado.
import http from 'node:http';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { documentoHTML } from '../src/plantilla.js';
import { medida, atributosFoto } from '../src/fotos.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const { outputFiles: [{ text: codigo }] } = await build({
  stdin: { contents: "export * from './almacen.js'; export * from './fotos.js'; export * from './publicar.js';", resolveDir: new URL('../src', import.meta.url).pathname },
  bundle: true, write: false, globalName: 'S', format: 'iife',
});

// ---------- ayudas dentro de la página ----------

function ayudas() {
  window.lienzo = (ancho, alto, transparente) => {
    const c = Object.assign(document.createElement('canvas'), { width: ancho, height: alto }), x = c.getContext('2d');
    if (!transparente) { x.fillStyle = '#123'; x.fillRect(0, 0, ancho, alto); }
    for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${i * 37} 80% 50%)`; x.fillRect((i * 97) % ancho, (i * 61) % alto, ancho / 30, alto / 30); }
    if (transparente) x.clearRect(0, 0, ancho / 3, alto / 3);
    return c;
  };
  window.archivo = async (ancho, alto, tipo = 'image/jpeg') =>
    new File([await new Promise((ok) => lienzo(ancho, alto, tipo === 'image/png').toBlob(ok, tipo, 0.9))], 'foto', { type: tipo });
  window.abrir = async (blob) => createImageBitmap(blob);
  window.ver = async (ref) => {
    const f = await S.leerFoto(ref);
    const versiones = {};
    for (const [a, b] of Object.entries(f.versiones)) { const i = await abrir(b); versiones[a] = `${i.width}x${i.height} ${b.type}`; }
    return { ancho: f.ancho, alto: f.alto, ext: f.ext, versiones };
  };
  window.falla = (p) => p.then(() => null, (e) => ({ clase: e instanceof S.ErrorFoto || e instanceof S.ErrorPublicar, tipo: e.tipo, mensaje: e.message }));
  window.enBase = () => new Promise((ok) => {
    indexedDB.open('soac-fotos', 1).onsuccess = (e) => {
      e.target.result.transaction('fotos').objectStore('fotos').getAllKeys().onsuccess = (r) => ok(r.target.result);
    };
  });
}

// ---------- GitHub simulado ----------

const sitio = { nombre: 'S', nombreLargo: 'Sitio', colores: { marino: '#000' } };
const inicial = { sitio, inicio: { foto: '' }, eventos: [] };
const github = () => ({ html: documentoHTML({ titulo: 'S', descripcion: '', css: '', js: '', contenido: inicial }), archivos: {}, historial: [], blobs: [], arboles: [], commits: 0, fallar: null });

async function simular(pagina, g) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await pagina.route('https://api.github.com/**', (ruta) => {
    const p = ruta.request(), url = p.url(), cuerpo = p.postDataJSON();
    const json = (x, status = 200) => ruta.fulfill({ status, headers: cors, json: x });
    if (p.method() === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });
    if (url.includes('/git/ref/')) return json({ object: { sha: 'padre' } });
    if (url.includes('/contents/index.html')) return ruta.fulfill({ headers: cors, body: g.html });
    if (url.includes('/git/trees/padre?recursive=1')) return json({ tree: Object.keys(g.archivos).map((path) => ({ path })) });
    if (url.endsWith('/git/blobs')) {
      if (g.cortes > 0) { g.cortes--; return ruta.abort('connectionreset'); }
      const f = g.fallar?.(g.blobs.length);
      if (f) return json({ message: f[1] }, f[0]);
      g.blobs.push(cuerpo.content);
      return json({ sha: String(g.blobs.length).padStart(40, 'a') });
    }
    if (url.endsWith('/git/commits/padre')) return json({ tree: { sha: 'arbol' } });
    if (url.endsWith('/git/trees')) {
      g.arboles.push(cuerpo.tree);
      for (const x of cuerpo.tree) { g.archivos[x.path] = x.sha ? g.blobs[Number(x.sha.replace(/^a+/, '')) - 1] : x.content; }
      g.html = g.archivos['index.html'];
      return json({ sha: 'nuevo' });
    }
    if (url.endsWith('/git/commits')) { g.commits++; return json({ sha: 'commit' }); }
    if (url.includes('/commits?')) return json(g.historial.map((_, i) => ({ sha: String(i) })));
    if (url.includes('/contents/src/contenido.json')) return ruta.fulfill({ headers: cors, body: JSON.stringify(g.historial[url.split('ref=')[1]]) });
    if (p.method() === 'PATCH') return json({});
    return json({ message: url }, 500);
  });
}

const publicar = (pagina, contenido, base = inicial, sinDatos = false) => pagina.evaluate(async ([c, b, sinDatos]) => {
  const avisos = [];
  try {
    return { avisos, ...await S.publicar({ clave: 'x', contenido: c, bases: () => [{ huella: S.huella(b), datos: sinDatos ? null : b }], nombres: { eventos: 'Eventos' }, avisar: (t) => avisos.push(t) }) };
  } catch (e) { return { avisos, tipo: e.tipo, mensaje: e.message }; }
}, [contenido, base, sinDatos]);

// ---------- pruebas ----------

const pruebas = {
  async 'direcciones en Node'() {
    const u = 'https://images.unsplash.com/photo-1?w=9';
    assert.equal(medida(u, 700), 'https://images.unsplash.com/photo-1?w=700&q=75&fm=jpg&fit=max');
    assert.match(atributosFoto(u, 1280, '50vw').srcSet, /w=640&.* 640w, .*1280w, .*1920w, .*w=2560&.* 2560w$/);
    assert.deepEqual(atributosFoto('fotos/ab12-1500x1000.webp', 1000, '50vw'), {
      src: 'fotos/ab12-1500x1000-1280.webp', sizes: '50vw',
      srcSet: 'fotos/ab12-1500x1000-640.webp 640w, fotos/ab12-1500x1000-1280.webp 1280w, fotos/ab12-1500x1000.webp 1500w',
    });
    for (const x of ['fotos/0123456789abcdef.jpg', 'https://otro.mx/fotos/ab-900x900.jpg', '', 'fotos/ab-500x400.png']) assert.deepEqual(atributosFoto(x, 800, '50vw'), { src: x });
    assert.deepEqual(atributosFoto('local:0123456789abcdef', 800), { src: '' });
  },

  async 'tamaños y formatos'(p) {
    const r = await p.evaluate(async () => {
      const grande = await archivo(6000, 4000), a = await S.prepararFoto(grande);
      const varias = await Promise.all([S.prepararFoto(grande), S.prepararFoto(await archivo(3000, 5000)), S.prepararFoto(await archivo(500, 300))]);
      const png = await S.prepararFoto(await archivo(1500, 1500, 'image/png'));
      const i = await abrir((await S.leerFoto(png)).versiones[1500]), x = lienzo(1, 1, true).getContext('2d');
      x.clearRect(0, 0, 1, 1); x.drawImage(i, 0, 0);
      const svg = await S.prepararFoto(new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100"/></svg>'], 'logo.svg', { type: 'image/svg+xml' }));
      return { a, repetida: varias[0], grande: await ver(a), alta: await ver(varias[1]), chica: await ver(varias[2]), png: await ver(png), alfa: x.getImageData(0, 0, 1, 1).data[3], svg: await ver(svg),
        datos: S.datosLocal(a), url800: S.urlLocal(a, 800) === S.urlLocal(a, 1280), master: S.urlLocal(a, 5000) === S.urlLocal(a), atributos: S.atributosFoto(a, 800, '100vw'), chicaAt: S.atributosFoto(varias[2], 800, '100vw') };
    });
    assert.match(r.a, /^local:[0-9a-f]{16}$/);
    assert.equal(r.a, r.repetida);
    assert.deepEqual(r.grande, { ancho: 3840, alto: 2560, ext: 'webp', versiones: { 640: '640x427 image/webp', 1280: '1280x853 image/webp', 1920: '1920x1280 image/webp', 3840: '3840x2560 image/webp' } });
    assert.equal(r.alta.versiones[2304], '2304x3840 image/webp');
    assert.deepEqual(r.chica.versiones, { 500: '500x300 image/webp' });
    assert.deepEqual(Object.keys(r.png.versiones), ['640', '1280', '1500']);
    assert.equal(r.alfa, 0);
    assert.equal(r.svg.versiones[1600], '1600x800 image/webp');
    assert.deepEqual(r.datos, { ancho: 3840, alto: 2560, versiones: [640, 1280, 1920, 3840] });
    assert.ok(r.url800 && r.master);
    assert.match(r.atributos.srcSet, /^blob:\S+ 640w, .* 3840w$/);
    assert.deepEqual(Object.keys(r.chicaAt), ['src']);
  },

  async 'orientación EXIF'(p) {
    const r = await p.evaluate(async () => {
      const c = lienzo(800, 400), x = c.getContext('2d');
      x.fillStyle = '#f00'; x.fillRect(0, 0, 400, 400); x.fillStyle = '#00f'; x.fillRect(400, 0, 400, 400);
      const jpg = new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg'))).arrayBuffer());
      // Orientación 6: la cámara se giró; al mostrarla, lo que estaba a la izquierda queda arriba.
      const exif = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
      const ref = await S.prepararFoto(new File([jpg.slice(0, 2), new Uint8Array(exif), jpg.slice(2)], 'a.jpg', { type: 'image/jpeg' }));
      const f = await S.leerFoto(ref), l = lienzo(400, 800).getContext('2d');
      l.drawImage(await abrir(f.versiones[f.ancho]), 0, 0);
      return { ancho: f.ancho, alto: f.alto, arriba: [...l.getImageData(200, 100, 1, 1).data] };
    });
    assert.deepEqual([r.ancho, r.alto], [400, 800]);
    assert.ok(r.arriba[0] > 200 && r.arriba[2] < 60, String(r.arriba));
  },

  async 'archivos que no sirven'(p) {
    const r = await p.evaluate(async () => {
      const basura = new Uint8Array(5000).fill(7), f = (nombre, type, datos = basura) => falla(S.prepararFoto(new File([datos], nombre, { type })));
      return { danado: await f('a.jpg', 'image/jpeg'), heic: await f('IMG_1.HEIC', ''), disfrazada: await f('c.jpg', 'image/jpeg', ['\0\0\0\x18ftypheic\0\0']), pdf: await f('a.pdf', 'application/pdf'),
        despues: await S.prepararFoto(await archivo(100, 100)) };
    });
    for (const k of ['danado', 'heic', 'disfrazada', 'pdf']) assert.ok(r[k]?.clase, k);
    assert.match(r.danado.mensaje, /dañado/); assert.match(r.heic.mensaje, /JPG/); assert.match(r.disfrazada.mensaje, /HEIC/); assert.match(r.pdf.mensaje, /no es una imagen/);
    assert.ok(r.despues);
  },

  async 'navegador que no hace WebP'(p) {
    const r = await p.evaluate(async () => {
      const original = HTMLCanvasElement.prototype.toBlob;
      const [a, b] = [await archivo(1000, 800), await archivo(1000, 800, 'image/png')];
      HTMLCanvasElement.prototype.toBlob = function (ok, tipo, q) { return original.call(this, ok, tipo === 'image/webp' ? 'image/png' : tipo, q); };
      return [await ver(await S.prepararFoto(a)), await ver(await S.prepararFoto(b))];
    });
    assert.deepEqual([r[0].ext, r[0].versiones], ['jpg', { 640: '640x512 image/jpeg', 1000: '1000x800 image/jpeg' }]);
    assert.deepEqual([r[1].ext, r[1].versiones], ['png', { 640: '640x512 image/png', 1000: '1000x800 image/png' }]);
  },

  async 'sin IndexedDB'(p) {
    const r = await p.evaluate(async () => {
      indexedDB.open = null; IDBFactory.prototype.open = () => { throw new Error('bloqueado'); }; delete indexedDB.open;
      const ref = await S.prepararFoto(await archivo(700, 500));
      await S.limpiarFotos({});
      return { disponible: S.almacenDisponible(), url: S.urlLocal(ref, 300) };
    });
    assert.equal(r.disponible, false); assert.match(r.url, /^blob:/);
  },

  async 'recarga y limpieza'(p) {
    const antes = await p.evaluate(async () => [await S.prepararFoto(await archivo(900, 600)), await S.prepararFoto(await archivo(901, 600)), await S.prepararFoto(await archivo(902, 600))]);
    await p.reload();
    const r = await p.evaluate(async ([a, b, c]) => {
      const sinCargar = S.urlLocal(a, 300), contenido = { x: [{ foto: a }], perdida: 'local:ffffffffffffffff' };
      await S.cargarFotos(contenido);
      const blob = await (await fetch(S.urlLocal(a, 300))).blob();
      // b se vuelve vieja; c sigue reciente.
      const db = await new Promise((ok) => { indexedDB.open('soac-fotos', 1).onsuccess = (e) => ok(e.target.result); });
      const s = db.transaction('fotos', 'readwrite').objectStore('fotos');
      for (const ref of [a, b]) s.get(ref.slice(6)).onsuccess = (e) => s.put({ ...e.target.result, creada: Date.now() - 25 * 3600000 });
      await S.limpiarFotos(contenido);
      return { sinCargar, ancho: (await abrir(blob)).width, quedan: (await enBase()).sort(), perdida: S.urlLocal(contenido.perdida, 300), datos: S.datosLocal(contenido.perdida), disponible: S.almacenDisponible() };
    }, antes);
    assert.equal(r.sinCargar, ''); assert.equal(r.ancho, 640); assert.equal(r.perdida, ''); assert.equal(r.datos, null); assert.equal(r.disponible, true);
    assert.deepEqual(r.quedan, [antes[0], antes[2]].map((x) => x.slice(6)).sort());
  },

  async 'respaldo ida y vuelta'(p) {
    const ref = await p.evaluate(async () => {
      // Con grano, para que pese como una foto de verdad.
      const c = lienzo(6000, 4000), x = c.getContext('2d'), grano = x.createImageData(500, 500);
      for (let i = 0; i < grano.data.length; i++) grano.data[i] = i % 4 === 3 ? 255 : (Math.imul(i, 2654435761) >>> 24);
      for (let i = 0; i < 96; i++) x.putImageData(grano, (i % 12) * 500, Math.floor(i / 12) * 500);
      return S.prepararFoto(new File([await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9))], 'a.jpg', { type: 'image/jpeg' }));
    });
    const respaldo = await p.evaluate((x) => S.incrustarFotos({ a: { foto: x }, lista: [x, 'texto'], chica: 'data:image/png;base64,AAAA' }), ref);
    assert.match(respaldo.a.foto, /^data:image\/webp;base64,/);
    assert.ok(respaldo.a.foto.length > 200 * 1024);
    // Otra computadora: sin nada guardado.
    const contexto = await p.context().browser().newContext(), otra = await contexto.newPage();
    await otra.goto(p.url());
    const [vuelta, foto] = await otra.evaluate(async (c) => { const v = await S.extraerFotos(c); return [v, await ver(v.a.foto)]; }, respaldo);
    await contexto.close();
    assert.deepEqual(vuelta, { a: { foto: ref }, lista: [ref, 'texto'], chica: 'data:image/png;base64,AAAA' });
    assert.deepEqual(Object.keys(foto.versiones), ['640', '1280', '1920', '3840']);
  },

  async 'publicar'(p) {
    const g = github(); await simular(p, g);
    const [a, b, dato] = await p.evaluate(async () => [await S.prepararFoto(await archivo(6000, 4000)), await S.prepararFoto(await archivo(500, 300)), lienzo(50, 50).toDataURL('image/png')]);
    const contenido = { ...inicial, inicio: { foto: a }, eventos: [{ foto: a, titulo: 'local: aula 5' }, { foto: b }, { foto: dato }] };
    const r = await publicar(p, contenido);
    assert.deepEqual(r.avisos.filter((x) => /^Subiendo.*…$/.test(x)), [1, 2, 3].map((n) => `Subiendo foto ${n} de 3…`), r.mensaje);
    const id = a.slice(6), m = `fotos/${id}-3840x2560`;
    assert.equal(r.final.inicio.foto, `${m}.webp`);
    assert.equal(r.final.eventos[1].foto, `fotos/${b.slice(6)}-500x300.webp`);
    assert.match(r.final.eventos[2].foto, /^fotos\/a+\.png$/);
    for (const x of ['', '-640', '-1280', '-1920']) assert.equal(Buffer.from(g.archivos[`${m}${x}.webp`], 'base64').toString('latin1', 8, 12), 'WEBP', x);
    for (const ref of atributosFoto(r.final.inicio.foto, 1280).srcSet.split(', ')) assert.ok(g.archivos[ref.split(' ')[0]], ref);
    assert.doesNotMatch(JSON.stringify(g.arboles), /local:[0-9a-f]/);
    assert.equal(g.commits, 1); assert.equal(g.blobs.length, 6);
    // El mismo borrador con otro texto: las fotos locales ya están en el sitio.
    const r2 = await publicar(p, { ...contenido, eventos: [{ foto: a, titulo: 'otro' }] }, r.final);
    assert.equal(g.blobs.length, 6); assert.equal(g.commits, 2); assert.equal(r2.final.eventos[0].foto, `${m}.webp`);
    // Otra persona parte de la versión vieja: se junta lo de las dos, también si su borrador solo guardó la huella.
    const suyo = { ...inicial, sitio: { ...sitio, nombre: 'Suyo' } };
    const r3 = await publicar(p, suyo, inicial);
    assert.equal(r3.final.sitio.nombre, 'Suyo'); assert.deepEqual(r3.final.eventos, r2.final.eventos); assert.deepEqual(r3.ajenas, ['inicio', 'Eventos']);
    assert.equal((await publicar(p, suyo, inicial, true)).tipo, 'conflicto'); // su base ya no aparece por ningún lado
    g.historial = [r3.final, r2.final, inicial];
    assert.deepEqual((await publicar(p, { ...suyo, sitio: { ...suyo.sitio, nombreLargo: 'Largo' } }, inicial, true)).final.eventos, r2.final.eventos);
  },

  async 'publicar con problemas'(p) {
    const g = github(); await simular(p, g);
    const [a, b] = await p.evaluate(async () => [await S.prepararFoto(await archivo(1500, 1000)), await S.prepararFoto(await archivo(500, 300))]);
    const perdida = await publicar(p, { ...inicial, inicio: { foto: a }, eventos: [{ foto: 'local:ffffffffffffffff' }] });
    assert.equal(perdida.tipo, 'foto'); assert.match(perdida.mensaje, /“Eventos”/);
    assert.equal(g.blobs.length, 0);
    const contenido = { ...inicial, inicio: { foto: a }, eventos: [{ foto: b }] };
    g.fallar = (n) => n === 2 && [422, 'too large'];
    const pesada = await publicar(p, contenido);
    assert.equal(pesada.tipo, 'foto'); assert.match(pesada.mensaje, /pesada/);
    g.fallar = (n) => n === 2 && [403, 'You have exceeded a secondary rate limit'];
    assert.equal((await publicar(p, contenido)).tipo, 'limite');
    assert.equal(g.commits, 0);
    g.fallar = null;
    const bien = await publicar(p, contenido);
    assert.ok(bien.final, bien.mensaje); assert.equal(g.blobs.length, 4, 'retoma lo ya subido');
  },

  async 'cortes de internet'(p) {
    const g = github(); await simular(p, g);
    const [a, b] = await p.evaluate(async () => [await S.prepararFoto(await archivo(700, 500)), await S.prepararFoto(await archivo(500, 300))]);
    g.cortes = 2;
    const r = await publicar(p, { ...inicial, inicio: { foto: a } });
    assert.ok(r.final, r.mensaje); assert.equal(g.blobs.length, 2); assert.ok(r.avisos.some((x) => /Reintentando/.test(x)));
    // Al recargar se conserva lo que ya subió.
    await p.reload();
    const r2 = await publicar(p, { ...inicial, inicio: { foto: a }, eventos: [{ foto: b }] });
    assert.ok(r2.final, r2.mensaje); assert.equal(g.blobs.length, 3);
  },
};

const servidor = http.createServer((_, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(`<!doctype html><meta charset="utf-8"><script>${codigo.replace(/<\/script/g, '<\\/script')}\n(${ayudas})()</script>`); });
await new Promise((ok) => servidor.listen(0, 'localhost', ok));
const navegador = await chromium.launch();
let fallas = 0;
for (const [nombre, prueba] of Object.entries(pruebas).filter(([n]) => n.includes(process.argv[2] || ''))) {
  const contexto = await navegador.newContext(), pagina = await contexto.newPage();
  try {
    await pagina.goto(`http://localhost:${servidor.address().port}/`);
    await prueba(pagina);
    console.log('bien ', nombre);
  } catch (e) { fallas++; console.log('FALLA', nombre, '\n', e.message); }
  await contexto.close();
}
await navegador.close(); servidor.close();
process.exitCode = fallas ? 1 : 0;

// Varias ediciones a la vez, cada persona en su navegador, sobre el index.html compilado y con GitHub simulado.
// Uso: npm run build && node pruebas/ediciones.mjs   (CAPTURAS=/ruta guarda imágenes)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { huella } from '../src/publicar.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const inicial = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const datosDe = (html) => JSON.parse(html.match(/<script id="soac-datos"[^>]*>([\s\S]*?)<\/script>/)[1]);
const ORIGINAL = datosDe(inicial);
const FOTO = readFileSync(new URL(`../${ORIGINAL.sitio.logo}`, import.meta.url));

let repo, enLinea, arbol, cortar, alSubir, rechazos = 0; // lo que hay en main y lo que ya muestra Pages, que tarda más
const historial = [];
const reiniciar = () => { repo = enLinea = inicial; historial.splice(0, Infinity, ORIGINAL); cortar = false; alSubir = null; };
const publicado = () => datosDe(repo);
const servidor = createServer((q, r) => (/^\/(\?|$)/.test(q.url) ? r.setHeader('content-type', 'text/html').end(enLinea) : q.url.startsWith('/fotos/') ? r.setHeader('content-type', 'image/webp').end(FOTO) : r.writeHead(404).end())).listen(0);
const URL_SITIO = `http://localhost:${servidor.address().port}/`;
const navegador = await chromium.launch(), errores = [];

async function github(r) {
  const u = r.request().url(), json = (x) => r.fulfill({ json: x });
  if (rechazos > 0) { rechazos--; return r.fulfill({ status: 401, json: {} }); }
  if (u.includes('/contents/index.html')) return r.fulfill({ body: repo });
  if (u.includes('/commits?')) return json(historial.map((_, i) => ({ sha: String(i) })));
  if (u.includes('/contents/src/contenido.json')) return r.fulfill({ body: JSON.stringify(historial[u.split('ref=')[1]]) });
  if (u.endsWith('/git/trees')) { arbol = r.request().postDataJSON().tree; await alSubir?.(); return json({ sha: 't2' }); }
  if (u.includes('/git/commits')) return json({ sha: 'c2', tree: { sha: 't1' } });
  if (r.request().method() === 'PATCH') {
    repo = arbol.find((a) => a.path === 'index.html').content; historial.unshift(publicado());
    if (cortar) return r.abort();
  }
  return json({ object: { sha: 'c1' } });
}
async function persona(antes) {
  const c = await navegador.newContext({ viewport: { width: 1280, height: 850 } }), p = await c.newPage();
  p.setDefaultTimeout(8000); p.on('pageerror', (e) => errores.push(e.message));
  await p.route(/unsplash|wikimedia/, (r) => r.fulfill({ contentType: 'image/webp', body: FOTO })); await p.route(/fonts\.g/, (r) => r.abort());
  await p.route('https://api.github.com/**', github);
  await p.addInitScript(() => { localStorage.setItem('soac-guia-vista', '1'); localStorage.setItem('soac-clave-publicacion', 'x'); sessionStorage.setItem('soac-admin', '1'); });
  if (antes) { await p.goto(URL_SITIO); await p.evaluate(antes[0], antes[1]); }
  await p.goto(URL_SITIO + '?n#/inicio'); await p.locator('.ed-barra').waitFor();
  return p;
}
const ir = (p, r) => p.evaluate((x) => { location.hash = '#/' + x; }, r).then(() => p.waitForTimeout(150));
const escribir = async (p, donde, texto) => { await p.locator(donde).first().click(); await p.keyboard.press('Control+A'); await p.keyboard.type(texto); await p.keyboard.press('Escape'); await p.waitForTimeout(350); };
const titulo = (p, t) => escribir(p, '.portada h1', t), subtitulo = (p, t) => escribir(p, '.portada p.ed-texto', t);
const publicar = async (p) => { await p.locator('.ed-publicar').click(); await p.getByRole('button', { name: /^Publicar (ahora|otra vez)$/ }).click(); };
const guardado = (p) => p.getByText(/Cambios guardados\.|ya están en línea/).waitFor();
const cerrar = (p) => p.keyboard.press('Escape');
const ver = async (p, n) => { if (process.env.CAPTURAS) await p.screenshot({ path: `${process.env.CAPTURAS}/${n}.png` }); };

const pruebas = {
  async 'dos personas cambian cosas distintas: se queda todo y nadie pregunta'() {
    const [a, b] = [await persona(), await persona()];
    await titulo(a, 'Título de Ana'); await publicar(a); await guardado(a);
    await subtitulo(b, 'Subtítulo de Beto'); await ir(b, 'eventos');
    await b.getByRole('button', { name: 'Agregar evento' }).first().click(); await b.locator('dialog').getByLabel('Nombre del evento').fill('Evento de Beto'); await b.getByLabel('Fecha', { exact: true }).fill('2027-08-01'); await b.getByRole('button', { name: 'Listo' }).click();
    await b.waitForTimeout(350); await publicar(b); await guardado(b); await b.getByText('También se conservó').waitFor(); await ver(b, 'juntado');
    const c = publicado();
    assert.equal(c.inicio.titulo, 'Título de Ana'); assert.equal(c.inicio.subtitulo, 'Subtítulo de Beto');
    assert.equal(c.eventos.length, ORIGINAL.eventos.length + 1); assert.deepEqual(c.eventos.slice(0, -1), ORIGINAL.eventos);
    // Lo de Ana se ve también en el editor de Beto, y deshacer lo suyo no lo quita.
    await cerrar(b); await ir(b, 'inicio'); assert.equal(await b.locator('.portada h1').innerText(), 'Título de Ana');
    await b.locator('.ed-barra').getByRole('button', { name: 'Deshacer' }).click(); await b.waitForTimeout(400);
    await publicar(b); await guardado(b); assert.equal(publicado().inicio.titulo, 'Título de Ana');
  },
  async 'cambian lo mismo: elige una versión y lo demás se conserva'() {
    const [a, b] = [await persona(), await persona()];
    await titulo(a, 'Título de Ana'); await subtitulo(a, 'Subtítulo de Ana'); await publicar(a); await guardado(a);
    await titulo(b, 'Título de Beto'); await publicar(b); await b.getByText('Elige qué versión se queda').waitFor(); await ver(b, 'elegir');
    assert.equal(await b.locator('.ed-choque').count(), 1);
    await b.setViewportSize({ width: 390, height: 800 }); await ver(b, 'elegir-celular'); await b.setViewportSize({ width: 1280, height: 850 });
    await b.getByLabel('La tuya').check(); await b.getByRole('button', { name: 'Publicar con lo que elegí' }).click(); await guardado(b);
    assert.equal(publicado().inicio.titulo, 'Título de Beto'); assert.equal(publicado().inicio.subtitulo, 'Subtítulo de Ana');
  },
  async 'un borrador de la versión anterior del editor no se pierde y también se junta'() {
    const mio = structuredClone(ORIGINAL); mio.inicio.titulo = 'Borrador viejo';
    const suyo = structuredClone(ORIGINAL); suyo.inicio.subtitulo = 'Publicado después'; suyo.eventos.at(-1).lugar = 'Otro lugar';
    repo = enLinea = inicial.replace(/(<script id="soac-datos"[^>]*>)[\s\S]*?(<\/script>)/, (_, x, y) => x + JSON.stringify(suyo).replace(/</g, '\\u003c') + y); historial.unshift(suyo);
    const p = await persona([([b, h]) => { localStorage.setItem('soac-borrador-3', b); localStorage.setItem('soac-base', h); }, [JSON.stringify(mio), huella(ORIGINAL)]]);
    assert.equal(await p.locator('.portada h1').innerText(), 'Borrador viejo');
    await publicar(p); await guardado(p);
    const c = publicado(); assert.equal(c.inicio.titulo, 'Borrador viejo'); assert.equal(c.inicio.subtitulo, 'Publicado después'); assert.equal(c.eventos.at(-1).lugar, 'Otro lugar');
  },
  async 'una sola persona con la página vieja guardada en el navegador'() {
    const p = await persona(); await titulo(p, 'Primera'); await publicar(p); await guardado(p);
    // Vuelve cuando el borrador ya caducó, pero el navegador le abre la página de antes.
    await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('soac-en-camino')); localStorage.setItem('soac-en-camino', JSON.stringify({ ...e, hora: 0 })); });
    await p.reload(); await p.locator('.ed-barra').waitFor(); assert.equal(await p.locator('.portada h1').innerText(), ORIGINAL.inicio.titulo);
    await subtitulo(p, 'Segunda'); await publicar(p); await guardado(p);
    assert.equal(publicado().inicio.titulo, 'Primera'); assert.equal(publicado().inicio.subtitulo, 'Segunda');
  },
  async 'al entrar sin nada pendiente se trae lo último que está en línea'() {
    const nuevo = structuredClone(ORIGINAL); nuevo.inicio.titulo = 'Lo más nuevo';
    const p = await navegador.newContext().then((c) => c.newPage()); p.on('pageerror', (e) => errores.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('soac-guia-vista', '1'); sessionStorage.setItem('soac-admin', '1'); });
    enLinea = inicial.replace(/(<script id="soac-datos"[^>]*>)[\s\S]*?(<\/script>)/, (_, x, y) => x + JSON.stringify(nuevo).replace(/</g, '\\u003c') + y);
    await p.route(URL_SITIO, (r) => r.fulfill({ contentType: 'text/html', body: inicial }));
    await p.goto(URL_SITIO + '#/inicio'); await p.locator('.portada h1', { hasText: 'Lo más nuevo' }).waitFor({ timeout: 5000 });
  },
  async 'se corta la conexión después de guardar y se recarga: nada se repite'() {
    const p = await persona(); await ir(p, 'eventos');
    await p.getByRole('button', { name: 'Agregar evento' }).first().click(); await p.locator('dialog').getByLabel('Nombre del evento').fill('Foro'); await p.getByLabel('Fecha', { exact: true }).fill('2027-08-01'); await p.getByRole('button', { name: 'Listo' }).click(); await p.waitForTimeout(350);
    cortar = true; await publicar(p); await p.getByText('No hay conexión').waitFor(); 
    await p.goto(URL_SITIO + '?n2#/inicio'); cortar = false; await p.locator('.ed-barra').waitFor(); await titulo(p, 'Después del corte'); await publicar(p); await guardado(p);
    assert.equal(publicado().eventos.filter((e) => e.titulo === 'Foro').length, 1); assert.equal(publicado().inicio.titulo, 'Después del corte');
  },
  async 'un rechazo de la clave no la borra, y una pegada con basura se limpia'() {
    const p = await persona(); await titulo(p, 'Con rechazo');
    rechazos = 1; await publicar(p); await guardado(p); // uno pasajero ni se nota
    await cerrar(p); await titulo(p, 'Otra'); rechazos = 2; await publicar(p); await p.getByText('GitHub no aceptó la clave').waitFor(); await ver(p, 'clave');
    assert.equal(await p.evaluate(() => localStorage.getItem('soac-clave-publicacion')), 'x');
    await p.getByLabel('Clave de publicación').fill('Clave: “github_pat_AB_12 3” '); await p.getByRole('button', { name: 'Guardar clave y publicar' }).click(); await guardado(p);
    assert.equal(await p.evaluate(() => sessionStorage.getItem('soac-clave-publicacion')), 'github_pat_AB_123'); assert.equal(publicado().inicio.titulo, 'Otra');
  },
  async 'seguir escribiendo mientras sube no pisa lo ajeno ni pierde lo escrito'() {
    const [a, b] = [await persona(), await persona()];
    await titulo(a, 'Título de Ana'); await publicar(a); await guardado(a);
    await subtitulo(b, 'Subtítulo de Beto');
    alSubir = async () => { alSubir = null; await cerrar(b); await titulo(b, 'Título de Beto'); };
    await publicar(b); for (let i = 0; i < 60 && historial.length < 3; i++) await b.waitForTimeout(100); await b.waitForTimeout(500);
    assert.equal(await b.locator('.portada h1').innerText(), 'Título de Beto'); assert.equal(publicado().inicio.titulo, 'Título de Ana'); assert.equal(publicado().inicio.subtitulo, 'Subtítulo de Beto');
    await publicar(b); await b.getByText('Elige qué versión se queda').waitFor(); assert.equal(await b.locator('.ed-choque').count(), 1);
  },
};

let fallas = 0;
for (const [nombre, prueba] of Object.entries(pruebas).filter(([n]) => n.includes(process.argv[2] || ''))) {
  reiniciar(); errores.length = 0;
  try { await prueba(); assert.deepEqual(errores, []); console.log('✓', nombre); } catch (e) { fallas++; console.log('✗', nombre, '\n', e.message, errores); }
  for (const c of navegador.contexts()) await c.close();
}
await navegador.close(); servidor.close();
process.exitCode = fallas ? 1 : 0;

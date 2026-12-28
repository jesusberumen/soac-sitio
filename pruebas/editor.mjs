// Recorre el editor como lo haría una persona, sobre el index.html compilado y con GitHub simulado.
// Uso: npm run build && node pruebas/editor.mjs   (CAPTURAS=/ruta guarda imágenes)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const FOTO = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
let enLinea = html;
const servidor = createServer((q, r) => (q.url === '/' || q.url.startsWith('/?') ? r.setHeader('content-type', 'text/html').end(enLinea) : q.url.startsWith('/fotos/') ? r.setHeader('content-type', 'image/jpeg').end(FOTO) : r.writeHead(404).end())).listen(0);
const URL_SITIO = `http://localhost:${servidor.address().port}/`;
const navegador = await chromium.launch();
const pagina = await (await navegador.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errores = [];
pagina.setDefaultTimeout(10000);
pagina.on('pageerror', (e) => errores.push(e.message));
pagina.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errores.push(m.text()); });
await pagina.route(/unsplash|wikimedia/, (r) => r.fulfill({ contentType: 'image/jpeg', body: FOTO }));
await pagina.route(/fonts\.g/, (r) => r.abort());

const subido = { blobs: 0 };
await pagina.route('https://api.github.com/**', (r) => {
  const u = r.request().url(), c = r.request().postDataJSON?.() ?? null;
  const json = (x) => r.fulfill({ json: x });
  if (u.endsWith('/git/blobs')) { subido.blobs++; return json({ sha: String(subido.blobs).padStart(40, 'a') }); }
  if (u.includes('/contents/index.html')) return r.fulfill({ body: enLinea });
  if (u.endsWith('/git/trees')) { subido.arbol = c.tree; return json({ sha: 't2' }); }
  if (u.includes('/git/trees/')) return json({ tree: [] });
  if (u.endsWith('/git/commits')) { subido.mensaje = c.message; return json({ sha: 'c2' }); }
  if (u.includes('/git/commits/')) return json({ tree: { sha: 't1' } });
  if (r.request().method() === 'PATCH') { subido.rama = true; enLinea = subido.arbol.find((a) => a.path === 'index.html').content; }
  return json({ object: { sha: 'c1' } });
});

const foto = (ancho, alto, color) => pagina.evaluate(async ([w, h, k]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
  x.fillStyle = k; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * 0.1, h * 0.1, w * 0.2, h * 0.2);
  return c.toDataURL('image/jpeg', 0.9).split(',')[1];
}, [ancho, alto, color]).then((b) => ({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b, 'base64') }));
const ver = async (n) => { if (process.env.CAPTURAS) await pagina.screenshot({ path: `${process.env.CAPTURAS}/${n}.png` }); };
const ir = async (ruta) => { await pagina.evaluate((r) => { location.hash = '#/' + r; }, ruta); await pagina.waitForTimeout(250); };
const borrador = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('soac-borrador-3')));
const espera = () => pagina.waitForTimeout(400);
const paso = async (nombre, hacer) => {
  try { await hacer(); assert.deepEqual(errores, []); console.log('✓', nombre); } catch (e) { console.error('✗', nombre); console.error(errores); await ver('fallo'); throw e; }
};

try {
  await paso('entrar: contraseña mala y buena, con guía la primera vez', async () => {
    await pagina.goto(URL_SITIO + '#/admin'); await ver('acceso');
    await pagina.getByLabel('Contraseña', { exact: true }).fill('mala'); await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.getByText('no coincide').waitFor();
    await pagina.getByLabel('Contraseña', { exact: true }).fill('soac2026'); await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.getByRole('button', { name: 'Empezar a editar' }).waitFor(); await ver('guia');
    await pagina.getByRole('button', { name: 'Empezar a editar' }).click();
  });
  const titulo = pagina.locator('.portada h1');
  await paso('escribir en un texto, deshacer y rehacer', async () => {
    const antes = await titulo.innerText();
    await titulo.click(); await pagina.keyboard.press('Control+A'); await pagina.keyboard.type('Título de prueba <b>'); await pagina.keyboard.press('Enter');
    await espera(); await ver('inicio');
    assert.equal((await borrador()).inicio.titulo, 'Título de prueba <b>');
    await pagina.getByRole('button', { name: 'Deshacer' }).click(); assert.equal(await titulo.innerText(), antes);
    await pagina.getByRole('button', { name: 'Rehacer' }).click(); assert.equal(await titulo.innerText(), 'Título de prueba <b>');
  });
  await paso('cambiar la portada por una foto de 24 megapixeles y encuadrarla', async () => {
    await pagina.locator('.portada-foto input[type=file]').setInputFiles(await foto(6000, 4000, '#357'));
    await pagina.locator('.portada-foto img[src^="blob:"]').waitFor();
    await pagina.locator('.portada-foto').hover(); await pagina.locator('.portada-foto').getByRole('button', { name: 'Encuadrar' }).click();
    const c = await pagina.locator('.ed-encuadre').boundingBox();
    await pagina.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await pagina.mouse.down(); await pagina.mouse.move(c.x + c.width / 2, c.y + c.height / 2 + 60, { steps: 5 }); await pagina.mouse.up();
    await ver('encuadre'); await pagina.getByRole('button', { name: 'Guardar encuadre' }).click(); await espera();
    const i = (await borrador()).inicio; assert.match(i.foto, /^local:/); assert.ok(i.encuadre.y < 50);
  });
  await paso('arrastrar personas y quitar con opción de deshacer', async () => {
    await ir('nosotros');
    const p = pagina.locator('.personas > li'), n = await p.count(), primera = await p.nth(0).locator('strong').innerText();
    await p.nth(0).scrollIntoViewIfNeeded(); await p.nth(0).hover(); const a = await p.nth(0).locator('.ed-asa').boundingBox(), b = await p.nth(2).boundingBox(); await ver('directiva');
    await pagina.mouse.move(a.x + 10, a.y + 10); await pagina.mouse.down(); await pagina.mouse.move(b.x + b.width - 20, b.y + 25, { steps: 12 }); await ver('arrastre'); await pagina.mouse.up(); await espera();
    assert.notEqual((await borrador()).nosotros.directiva[0].nombre, primera); assert.equal((await borrador()).nosotros.directiva.length, n);
    await p.nth(1).hover(); await p.nth(1).getByRole('button', { name: /^Quitar (?!foto)/ }).click(); await espera(); assert.equal(await p.count(), n - 1);
    await pagina.locator('.ed-aviso').getByRole('button', { name: 'Deshacer' }).click(); assert.equal(await p.count(), n);
  });
  await paso('evento nuevo con fecha y varias fotos a la vez', async () => {
    await ir('eventos'); await ver('eventos');
    await pagina.getByRole('button', { name: 'Agregar evento' }).first().click();
    await pagina.getByLabel('Fecha', { exact: true }).fill('2026-01-15'); await ver('detalles'); await pagina.getByRole('button', { name: 'Listo' }).click();
    const e = pagina.locator('.realizado', { hasText: 'Evento nuevo' });
    await e.locator('.fotos-evento > input[type=file]').setInputFiles([await foto(1800, 1200, '#753'), await foto(900, 900, '#375')]);
    await e.locator('.tira img[src^="blob:"]').nth(1).waitFor(); await e.scrollIntoViewIfNeeded(); await ver('evento-fotos'); await espera();
    assert.equal((await borrador()).eventos.at(-1).fotos.length, 2);
  });
  await paso('una foto que tarda cae en su persona aunque cambie de lugar', async () => {
    await ir('nosotros');
    await pagina.evaluate(() => { const f = HTMLCanvasElement.prototype.toBlob; window.deVuelta = () => { HTMLCanvasElement.prototype.toBlob = f; }; HTMLCanvasElement.prototype.toBlob = function (...a) { setTimeout(() => f.apply(this, a), 700); }; });
    const p = pagina.locator('.personas > li'), nombre = await p.nth(3).locator('strong').innerText();
    await p.nth(3).locator('input[type=file]').setInputFiles(await foto(500, 700, '#456'));
    await p.nth(0).hover(); await p.nth(0).getByRole('button', { name: /^Quitar (?!foto)/ }).click();
    await pagina.locator('.personas img[src^="blob:"]').waitFor(); await espera();
    assert.deepEqual((await borrador()).nosotros.directiva.filter((x) => x.foto).map((x) => x.nombre), [nombre]);
    await pagina.evaluate(() => window.deVuelta());
    await ir('contacto'); await pagina.getByRole('button', { name: 'Deshacer' }).click(); await pagina.waitForTimeout(200);
    assert.equal(await pagina.evaluate(() => location.hash), '#/nosotros'); // deshacer lleva a donde se hizo el cambio
    await pagina.getByRole('button', { name: 'Rehacer' }).click();
  });
  await paso('secciones: agregar, ordenar y ocultar', async () => {
    await ir('inicio');
    await pagina.locator('.ed-seccion').first().hover(); await pagina.locator('.ed-entre').first().click({ timeout: 5000 }); await pagina.waitForFunction(() => document.activeElement.matches('h2.ed-texto')); await pagina.keyboard.type('Sección nueva'); await espera();
    assert.equal((await borrador()).secciones.inicio[1].titulo, 'Sección nueva');
    await pagina.locator('.ed-barra').getByRole('button', { name: 'Secciones' }).click(); await ver('secciones');
    await pagina.keyboard.press('Escape');
    await pagina.locator('.ed-seccion').nth(1).hover(); await pagina.getByRole('button', { name: 'Subir sección: Sección nueva' }).click(); await espera(); await ver('seccion-nueva');
    assert.equal((await borrador()).secciones.inicio[0].titulo, 'Sección nueva');
    await pagina.getByRole('button', { name: 'Ocultar sección: Instagram' }).click(); await espera();
    await pagina.getByRole('button', { name: 'Ver como visitante' }).click(); assert.equal(await pagina.locator('.instagram').count(), 0); await ver('visitante');
    await pagina.getByRole('button', { name: 'Seguir editando' }).click();
  });
  await paso('vista de celular con los cambios y las fotos sin publicar', async () => {
    await pagina.getByRole('button', { name: 'Ver en celular' }).click();
    const m = pagina.frameLocator('.ed-vista iframe'); await m.locator('h1', { hasText: 'Título de prueba' }).waitFor(); await m.locator('.portada-foto img[src^="blob:"]').waitFor();
    assert.equal(await m.locator('.ed-barra').count(), 0); await ver('celular'); await pagina.keyboard.press('Escape');
  });
  await paso('recargar conserva el borrador y sus fotos', async () => {
    await pagina.reload(); await pagina.locator('.portada-foto img[src^="blob:"]').waitFor(); assert.match(await titulo.innerText(), /^Título de prueba/);
  });
  await paso('publicar: pide la clave, sube fotos y deja el sitio al día', async () => {
    await pagina.locator('.ed-publicar').click(); await ver('publicar');
    await pagina.getByLabel('Clave de publicación').fill('github_pat_x'); await pagina.getByRole('button', { name: 'Guardar clave y publicar' }).click();
    await pagina.getByText('ya están en línea').waitFor({ timeout: 15000 }); await ver('publicado');
    const c = JSON.parse(subido.arbol.find((a) => a.path === 'src/contenido.json').content);
    assert.ok(subido.rama); assert.ok(!JSON.stringify(c).includes('local:')); assert.match(c.inicio.foto, /^fotos\/.+-3840x2560\.webp$/);
    assert.equal(subido.arbol.filter((a) => /^fotos\/\w+-\d+x/.test(a.path)).length, 4 + 3 + 2 + 1);
    assert.equal(await pagina.evaluate(() => localStorage.getItem('soac-borrador-3')), null);
  });
  await paso('otra pestaña abierta no provoca conflictos falsos ni borra lo de otra persona', async () => {
    const abrir2 = async () => {
      const p = await pagina.context().newPage(); await p.route(/unsplash|wikimedia|fonts\.g/, (r) => r.abort());
      await p.route('https://api.github.com/**', (r) => (/index\.html/.test(r.request().url()) ? r.fulfill({ body: enLinea }) : r.fulfill({ json: { object: { sha: 'c1' } } })));
      await p.goto(URL_SITIO + '#/admin'); await p.getByLabel('Contraseña', { exact: true }).fill('soac2026'); await p.getByRole('button', { name: 'Entrar' }).click(); return p;
    };
    await pagina.keyboard.press('Escape'); await ir('inicio');
    const otra = await abrir2(); // abre la versión de ahora y se queda con ella
    await titulo.click(); await pagina.keyboard.press('Control+End'); await pagina.keyboard.type(' otra vez'); await pagina.keyboard.press('Enter');
    await pagina.locator('.ed-publicar').click(); await pagina.getByRole('button', { name: 'Publicar ahora' }).click();
    await pagina.getByText('Cambios guardados.').waitFor({ timeout: 5000 });
    await otra.locator('.portada h1').click(); await otra.keyboard.type('Vieja '); await otra.keyboard.press('Enter');
    await otra.locator('.ed-publicar').click(); await otra.getByLabel('Clave de publicación').fill('x'); await otra.getByRole('button', { name: 'Guardar clave y publicar' }).click();
    await otra.getByText('Hay una versión más reciente').waitFor({ timeout: 5000 }); await otra.close();
  });
  await paso('un visitante ve lo publicado y nada del editor', async () => {
    const v = await navegador.newPage(); await v.goto(URL_SITIO); assert.match(await v.locator('h1').innerText(), /Título de prueba/);
    assert.equal(await v.locator('[class*="ed-"]').count(), 0); assert.match(await v.locator('.portada-foto img').getAttribute('srcset'), /-640\.webp 640w/); await v.close();
  });
} finally { await navegador.close(); servidor.close(); }

/**
 * SOAC: conexión del sitio con Google.
 * Se pega en script.google.com con la cuenta de la SOAC. Los pasos están en el panel del sitio, sección "Google".
 *
 * - Los eventos del calendario "Eventos SOAC (sitio web)" se muestran en el sitio.
 * - Lo que la gente envía en los formularios se guarda en la hoja "SOAC - Registros".
 * - Los administradores y editores entran al panel con su cuenta de Google y publican desde aquí,
 *   sin tocar la clave de GitHub. Los permisos se revisan en este código, no en el navegador.
 */

// Identificador de cliente de Google, para entrar al panel. El panel lo escribe solo al copiar el código.
const CLIENTE_ID = '';

// Ejecuta esta función una sola vez. Crea el calendario y la hoja, y te manda sus enlaces por correo.
// Si la ejecutas de nuevo no duplica nada.
function instalar() {
  const p = PropertiesService.getScriptProperties();

  let calendario = p.getProperty('calendario') && CalendarApp.getCalendarById(p.getProperty('calendario'));
  if (!calendario) {
    calendario = CalendarApp.createCalendar('Eventos SOAC (sitio web)', {
      timeZone: ZONA, summary: 'Lo que se agrega aquí aparece en el sitio de la SOAC.',
    });
    p.setProperty('calendario', calendario.getId());
  }

  let libro = p.getProperty('hoja') && SpreadsheetApp.openById(p.getProperty('hoja'));
  if (!libro) {
    libro = SpreadsheetApp.create('SOAC - Registros');
    libro.setSpreadsheetTimeZone(ZONA);
    p.setProperty('hoja', libro.getId());
  }
  Object.keys(FORMULARIOS).forEach((clave) => pestana(libro, FORMULARIOS[clave]));
  const vacia = libro.getSheets().find((h) => /^(Hoja|Sheet) ?1$/.test(h.getName()));
  if (vacia && vacia.getLastRow() === 0) libro.deleteSheet(vacia);

  const texto = 'Hoja con los registros: ' + libro.getUrl() + '\n\nCalendario: https://calendar.google.com (se llama "'
    + calendario.getName() + '")\n\nFalta un paso: Implementar > Nueva implementación. Sigue la guía del panel del sitio.';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'SOAC: calendario y hoja de registros listos', texto);
  console.log(texto);
}

// Ciudad Juárez usa el mismo horario que Denver, con sus mismos cambios de verano.
const ZONA = 'America/Denver';
const MAX_TEXTO = 3000;
const MAX_POR_HORA = 300;

// Columnas de cada pestaña: [dato que manda el sitio, título de la columna].
const FORMULARIOS = {
  miembros: { hoja: 'Miembros', columnas: [['nombre', 'Nombre'], ['correo', 'Correo'], ['telefono', 'Teléfono'], ['area', 'Área'], ['carrera', 'Carrera u organización'], ['matricula', 'Matrícula'], ['motivo', 'Qué le interesa']] },
  alianzas: { hoja: 'Alianzas', columnas: [['organizacion', 'Organización'], ['contacto', 'Contacto'], ['correo', 'Correo'], ['telefono', 'Teléfono'], ['tipo', 'Tipo de colaboración'], ['mensaje', 'Descripción']] },
  eventos: { hoja: 'Registros a eventos', columnas: [['evento', 'Evento'], ['fecha_evento', 'Fecha del evento'], ['nombre', 'Nombre'], ['correo', 'Correo'], ['telefono', 'Teléfono']] },
  mensajes: { hoja: 'Mensajes', columnas: [['asunto', 'Asunto'], ['nombre', 'Nombre'], ['correo', 'Correo'], ['articulo', 'Artículo'], ['mensaje', 'Mensaje']] },
};

// ---------- eventos ----------

// El sitio pide aquí los eventos. Nunca se envían los invitados ni los eventos marcados como privados.
function doGet() {
  try {
    const cache = CacheService.getScriptCache();
    const guardado = cache.get('eventos');
    if (guardado) return ContentService.createTextOutput(guardado).setMimeType(ContentService.MimeType.JSON);
    const texto = JSON.stringify({ ok: true, eventos: leerEventos() });
    try { cache.put('eventos', texto, 300); } catch (e) { /* demasiado grande para guardarlo; se lee cada vez */ }
    return ContentService.createTextOutput(texto).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    console.error(e);
    return responder({ ok: false, error: e.publico || 'No se pudo leer el calendario.' });
  }
}

function leerEventos() {
  const id = PropertiesService.getScriptProperties().getProperty('calendario');
  const calendario = id && CalendarApp.getCalendarById(id);
  if (!calendario) throw falla('No se encontró el calendario. Ejecuta la función "instalar" en Apps Script.');
  const dia = 24 * 60 * 60 * 1000, ahora = Date.now();
  const privados = [CalendarApp.Visibility.PRIVATE, CalendarApp.Visibility.CONFIDENTIAL];
  return calendario.getEvents(new Date(ahora - 730 * dia), new Date(ahora + 365 * dia))
    .filter((e) => privados.indexOf(e.getVisibility()) < 0)
    // De lo que se repite (juntas semanales, por ejemplo) solo interesa lo reciente.
    .filter((e) => !e.isRecurringEvent() || e.getEndTime().getTime() > ahora - 60 * dia)
    .slice(-400)
    .map(resumir);
}

function resumir(e) {
  const todoElDia = e.isAllDayEvent();
  // Google entrega los días completos en la zona del script, y el final es la medianoche del día siguiente.
  const zona = todoElDia ? Session.getScriptTimeZone() : ZONA;
  const inicio = todoElDia ? e.getAllDayStartDate() : e.getStartTime();
  const fin = todoElDia ? e.getAllDayEndDate() : e.getEndTime();
  const ultimo = new Date(Math.max(inicio.getTime(), fin.getTime() - 1));
  const fecha = Utilities.formatDate(inicio, zona, 'yyyy-MM-dd');
  const fechaFin = Utilities.formatDate(ultimo, zona, 'yyyy-MM-dd');
  return {
    titulo: e.getTitle(), fecha: fecha, fechaFin: fechaFin === fecha ? '' : fechaFin,
    hora: todoElDia ? '' : Utilities.formatDate(inicio, zona, 'HH:mm'),
    horaFin: todoElDia ? '' : Utilities.formatDate(fin, zona, 'HH:mm'),
    lugar: e.getLocation() || '', descripcion: (e.getDescription() || '').slice(0, MAX_TEXTO),
    repite: e.isRecurringEvent(),
  };
}

// ---------- formularios ----------

function doPost(peticion) {
  try {
    const datos = JSON.parse(peticion.postData.contents);
    if (datos.accion) {
      if (!Object.prototype.hasOwnProperty.call(ACCIONES, datos.accion)) throw falla('Acción desconocida.');
      return responder(Object.assign({ ok: true }, ACCIONES[datos.accion](datos)));
    }
    const formulario = Object.prototype.hasOwnProperty.call(FORMULARIOS, datos.formulario) && FORMULARIOS[datos.formulario];
    if (!formulario || !/^\S+@\S+\.\S+$/.test(datos.correo || '')) throw falla('Faltan datos.');
    delete datos.formulario;
    const limpios = {};
    Object.keys(datos).slice(0, 20).forEach((k) => { limpios[k.slice(0, 40)] = String(datos[k]).slice(0, MAX_TEXTO); });
    guardar(formulario, limpios);
    avisar(formulario, limpios);
    return responder({ ok: true });
  } catch (e) {
    console.error(e);
    return responder(Object.assign({ ok: false, error: e.publico || 'No se pudo completar. Intenta de nuevo.' }, e.extra));
  }
}

function guardar(formulario, datos) {
  const candado = LockService.getScriptLock();
  candado.waitLock(20000);
  try {
    const cache = CacheService.getScriptCache();
    const cuenta = Number(cache.get('envios') || 0) + 1;
    if (cuenta > MAX_POR_HORA) throw falla('Hay demasiados envíos en este momento. Intenta más tarde.');
    cache.put('envios', String(cuenta), 3600);

    const libro = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('hoja'));
    const hoja = pestana(libro, formulario);
    const titulos = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(String);
    const fila = titulos.map(() => '');
    // Cada dato va a la columna con su título, aunque hayan movido las columnas o agregado otras.
    const poner = (titulo, valor) => {
      let i = titulos.indexOf(titulo);
      if (i < 0) { i = titulos.length; titulos.push(titulo); hoja.getRange(1, i + 1).setValue(titulo).setFontWeight('bold'); }
      fila[i] = valor;
    };
    // El apóstrofo guarda todo como texto: conserva ceros y evita que alguien mande fórmulas.
    const texto = (v) => (v ? "'" + v : '');
    poner('Recibido', new Date());
    poner('Estado', 'Nuevo');
    const resto = Object.assign({}, datos);
    formulario.columnas.forEach((c) => { poner(c[1], texto(datos[c[0]])); delete resto[c[0]]; });
    const otros = Object.keys(resto).filter((k) => resto[k]).map((k) => k + ': ' + resto[k]).join('\n');
    if (otros) poner('Otros datos', texto(otros));
    hoja.getRange(hoja.getLastRow() + 1, 1, 1, fila.length).setValues([fila]);
    SpreadsheetApp.flush();
  } finally {
    candado.releaseLock();
  }
}

function pestana(libro, formulario) {
  let hoja = libro.getSheetByName(formulario.hoja);
  if (hoja && hoja.getLastRow() > 0) return hoja;
  hoja = hoja || libro.insertSheet(formulario.hoja);
  const titulos = ['Recibido', 'Estado'].concat(formulario.columnas.map((c) => c[1]));
  hoja.getRange(1, 1, 1, titulos.length).setValues([titulos]).setFontWeight('bold');
  hoja.setFrozenRows(1);
  hoja.getRange('A2:A').setNumberFormat('dd/mm/yyyy hh:mm');
  hoja.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Nuevo', 'En proceso', 'Listo'], true).setAllowInvalid(true).build());
  return hoja;
}

// Aviso por correo a la cuenta de la SOAC. Si se acaba la cuota diaria de Google, el registro ya quedó en la hoja.
function avisar(formulario, datos) {
  try {
    const cuerpo = Object.keys(datos).filter((k) => datos[k]).map((k) => {
      const c = formulario.columnas.find((x) => x[0] === k);
      return (c ? c[1] : k) + ': ' + datos[k];
    }).join('\n');
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(), replyTo: datos.correo,
      subject: '[SOAC] ' + formulario.hoja + ': ' + (datos.organizacion || datos.nombre || datos.correo).slice(0, 80).replace(/\s+/g, ' '),
      body: cuerpo + '\n\nTambién quedó guardado en la hoja "SOAC - Registros".',
    });
  } catch (e) { console.warn(e); }
}

// ---------- acceso al panel ----------

const REPO = 'jesusberumen/soac-sitio';
const RAMA = 'main';
const ROLES = ['administrador', 'editor'];
const HORAS_SESION = 6; // lo máximo que Google guarda en la memoria temporal

const ACCIONES = {
  entrar: entrar,
  salir: (d) => { CacheService.getScriptCache().remove('sesion:' + d.sesion); return {}; },
  accesos: (d) => { exigir(d, true); return resumenAccesos(); },
  guardarAcceso: guardarAcceso,
  guardarClave: guardarClave,
  publicar: publicar,
};

const propiedades = () => PropertiesService.getScriptProperties();
// La cuenta que instaló esto siempre es administradora y no se puede quitar: así nadie se queda fuera.
const duena = () => Session.getEffectiveUser().getEmail().toLowerCase();
const leerAccesos = () => JSON.parse(propiedades().getProperty('accesos') || '{}');
const rolDe = (correo) => (correo === duena() ? 'administrador' : leerAccesos()[correo] || '');

function entrar(d) {
  if (!CLIENTE_ID) throw falla('Falta el identificador de cliente en Apps Script. Copia de nuevo el código desde el panel.');
  if (typeof d.credencial !== 'string' || d.credencial.length > 5000) throw falla('Google no confirmó la cuenta.');
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credencial), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw falla('Google no confirmó la cuenta. Intenta de nuevo.');
  const t = JSON.parse(r.getContentText());
  const emisor = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (t.aud !== CLIENTE_ID || !emisor || !(Number(t.exp) * 1000 > Date.now()) || String(t.email_verified) !== 'true') throw falla('Google no confirmó la cuenta. Intenta de nuevo.');
  const correo = String(t.email).toLowerCase();
  // Google solo garantiza al dueño del correo en Gmail y en Google Workspace (hd).
  if (!/@(gmail|googlemail)\.com$/.test(correo) && !t.hd) throw falla('Entra con una cuenta de Gmail o de Google Workspace.', 'permiso');
  const rol = rolDe(correo);
  if (!rol) throw falla('La cuenta ' + correo + ' no tiene acceso. Pide a un administrador que la agregue.', 'permiso');
  const sesion = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  CacheService.getScriptCache().put('sesion:' + sesion, correo, HORAS_SESION * 3600);
  return { sesion: sesion, correo: correo, rol: rol };
}

// El rol se consulta en cada acción: quitar a alguien surte efecto de inmediato, aunque tenga el panel abierto.
function exigir(d, soloAdministrador) {
  const correo = /^[0-9a-f]{64}$/.test(d.sesion || '') && CacheService.getScriptCache().get('sesion:' + d.sesion);
  if (!correo) throw falla('Tu sesión terminó. Entra otra vez para continuar.', 'sesion');
  const rol = rolDe(correo);
  if (!rol) throw falla('Tu cuenta ya no tiene acceso al panel.', 'permiso');
  if (soloAdministrador && rol !== 'administrador') throw falla('Solo un administrador puede hacer esto.', 'permiso');
  return { correo: correo, rol: rol };
}

function resumenAccesos() {
  const a = leerAccesos(), p = propiedades();
  return {
    accesos: [{ correo: duena(), rol: 'administrador', fijo: true }].concat(Object.keys(a).filter((c) => c !== duena()).sort().map((c) => ({ correo: c, rol: a[c] }))),
    clave: !!p.getProperty('github'), vence: p.getProperty('githubVence') || '',
  };
}

// Con rol vacío, quita el acceso.
function guardarAcceso(d) {
  const quien = exigir(d, true);
  const correo = String(d.correo || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 200) throw falla('Revisa el correo.');
  if (d.rol && ROLES.indexOf(d.rol) < 0) throw falla('Ese tipo de acceso no existe.');
  if (correo === duena()) throw falla('La cuenta principal siempre es administradora.');
  const candado = LockService.getScriptLock();
  candado.waitLock(20000);
  try {
    const a = leerAccesos();
    if (d.rol) a[correo] = d.rol; else delete a[correo];
    if (JSON.stringify(a).length > 8500) throw falla('La lista de accesos está llena.');
    propiedades().setProperty('accesos', JSON.stringify(a));
  } finally { candado.releaseLock(); }
  anotar(quien, d.rol ? 'Dio acceso de ' + d.rol + ' a ' + correo : 'Quitó el acceso a ' + correo);
  return resumenAccesos();
}

// La clave de GitHub se queda guardada en Google. Ninguna respuesta la devuelve.
function guardarClave(d) {
  const quien = exigir(d, true);
  const clave = String(d.clave || '').trim();
  if (!/^[\w-]{20,300}$/.test(clave)) throw falla('Eso no parece una clave de GitHub.', 'clave');
  const r = github('/git/blobs', { cuerpo: { content: 'prueba', encoding: 'utf-8' }, clave: clave, respuesta: true }); // confirma que puede escribir
  const h = r.getHeaders(), nombre = Object.keys(h).find((k) => k.toLowerCase() === 'github-authentication-token-expiration');
  propiedades().setProperties({ github: clave, githubVence: nombre ? String(h[nombre]).slice(0, 10) : '' });
  anotar(quien, 'Cambió la clave de publicación');
  return resumenAccesos();
}

function anotar(quien, que) {
  try {
    const libro = SpreadsheetApp.openById(propiedades().getProperty('hoja'));
    let hoja = libro.getSheetByName('Historial');
    if (!hoja) { hoja = libro.insertSheet('Historial'); hoja.appendRow(['Fecha', 'Persona', 'Qué hizo']); hoja.setFrozenRows(1); }
    hoja.appendRow([new Date(), "'" + quien.correo, "'" + que]);
  } catch (e) { console.warn(e); }
}

// ---------- publicar en GitHub ----------

function github(ruta, o) {
  const op = o || {};
  const clave = op.clave || propiedades().getProperty('github');
  if (!clave) throw falla('Falta la clave de GitHub. Un administrador debe guardarla en la sección Google del panel.', 'falta-clave');
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + ruta, {
    method: op.metodo || (op.cuerpo ? 'post' : 'get'), muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + clave, Accept: op.crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
    payload: op.cuerpo ? JSON.stringify(op.cuerpo) : undefined,
  });
  const c = r.getResponseCode();
  if (c === 401 || c === 403 || c === 404) throw falla('GitHub no aceptó la clave de publicación: venció o le falta permiso. Un administrador debe guardar otra en la sección Google.', 'falta-clave');
  if (c === 409 || c === 422) throw falla('El sitio cambió mientras se publicaba. Pulsa Publicar otra vez.', 'choque');
  if (c === 429) throw falla('GitHub pide esperar un momento. Intenta de nuevo en unos minutos.', 'limite');
  if (c >= 300) throw falla('GitHub no respondió bien (error ' + c + '). Intenta de nuevo en unos minutos.', 'github');
  if (op.respuesta) return r;
  return op.crudo ? r.getContentText('UTF-8') : JSON.parse(r.getContentText('UTF-8'));
}

// Mismo cálculo que huella() en src/publicar.js.
function huella(contenido) {
  const t = JSON.stringify(contenido);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
}

const ABRE = '<script id="soac-contenido" type="application/json">';

function publicar(d) {
  const quien = exigir(d);
  const padre = github('/git/ref/heads/' + RAMA).object.sha;
  const html = github('/contents/index.html?ref=' + padre, { crudo: true });
  const desde = html.indexOf(ABRE) + ABRE.length, hasta = html.indexOf('</script>', desde);
  const actual = JSON.parse(html.slice(desde, hasta));
  if (!d.forzar && huella(actual) !== d.base) throw falla('El sitio publicado cambió desde que empezaste a editar.', 'conflicto', { reciente: actual });

  const contenido = d.contenido;
  if (!contenido || typeof contenido !== 'object' || Object.keys(actual).some((k) => !contenido[k] || Array.isArray(contenido[k]) !== Array.isArray(actual[k]))) throw falla('El contenido está incompleto. Recarga la página e intenta de nuevo.');
  // La conexión con Google decide quién entra: un editor no puede cambiarla, ni meter código en un enlace.
  if (quien.rol !== 'administrador') contenido.google = actual.google;
  const nuevas = [];
  JSON.stringify(contenido, (k, v) => {
    if (typeof v !== 'string') return v;
    if (/^(javascript|vbscript):/i.test(v.slice(0, 200).replace(/[\u0000-\u0020]/g, ''))) throw falla('Hay un enlace que no es válido: ' + v.slice(0, 40));
    if (FOTO.test(v) && nuevas.indexOf(v) < 0) nuevas.push(v);
    return v;
  });
  const rutas = new Map(), archivos = {};
  nuevas.forEach((dato) => {
    const partes = dato.match(FOTO);
    const sha = github('/git/blobs', { cuerpo: { content: partes[2], encoding: 'base64' } }).sha;
    const path = 'fotos/' + sha.slice(0, 16) + '.' + (partes[1] === 'jpeg' ? 'jpg' : partes[1]);
    rutas.set(dato, path);
    archivos[path] = { path: path, mode: '100644', type: 'blob', sha: sha };
  });
  const final = JSON.parse(JSON.stringify(contenido, (k, v) => (rutas.has(v) ? rutas.get(v) : v)));
  const cambiadas = Object.keys(final).filter((k) => JSON.stringify(final[k]) !== JSON.stringify(actual[k]));
  if (!cambiadas.length) return { contenido: final };

  const arbol = github('/git/trees', { cuerpo: { base_tree: github('/git/commits/' + padre).tree.sha, tree: Object.keys(archivos).map((k) => archivos[k]).concat([
    { path: 'src/contenido.json', mode: '100644', type: 'blob', content: JSON.stringify(final, null, 2) + '\n' },
    { path: 'index.html', mode: '100644', type: 'blob', content: armarHTML(html.slice(0, desde), final, html.slice(hasta)) },
  ]) } });
  const commit = github('/git/commits', { cuerpo: { message: 'Actualizar desde el panel: ' + cambiadas.join(', '), tree: arbol.sha, parents: [padre] } });
  github('/git/refs/heads/' + RAMA, { metodo: 'patch', cuerpo: { sha: commit.sha, force: false } });
  anotar(quien, 'Publicó cambios en: ' + cambiadas.join(', '));
  return { contenido: final };
}

const FOTO = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+\/=]+)$/;

// Cambia el contenido y los datos del encabezado; el código del sitio queda como está en GitHub.
// El resultado debe ser igual al de src/plantilla.js.
function armarHTML(antes, c, despues) {
  const attr = (t) => String(t || '').replace(/\s+/g, ' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const corte = antes.indexOf('<style id="soac-css">');
  const titulo = attr(c.sitio.nombre + ' · ' + c.sitio.nombreLargo), descripcion = attr(c.sitio.descripcionCorta);
  const foto = c.inicio.foto || '';
  const social = /^https:\/\/images\.unsplash\.com\//.test(foto) ? foto.split('?')[0] + '?w=1200&q=75&fm=jpg&fit=max' : foto;
  const lineas = {
    '<title>': '<title>' + titulo + '</title>',
    '<meta name="description"': '<meta name="description" content="' + descripcion + '">',
    '<meta property="og:title"': '<meta property="og:title" content="' + titulo + '">',
    '<meta property="og:description"': '<meta property="og:description" content="' + descripcion + '">\n'
      + (foto.indexOf('http') === 0 ? '<meta property="og:image" content="' + attr(social) + '">\n<meta name="twitter:card" content="summary_large_image">' : ''),
    '<meta name="theme-color"': '<meta name="theme-color" content="' + attr(c.sitio.colores.marino) + '">\n'
      + (c.sitio.logo ? '<link rel="icon" href="' + attr(c.sitio.logo) + '">' : ''),
  };
  // Los campos de una sola línea no llevan saltos; por eso se puede trabajar línea por línea.
  const cabeza = antes.slice(0, corte).split('\n')
    .filter((l) => l && !/^<meta property="og:image"|^<meta name="twitter:card"|^<link rel="icon"/.test(l))
    .map((l) => { const k = Object.keys(lineas).find((x) => l.indexOf(x) === 0); return k ? lineas[k] : l; }).join('\n') + '\n';
  return cabeza + antes.slice(corte) + '\n' + JSON.stringify(c, null, 2).replace(/</g, '\\u003c') + '\n' + despues;
}

// ---------- utilidades ----------

// "tipo" le dice al panel qué hacer: pedir que entre de nuevo, avisar de un conflicto, etc.
function falla(mensaje, tipo, extra) {
  const e = new Error(mensaje);
  e.publico = mensaje;
  e.extra = Object.assign({ tipo: tipo || 'google' }, extra);
  return e;
}
function responder(datos) { return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON); }

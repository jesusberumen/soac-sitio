/**
 * SOAC: conexión del sitio con Google.
 * Se pega en script.google.com con la cuenta de la SOAC. Los pasos están en el panel del sitio, sección "Google".
 *
 * - Los eventos del calendario "Eventos SOAC (sitio web)" se muestran en el sitio.
 * - Lo que la gente envía en los formularios se guarda en la hoja "SOAC - Registros".
 */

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
    return responder({ ok: false, error: e.publico || 'No se pudo guardar.' });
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

// ---------- utilidades ----------

function falla(mensaje) { const e = new Error(mensaje); e.publico = mensaje; return e; }
function responder(datos) { return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON); }

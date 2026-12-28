/**
 * OPCIONAL: mostrar en el sitio los eventos de un calendario de Google.
 * Se agrega como segundo archivo en el mismo proyecto de Apps Script que Codigo.gs. Después se ejecuta
 * "conectarCalendario" y se publica una versión nueva de la implementación.
 */
function conectarCalendario() {
  const p = PropertiesService.getScriptProperties();
  let calendario = p.getProperty('calendario') && CalendarApp.getCalendarById(p.getProperty('calendario'));
  if (!calendario) {
    calendario = CalendarApp.createCalendar('Eventos SOAC (sitio web)', {
      timeZone: ZONA, summary: 'Lo que se agrega aquí aparece en el sitio de la SOAC.',
    });
    p.setProperty('calendario', calendario.getId());
  }
  console.log('Calendario listo: ' + calendario.getName());
}

// Nunca se envían los invitados ni los eventos marcados como privados.
function leerEventos() {
  const id = PropertiesService.getScriptProperties().getProperty('calendario');
  const calendario = id && CalendarApp.getCalendarById(id);
  if (!calendario) throw falla('No se encontró el calendario. Ejecuta la función "conectarCalendario" en Apps Script.');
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

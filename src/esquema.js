// Describe qué campos puede editar el admin en cada sección.
// Para agregar un campo nuevo al panel basta con añadirlo aquí
// y usarlo en la página correspondiente.

const texto = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'texto', ...extra });
const parrafo = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'parrafo', ...extra });
const imagen = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'imagen' });
const fecha = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'fecha' });
const lista = (clave, etiqueta, campos, nuevo, extra = {}) => ({ clave, etiqueta, tipo: 'lista', campos, nuevo, ...extra });
const frases = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'frases' });
const opciones = (clave, etiqueta, valores) => ({ clave, etiqueta, tipo: 'opciones', valores });

export const ESTADOS_PROYECTO = ['En diseño', 'En manufactura', 'En pruebas', 'Concluido', 'En pausa'];
export const TIPOS_EVENTO = ['Reclutamiento', 'Taller', 'Conferencia', 'Visita industrial', 'Competencia', 'Vuelo de prueba', 'Social'];

export const SECCIONES = [
  {
    clave: 'inicio', nombre: 'Inicio', campos: [
      texto('etiqueta', 'Texto pequeño sobre el título'),
      texto('titulo', 'Título principal'),
      parrafo('subtitulo', 'Texto de presentación'),
      texto('botonPrincipal', 'Botón para estudiantes'),
      texto('botonSecundario', 'Botón para organizaciones'),
      texto('aviso', 'Aviso destacado (déjalo vacío para ocultarlo)'),
      lista('cifras', 'Cifras', [texto('valor', 'Número'), texto('etiqueta', 'Descripción')], { valor: '', etiqueta: '' }, { titulo: (c) => `${c.valor} ${c.etiqueta}` }),
    ],
  },
  {
    clave: 'nosotros', nombre: 'Nosotros', campos: [
      texto('titulo', 'Título'),
      parrafo('texto', 'Historia (separa párrafos con una línea vacía)', { filas: 8 }),
      parrafo('mision', 'Misión'),
      parrafo('vision', 'Visión'),
      imagen('foto', 'Foto principal'), texto('creditoFoto', 'Crédito de la foto'),
      frases('valores', 'Valores'),
      lista('directiva', 'Mesa directiva', [texto('nombre', 'Nombre'), texto('cargo', 'Cargo'), texto('carrera', 'Carrera y semestre'), imagen('foto', 'Foto')],
        { nombre: '', cargo: '', carrera: '', foto: '' }, { titulo: (p) => `${p.cargo || 'Sin cargo'}: ${p.nombre}` }),
    ],
  },
  {
    clave: 'proyectos', nombre: 'Proyectos', esLista: true,
    campos: [texto('titulo', 'Nombre del proyecto'), texto('area', 'Área'), opciones('estado', 'Estado', ESTADOS_PROYECTO), parrafo('resumen', 'Descripción'), texto('lider', 'Responsable'), imagen('imagen', 'Imagen'), texto('credito', 'Crédito de la foto (autor y licencia, si no es propia)')],
    nuevo: { titulo: 'Proyecto nuevo', area: '', estado: 'En diseño', resumen: '', lider: '', imagen: '', credito: '' },
    titulo: (p) => p.titulo,
  },
  {
    clave: 'eventos', nombre: 'Eventos', esLista: true, ordenar: (a, b) => (a.fecha || '').localeCompare(b.fecha || ''),
    campos: [texto('titulo', 'Nombre del evento'), fecha('fecha', 'Fecha'), { clave: 'hora', etiqueta: 'Hora', tipo: 'hora' }, texto('lugar', 'Lugar'),
      opciones('tipo', 'Tipo', TIPOS_EVENTO), parrafo('descripcion', 'Descripción'), texto('enlace', 'Enlace de registro (opcional)', { tipoInput: 'url' })],
    nuevo: { titulo: 'Evento nuevo', fecha: new Date().toISOString().slice(0, 10), hora: '', lugar: '', tipo: 'Taller', descripcion: '', enlace: '' },
    titulo: (e) => `${e.fecha} · ${e.titulo}`,
  },
  {
    clave: 'comunidad', nombre: 'Comunidad', campos: [
      texto('titulo', 'Título'),
      parrafo('texto', 'Texto'),
      imagen('foto', 'Foto'), texto('creditoFoto', 'Crédito de la foto'),
      lista('areas', 'Áreas o equipos', [texto('nombre', 'Nombre'), parrafo('descripcion', 'Descripción')], { nombre: '', descripcion: '' }, { titulo: (a) => a.nombre }),
      frases('requisitos', 'Requisitos para unirse'),
    ],
  },
  {
    clave: 'alianzas', nombre: 'Alianzas', campos: [
      texto('titulo', 'Título'),
      parrafo('texto', 'Texto'),
      frases('ofrecemos', 'Qué ofrecemos a las organizaciones'),
      lista('socios', 'Aliados y patrocinadores', [texto('nombre', 'Nombre'), texto('tipo', 'Tipo de alianza'), imagen('logo', 'Logotipo'), texto('url', 'Sitio web', { tipoInput: 'url' })],
        { nombre: '', tipo: 'Patrocinio', logo: '', url: '' }, { titulo: (s) => s.nombre }),
    ],
  },
  {
    clave: 'galeria', nombre: 'Galería', esLista: true,
    campos: [imagen('imagen', 'Foto'), texto('pie', 'Pie de foto'), texto('credito', 'Crédito de la foto (autor y licencia, si no es propia)'), fecha('fecha', 'Fecha')],
    nuevo: { imagen: '', pie: '', credito: '', fecha: new Date().toISOString().slice(0, 10) },
    titulo: (g) => g.pie || 'Foto sin pie',
  },
  {
    clave: 'contacto', nombre: 'Contacto', campos: [
      texto('titulo', 'Título'), parrafo('texto', 'Texto'), texto('direccion', 'Dirección'), texto('horario', 'Horario de atención'),
    ],
  },
  {
    clave: 'sitio', nombre: 'Ajustes', campos: [
      texto('nombre', 'Siglas'), texto('nombreLargo', 'Nombre completo'), texto('institucion', 'Institución'), texto('ciudad', 'Ciudad'),
      parrafo('descripcionCorta', 'Descripción para buscadores y pie de página'),
      texto('correo', 'Correo que recibe los formularios', { tipoInput: 'email' }), texto('telefono', 'Teléfono'),
      texto('formularioEndpoint', 'Dirección de Formspree u otro servicio (opcional). Si está vacío, los formularios abren el correo del visitante.', { tipoInput: 'url' }),
      lista('redes', 'Redes sociales', [texto('red', 'Red'), texto('url', 'Enlace', { tipoInput: 'url' })], { red: '', url: '' }, { titulo: (r) => r.red }),
      texto('claveAdmin', 'Contraseña del panel'),
    ],
  },
];

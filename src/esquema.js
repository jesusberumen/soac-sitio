// Describe qué campos puede editar el admin en cada sección.
// Para agregar un campo nuevo al panel basta con añadirlo aquí
// y usarlo en la página correspondiente.

const texto = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'texto', ...extra });
const parrafo = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'parrafo', ...extra });
const imagen = (clave, etiqueta, medida = '1400 × 933 px', ancho = 1400) => ({ clave, etiqueta, tipo: 'imagen', medida, ancho });
const color = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'color' });
const grupo = (clave, etiqueta, campos) => ({ clave, etiqueta, tipo: 'grupo', campos });
const PORTADA = '1920 × 1080 px';
const credito = texto('credito', 'Crédito de la foto (autor y licencia, si no es propia)');
const puntos = (clave, etiqueta) => lista(clave, etiqueta, [texto('titulo', 'Título'), parrafo('texto', 'Texto')], { titulo: '', texto: '' }, { titulo: (x) => x.titulo });
const fecha = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'fecha' });
const lista = (clave, etiqueta, campos, nuevo, extra = {}) => ({ clave, etiqueta, tipo: 'lista', campos, nuevo, ...extra });
const frases = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'frases' });
const opciones = (clave, etiqueta, valores) => ({ clave, etiqueta, tipo: 'opciones', valores });

export const ESTADOS_PROYECTO = ['Propuesta', 'En diseño', 'En manufactura', 'En pruebas', 'Concluido', 'En pausa'];
export const TIPOS_EVENTO = ['Voluntariado', 'Conferencia', 'Social', 'Taller', 'Visita industrial', 'Congreso', 'Competencia', 'Reclutamiento'];

// Título, texto y foto que van arriba de cada página. El panel los muestra al inicio de la sección con la misma clave.
export const CAMPOS_ENCABEZADO = [texto('titulo', 'Título de la página'), parrafo('texto', 'Texto breve', { filas: 2 }), imagen('foto', 'Foto del encabezado', PORTADA, 1920)];

export const SECCIONES = [
  {
    clave: 'inicio', nombre: 'Inicio', campos: [
      texto('titulo', 'Título principal'),
      parrafo('subtitulo', 'Subtítulo'),
      imagen('foto', 'Foto de portada', PORTADA, 1920),
      texto('botonPrincipal', 'Botón principal (baja a Quiénes somos)'),
      texto('botonSecundario', 'Botón secundario (lleva a Alianzas)'),
      texto('aviso', 'Aviso destacado (déjalo vacío para ocultarlo)'),
      texto('trayectoriaTitulo', 'Título de la sección Quiénes somos'),
    ],
  },
  {
    clave: 'nosotros', nombre: 'Quiénes Somos', campos: [
      parrafo('texto', 'Presentación (separa párrafos con una línea vacía)', { filas: 8 }),
      imagen('foto', 'Foto junto a la presentación'), texto('creditoFoto', 'Crédito de la foto'),
      parrafo('mision', 'Misión', { filas: 6 }),
      parrafo('vision', 'Visión', { filas: 6 }),
      texto('colaborarTitulo', 'Título de “¿Por qué colaborar?”'),
      puntos('colaborar', 'Razones para colaborar'),
      lista('directiva', 'Mesa directiva', [texto('nombre', 'Nombre'), texto('cargo', 'Cargo'), imagen('foto', 'Foto', '800 × 800 px, cuadrada', 800)],
        { nombre: '', cargo: '', foto: '' }, { titulo: (p) => `${p.cargo || 'Sin cargo'}: ${p.nombre}` }),
    ],
  },
  {
    clave: 'ejes', nombre: 'Ejes', esLista: true,
    campos: [texto('titulo', 'Nombre del eje'), parrafo('texto', 'Descripción', { filas: 6 }), imagen('imagen', 'Foto'), credito],
    nuevo: { titulo: 'Eje nuevo', texto: '', imagen: '', credito: '' },
    titulo: (e) => e.titulo,
  },
  {
    clave: 'proyectos', nombre: 'Proyectos', esLista: true,
    campos: [texto('titulo', 'Nombre del proyecto'), texto('area', 'Área'), opciones('estado', 'Estado', ESTADOS_PROYECTO), parrafo('resumen', 'Descripción'), texto('lider', 'Responsable'), imagen('imagen', 'Imagen'), credito],
    nuevo: { titulo: 'Proyecto nuevo', area: '', estado: 'Propuesta', resumen: '', lider: '', imagen: '', credito: '' },
    titulo: (p) => p.titulo,
  },
  {
    clave: 'eventos', nombre: 'Eventos', esLista: true, ordenar: (a, b) => (b.fecha || '').localeCompare(a.fecha || ''),
    campos: [texto('titulo', 'Nombre del evento'), fecha('fecha', 'Fecha'), fecha('fechaFin', 'Último día (solo si dura más de uno)'), { clave: 'hora', etiqueta: 'Hora', tipo: 'hora' }, texto('lugar', 'Lugar'),
      opciones('tipo', 'Tipo', TIPOS_EVENTO), parrafo('descripcion', 'Descripción'), opciones('registro', 'Registro en el sitio (la gente se anota con su nombre y correo)', ['Cerrado', 'Abierto']),
      texto('enlace', 'Enlace de registro externo (solo si usas otra página)', { tipoInput: 'url' }),
      imagen('imagen', 'Foto principal'), credito,
      lista('fotos', 'Galería del evento', [imagen('imagen', 'Foto'), texto('pie', 'Pie de foto')], { imagen: '', pie: '' }, { titulo: (f) => f.pie || 'Foto sin pie' })],
    nuevo: { titulo: 'Evento nuevo', fecha: new Date().toISOString().slice(0, 10), fechaFin: '', hora: '', lugar: '', tipo: 'Conferencia', descripcion: '', registro: 'Cerrado', enlace: '', imagen: '', credito: '', fotos: [] },
    titulo: (e) => `${e.fecha} · ${e.titulo}`,
  },
  {
    clave: 'comunidad', nombre: 'Comunidad', campos: [
      parrafo('texto', 'Introducción', { filas: 8 }),
      imagen('foto', 'Foto'),
      lista('areas', 'Áreas', [texto('nombre', 'Nombre'), parrafo('descripcion', 'Descripción')], { nombre: '', descripcion: '' }, { titulo: (a) => a.nombre }),
      puntos('requisitos', 'Requisitos'),
    ],
  },
  {
    clave: 'alianzas', nombre: 'Alianzas', campos: [
      texto('titulo', 'Título de la invitación'),
      parrafo('texto', 'Texto', { filas: 6 }),
      imagen('foto', 'Foto de la invitación en Inicio'),
      puntos('ofrecemos', 'Qué ofrecemos'),
      lista('socios', 'Aliados y patrocinadores', [texto('nombre', 'Nombre'), texto('tipo', 'Tipo de alianza'), imagen('logo', 'Logotipo', '600 px de ancho, PNG transparente', 600), texto('url', 'Sitio web', { tipoInput: 'url' })],
        { nombre: '', tipo: 'Patrocinio', logo: '', url: '' }, { titulo: (s) => s.nombre }),
    ],
  },
  {
    clave: 'galeria', nombre: 'Galería', esLista: true,
    campos: [imagen('imagen', 'Foto', '1600 × 1067 px', 1600), texto('pie', 'Pie de foto'), texto('album', 'Álbum (por ejemplo: Airsho 2026)'), credito, fecha('fecha', 'Fecha (opcional)')],
    nuevo: { imagen: '', pie: '', album: '', credito: '', fecha: '' },
    titulo: (g) => g.pie || 'Foto sin pie',
  },
  {
    clave: 'merchandising', nombre: 'Merchandising', campos: [
      parrafo('texto', 'Texto cuando todavía no hay artículos'),
      lista('productos', 'Artículos', [texto('nombre', 'Nombre'), texto('precio', 'Precio (por ejemplo: $250 MXN)'), parrafo('descripcion', 'Descripción, tallas o colores'), imagen('imagen', 'Foto', '1000 × 1000 px, cuadrada', 1000), opciones('estado', 'Estado', ['Disponible', 'Próximamente', 'Agotado'])],
        { nombre: 'Artículo nuevo', precio: '', descripcion: '', imagen: '', estado: 'Disponible' }, { titulo: (p) => p.nombre }),
    ],
  },
  {
    clave: 'instagram', nombre: 'Instagram', campos: [
      texto('titulo', 'Título'), texto('perfil', 'Enlace del perfil', { tipoInput: 'url' }),
      texto('conexion', 'Conexión automática: dirección del feed JSON de behold.so (feeds.behold.so/…). Con ella, las fotos se actualizan solas.', { tipoInput: 'url' }),
      lista('fotos', 'Fotos que se muestran sin conexión automática', [imagen('imagen', 'Foto', '900 × 600 px', 900), texto('pie', 'Qué se ve en la foto'), texto('enlace', 'Enlace de la publicación', { tipoInput: 'url' })],
        { imagen: '', pie: '', enlace: '' }, { titulo: (f) => f.pie || 'Foto sin descripción' }),
    ],
  },
  { clave: 'contacto', nombre: 'Contacto', campos: [texto('direccion', 'Dirección'), texto('horario', 'Horario de atención')] },
  { clave: 'google', nombre: 'Google', campos: [texto('clienteId', 'Identificador de cliente (termina en .apps.googleusercontent.com)'), texto('conexion', 'Dirección de la aplicación web (termina en /exec)', { tipoInput: 'url' })] },
  {
    clave: 'sitio', nombre: 'Ajustes', campos: [
      imagen('logo', 'Logotipo', '600 × 600 px, PNG transparente', 600),
      grupo('colores', 'Colores del sitio', [color('marino', 'Fondo oscuro'), color('dorado', 'Color de acento'), color('cielo', 'Color secundario')]),
      texto('nombre', 'Siglas'), texto('nombreLargo', 'Nombre completo'), texto('institucion', 'Institución'), texto('ciudad', 'Ciudad'),
      parrafo('descripcionCorta', 'Descripción para buscadores y pie de página'),
      texto('creditoFotos', 'Créditos de fotografía (pie de página)'),
      texto('correo', 'Correo que recibe los formularios', { tipoInput: 'email' }), texto('telefono', 'Teléfono'),
      texto('formularioEndpoint', 'Dirección de Formspree u otro servicio (opcional). No se usa si ya conectaste Google. Si ambos están vacíos, los formularios abren el correo del visitante.', { tipoInput: 'url' }),
      lista('redes', 'Redes sociales', [texto('red', 'Red'), texto('url', 'Enlace', { tipoInput: 'url' })], { red: '', url: '' }, { titulo: (r) => r.red }),
      texto('claveAdmin', 'Contraseña del panel'),
    ],
  },
];

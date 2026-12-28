// Describe el contenido editable: los campos de cada elemento de una lista (ventana de detalles),
// los Ajustes y las secciones de cada página. Un campo nuevo se agrega aquí y se usa en paginas.jsx.
// Los textos y fotos sueltos se editan en la página y no necesitan estar aquí.

const texto = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'texto', ...extra });
const parrafo = (clave, etiqueta, extra = {}) => ({ clave, etiqueta, tipo: 'parrafo', ...extra });
const imagen = (clave, etiqueta, medida = '1400 × 933 px o más') => ({ clave, etiqueta, tipo: 'imagen', medida });
const color = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'color' });
const grupo = (clave, etiqueta, campos) => ({ clave, etiqueta, tipo: 'grupo', campos });
const credito = texto('credito', 'Crédito de la foto (autor y licencia, si no es propia)');
const puntos = (clave, etiqueta) => lista(clave, etiqueta, [texto('titulo', 'Título'), parrafo('texto', 'Texto')], { titulo: '', texto: '' }, { titulo: (x) => x.titulo });
const fecha = (clave, etiqueta) => ({ clave, etiqueta, tipo: 'fecha' });
const lista = (clave, etiqueta, campos, nuevo, extra = {}) => ({ clave, etiqueta, tipo: 'lista', campos, nuevo, ...extra });
const opciones = (clave, etiqueta, valores) => ({ clave, etiqueta, tipo: 'opciones', valores });

const ESTADOS_PROYECTO = ['Propuesta', 'En diseño', 'En manufactura', 'En pruebas', 'Concluido', 'En pausa'];
const TIPOS_EVENTO = ['Voluntariado', 'Conferencia', 'Social', 'Taller', 'Visita industrial', 'Congreso', 'Competencia', 'Reclutamiento'];

export const SECCIONES = [
  { clave: 'inicio', nombre: 'Inicio' },
  {
    clave: 'nosotros', nombre: 'Quiénes Somos', campos: [
      puntos('colaborar', 'Razones para colaborar'),
      lista('directiva', 'Mesa directiva', [texto('nombre', 'Nombre'), texto('cargo', 'Cargo'), imagen('foto', 'Foto', '800 × 800 px, cuadrada')],
        { nombre: '', cargo: '', foto: '' }, { titulo: (p) => `${p.cargo || 'Sin cargo'}: ${p.nombre}` }),
    ],
  },
  {
    clave: 'ejes', nombre: 'Ejes',
    campos: [texto('titulo', 'Nombre del eje'), parrafo('texto', 'Descripción', { filas: 6 }), imagen('imagen', 'Foto'), credito],
    nuevo: { titulo: 'Eje nuevo', texto: '', imagen: '', credito: '' },
    titulo: (e) => e.titulo,
  },
  {
    clave: 'proyectos', nombre: 'Proyectos',
    campos: [texto('titulo', 'Nombre del proyecto'), texto('area', 'Área'), opciones('estado', 'Estado', ESTADOS_PROYECTO), parrafo('resumen', 'Descripción'), texto('lider', 'Responsable'), imagen('imagen', 'Imagen'), credito],
    nuevo: { titulo: 'Proyecto nuevo', area: '', estado: 'Propuesta', resumen: '', lider: '', imagen: '', credito: '' },
    titulo: (p) => p.titulo,
  },
  {
    clave: 'eventos', nombre: 'Eventos',
    campos: [texto('titulo', 'Nombre del evento'), fecha('fecha', 'Fecha'), fecha('fechaFin', 'Último día (solo si dura más de uno)'), { clave: 'hora', etiqueta: 'Hora', tipo: 'hora' }, texto('lugar', 'Lugar'),
      opciones('tipo', 'Tipo', TIPOS_EVENTO), parrafo('descripcion', 'Descripción'), texto('enlace', 'Enlace de registro (opcional)', { tipoInput: 'url' }),
      imagen('imagen', 'Foto principal'), credito,
      lista('fotos', 'Galería del evento', [imagen('imagen', 'Foto'), texto('pie', 'Pie de foto')], { imagen: '', pie: '' }, { titulo: (f) => f.pie || 'Foto sin pie' })],
    nuevo: { titulo: 'Evento nuevo', fecha: '', fechaFin: '', hora: '', lugar: '', tipo: 'Conferencia', descripcion: '', enlace: '', imagen: '', credito: '', fotos: [] },
    titulo: (e) => e.titulo,
  },
  {
    clave: 'comunidad', nombre: 'Comunidad', campos: [
      lista('areas', 'Áreas', [texto('nombre', 'Nombre'), parrafo('descripcion', 'Descripción')], { nombre: '', descripcion: '' }, { titulo: (a) => a.nombre }),
      puntos('requisitos', 'Requisitos'),
    ],
  },
  {
    clave: 'alianzas', nombre: 'Alianzas', campos: [
      puntos('ofrecemos', 'Qué ofrecemos'),
      lista('socios', 'Aliados y patrocinadores', [texto('nombre', 'Nombre'), texto('tipo', 'Tipo de alianza'), imagen('logo', 'Logotipo', '600 px de ancho, PNG transparente'), texto('url', 'Sitio web', { tipoInput: 'url' })],
        { nombre: '', tipo: 'Patrocinio', logo: '', url: '' }, { titulo: (s) => s.nombre }),
    ],
  },
  {
    clave: 'galeria', nombre: 'Galería',
    campos: [imagen('imagen', 'Foto', '1600 × 1067 px'), texto('pie', 'Pie de foto'), texto('album', 'Álbum (por ejemplo: Airsho 2026)'), credito, fecha('fecha', 'Fecha (opcional)')],
    nuevo: { imagen: '', pie: '', album: '', credito: '', fecha: '' },
    titulo: (g) => g.pie || 'Foto sin pie',
  },
  {
    clave: 'merchandising', nombre: 'Merchandising', campos: [
      lista('productos', 'Artículos', [texto('nombre', 'Nombre'), texto('precio', 'Precio (por ejemplo: $250 MXN)'), parrafo('descripcion', 'Descripción, tallas o colores'), imagen('imagen', 'Foto', '1000 × 1000 px, cuadrada'), opciones('estado', 'Estado', ['Disponible', 'Próximamente', 'Agotado'])],
        { nombre: 'Artículo nuevo', precio: '', descripcion: '', imagen: '', estado: 'Disponible' }, { titulo: (p) => p.nombre }),
    ],
  },
  {
    clave: 'instagram', nombre: 'Instagram', campos: [
      texto('perfil', 'Enlace del perfil', { tipoInput: 'url' }),
      texto('conexion', 'Conexión automática: dirección del feed JSON de behold.so (feeds.behold.so/…). Con ella, las fotos se actualizan solas.', { tipoInput: 'url' }),
      lista('fotos', 'Fotos que se muestran sin conexión automática', [imagen('imagen', 'Foto', '900 × 600 px'), texto('pie', 'Qué se ve en la foto'), texto('enlace', 'Enlace de la publicación', { tipoInput: 'url' })],
        { imagen: '', pie: '', enlace: '' }, { titulo: (f) => f.pie || 'Foto sin descripción' }),
    ],
  },
  { clave: 'contacto', nombre: 'Contacto' },
  {
    clave: 'sitio', nombre: 'Ajustes', campos: [
      imagen('logo', 'Logotipo', '600 × 600 px, PNG transparente'),
      grupo('colores', 'Colores del sitio', [color('marino', 'Fondo oscuro'), color('dorado', 'Color de acento'), color('cielo', 'Color secundario')]),
      texto('nombre', 'Siglas'), texto('nombreLargo', 'Nombre completo'), texto('institucion', 'Institución'), texto('ciudad', 'Ciudad'),
      parrafo('descripcionCorta', 'Descripción para buscadores y pie de página'),
      texto('creditoFotos', 'Créditos de fotografía (pie de página)'),
      texto('correo', 'Correo que recibe los formularios', { tipoInput: 'email' }), texto('telefono', 'Teléfono'),
      texto('formularioEndpoint', 'Dirección de Formspree u otro servicio (opcional). Si está vacío, los formularios abren el correo del visitante.', { tipoInput: 'url' }),
      lista('redes', 'Redes sociales', [texto('red', 'Red'), texto('url', 'Enlace', { tipoInput: 'url' })], { red: '', url: '' }, { titulo: (r) => r.red }),
      texto('claveAdmin', 'Contraseña para editar'),
    ],
  },
];

// Secciones de cada página que se pueden ordenar y ocultar. Las claves son las de `partes` en paginas.jsx.
export const SECCIONES_PAGINA = {
  inicio: { presentacion: 'Quiénes somos y eventos', ejes: 'Ejes de trabajo', instagram: 'Instagram', empresas: 'Invitación a empresas' },
  nosotros: { presentacion: 'Presentación', mision: 'Misión y visión', colaborar: 'Por qué colaborar', directiva: 'Mesa directiva' },
  proyectos: { ejes: 'Ejes', proyectos: 'Proyectos' },
  eventos: { realizados: 'Eventos realizados', calendario: 'Calendario' },
  comunidad: { presentacion: 'Presentación', areas: 'Quiénes forman parte', requisitos: 'Requisitos', instagram: 'Instagram' },
  alianzas: { portal: 'Qué ofrecemos y formulario', socios: 'Aliados' },
  galeria: { fotos: 'Fotos', instagram: 'Instagram' },
  merchandising: { productos: 'Artículos', pedido: 'Pedidos' },
  contacto: { datos: 'Datos y formulario' },
  unete: { formulario: 'Formulario de registro' },
};

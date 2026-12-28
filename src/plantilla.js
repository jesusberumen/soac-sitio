// Plantilla del documento final. La usan build.mjs (al compilar)
// y el panel de admin (al descargar el sitio actualizado).
import { medida } from './fotos.js';

const CIERRE = '</' + 'script>';

export function escaparJSON(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

const attr = (t = '') => t.replace(/\s+/g, ' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function documentoHTML({ titulo, descripcion, imagen = '', css, contenido, js }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(titulo)}</title>
<meta name="description" content="${attr(descripcion)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="${attr(titulo)}">
<meta property="og:description" content="${attr(descripcion)}">
${imagen.startsWith('http') ? `<meta property="og:image" content="${attr(medida(imagen, 1200))}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="${attr(contenido.sitio.colores.marino)}">
${contenido.sitio.logo ? `<link rel="icon" href="${attr(contenido.sitio.logo)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap" rel="stylesheet">
<style id="soac-css">
${css}
</style>
</head>
<body>
<div id="root"></div>
<script id="soac-contenido" type="application/json">
${escaparJSON(contenido)}
${CIERRE}
<script id="soac-app">
${js}
${CIERRE}
</body>
</html>
`;
}

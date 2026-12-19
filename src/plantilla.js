// Plantilla del documento final. La usan build.mjs (al compilar)
// y el panel de admin (al descargar el sitio actualizado).
const CIERRE = '</' + 'script>';

export function escaparJSON(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

export function documentoHTML({ titulo, descripcion, css, contenido, js }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descripcion.replace(/"/g, '&quot;')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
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

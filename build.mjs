// Compila src/ en un solo archivo: index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { documentoHTML } from './src/plantilla.js';

const r = await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = ['src/estilos.css', 'src/editor/interfaz.css', 'src/editor/pagina.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
const contenido = JSON.parse(readFileSync('src/contenido.json', 'utf8'));

const html = documentoHTML({
  titulo: `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`,
  descripcion: contenido.sitio.descripcionCorta,
  imagen: contenido.inicio.foto, css, contenido, js,
});
writeFileSync('index.html', html); // el que publica GitHub Pages
console.log('index.html', Math.round(html.length / 1024), 'KB');

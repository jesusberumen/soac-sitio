// Compila src/ en un solo archivo: dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
const css = readFileSync('src/estilos.css', 'utf8');
const contenido = JSON.parse(readFileSync('src/contenido.json', 'utf8'));

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', documentoHTML({
  titulo: `${contenido.sitio.nombre} · ${contenido.sitio.nombreLargo}`,
  descripcion: contenido.sitio.descripcionCorta,
  css, contenido, js,
}));
console.log('dist/index.html', Math.round(readFileSync('dist/index.html').length / 1024), 'KB');

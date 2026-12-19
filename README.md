# Sitio de SOAC

Un solo archivo, `dist/index.html`, contiene todo el sitio: React, estilos, dibujos y contenido. Se puede subir a cualquier hosting estático (GitHub Pages, Netlify, Hostinger, el servidor de la universidad) o abrirse con doble clic.

## Cómo edita el admin (sin tocar código)

1. Abre el sitio y entra a `#/admin` (hay un enlace "Admin" en el pie de página).
2. Escribe la contraseña. La inicial es `soac2026`; cámbiala en Ajustes.
3. Aparece el botón naranja "Editar esta página". El panel abre la sección de la página en la que estás.
4. Edita textos, agrega o borra proyectos, eventos, fotos, integrantes de la directiva y aliados. Los cambios se ven al momento y se guardan en ese navegador.
5. Cuando termines, pulsa "Descargar sitio para publicar" y sube ese `index.html` a tu hosting en lugar del anterior. Hasta ese paso, solo tú ves los cambios.

"Respaldo (.json)" guarda una copia del contenido; "Cargar respaldo" la restaura en cualquier computadora.

## Formularios (registro, alianzas, contacto)

Sin configuración, cada formulario abre el correo del visitante con el mensaje ya escrito, dirigido al correo de Ajustes. Para recibirlos sin que el visitante use su correo, crea un formulario gratis en formspree.io y pega su dirección en Ajustes > "Dirección de Formspree".

## Límites que conviene saber

- La contraseña solo esconde el panel. Está dentro del archivo, así que no es seguridad real. Si algún día necesitan varios editores o cuentas, el siguiente paso es un backend (Supabase o Firebase).
- Las fotos subidas se reducen a 1400 px y viajan dentro del archivo. Con más de 30 o 40 fotos conviene subirlas a otro lado (Google Drive público, Imgur, el hosting) y pegar el enlace.

## Para quien programe

- `src/contenido.json`: contenido inicial.
- `src/esquema.js`: qué campos ve el admin en cada sección. Un campo nuevo se agrega ahí y se usa en `src/paginas.jsx`.
- `src/vectores.jsx`: dibujos SVG (perfil NACA 2412 calculado, avión en planta, turbofán, pista, rosa de rumbos).
- `src/estilos.css`: colores y fuentes en `:root`.
- Compilar: `npm install` y `npm run build` (genera `dist/index.html`).

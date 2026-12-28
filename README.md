# Sitio de SOAC

`index.html` contiene el sitio: React, estilos, dibujos y contenido. Las fotos subidas desde el panel van en `fotos/`. Se puede subir a cualquier hosting estático (GitHub Pages, Netlify, Hostinger, el servidor de la universidad) o abrirse con doble clic.

## Cómo se edita (sin tocar código)

1. Abre el sitio y entra a `#/admin` (hay un enlace "Admin" en el pie de página).
2. Escribe la contraseña. La inicial es `soac2026`; cámbiala en Ajustes.
3. Haz clic en un texto para escribir, o en una foto para cambiarla. También puedes soltar una foto encima.
4. Pasa el mouse sobre un elemento para ver sus controles: los puntos lo arrastran a otro lugar, las líneas abren sus detalles (fechas, estados, enlaces) y el bote lo quita. Las secciones completas se mueven, se ocultan o se agregan igual.
5. "Ver en celular" muestra cómo queda antes de publicar. "Deshacer" regresa cualquier cambio.
6. Pulsa "Publicar". La primera vez pide la clave de publicación. En uno o dos minutos el sitio queda actualizado para todos.

Lo que no has publicado se guarda en ese navegador. La letra, los tamaños y los márgenes no se tocan al editar, así que la página no se puede descuadrar. Los tres colores se cambian en Ajustes.

Si otra persona publicó mientras editabas, la publicación se detiene y te deja elegir entre abrir su versión (descarga antes un respaldo de la tuya) o publicar la tuya encima.

## Clave de publicación

La crea una sola vez el dueño de la cuenta de GitHub y se la pasa en privado a quien vaya a editar. Esa persona no necesita cuenta de GitHub.

1. Abre el enlace "Abre esta página de GitHub" de la ventana de publicar (o GitHub > Settings > Developer settings > Fine-grained tokens).
2. En "Repository access" elige "Only select repositories" y marca solo `soac-sitio`.
3. En permisos deja "Contents: Read and write". Genera la clave y cópiala; GitHub la muestra una sola vez.
4. Pégala al publicar.

Dura hasta un año. Quien la tenga puede cambiar cualquier archivo de este repositorio, así que no la escribas en el código, en el contenido ni en un grupo. Si se filtra o alguien deja de editar, bórrala en GitHub y crea otra. Publicar solo funciona con el sitio abierto en `https://`.

Cada publicación es un commit: para volver atrás, revierte ese commit en GitHub.

En Ajustes > "Copias de seguridad" se guarda una copia del contenido con sus fotos y se abre en cualquier computadora.

## Formularios (registro, alianzas, contacto)

Sin configuración, cada formulario abre el correo del visitante con el mensaje ya escrito, dirigido al correo de Ajustes. Para recibirlos sin que el visitante use su correo, crea un formulario gratis en formspree.io y pega su dirección en Ajustes > "Enlace de Formspree".

## Medidas de las fotos

Sube el original en alta resolución: se conservan hasta 3840 px por lado y el sitio entrega a cada visitante el tamaño que necesita. Acepta JPG, PNG, WebP y SVG; las fotos HEIC del iPhone solo abren en Safari, así que en otros navegadores conviértelas a JPG. Las medidas son las mínimas para que se vean bien. Es mejor enviar el original sin recortar y sin pasar por WhatsApp, que las comprime.

| Espacio | Medida mínima | Encuadre |
| --- | --- | --- |
| Portada de Inicio | 1920 × 1080 px | Se ve una franja ancha; avión completo y al centro |
| Encabezado de cada página (8) | 1920 × 1080 px | Se ve una franja ancha; sujeto al centro |
| Ejes (4), Quiénes Somos, Comunidad, Alianzas, proyectos | 1400 × 933 px (3:2) | Sujeto centrado |
| Evento, foto principal y galería | 1400 × 933 px (3:2) | De 6 a 12 fotos por evento |
| Galería general | 1600 × 1067 px (3:2) | Libre |
| Mesa directiva (8) | 800 × 800 px, cuadrada | Rostro y hombros, mismo fondo para todos |
| Merchandising | 1000 × 1000 px, cuadrada | Artículo completo, fondo liso |
| Logotipo | SVG, o PNG de 1000 × 1000 px transparente | Sin márgenes |

## Instagram

Las páginas de Inicio, Comunidad y Galería muestran hasta cuatro publicaciones con el diseño del sitio. Hay dos formas de llenarlas:

- A mano: agrega la foto en la página y pega el enlace de la publicación en sus detalles.
- Automática: crea una cuenta en behold.so, conecta @soac.mx (debe ser cuenta de empresa o de creador), crea un feed de tipo JSON y pega su dirección en Ajustes > Instagram. El plan gratuito entrega hasta 6 publicaciones.

## Límites que conviene saber

- La contraseña solo esconde el panel; cualquiera puede leerla en el código. Lo que protege el sitio es la clave de publicación, que nunca se guarda en el repositorio.
- Las fotos sin publicar viven en ese navegador. Si se borran sus datos, se pierden: publica seguido.
- El orden de los eventos sale de su fecha; no se arrastran.

## Para quien programe

- `src/contenido.json`: contenido publicado. El editor lo actualiza junto con `index.html`, así que haz `git pull` antes de cambiar algo y vuelve a compilar.
- `src/publicar.js`: guarda los cambios en GitHub. Si cambia el dueño o el nombre del repositorio, se ajusta ahí.
- `src/esquema.js`: campos de cada elemento, Ajustes y secciones de cada página.
- `src/paginas.jsx`: las páginas. `Texto`, `Lista`, `FotoPagina` y `Secciones` (en `src/editor/`) producen el HTML del visitante y, al editar, el mismo con sus controles.
- `src/editor/`: el editor. `borrador.js` guarda y deshace, `acciones.js` tiene lo que se puede hacer, `editor.jsx` arma la barra y las ventanas.
- `src/almacen.js`: prepara las fotos y las guarda en el navegador hasta publicarlas.
- `src/vectores.jsx`: dibujos SVG (perfil NACA 2412 calculado, avión en planta, turbofán, rosa de rumbos).
- `src/piezas.jsx`: fotos, encabezados, visor, Instagram y formularios.
- `src/estilos.css`: estilos. Los tres colores de marca salen del logotipo y se cambian en Ajustes.
- Compilar: `npm install` y `npm run build` (genera `index.html` en la raíz, que es el que publica GitHub Pages).
- Probar: `npm test`, después de compilar. Necesita Playwright instalado (`npm i -g playwright && playwright install chromium`).

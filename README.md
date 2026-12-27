# Sitio de SOAC

Un solo archivo, `index.html`, contiene todo el sitio: React, estilos, dibujos y contenido. Se puede subir a cualquier hosting estático (GitHub Pages, Netlify, Hostinger, el servidor de la universidad) o abrirse con doble clic.

## Cómo edita el admin (sin tocar código)

1. Abre el sitio y entra a `#/admin` (hay un enlace "Admin" en el pie de página).
2. Escribe la contraseña. La inicial es `soac2026`; cámbiala en Ajustes.
3. Aparece el botón "Editar esta página". El panel abre la sección de la página en la que estás.
4. Edita textos, agrega o borra proyectos, eventos, fotos, integrantes de la directiva y aliados. Los cambios se ven al momento y se guardan en ese navegador.
5. Cuando termines, pulsa "Descargar sitio para publicar" y sube ese `index.html` a tu hosting en lugar del anterior. Hasta ese paso, solo tú ves los cambios.

"Respaldo (.json)" guarda una copia del contenido; "Cargar respaldo" la restaura en cualquier computadora.

## Formularios (registro, alianzas, contacto)

Sin configuración, cada formulario abre el correo del visitante con el mensaje ya escrito, dirigido al correo de Ajustes. Para recibirlos sin que el visitante use su correo, crea un formulario gratis en formspree.io y pega su dirección en Ajustes > "Dirección de Formspree".

## Medidas de las fotos

JPG, horizontales salvo que se indique. Es mejor enviar el original sin recortar y sin pasar por WhatsApp, que las comprime.

| Espacio | Medida | Peso máximo | Encuadre |
| --- | --- | --- | --- |
| Portada de Inicio | 1920 × 1080 px | 500 KB | Se ve una franja ancha; avión completo y al centro |
| Encabezado de cada página (8) | 1920 × 1080 px | 400 KB | Se ve una franja ancha; sujeto al centro |
| Ejes (4), Quiénes Somos, Comunidad, Alianzas, proyectos | 1400 × 933 px (3:2) | 300 KB | Sujeto centrado |
| Evento, foto principal y galería | 1400 × 933 px (3:2) | 300 KB | De 6 a 12 fotos por evento |
| Galería general | 1600 × 1067 px (3:2) | 350 KB | Libre |
| Mesa directiva (8) | 800 × 800 px, cuadrada | 150 KB | Rostro y hombros, mismo fondo para todos |
| Merchandising | 1000 × 1000 px, cuadrada | 200 KB | Artículo completo, fondo liso |
| Logotipo | SVG, o PNG de 1000 × 1000 px transparente | 200 KB | Sin márgenes |

## Instagram

Las páginas de Inicio, Comunidad y Galería muestran hasta cuatro publicaciones con el diseño del sitio. Hay dos formas de llenarlas en el panel, sección Instagram:

- A mano: sube la foto y pega el enlace de la publicación.
- Automática: crea una cuenta en behold.so, conecta @soac.mx (debe ser cuenta de empresa o de creador), crea un feed de tipo JSON y pega su dirección en "Conexión automática". El plan gratuito entrega hasta 6 publicaciones.

## Límites que conviene saber

- La contraseña solo esconde el panel. Está dentro del archivo, así que no es seguridad real. Si algún día necesitan varios editores o cuentas, el siguiente paso es un backend (Supabase o Firebase).
- Las fotos subidas se reducen (1920 px las de portada, 1400 px las demás) y viajan dentro del archivo. El navegador guarda unos 5 MB de borrador, alrededor de 12 fotos por tanda; para más, conviene subirlas a otro lado (Google Drive público, Imgur, el hosting) y pegar el enlace.

## Para quien programe

- `src/contenido.json`: contenido inicial.
- `src/esquema.js`: qué campos ve el admin en cada sección. Un campo nuevo se agrega ahí y se usa en `src/paginas.jsx`.
- `src/vectores.jsx`: dibujos SVG (perfil NACA 2412 calculado, avión en planta, turbofán, rosa de rumbos).
- `src/piezas.jsx`: fotos, encabezados, visor, Instagram y formularios.
- `src/estilos.css`: estilos. Los tres colores de marca salen del logotipo y se cambian en Ajustes.
- Compilar: `npm install` y `npm run build` (genera `index.html` en la raíz, que es el que publica GitHub Pages).

# Sitio de SOAC

`index.html` contiene el sitio: React, estilos, dibujos y contenido. Las fotos subidas desde el panel van en `fotos/`. Se puede subir a cualquier hosting estático (GitHub Pages, Netlify, Hostinger, el servidor de la universidad) o abrirse con doble clic.

## Cómo edita el admin (sin tocar código)

1. Abre el sitio y entra a `#/admin` (hay un enlace "Admin" en el pie de página).
2. Entra con tu cuenta de Google. Mientras no se active ese acceso, el panel pide la contraseña (la inicial es `soac2026`).
3. Aparece el botón "Editar esta página". El panel abre la sección de la página en la que estás.
4. Edita textos, agrega o borra proyectos, eventos, fotos, integrantes de la directiva y aliados. Los cambios se ven al momento y se guardan en ese navegador.
5. Pulsa "Publicar cambios". Con cuenta de Google no pide nada más; con contraseña, la primera vez pide la clave de publicación. En uno o dos minutos el sitio queda actualizado para todos.

Si otra persona publicó mientras editabas, el panel se detiene y te deja elegir entre abrir su versión (descarga antes un respaldo de la tuya) o publicar la tuya encima.

Opcional, apagado: `google/Calendario.gs` muestra también los eventos de un calendario de Google. Se agrega al mismo proyecto de Apps Script, se ejecuta `conectarCalendario`, se publica una versión nueva y se activa la casilla en el panel. Una línea "Registro: abierto" en la descripción del evento abre el registro.

## Administradores y editores

Con el acceso de Google activo, un administrador da de alta o de baja a las personas en el panel, sección Google. Un editor cambia contenido y publica; no puede ver ni cambiar los accesos, la conexión ni la clave. La cuenta que instaló el código siempre es administradora.

Los permisos se revisan en `google/Codigo.gs`, que corre en la cuenta de Google de la SOAC. Ahí se guardan la lista de accesos y la clave de GitHub (propiedades del script), nunca en este repositorio. La pestaña "Historial" de la hoja registra quién publicó o cambió accesos. Quien pueda editar el proyecto de Apps Script puede ver la clave: no lo compartas.

Cada sesión dura hasta seis horas. La identidad se confirma con el servicio `tokeninfo` de Google, suficiente para pocos accesos al día.

## Clave de publicación

La crea una sola vez el dueño de la cuenta de GitHub. Con acceso de Google, un administrador la guarda en la sección Google y nadie más la necesita. Sin él, se le pasa en privado a quien vaya a editar.

1. Abre el enlace "créala aquí" del panel (o GitHub > Settings > Developer settings > Fine-grained tokens).
2. En "Repository access" elige "Only select repositories" y marca solo `soac-sitio`.
3. En permisos deja "Contents: Read and write". Genera la clave y cópiala; GitHub la muestra una sola vez.
4. Pégala en el panel al publicar.

Dura hasta un año. Quien la tenga puede cambiar cualquier archivo de este repositorio, así que no la escribas en el código, en el contenido ni en un grupo. Si se filtra o alguien deja de editar, bórrala en GitHub y crea otra. Publicar solo funciona con el sitio abierto en `https://`.

Cada publicación es un commit: para volver atrás, revierte ese commit en GitHub.

En "Más opciones", "Respaldo (.json)" guarda una copia del contenido; "Cargar respaldo" la restaura en cualquier computadora.

## Conexión con Google (base de datos y accesos)

El sitio no tiene servidor ni base de datos propia. Con la cuenta de Google de la SOAC conectada:

- La hoja de cálculo "SOAC - Registros" es la base de datos: una pestaña para miembros, otra para alianzas, registros a eventos y mensajes. El público solo escribe su nombre y correo; no necesita cuenta de Google.
- Los administradores y editores entran al panel con su cuenta de Google.
- Los eventos y el resto del contenido se editan en el panel y se guardan en `src/contenido.json`.

Los pasos para conectar y el uso diario están en el panel, sección Google. Sin conexión, los formularios abren el correo del visitante.

- El código que corre en Google es `google/Codigo.gs`. El panel muestra ese mismo archivo para copiarlo.
- Si se cambia ese archivo, hay que pegarlo de nuevo en Apps Script y entrar a Implementar > Administrar implementaciones > Editar > Nueva versión. Así se conserva la dirección.
- La dirección que termina en /exec es pública. Sin sesión solo permite agregar filas; no deja leer la hoja. Publicar y cambiar accesos exige una sesión de Google autorizada.
- Límites de una cuenta gratuita: unos 100 avisos por correo al día. Si se acaban, los registros se siguen guardando en la hoja.

## Formularios sin Google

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

- La contraseña, mientras se use, solo esconde el panel; cualquiera puede leerla en el código. Lo que protege el sitio es la clave de publicación, que nunca se guarda en el repositorio.
- Las fotos subidas se reducen (1920 px las de portada, 1400 px las demás) y al publicar se guardan en `fotos/`. El navegador guarda unos 5 MB de borrador, alrededor de 12 fotos: publica por tandas.

## Para quien programe

- `src/contenido.json`: contenido publicado. El panel lo actualiza junto con `index.html`, así que haz `git pull` antes de cambiar algo y vuelve a compilar.
- `src/publicar.js`: guarda los cambios del panel en GitHub. Si cambia el dueño o el nombre del repositorio, se ajusta ahí.
- `src/google.jsx`: envía los formularios, muestra el botón de Google y, si se activa, une los eventos del calendario con los del panel.
- `google/Codigo.gs` repite `huella()` de `src/publicar.js` y el encabezado de `src/plantilla.js`: si cambias uno, cambia el otro.
- `src/esquema.js`: qué campos ve el admin en cada sección. Un campo nuevo se agrega ahí y se usa en `src/paginas.jsx`.
- `src/vectores.jsx`: dibujos SVG (perfil NACA 2412 calculado, avión en planta, turbofán, rosa de rumbos).
- `src/piezas.jsx`: fotos, encabezados, visor, Instagram y formularios.
- `src/estilos.css`: estilos. Los tres colores de marca salen del logotipo y se cambian en Ajustes.
- Compilar: `npm install` y `npm run build` (genera `index.html` en la raíz, que es el que publica GitHub Pages).

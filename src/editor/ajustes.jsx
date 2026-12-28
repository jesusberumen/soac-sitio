// Cajón de ajustes: lo que no tiene un lugar visible en la página donde hacer clic.
import { useRef, useState } from 'react';
import { SECCIONES } from '../esquema.js';
import { Cajon } from './dialogo.jsx';
import { Campo } from './campos.jsx';

const campos = (seccion) => SECCIONES.find((s) => s.clave === seccion).campos;

const GRUPOS = [
  ['Nombre y logotipo', ['logo', 'nombre', 'nombreLargo', 'institucion', 'ciudad']],
  ['Colores', ['colores']],
  ['Contacto y formularios', ['correo', 'telefono', 'formularioEndpoint']],
  ['Redes sociales', ['redes']],
  ['Pie de página y buscadores', ['descripcionCorta', 'creditoFotos']],
  ['Contraseña para editar', ['claveAdmin']],
];
// Un campo nuevo del esquema que nadie haya acomodado arriba aparece en "Otros".
const otros = campos('sitio').map((c) => c.clave).filter((k) => !GRUPOS.some(([, claves]) => claves.includes(k)));
if (otros.length) GRUPOS.push(['Otros', otros]);

const TEXTOS = {
  formularioEndpoint: { etiqueta: 'Enlace de Formspree (opcional)', ayuda: 'Con él, los mensajes de los formularios te llegan solos. Si lo dejas vacío, se abre el correo de quien te escribe.' },
  conexion: { etiqueta: 'Fotos automáticas (opcional)', ayuda: 'Pega el enlace que te da behold.so; empieza con https://feeds.behold.so/. Así tus publicaciones recientes aparecen solas.' },
  claveAdmin: { ayuda: 'Solo evita que alguien entre aquí por accidente. Quien revise el código de la página puede leerla, así que no uses una contraseña importante.' },
};

function Campos({ seccion, claves, contenido, cambiarSeccion }) {
  const valor = contenido[seccion];
  return claves.map((k) => (
    <Campo key={k} campo={{ ...campos(seccion).find((c) => c.clave === k), ...TEXTOS[k] }} valor={valor[k]} cambiar={(v) => cambiarSeccion(seccion, k, v)} />
  ));
}

const Grupo = ({ titulo, children }) => <details className="ed-grupo"><summary>{titulo}</summary><div>{children}</div></details>;

export function Ajustes({ contenido, cambiarSeccion, cerrar, ...copias }) {
  return (
    <Cajon titulo="Ajustes" cerrar={cerrar}>
      <p className="ed-nota">Los cambios se ven al momento en la página, pero solo para ti hasta que publiques.</p>
      {GRUPOS.map(([titulo, claves]) => (
        <Grupo key={titulo} titulo={titulo}><Campos seccion="sitio" claves={claves} contenido={contenido} cambiarSeccion={cambiarSeccion} /></Grupo>
      ))}
      <Grupo titulo="Instagram">
        <Campos seccion="instagram" claves={['perfil', 'conexion']} contenido={contenido} cambiarSeccion={cambiarSeccion} />
        <p className="ed-nota">Las fotos que se muestran sin conexión se cambian directamente en la página.</p>
      </Grupo>
      <Grupo titulo="Copias de seguridad"><Copias {...copias} /></Grupo>
    </Cajon>
  );
}

function Copias({ respaldar, cargarRespaldo, descargarSitio, descartar, hayCambios }) {
  const [aviso, setAviso] = useState(null); // { texto, mal }
  const [confirmar, setConfirmar] = useState(false);
  const archivo = useRef(null);
  const hacer = async (accion, texto) => {
    setAviso(null);
    try { await accion(); setAviso({ texto }); } catch (e) { setAviso({ texto: e.message, mal: true }); }
  };
  const opcion = (nombre, explica, alPulsar) => (
    <div className="ed-opcion"><button type="button" className="boton fantasma ed-boton" onClick={alPulsar}>{nombre}</button><p>{explica}</p></div>
  );
  return (
    <>
      {aviso && <p className={aviso.mal ? 'ed-error' : 'ed-bien'} role={aviso.mal ? 'alert' : 'status'}>{aviso.texto}</p>}
      {opcion('Guardar una copia', 'Descarga un archivo con el contenido como lo tienes ahora.', () => hacer(respaldar, 'La copia está en tus descargas.'))}
      {opcion('Abrir una copia', 'Reemplaza lo que estás editando. El sitio publicado no cambia hasta que publiques.', () => archivo.current.click())}
      <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={(e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (f) hacer(() => cargarRespaldo(f), 'Ya estás viendo la copia que abriste.');
      }} />
      {opcion('Descargar la página', 'El archivo de la página web completa, por si cambian de alojamiento.', () => hacer(descargarSitio, 'La página está en tus descargas.'))}
      {confirmar
        ? (
          <div className="ed-opcion" role="group" aria-label="Descartar cambios">
            <p><strong>Se perderá todo lo que no has publicado.</strong></p>
            <div className="ed-botones">
              <button type="button" className="boton ed-boton ed-peligro" onClick={() => { setConfirmar(false); hacer(descartar, 'Volviste a la versión publicada.'); }}>Sí, descartar</button>
              <button type="button" className="boton fantasma ed-boton" autoFocus onClick={() => setConfirmar(false)}>Conservar mis cambios</button>
            </div>
          </div>
        )
        : hayCambios && opcion('Descartar cambios', 'Vuelve a la versión publicada.', () => setConfirmar(true))}
    </>
  );
}

// Cómo se edita la página. Se abre la primera vez y desde el botón Ayuda.
import { Dialogo } from './dialogo.jsx';
import { Icono } from './iconos.jsx';

const Paso = ({ icono, children }) => (
  <li>{icono ? <span><Icono nombre={icono} /></span> : <span className="ed-guia-texto" aria-hidden="true">Aa</span>}<div>{children}</div></li>
);

export function Guia({ cerrar }) {
  return (
    <Dialogo titulo="Cómo editar tu página" cerrar={cerrar} ancho={560}>
      <div className="ed-pasos">
        <ul className="ed-guia">
          <Paso>Haz clic en un texto y escribe.</Paso>
          <Paso icono="foto">Haz clic en una foto para cambiarla, o suelta otra encima. Con <Icono nombre="encuadre" /> eliges qué parte se ve.</Paso>
          <Paso icono="mover">Toma los puntos y arrastra para cambiar algo de lugar.</Paso>
          <Paso icono="detalles">Abre los detalles para cambiar fechas, estados y enlaces.</Paso>
          <Paso icono="deshacer">Si te equivocas, pulsa Deshacer en la barra de arriba. Nadie más ve lo que editas hasta que pulses <strong>Publicar</strong>.</Paso>
        </ul>
        <button type="button" className="boton ed-boton" data-foco onClick={cerrar}>Empezar a editar</button>
      </div>
    </Dialogo>
  );
}

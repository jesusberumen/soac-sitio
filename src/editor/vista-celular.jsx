// Muestra el sitio, con los cambios sin publicar, en el ancho real de un celular o una tableta.
// Va en un iframe porque el diseño se acomoda según el ancho de la ventana, no el de una caja.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { enviarA, vieneDe } from './contexto.js';
import { Dialogo } from './dialogo.jsx';
import { Icono } from './iconos.jsx';

const TAMANOS = [['celular', 'Celular', 390, 844], ['tableta', 'Tableta', 820, 1180]];

export function VistaCelular({ contenido, ruta, cerrar }) {
  const [cual, setCual] = useState('celular');
  const [listo, setListo] = useState(0); // sube cada vez que el iframe avisa que cargó
  const [caja, setCaja] = useState({ ancho: 0, alto: 0 });
  const marco = useRef(null), espacio = useRef(null);
  const [, nombre, ancho, alto] = TAMANOS.find((t) => t[0] === cual);
  const escala = Math.min(1, caja.ancho / ancho);

  useLayoutEffect(() => {
    const medir = new ResizeObserver(([e]) => setCaja({ ancho: e.contentRect.width, alto: e.contentRect.height }));
    medir.observe(espacio.current);
    return () => medir.disconnect();
  }, []);
  useEffect(() => {
    const recibir = (e) => {
      if (vieneDe(e, marco.current.contentWindow) && e.data?.soac === 'lista') setListo((n) => n + 1);
    };
    addEventListener('message', recibir);
    return () => removeEventListener('message', recibir);
  }, []);
  useEffect(() => {
    if (listo) enviarA(marco.current.contentWindow, { soac: 'contenido', contenido });
  }, [listo, contenido]);

  return (
    <Dialogo titulo="Vista previa" cerrar={cerrar} ancho={900}>
      <div className="ed-vista">
        <div className="ed-tamanos" role="group" aria-label="Tamaño de pantalla">
          {TAMANOS.map(([clave, texto]) => (
            <button type="button" key={clave} aria-pressed={cual === clave} onClick={() => setCual(clave)}><Icono nombre={clave} />{texto}</button>
          ))}
        </div>
        <div className="ed-vista-espacio" ref={espacio}>
          <div className="ed-vista-marco" style={{ width: ancho * escala, height: Math.min(caja.alto, alto * escala) }}>
            <iframe ref={marco} title={`El sitio en ${nombre.toLowerCase()}`} src={`${location.pathname}?vista=1#/${ruta}`}
              style={{ width: ancho, height: Math.min(caja.alto / (escala || 1), alto), transform: `scale(${escala})` }} />
          </div>
        </div>
      </div>
    </Dialogo>
  );
}

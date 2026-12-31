// Ventana modal y cajón lateral que comparte toda la interfaz de edición.
// Al abrir, el foco va al elemento con data-foco; si no hay, al título. Al cerrar, vuelve a donde estaba.
import { useId, useLayoutEffect, useRef } from 'react';
import { Icono } from './iconos.jsx';

const enfocar = (caja) => (caja.querySelector('[data-foco]') || caja.querySelector('h2')).focus({ preventScroll: true });

function Cabeza({ id, titulo, cerrar }) {
  return (
    <header className="ed-cabeza">
      <h2 id={id} tabIndex="-1">{titulo}</h2>
      <button type="button" className="ed-icono" aria-label="Cerrar" title="Cerrar" onClick={cerrar}><Icono nombre="cerrar" /></button>
    </header>
  );
}

export function Dialogo({ titulo, cerrar, ancho = 480, children }) {
  const caja = useRef(null), abierto = useRef(false), enFondo = useRef(false);
  const id = useId();
  useLayoutEffect(() => {
    const d = caja.current;
    d.showModal(); abierto.current = true; enfocar(d);
    return () => { abierto.current = false; d.close(); };
  }, []);
  return (
    <dialog ref={caja} className="ed-dialogo" aria-labelledby={id} style={{ '--ed-ancho': `${ancho}px` }}
      // Elegir archivo y cancelar también emite "cancel" y sube hasta aquí: solo cuenta el de la ventana.
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); document.activeElement.blur(); cerrar(); } }} // el campo en uso termina de guardarse
      onClose={(e) => { if (e.target === e.currentTarget && abierto.current) cerrar(); }}
      // Se cierra solo si el clic empezó en el fondo, no al soltar ahí un texto que se estaba seleccionando.
      onPointerDown={(e) => { enFondo.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (enFondo.current && e.target === e.currentTarget) cerrar(); }}>
      <div className="ed-ventana">
        <Cabeza id={id} titulo={titulo} cerrar={cerrar} />
        <div className="ed-cuerpo">{children}</div>
      </div>
    </dialog>
  );
}

export function Cajon({ titulo, cerrar, children }) {
  const caja = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    const d = caja.current, antes = document.activeElement;
    enfocar(d);
    // Si la persona ya está en otra parte de la página, no se le quita el foco.
    return () => { if (d.contains(document.activeElement)) antes?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <aside ref={caja} className="ed-cajon" aria-labelledby={id} onKeyDown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented) cerrar(); }}>
      <Cabeza id={id} titulo={titulo} cerrar={cerrar} />
      <div className="ed-cuerpo">{children}</div>
    </aside>
  );
}

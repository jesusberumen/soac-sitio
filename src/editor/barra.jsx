// Barra fija de edición: deshacer, estado de los cambios, herramientas y publicar.
import { useEffect, useRef, useState } from 'react';
import { Icono } from './iconos.jsx';

function estado(fase, hayCambios) {
  if (fase === 'subiendo') return 'Publicando…';
  if (fase === 'conflicto') return 'Falta elegir una versión';
  if (fase === 'error') return 'No se pudo publicar';
  if (hayCambios) return 'Cambios sin publicar';
  return fase === 'esperando' ? 'Publicando…' : 'Todo publicado';
}

export function BarraEdicion({ hayCambios, puedeDeshacer, puedeRehacer, deshacer, rehacer, verCelular, abrirSecciones, abrirAjustes, verComoVisitante, abrirAyuda, salir, publicacion, abrirPublicar }) {
  const acciones = [
    ['secciones', 'Secciones', abrirSecciones],
    ['celular', 'Ver en celular', verCelular],
    ['ajustes', 'Ajustes', abrirAjustes],
    ['ojo', 'Ver como visitante', verComoVisitante],
    ['ayuda', 'Ayuda', abrirAyuda],
    ['salir', 'Salir', salir],
  ];
  // aria-disabled y no disabled: así el botón no suelta el foco al llegar al último cambio.
  const paso = (icono, nombre, puede, hacer) => (
    <button type="button" className="ed-icono" aria-label={nombre} title={nombre} aria-disabled={!puede} onClick={() => puede && hacer()}><Icono nombre={icono} /></button>
  );
  return (
    <div className="ed-barra" role="region" aria-label="Edición del sitio">
      {paso('deshacer', 'Deshacer', puedeDeshacer, deshacer)}
      {paso('rehacer', 'Rehacer', puedeRehacer, rehacer)}
      <p className={'ed-estado' + (hayCambios ? ' pendiente' : '')} role="status">{estado(publicacion.fase, hayCambios)}</p>
      <div className="ed-herramientas">
        {acciones.map(([icono, nombre, hacer]) => <button type="button" key={icono} onClick={hacer}><Icono nombre={icono} />{nombre}</button>)}
      </div>
      <MenuMas acciones={acciones} />
      <button type="button" className={'ed-publicar' + (hayCambios ? '' : ' al-dia')} onClick={abrirPublicar}>Publicar</button>
    </div>
  );
}

// En pantallas angostas las mismas herramientas se abren desde un botón.
function MenuMas({ acciones }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null), boton = useRef(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!caja.current.contains(e.target)) setAbierto(false); };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('focusin', fuera);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('focusin', fuera); };
  }, [abierto]);
  // El foco regresa al botón antes de seguir, para que la ventana que se abra sepa a dónde devolverlo.
  const cerrar = () => { boton.current.focus(); setAbierto(false); };
  return (
    <div className="ed-mas" ref={caja} onKeyDown={(e) => { if (abierto && e.key === 'Escape') cerrar(); }}>
      <button type="button" ref={boton} className="ed-icono" aria-label="Más herramientas" title="Más herramientas" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><Icono nombre="mas" /></button>
      {abierto && (
        <ul>
          {acciones.map(([icono, nombre, hacer]) => (
            <li key={icono}><button type="button" onClick={() => { cerrar(); hacer(); }}><Icono nombre={icono} />{nombre}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

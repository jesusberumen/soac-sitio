// Las secciones de la página en una lista: arrastrarlas, ocultarlas, quitar las agregadas y agregar otra.
import { useSitio, nombreSeccion, ordenSecciones } from './contexto.js';
import { Ordenable, useArrastre, Asa } from './ordenable.jsx';
import { Dialogo } from './dialogo.jsx';
import { Icono } from './iconos.jsx';

function Fila({ pagina, s }) {
  const { ed } = useSitio();
  const a = useArrastre(s.id);
  const nombre = nombreSeccion(pagina, s), ver = s.oculta ? 'Mostrar' : 'Ocultar';
  const quitar = (e) => { e.currentTarget.closest('dialog').querySelector('h2').focus(); ed.quitarSeccion(pagina, s.id); };
  return (
    <li {...a.caja} className={a.tomado ? 'ed-tomado' : undefined}>
      <Asa asa={a} nombre={nombre} />
      <span>{nombre}{s.oculta && <small>Oculta para los visitantes</small>}</span>
      <button type="button" className="ed-icono" aria-label={`${ver} ${nombre}`} title={ver} onClick={() => ed.cambiarSeccion(pagina, s.id, { oculta: !s.oculta })}><Icono nombre={s.oculta ? 'ojo' : 'ojoCerrado'} /></button>
      {s.bloque && <button type="button" className="ed-icono" aria-label={`Quitar ${nombre}`} title="Quitar" onClick={quitar}><Icono nombre="quitar" /></button>}
    </li>
  );
}

export function DialogoSecciones({ pagina, cerrar }) {
  const { c, ed } = useSitio();
  const orden = ordenSecciones(c, pagina), ids = orden.map((s) => s.id);
  return (
    <Dialogo titulo="Secciones de esta página" cerrar={cerrar}>
      <Ordenable ids={ids} nombre={(id) => nombreSeccion(pagina, orden[ids.indexOf(id)])} mover={(de, a) => ed.moverSeccion(pagina, de, a)}>
        <ul className="ed-orden">{orden.map((s) => <Fila key={s.id} pagina={pagina} s={s} />)}</ul>
      </Ordenable>
      <button type="button" className="boton fantasma ed-boton" onClick={() => { cerrar(); ed.agregarSeccion(pagina, orden.length); }}><Icono nombre="agregar" />Agregar sección</button>
    </Dialogo>
  );
}

// Todo lo que rodea a la página mientras se edita: barra, ventanas y avisos.
import { useEffect, useRef } from 'react';
import { extraerFotos, incrustarFotos } from '../almacen.js';
import { armarSitio, leerSitio } from '../publicar.js';
import { BarraEdicion } from './barra.jsx';
import { DialogoPublicar } from './publicar-dialogo.jsx';
import { Ajustes } from './ajustes.jsx';
import { VistaCelular } from './vista-celular.jsx';
import { DialogoSecciones } from './secciones-dialogo.jsx';
import { Guia } from './guia.jsx';
import { Encuadre } from './foto-pagina.jsx';
import { Dialogo } from './dialogo.jsx';
import { Campo } from './campos.jsx';
import { useSitio, leer, poner, esquemaDe, nombreDe, partirRuta } from './contexto.js';
import { completar } from './borrador.js';

function descargar(nombre, texto, tipo) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Editor({ borrador, pagina, ventana, abrir, publicacion, publicar, usarReciente, verComoVisitante, salir }) {
  const { contenido, referencia, cambiar, deshacer, rehacer, hayCambios, puedeDeshacer, puedeRehacer } = borrador;
  const cerrar = () => abrir(null);
  useAtajos(deshacer, rehacer);

  const respaldar = async () => descargar(`soac-contenido-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await incrustarFotos(contenido), null, 2), 'application/json');
  const cargarRespaldo = async (archivo) => {
    let datos;
    try { datos = JSON.parse(await archivo.text()); } catch { /* se avisa abajo */ }
    if (!datos?.sitio || !datos.inicio) throw new Error('Ese archivo no es una copia del sitio de SOAC.');
    const c = await extraerFotos(completar(datos));
    cambiar(() => c);
  };
  const descargarSitio = async () => descargar('index.html', armarSitio(await incrustarFotos(contenido), leerSitio(document.documentElement.outerHTML)), 'text/html');

  const v = ventana?.tipo;
  return (
    <>
      <BarraEdicion {...{ hayCambios, puedeDeshacer, puedeRehacer, deshacer, rehacer, publicacion, verComoVisitante, salir }}
        verCelular={() => abrir({ tipo: 'celular' })} abrirSecciones={() => abrir({ tipo: 'secciones' })} abrirAjustes={() => abrir({ tipo: 'ajustes' })}
        abrirAyuda={() => abrir({ tipo: 'guia' })} abrirPublicar={() => abrir({ tipo: 'publicar' })} />
      {v === 'publicar' && <DialogoPublicar {...{ publicacion, hayCambios, publicar, usarReciente, respaldar, cerrar }} />}
      {v === 'ajustes' && (
        <Ajustes {...{ contenido, respaldar, cargarRespaldo, descargarSitio, hayCambios, cerrar }} descartar={() => cambiar(() => referencia)}
          cambiarSeccion={(seccion, clave, valor) => cambiar((c) => poner(c, `${seccion}.${clave}`, valor), `ajustes.${clave}`)} />
      )}
      {v === 'celular' && <VistaCelular {...{ contenido, cerrar }} ruta={pagina} />}
      {v === 'secciones' && <DialogoSecciones pagina={pagina} cerrar={cerrar} />}
      {v === 'guia' && <Guia cerrar={cerrar} />}
      {v === 'encuadre' && <Encuadre {...ventana} cerrar={cerrar} />}
      {v === 'detalles' && <Detalles key={ventana.ruta} ruta={ventana.ruta} nuevo={ventana.nuevo} cerrar={cerrar} />}
    </>
  );
}

// Todos los campos de un elemento, incluidos los que no se ven en la página: fechas, estados, enlaces.
function Detalles({ ruta, nuevo, cerrar }) {
  const { c, ed } = useSitio();
  const caja = useRef(null);
  // En un elemento nuevo se empieza por escribir su nombre encima del provisional.
  useEffect(() => { if (nuevo) caja.current.querySelector('input').select(); }, []);
  const [lista] = partirRuta(ruta), x = leer(c, ruta);
  const quitar = () => { cerrar(); ed.quitar(ruta); };
  const listo = () => { cerrar(); ed.mostrar(ruta); }; // con otra fecha, un evento cambia de lugar
  return (
    <Dialogo titulo={nombreDe(lista, x)} cerrar={listo} ancho={560}>
      <div className="ed-pasos" ref={caja}>
        {esquemaDe(lista).campos.filter((k) => k.tipo !== 'lista').map((k) => (
          <Campo key={k.clave} campo={k} valor={x[k.clave]} cambiar={k.tipo === 'imagen' ? ed.fotoPara(ruta, k.clave) : (v) => ed.poner(`${ruta}.${k.clave}`, v)} />
        ))}
        <div className="ed-botones">
          <button type="button" className="boton ed-boton" onClick={listo}>Listo</button>
          <button type="button" className="ed-enlace" onClick={quitar}>Quitar este elemento</button>
        </div>
      </div>
    </Dialogo>
  );
}

// Ctrl+Z fuera de un texto deshace el último cambio. Dentro de un texto lo maneja el navegador.
function useAtajos(deshacer, rehacer) {
  useEffect(() => {
    const f = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.activeElement?.closest('input, textarea, select, [contenteditable], dialog')) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) rehacer(); else deshacer(); }
    };
    // Un archivo soltado fuera de una foto no debe sacar a la persona de la página.
    const soltar = (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    addEventListener('keydown', f); addEventListener('dragover', soltar); addEventListener('drop', soltar);
    return () => { removeEventListener('keydown', f); removeEventListener('dragover', soltar); removeEventListener('drop', soltar); };
  });
}

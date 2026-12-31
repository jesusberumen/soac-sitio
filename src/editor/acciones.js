// Lo que se puede hacer al editar. Las páginas lo reciben como `ed` (ver contexto.js).
import { almacenDisponible, prepararFoto } from '../almacen.js';
import { leer, seguir, poner, partirRuta, esquemaDe, nombreDe, nombreSeccion, ordenSecciones, reordenar } from './contexto.js';

export function crearAcciones({ vigente, cambiar, avisar, abrir }) {
  const enLista = (ruta, hacer) => cambiar((c) => poner(c, ruta, hacer(leer(c, ruta) || [])));
  const enSecciones = (pagina, hacer) => cambiar((c) => poner(c, `secciones.${pagina}`, hacer(ordenSecciones(c, pagina))));
  const revisarAlmacen = () => { if (!almacenDisponible()) avisar('Este navegador no pudo guardar la foto. Publica antes de cerrar la página para no perderla.', { error: true }); };
  // La página se redibuja después del cambio; hasta entonces no existe el elemento.
  const enElemento = (ruta, hacer) => requestAnimationFrame(() => { const x = document.querySelector(`[data-ruta="${ruta}"]`); if (x) hacer(x); });
  const cambiarFoto = (ruta, clave, foto) => {
    cambiar((c) => {
      // Con otra foto ya no aplican ni el encuadre ni el crédito de la anterior.
      let r = poner(poner(c, `${ruta}.${clave}`, foto), `${ruta}.encuadre`, undefined);
      for (const k of ['credito', 'creditoFoto']) if (leer(c, `${ruta}.${k}`)) r = poner(r, `${ruta}.${k}`, '');
      return r;
    });
    if (!foto) avisar('Quitaste la foto.', { deshacer: true });
  };
  return {
    avisar, cambiarFoto,
    mostrar: (ruta) => enElemento(ruta, (x) => {
      const { top, height } = x.getBoundingClientRect();
      // Si es más alto que la pantalla y no se ve su principio, se muestra desde ahí.
      x.scrollIntoView({ block: height > innerHeight / 2 && (top < 0 || top > innerHeight / 2) ? 'start' : 'nearest' });
    }),
    // Preparar una foto tarda. Se coloca donde esté el elemento al terminar; si ya no existe, se descarta.
    fotoPara(ruta, clave) {
      const buscar = seguir(vigente.current, ruta);
      return (foto) => { const r = buscar(vigente.current); if (r) { cambiarFoto(r, clave, foto); revisarAlmacen(); } };
    },
    detalles: (ruta) => abrir({ tipo: 'detalles', ruta }),
    encuadrar: (datos) => abrir({ tipo: 'encuadre', ...datos }),
    poner(ruta, valor) { cambiar((c) => (leer(c, ruta) === valor ? c : poner(c, ruta, valor)), typeof valor === 'string' ? ruta : null); },

    agregar(ruta) {
      const { nuevo, campos } = esquemaDe(ruta), lugar = leer(vigente.current, ruta)?.length || 0;
      enLista(ruta, (l) => [...l, structuredClone(nuevo)]);
      // Lo que lleva fecha o estado se completa en la ventana de detalles; lo demás se escribe en la página.
      if (campos.some((x) => x.tipo === 'fecha' || x.tipo === 'opciones')) abrir({ tipo: 'detalles', ruta: `${ruta}.${lugar}`, nuevo: true });
      else enElemento(`${ruta}.${lugar}`, (x) => x.querySelector('.ed-texto')?.focus());
    },
    async agregarFotos(ruta, archivos, avance) {
      const buscar = seguir(vigente.current, ruta), { nuevo, campos } = esquemaDe(ruta), clave = campos.find((x) => x.tipo === 'imagen').clave;
      const listas = [], errores = [];
      for (const [i, f] of archivos.entries()) {
        avance(i + 1);
        try { listas.push({ ...structuredClone(nuevo), [clave]: await prepararFoto(f) }); } catch (e) { errores.push(e.message); }
      }
      const destino = buscar(vigente.current);
      if (listas.length && destino) { enLista(destino, (l) => [...l, ...listas]); revisarAlmacen(); }
      if (errores.length) avisar(errores.length > 1 ? `${errores.length} fotos no se pudieron agregar. ${errores[0]}` : errores[0], { error: true });
    },
    quitar(ruta) {
      const [lista, i] = partirRuta(ruta);
      const nombre = nombreDe(lista, leer(vigente.current, ruta)), conTeclado = document.activeElement?.matches(':focus-visible');
      enLista(lista, (l) => l.filter((_, j) => j !== Number(i)));
      avisar(`Quitaste “${nombre}”.`, { deshacer: true });
      if (conTeclado) enElemento(`${lista}.${Math.min(i, leer(vigente.current, lista).length - 1)}`, (x) => x.querySelector('.ed-herr button').focus());
    },
    moverSeccion: (pagina, de, a) => enSecciones(pagina, (l) => reordenar(l, de, a)),
    cambiarSeccion: (pagina, id, datos) => enSecciones(pagina, (l) => l.map((s) => (s.id === id ? Object.entries(datos).reduce((r, [k, v]) => poner(r, k, v), s) : s))),
    quitarSeccion(pagina, id) {
      const s = ordenSecciones(vigente.current, pagina).find((x) => x.id === id);
      enSecciones(pagina, (l) => l.filter((x) => x.id !== id));
      avisar(`Quitaste “${nombreSeccion(pagina, s)}”.`, { deshacer: true });
    },
    agregarSeccion(pagina, lugar) {
      const nueva = { id: `b${Date.now().toString(36)}`, bloque: true, titulo: '', texto: '', foto: '' };
      enSecciones(pagina, (l) => [...l.slice(0, lugar), nueva, ...l.slice(lugar)]);
      requestAnimationFrame(() => document.querySelectorAll('.ed-seccion')[lugar]?.querySelector('h2')?.focus());
    },
  };
}

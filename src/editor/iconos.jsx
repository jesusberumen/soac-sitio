// Iconos de trazo de la interfaz de edición. Todos se dibujan en 20 × 20 con el mismo grosor.
const TRAZOS = {
  deshacer: 'M7 4 3.5 7.5 7 11M3.5 7.5h8a4.5 4.5 0 0 1 0 9H8',
  rehacer: 'M13 4l3.5 3.5L13 11M16.5 7.5h-8a4.5 4.5 0 0 0 0 9H12',
  celular: 'M6 2.5h8v15H6zM9 15h2',
  tableta: 'M3.5 2.5h13v15h-13zM9 15h2',
  secciones: 'M3 3.5h14v4H3zM3 10.5h14v6H3z',
  ajustes: 'M3 6h7M14 6h3M3 14h3M10 14h7M12 4v4M8 12v4',
  salir: 'M8 3.5H3.5v13H8M8 10h9M13.5 6.5 17 10l-3.5 3.5',
  cerrar: 'M4.5 4.5l11 11M15.5 4.5l-11 11',
  subir: 'M10 16.5v-13M5 8.5l5-5 5 5',
  bajar: 'M10 3.5v13M5 11.5l5 5 5-5',
  quitar: 'M3 5.5h14M7.5 5.5v-3h5v3M5 5.5l.8 12h8.4l.8-12M8.5 9v5M11.5 9v5',
  foto: 'M2.5 3.5h15v13h-15zM2.5 14l4.5-4.5 4 4 2.5-2.5 4 4M12.5 7h1',
  encuadre: 'M5.5 1.5v13h13M1.5 5.5h13v13',
  lados: 'M6 3.5 2.5 7 6 10.5M2.5 7h15M14 9.5l3.5 3.5-3.5 3.5M17.5 13h-15',
  detalles: 'M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h8',
  ojo: 'M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10zM10 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  ojoCerrado: 'M4.5 6.2C2.5 7.9 1.5 10 1.5 10s3 5.5 8.5 5.5c1.5 0 2.8-.4 3.9-1M8 4.7c.6-.1 1.3-.2 2-.2 5.5 0 8.5 5.5 8.5 5.5s-.7 1.3-2.1 2.7M8.2 8.3a2.5 2.5 0 0 0 3.5 3.5M3 3l14 14',
  ayuda: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM7.5 7.8a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.2.9-1.2 1.8M10 14.3v.2',
  agregar: 'M10 3.5v13M3.5 10h13',
  desplegar: 'M5 7.5l5 5 5-5',
};
const PUNTOS = {
  mover: [[7, 4], [13, 4], [7, 10], [13, 10], [7, 16], [13, 16]],
  mas: [[4, 10], [10, 10], [16, 10]],
};

export function Icono({ nombre }) {
  return (
    <svg className="ed-svg" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PUNTOS[nombre]
        ? PUNTOS[nombre].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="1.5" fill="currentColor" stroke="none" />)
        : <path d={TRAZOS[nombre]} />}
    </svg>
  );
}

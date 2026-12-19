// Dibujos vectoriales en estilo de plano técnico.
// Todo es SVG generado en código: sin imágenes externas.

// Perfil NACA de 4 dígitos (por defecto 2412), calculado con la fórmula estándar.
function puntosNACA(m = 0.02, p = 0.4, t = 0.12, n = 80) {
  const sup = [], inf = [], camber = [];
  for (let i = 0; i <= n; i++) {
    const b = (Math.PI * i) / n;
    const x = (1 - Math.cos(b)) / 2; // distribución coseno: más puntos en el borde de ataque
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < p ? (m / p ** 2) * (2 * p * x - x * x) : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
    const dyc = x < p ? ((2 * m) / p ** 2) * (p - x) : ((2 * m) / (1 - p) ** 2) * (p - x);
    const th = Math.atan(dyc);
    sup.push([x - yt * Math.sin(th), yc + yt * Math.cos(th)]);
    inf.push([x + yt * Math.sin(th), yc - yt * Math.cos(th)]);
    camber.push([x, yc]);
  }
  return { sup, inf, camber };
}

export function PerfilAlar({ className }) {
  const { sup, inf, camber } = puntosNACA();
  const W = 560, ox = 40, oy = 150, c = 480;
  const pt = ([x, y]) => `${(ox + x * c).toFixed(1)},${(oy - y * c).toFixed(1)}`;
  const contorno = 'M' + [...sup].reverse().map(pt).join('L') + 'L' + inf.slice(1).map(pt).join('L') + 'Z';
  const media = 'M' + camber.map(pt).join('L');
  // Líneas de corriente aproximadas: siguen el contorno y se alejan con la distancia.
  const corriente = (off, lado) => {
    const base = lado > 0 ? sup : inf;
    const pts = base.filter((_, i) => i % 4 === 0).map(([x, y]) => [x, 0.45 * y + lado * (off + 0.02 * Math.sin(Math.PI * x))]);
    const d = pts.map(pt).join(' L');
    const y0 = (oy - pts[0][1] * c).toFixed(1), y1 = (oy - pts[pts.length - 1][1] * c).toFixed(1);
    return `M0,${y0} L${d} L${W},${y1}`;
  };
  return (
    <svg className={className} viewBox={`0 10 ${W} 230`} role="img" aria-label="Plano de un perfil alar NACA 2412 con cuerda, línea media y cotas">
      <g className="v-guia">
        {[0.06, 0.12, 0.2].map((o) => <path key={'s' + o} d={corriente(o, 1)} />)}
        {[0.05, 0.11].map((o) => <path key={'i' + o} d={corriente(o, -1)} />)}
      </g>
      <path d={contorno} className="v-pieza" />
      <line x1={ox - 20} y1={oy} x2={ox + c + 20} y2={oy} className="v-eje" />
      <path d={media} className="v-media" />
      {/* cota de cuerda */}
      <g className="v-cota">
        <line x1={ox} y1={oy + 50} x2={ox + c} y2={oy + 50} markerStart="url(#fl)" markerEnd="url(#fl)" />
        <line x1={ox} y1={oy + 8} x2={ox} y2={oy + 58} />
        <line x1={ox + c} y1={oy + 8} x2={ox + c} y2={oy + 58} />
        <text x={ox + c / 2} y={oy + 44} textAnchor="middle">c = 1.000</text>
        {/* espesor máximo en 30 % de la cuerda */}
        <line x1={ox + 0.3 * c} y1={oy - 0.083 * c} x2={ox + 0.3 * c} y2={oy - 0.083 * c - 46} />
        <text x={ox + 0.3 * c + 6} y={oy - 0.083 * c - 36}>t/c 12 %</text>
        <text x={ox + 0.4 * c + 6} y={oy + 18}>f 2 % @ 0.4c</text>
      </g>
      <text x={ox} y={24} className="v-rotulo">NACA 2412</text>
      <text x={ox} y={40} className="v-rotulo v-tenue">Re 3.1 × 10⁵ · α 4°</text>
      <defs>
        <marker id="fl" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9" className="v-flecha" />
        </marker>
      </defs>
    </svg>
  );
}

// Avión ligero visto en planta, nariz hacia arriba.
export function AvionPlanta({ className, titulo = 'Avión visto en planta' }) {
  return (
    <svg className={className} viewBox="0 0 200 170" role="img" aria-label={titulo}>
      <line x1="100" y1="2" x2="100" y2="166" className="v-eje" />
      <line x1="84" y1="10" x2="116" y2="10" className="v-pieza" />
      <path className="v-pieza" d="M100,12 C106,12 108,22 108,40 L108,92 C108,112 104,136 102,148 L98,148 C96,136 92,112 92,92 L92,40 C92,22 94,12 100,12 Z" />
      <path className="v-pieza" d="M108,48 L188,52 L188,66 L108,70 Z M92,48 L12,52 L12,66 L92,70 Z" />
      <line x1="150" y1="50" x2="150" y2="68" className="v-media" />
      <line x1="50" y1="50" x2="50" y2="68" className="v-media" />
      <path className="v-pieza" d="M103,134 L134,138 L134,147 L102,148 Z M97,134 L66,138 L66,147 L98,148 Z" />
      <rect x="96" y="30" width="8" height="12" rx="2" className="v-media" />
    </svg>
  );
}

// Ventilador de turbofán visto de frente.
export function Turbofan({ className }) {
  const alabes = Array.from({ length: 18 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 18;
    const r0 = 16, r1 = 68;
    const x0 = 80 + r0 * Math.cos(a), y0 = 80 + r0 * Math.sin(a);
    const x1 = 80 + r1 * Math.cos(a + 0.35), y1 = 80 + r1 * Math.sin(a + 0.35);
    const cx = 80 + 44 * Math.cos(a + 0.05), cy = 80 + 44 * Math.sin(a + 0.05);
    return `M${x0.toFixed(1)},${y0.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  });
  return (
    <svg className={className} viewBox="0 0 160 160" role="img" aria-label="Ventilador de turbofán visto de frente">
      <circle cx="80" cy="80" r="76" className="v-pieza" />
      <circle cx="80" cy="80" r="70" className="v-media" />
      {alabes.map((d, i) => <path key={i} d={d} className="v-pieza fino" />)}
      <circle cx="80" cy="80" r="15" className="v-pieza relleno" />
      <line x1="0" y1="80" x2="160" y2="80" className="v-eje" />
      <line x1="80" y1="0" x2="80" y2="160" className="v-eje" />
    </svg>
  );
}

// Marcas de cabecera de pista con número de designación.
export function Pista({ numero = '36', className }) {
  return (
    <svg className={className} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Cabecera de pista ${numero}`}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i < 4 ? 20 + i * 26 : 276 + (i - 4) * 26} y="10" width="14" height="100" className="v-franja" />
      ))}
      <text x="200" y="88" textAnchor="middle" className="v-numero">{numero}</text>
    </svg>
  );
}

// Rosa de rumbos simplificada para fondos de sección.
export function Rumbos({ className }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92" className="v-media" />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5 * Math.PI) / 180, largo = i % 6 === 0 ? 12 : 5;
        return <line key={i} x1={100 + 92 * Math.sin(a)} y1={100 - 92 * Math.cos(a)} x2={100 + (92 - largo) * Math.sin(a)} y2={100 - (92 - largo) * Math.cos(a)} className="v-pieza fino" />;
      })}
      {['N', 'E', 'S', 'O'].map((l, i) => {
        const a = (i * Math.PI) / 2;
        return <text key={l} x={100 + 66 * Math.sin(a)} y={104 - 66 * Math.cos(a)} textAnchor="middle" className="v-rotulo">{l}</text>;
      })}
    </svg>
  );
}

// Escoge un dibujo para usar cuando una tarjeta no tiene foto.
export function DibujoRelleno({ indice = 0, className }) {
  const D = [AvionPlanta, Turbofan, PerfilAlar, Rumbos][indice % 4];
  return <div className={'relleno-dibujo ' + (className || '')}><D className="dibujo" /></div>;
}

export function Logotipo({ className }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20,3 C22,3 23,7 23,12 L23,16 L37,19 L37,23 L23,23 L22,32 L28,34 L28,37 L12,37 L12,34 L18,32 L17,23 L3,23 L3,19 L17,16 L17,12 C17,7 18,3 20,3 Z" />
    </svg>
  );
}

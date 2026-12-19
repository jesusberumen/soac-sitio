import { useState, useMemo } from 'react';
import { PerfilAlar, AvionPlanta, Pista, Rumbos, DibujoRelleno, Turbofan } from './vectores.jsx';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fechaLarga = (iso) => {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
};
function Foto({ src, credito, className, alt = '' }) {
  return (
    <figure className={'foto ' + (className || '')}>
      <img src={src} alt={alt} loading="lazy" />
      {credito && <figcaption className="credito">{credito}</figcaption>}
    </figure>
  );
}
const parrafos = (t = '') => t.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);

function Encabezado({ hoja, titulo, children }) {
  return (
    <header className="encabezado">
      <span className="hoja">{hoja}</span>
      <h1>{titulo}</h1>
      {children && <div className="entrada">{children}</div>}
    </header>
  );
}

// ---------- Inicio ----------

export function Inicio({ c, ir }) {
  const proximos = c.eventos.filter((e) => e.fecha >= hoyISO()).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 3);
  return (
    <>
      <section className="portada">
        <div className="portada-texto">
          <span className="hoja">{c.inicio.etiqueta}</span>
          <h1>{c.inicio.titulo}</h1>
          <p className="entrada">{c.inicio.subtitulo}</p>
          <div className="acciones">
            <a className="boton" href="#/unete">{c.inicio.botonPrincipal}</a>
            <a className="boton fantasma" href="#/alianzas">{c.inicio.botonSecundario}</a>
          </div>
        </div>
        <figure className="portada-dibujo">
          <PerfilAlar className="dibujo" />
          <figcaption>Fig. 1. Perfil NACA 2412 con cuerda, línea media y cotas.</figcaption>
        </figure>
      </section>

      {c.inicio.aviso && <div className="franja-aviso"><span>Aviso</span>{c.inicio.aviso}</div>}

      {c.inicio.cifras?.length > 0 && (
        <dl className="cifras">
          {c.inicio.cifras.map((x, i) => <div key={i}><dt>{x.etiqueta}</dt><dd>{x.valor}</dd></div>)}
        </dl>
      )}

      <section className="bloque dos-col">
        <div>
          <span className="hoja">Proyectos</span>
          <h2>En qué estamos trabajando</h2>
          <ul className="lista-simple">
            {c.proyectos.slice(0, 4).map((p, i) => (
              <li key={i}><a href="#/proyectos">{p.titulo}</a><span className="sello">{p.estado}</span></li>
            ))}
          </ul>
          <a className="enlace-flecha" href="#/proyectos">Ver todos los proyectos</a>
        </div>
        <div>
          <span className="hoja">Próximos eventos</span>
          <h2>Calendario</h2>
          {proximos.length === 0 ? <p className="vacio">No hay eventos programados por ahora.</p> : (
            <ul className="lista-eventos">
              {proximos.map((e, i) => <FilaEvento key={i} e={e} />)}
            </ul>
          )}
          <a className="enlace-flecha" href="#/eventos">Ver calendario completo</a>
        </div>
      </section>

      <section className="bloque llamado">
        <AvionPlanta className="llamado-dibujo" />
        <div>
          <h2>¿Representas a una empresa o institución?</h2>
          <p>{c.alianzas.texto}</p>
          <a className="boton" href="#/alianzas">Proponer una colaboración</a>
        </div>
      </section>
    </>
  );
}

// ---------- Nosotros ----------

export function Nosotros({ c }) {
  const n = c.nosotros;
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 02 · Nosotros" titulo={n.titulo} />
      {n.foto && <Foto src={n.foto} credito={n.creditoFoto} className="foto-ancha" />}
      <div className="dos-col texto-largo">
        <div>{parrafos(n.texto)}</div>
        <div className="mision">
          <h3>Misión</h3><p>{n.mision}</p>
          <h3>Visión</h3><p>{n.vision}</p>
          {n.valores?.length > 0 && <><h3>Cómo trabajamos</h3><ul>{n.valores.map((v, i) => <li key={i}>{v}</li>)}</ul></>}
        </div>
      </div>
      {n.directiva?.length > 0 && (
        <>
          <h2 className="subtitulo">Mesa directiva</h2>
          <ul className="personas">
            {n.directiva.map((p, i) => (
              <li key={i}>
                {p.foto ? <img src={p.foto} alt={p.nombre} loading="lazy" /> : <div className="foto-vacia" aria-hidden="true">{iniciales(p.nombre)}</div>}
                <strong>{p.nombre}</strong>
                <span>{p.cargo}</span>
                <small>{p.carrera}</small>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
const iniciales = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

// ---------- Proyectos ----------

export function Proyectos({ c }) {
  const estados = [...new Set(c.proyectos.map((p) => p.estado))];
  const [filtro, setFiltro] = useState('Todos');
  const lista = filtro === 'Todos' ? c.proyectos : c.proyectos.filter((p) => p.estado === filtro);
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 03 · Proyectos" titulo="Proyectos">
        Cada proyecto lo lleva un equipo de estudiantes, desde el cálculo hasta la prueba.
      </Encabezado>
      {estados.length > 1 && (
        <div className="filtros" role="group" aria-label="Filtrar por estado">
          {['Todos', ...estados].map((e) => <button type="button" key={e} className={filtro === e ? 'activo' : ''} onClick={() => setFiltro(e)}>{e}</button>)}
        </div>
      )}
      {lista.length === 0 ? <p className="vacio">No hay proyectos publicados todavía.</p> : (
        <div className="proyectos">
          {lista.map((p, i) => (
            <article className="proyecto" key={i}>
              {p.imagen ? <Foto src={p.imagen} credito={p.credito} /> : <DibujoRelleno indice={i} />}
              <div className="proyecto-texto">
                <div className="meta"><span>{p.area}</span><span className="sello">{p.estado}</span></div>
                <h2>{p.titulo}</h2>
                <p>{p.resumen}</p>
                {p.lider && <small>Responsable: {p.lider}</small>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------- Eventos ----------

function descargarICS(e, sitio) {
  const f = e.fecha.replace(/-/g, '');
  const h = (e.hora || '09:00').replace(':', '') + '00';
  const esc = (t = '') => t.replace(/[,;\\]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SOAC//Eventos//ES', 'BEGIN:VEVENT',
    `UID:${f}-${Math.random().toString(36).slice(2)}@soac`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    e.hora ? `DTSTART:${f}T${h}` : `DTSTART;VALUE=DATE:${f}`,
    `SUMMARY:${esc(e.titulo)}`, `LOCATION:${esc(e.lugar)}`, `DESCRIPTION:${esc(e.descripcion)} (${sitio.nombre})`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  Object.assign(document.createElement('a'), { href: url, download: 'evento-soac.ics' }).click();
}

function FilaEvento({ e, sitio, detalle }) {
  const [, m, d] = (e.fecha || '--').split('-');
  return (
    <li className="evento">
      <time dateTime={e.fecha}><b>{Number(d) || ''}</b><span>{MESES[Number(m) - 1]?.slice(0, 3)}</span></time>
      <div>
        <span className="sello">{e.tipo}</span>
        <h3>{e.titulo}</h3>
        <p className="meta">{[e.hora && `${e.hora} h`, e.lugar].filter(Boolean).join(' · ')}</p>
        {detalle && e.descripcion && <p>{e.descripcion}</p>}
        {detalle && (
          <div className="evento-acciones">
            {e.enlace && <a href={e.enlace} target="_blank" rel="noopener">Registrarme</a>}
            <button type="button" onClick={() => descargarICS(e, sitio)}>Añadir a mi calendario</button>
          </div>
        )}
      </div>
    </li>
  );
}

export function Eventos({ c }) {
  const hoy = hoyISO();
  const primero = c.eventos.filter((e) => e.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const base = (primero?.fecha || hoy).split('-').map(Number);
  const [mes, setMes] = useState({ a: base[0], m: base[1] - 1 });
  const [dia, setDia] = useState(null);

  const porDia = useMemo(() => {
    const r = {};
    c.eventos.forEach((e) => { (r[e.fecha] ||= []).push(e); });
    return r;
  }, [c.eventos]);

  const celdas = [];
  const inicio = (new Date(mes.a, mes.m, 1).getDay() + 6) % 7; // lunes primero
  const total = new Date(mes.a, mes.m + 1, 0).getDate();
  for (let i = 0; i < inicio; i++) celdas.push(null);
  for (let d = 1; d <= total; d++) celdas.push(`${mes.a}-${String(mes.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);

  const mover = (n) => { const f = new Date(mes.a, mes.m + n, 1); setMes({ a: f.getFullYear(), m: f.getMonth() }); setDia(null); };
  const ordenados = [...c.eventos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const lista = dia ? porDia[dia] || [] : ordenados.filter((e) => e.fecha >= hoy);
  const pasados = ordenados.filter((e) => e.fecha < hoy).reverse();

  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 04 · Eventos" titulo="Calendario aeronáutico">
        Talleres, visitas, competencias y vuelos de prueba. Puedes añadir cualquier evento a tu calendario.
      </Encabezado>
      <div className="calendario-bloque">
        <div className="calendario">
          <div className="cal-cabeza">
            <button type="button" onClick={() => mover(-1)} aria-label="Mes anterior">←</button>
            <strong>{MESES[mes.m]} {mes.a}</strong>
            <button type="button" onClick={() => mover(1)} aria-label="Mes siguiente">→</button>
          </div>
          <div className="cal-grid">
            {DIAS.map((d, i) => <span key={i} className="cal-dia-nombre">{d}</span>)}
            {celdas.map((f, i) => f ? (
              <button type="button" key={i}
                className={['cal-dia', porDia[f] && 'con-evento', f === hoy && 'hoy', f === dia && 'elegido'].filter(Boolean).join(' ')}
                onClick={() => setDia(f === dia ? null : f)} disabled={!porDia[f]}
                aria-label={fechaLarga(f) + (porDia[f] ? `, ${porDia[f].length} evento(s)` : '')}>
                {Number(f.slice(8))}
              </button>
            ) : <span key={i} />)}
          </div>
        </div>
        <div>
          <h2 className="subtitulo">{dia ? fechaLarga(dia) : 'Próximos'}</h2>
          {dia && <button type="button" className="enlace-flecha boton-texto" onClick={() => setDia(null)}>Ver todos los próximos</button>}
          {lista.length === 0 ? <p className="vacio">No hay eventos próximos. Revisa más adelante o síguenos en redes.</p> : (
            <ul className="lista-eventos">{lista.map((e, i) => <FilaEvento key={i} e={e} sitio={c.sitio} detalle />)}</ul>
          )}
        </div>
      </div>
      {pasados.length > 0 && !dia && (
        <details className="pasados">
          <summary>Eventos anteriores ({pasados.length})</summary>
          <ul className="lista-eventos">{pasados.map((e, i) => <FilaEvento key={i} e={e} sitio={c.sitio} />)}</ul>
        </details>
      )}
    </section>
  );
}

// ---------- Comunidad y registro ----------

export function Comunidad({ c }) {
  const k = c.comunidad;
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 05 · Comunidad" titulo={k.titulo}>{k.texto}</Encabezado>
      {k.foto && <Foto src={k.foto} credito={k.creditoFoto} className="foto-ancha" />}
      <ol className="areas">
        {k.areas.map((a, i) => (
          <li key={i}><span className="num">{String(i + 1).padStart(2, '0')}</span><h3>{a.nombre}</h3><p>{a.descripcion}</p></li>
        ))}
      </ol>
      <div className="llamado bloque">
        <Turbofan className="llamado-dibujo" />
        <div>
          <h2>¿Quieres entrar?</h2>
          <ul>{k.requisitos.map((r, i) => <li key={i}>{r}</li>)}</ul>
          <a className="boton" href="#/unete">Llenar registro</a>
        </div>
      </div>
    </section>
  );
}

export function Registro({ c, enviar }) {
  return (
    <section className="pagina estrecha">
      <Encabezado hoja="Registro de integrantes" titulo="Únete a SOAC">
        Llena el formulario y te contactamos antes de la siguiente sesión informativa.
      </Encabezado>
      <Formulario enviar={enviar} asunto="Registro de nuevo integrante" campos={[
        { n: 'nombre', l: 'Nombre completo', req: true },
        { n: 'correo', l: 'Correo', t: 'email', req: true },
        { n: 'telefono', l: 'Teléfono o WhatsApp', t: 'tel' },
        { n: 'matricula', l: 'Matrícula (si eres estudiante UACJ)' },
        { n: 'carrera', l: 'Carrera y semestre' },
        { n: 'area', l: 'Área que te interesa', opciones: ['Aún no sé', ...c.comunidad.areas.map((a) => a.nombre)] },
        { n: 'motivo', l: '¿Por qué quieres entrar?', area: true },
      ]} />
    </section>
  );
}

// ---------- Alianzas ----------

export function Alianzas({ c, enviar }) {
  const a = c.alianzas;
  const socios = a.socios.filter((s) => s.nombre);
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 06 · Alianzas" titulo={a.titulo}>{a.texto}</Encabezado>
      <div className="dos-col">
        <div>
          <h2 className="subtitulo">Qué ofrecemos</h2>
          <ul className="lista-check">{a.ofrecemos.map((o, i) => <li key={i}>{o}</li>)}</ul>
          {socios.length > 0 && <>
            <h2 className="subtitulo">Aliados</h2>
            <ul className="socios">
              {socios.map((s, i) => (
                <li key={i}>
                  <a href={s.url || undefined} target="_blank" rel="noopener">
                    {s.logo ? <img src={s.logo} alt={s.nombre} /> : <span className="socio-nombre">{s.nombre}</span>}
                  </a>
                  <small>{s.tipo}</small>
                </li>
              ))}
            </ul>
          </>}
        </div>
        <div className="caja-form" id="portal">
          <h2 className="subtitulo">Portal de alianzas</h2>
          <p>Cuéntanos qué tienes en mente. Te respondemos por correo.</p>
          <Formulario enviar={enviar} asunto="Propuesta de alianza" campos={[
            { n: 'organizacion', l: 'Organización', req: true },
            { n: 'contacto', l: 'Nombre de contacto', req: true },
            { n: 'correo', l: 'Correo', t: 'email', req: true },
            { n: 'telefono', l: 'Teléfono', t: 'tel' },
            { n: 'tipo', l: 'Tipo de colaboración', opciones: ['Proyecto técnico', 'Patrocinio', 'Prácticas o empleo', 'Charla o taller', 'Otro'] },
            { n: 'mensaje', l: 'Descripción', area: true, req: true },
          ]} />
        </div>
      </div>
    </section>
  );
}

// ---------- Galería ----------

export function Galeria({ c }) {
  const [abierta, setAbierta] = useState(null);
  const fotos = [...c.galeria].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 07 · Galería" titulo="Galería" />
      {fotos.length === 0 ? <p className="vacio">Aún no hay fotos.</p> : (
        <ul className="galeria">
          {fotos.map((g, i) => (
            <li key={i}>
              <button type="button" onClick={() => g.imagen && setAbierta(g)} disabled={!g.imagen}>
                {g.imagen ? <img src={g.imagen} alt={g.pie} loading="lazy" /> : <DibujoRelleno indice={i} />}
              </button>
              <p>{g.pie}<time dateTime={g.fecha}>{fechaLarga(g.fecha)}</time>{g.credito && <small className="credito">{g.credito}</small>}</p>
            </li>
          ))}
        </ul>
      )}
      {abierta && (
        <div className="visor" role="dialog" aria-modal="true" aria-label={abierta.pie} onClick={() => setAbierta(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={abierta.imagen} alt={abierta.pie} />
            <figcaption>{abierta.pie} · {fechaLarga(abierta.fecha)}{abierta.credito && <small className="credito"> {abierta.credito}</small>}</figcaption>
            <button type="button" className="icono" onClick={() => setAbierta(null)} aria-label="Cerrar">×</button>
          </figure>
        </div>
      )}
    </section>
  );
}

// ---------- Contacto ----------

export function Contacto({ c, enviar }) {
  const k = c.contacto, s = c.sitio;
  return (
    <section className="pagina">
      <Encabezado hoja="Hoja 08 · Contacto" titulo={k.titulo}>{k.texto}</Encabezado>
      <div className="dos-col">
        <dl className="datos">
          <dt>Correo</dt><dd><a href={`mailto:${s.correo}`}>{s.correo}</a></dd>
          {s.telefono && <><dt>Teléfono</dt><dd>{s.telefono}</dd></>}
          <dt>Dónde estamos</dt><dd>{k.direccion}</dd>
          <dt>Horario</dt><dd>{k.horario}</dd>
          {s.redes.filter((r) => r.url).length > 0 && <><dt>Redes</dt><dd className="redes">{s.redes.filter((r) => r.url).map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)}</dd></>}
          <Rumbos className="rumbos" />
        </dl>
        <div className="caja-form">
          <Formulario enviar={enviar} asunto="Mensaje desde el sitio" campos={[
            { n: 'nombre', l: 'Nombre', req: true },
            { n: 'correo', l: 'Correo', t: 'email', req: true },
            { n: 'mensaje', l: 'Mensaje', area: true, req: true },
          ]} />
        </div>
      </div>
    </section>
  );
}

// ---------- Formulario genérico ----------

function Formulario({ campos, asunto, enviar }) {
  const [estado, setEstado] = useState('listo');
  if (estado === 'enviado') return <p className="exito" role="status">Gracias. Recibimos tu mensaje y te escribiremos pronto.</p>;
  if (estado === 'correo') return <p className="exito" role="status">Se abrió tu aplicación de correo con el mensaje listo. Solo falta que lo envíes.</p>;
  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const datos = Object.fromEntries(new FormData(e.target));
      setEstado('enviando');
      try { setEstado(await enviar(asunto, datos)); } catch { setEstado('error'); }
    }}>
      {campos.map((f) => (
        <div className="campo" key={f.n}>
          <label htmlFor={'f-' + f.n}>{f.l}{f.req && <span aria-hidden="true"> *</span>}</label>
          {f.area ? <textarea id={'f-' + f.n} name={f.n} rows="5" required={f.req} />
            : f.opciones ? <select id={'f-' + f.n} name={f.n}>{f.opciones.map((o) => <option key={o}>{o}</option>)}</select>
              : <input id={'f-' + f.n} name={f.n} type={f.t || 'text'} required={f.req} />}
        </div>
      ))}
      {estado === 'error' && <p className="error">No se pudo enviar. Intenta de nuevo o escríbenos directo por correo.</p>}
      <button className="boton" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar'}</button>
    </form>
  );
}

export function PiePagina({ c }) {
  const s = c.sitio;
  return (
    <footer className="pie">
      <Pista numero="36" className="pista" />
      <div className="cajetin">
        <div className="cajetin-nombre"><span>Proyecto</span><strong>{s.nombre} · {s.nombreLargo}</strong></div>
        <div><span>Institución</span>{s.institucion}</div>
        <div><span>Ubicación</span>{s.ciudad}</div>
        <div><span>Contacto</span><a href={`mailto:${s.correo}`}>{s.correo}</a></div>
        <div><span>Redes</span>{s.redes.filter((r) => r.url).map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)}</div>
        <div><span>Rev.</span>{new Date().getFullYear()} · <a href="#/admin" className="discreto">Admin</a></div>
      </div>
    </footer>
  );
}

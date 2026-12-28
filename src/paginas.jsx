import { useState, useMemo } from 'react';
import { Logotipo, Imagen, Foto, Encabezado, Puntos, Visor, Instagram, Formulario, parrafos } from './piezas.jsx';
import { medida } from './fotos.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoyISO = () => iso(new Date());
const fechaLarga = (f) => {
  if (!f) return '';
  const [a, m, d] = f.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
};
const ultimoDia = (e) => (e.fechaFin > e.fecha ? e.fechaFin : e.fecha) || '';
const fechaEvento = (e) => {
  const fin = ultimoDia(e);
  if (fin === e.fecha) return fechaLarga(e.fecha);
  return e.fecha.slice(0, 7) === fin.slice(0, 7) ? `${Number(e.fecha.slice(8))} y ${fechaLarga(fin)}`.replace(' y ', Number(fin.slice(8)) - Number(e.fecha.slice(8)) > 1 ? ' al ' : ' y ') : `${fechaLarga(e.fecha)} al ${fechaLarga(fin)}`;
};
const separar = (eventos) => {
  const hoy = hoyISO();
  const orden = [...eventos].filter((e) => e.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  // De un evento que se repite solo se anuncia la próxima fecha, y no cuenta como evento realizado salvo que tenga fotos.
  const vistos = new Set();
  const primera = (e) => !e.repite || (!vistos.has(e.titulo) && vistos.add(e.titulo));
  return {
    proximos: orden.filter((e) => ultimoDia(e) >= hoy && primera(e)),
    realizados: orden.filter((e) => ultimoDia(e) < hoy && (!e.repite || e.imagen || e.fotos?.length)).reverse(),
  };
};

// ---------- Inicio ----------

export function Inicio({ c }) {
  const { proximos, realizados } = separar(c.eventos);
  const i = c.inicio;
  return (
    <>
      <section className="portada">
        {i.foto && <img src={medida(i.foto, 1920)} alt="" fetchPriority="high" />}
        <div className="ancho">
          <h1>{i.titulo}</h1>
          <div>
            <p>{i.subtitulo}</p>
            <div className="acciones">
              <button type="button" className="boton dorado" onClick={() => document.getElementById('impacto').scrollIntoView()}>{i.botonPrincipal}</button>
              <a className="boton claro" href="#/alianzas">{i.botonSecundario}</a>
            </div>
          </div>
        </div>
      </section>
      {i.aviso && <p className="franja-aviso"><span className="ancho">{i.aviso}</span></p>}

      <section className="banda" id="impacto">
        <div className="ancho dos-col">
          <div>
            <h2>{i.trayectoriaTitulo}</h2>
            <div className="destacado">{parrafos(c.nosotros.texto)}</div>
            <a className="enlace" href="#/nosotros">Misión, visión y mesa directiva</a>
          </div>
          <div>
            {proximos.length > 0 && <><h3>Próximos eventos</h3><ListaBreve eventos={proximos.slice(0, 3)} /></>}
            {realizados.length > 0 && <><h3>Trayectoria</h3><ListaBreve eventos={realizados.slice(0, 5)} /></>}
            <a className="enlace" href="#/eventos">Ver eventos</a>
          </div>
        </div>
      </section>

      {c.ejes.length > 0 && <EjesInicio ejes={c.ejes} />}
      <Instagram c={c} />
      <InvitacionEmpresas c={c} />
    </>
  );
}

function ListaBreve({ eventos }) {
  return (
    <ol className="breve">
      {eventos.map((e, i) => <li key={i}><time dateTime={e.fecha}>{fechaEvento(e)}</time><strong>{e.titulo}</strong></li>)}
    </ol>
  );
}

// La foto cambia con el eje señalado.
function EjesInicio({ ejes }) {
  const [activo, setActivo] = useState(0);
  const visible = Math.min(activo, ejes.length - 1);
  return (
    <section className="ejes-inicio">
      <div className="ejes-foto">
        {ejes.map((e, i) => e.imagen && <img key={i} src={medida(e.imagen, 1400)} alt="" className={i === visible ? 'visible' : ''} loading="lazy" />)}
      </div>
      <div className="ejes-lista">
        <h2>Ejes de trabajo</h2>
        <ul>
          {ejes.map((e, i) => (
            <li key={i}><a href="#/proyectos" className={i === visible ? 'activo' : ''} onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)}>{e.titulo}</a></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InvitacionEmpresas({ c }) {
  const a = c.alianzas;
  return (
    <section className="banda">
      <div className="ancho invitacion">
        <h2>{a.titulo}</h2>
        <div>
          <p>{a.texto}</p>
          <a className="boton" href="#/alianzas">{c.inicio.botonSecundario}</a>
        </div>
      </div>
      {a.foto && <img className="panoramica" src={medida(a.foto, 1920)} alt="" loading="lazy" />}
    </section>
  );
}

// ---------- Quiénes Somos ----------

export function Nosotros({ c }) {
  const n = c.nosotros;
  return (
    <>
      <Encabezado e={c.encabezados.nosotros} />
      <section className="banda">
        <div className="ancho dos-col centrado">
          <div className="destacado">{parrafos(n.texto)}</div>
          <Foto src={n.foto} credito={n.creditoFoto} />
        </div>
      </section>
      <section className="banda marino">
        <div className="ancho dos-col">
          <div><h2>Misión</h2><p>{n.mision}</p></div>
          <div><h2>Visión</h2><p>{n.vision}</p></div>
        </div>
      </section>
      <section className="banda gris">
        <div className="ancho">
          <h2>{n.colaborarTitulo}</h2>
          <Puntos lista={n.colaborar} />
          <a className="boton" href="#/alianzas">{c.inicio.botonSecundario}</a>
        </div>
      </section>
      {n.directiva.length > 0 && (
        <section className="banda">
          <div className="ancho">
            <h2>Mesa directiva</h2>
            <ul className={'personas' + (n.directiva.some((p) => p.foto) ? ' con-retratos' : '')}>
              {n.directiva.map((p, i) => (
                <li key={i}>
                  {p.foto && <img src={p.foto} alt="" loading="lazy" />}
                  <span>{p.cargo}</span>
                  <strong>{p.nombre}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

// ---------- Ejes y Proyectos ----------

export function Proyectos({ c }) {
  return (
    <>
      <Encabezado e={c.encabezados.proyectos} />
      <section className="banda">
        <div className="ancho ejes">
          {c.ejes.map((e, i) => (
            <article key={i} className="eje">
              {e.imagen && <Foto src={e.imagen} credito={e.credito} indice={i} />}
              <div><h2>{e.titulo}</h2>{parrafos(e.texto)}</div>
            </article>
          ))}
        </div>
      </section>
      {c.proyectos.length > 0 && (
        <section className="banda gris">
          <div className="ancho">
            <h2>Proyectos</h2>
            <ul className="filas">
              {c.proyectos.map((p, i) => (
                <li key={i}>
                  <div><h3>{p.titulo}</h3><p className="meta">{[p.area, p.estado].filter(Boolean).join(', ')}</p></div>
                  <div>
                    <p>{p.resumen}</p>
                    {p.lider && <p>Responsable: {p.lider}</p>}
                    {p.imagen && <Foto src={p.imagen} credito={p.credito} />}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

// ---------- Eventos Sociales ----------

function descargarICS(e, sitio) {
  const f = e.fecha.replace(/-/g, '');
  const h = (e.hora || '09:00').replace(':', '') + '00';
  const esc = (t = '') => t.replace(/[,;\\]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const [a, m, d] = ultimoDia(e).split('-').map(Number);
  const fin = iso(new Date(a, m - 1, d + 1)).replace(/-/g, ''); // en eventos de día completo el fin no se incluye
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SOAC//Eventos//ES', 'BEGIN:VEVENT',
    `UID:${f}-${Math.random().toString(36).slice(2)}@soac`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    ...(e.hora ? [`DTSTART:${f}T${h}`, ...(e.horaFin > e.hora && !e.fechaFin ? [`DTEND:${f}T${e.horaFin.replace(':', '')}00`] : [])] : [`DTSTART;VALUE=DATE:${f}`, `DTEND;VALUE=DATE:${fin}`]),
    `SUMMARY:${esc(e.titulo)}`, `LOCATION:${esc(e.lugar)}`, `DESCRIPTION:${esc(e.descripcion)} (${sitio.nombre})`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  Object.assign(document.createElement('a'), { href: url, download: 'evento-soac.ics' }).click();
}

function EventoRealizado({ e, admin }) {
  const [abierta, setAbierta] = useState(null);
  const fotos = (e.fotos || []).filter((f) => f.imagen);
  return (
    <article className="realizado">
      <div>
        <p className="meta"><time dateTime={e.fecha}>{fechaEvento(e)}</time></p>
        {e.lugar && <p>{e.lugar}</p>}
      </div>
      <div>
        <h3>{e.titulo}</h3>
        {parrafos(e.descripcion)}
        {e.imagen && <Foto src={e.imagen} credito={e.credito} />}
      </div>
      {fotos.length > 0 && (
        <ul className="tira">
          {fotos.map((f, i) => (
            <li key={i}><button type="button" onClick={() => setAbierta(i)} aria-label={`Ampliar foto: ${f.pie || i + 1}`}><Imagen src={f.imagen} alt="" ancho={500} loading="lazy" /></button></li>
          ))}
        </ul>
      )}
      {admin && fotos.length === 0 && <p className="nota-admin">Aquí va la galería de este evento. Agrega las fotos en el panel, en Eventos → “Galería del evento”. Los visitantes no ven este recuadro.</p>}
      {abierta !== null && <Visor fotos={fotos} indice={abierta} cambiar={setAbierta} />}
    </article>
  );
}

const seRegistra = (e) => e.registro === 'Abierto' && !e.enlace;
const horario = (e) => e.hora && (e.horaFin > e.hora && !e.fechaFin ? `${e.hora} a ${e.horaFin} h` : `${e.hora} h`);

export function Eventos({ c, admin, enviar, calendario }) {
  const { proximos, realizados } = separar(c.eventos);
  const base = (proximos[0]?.fecha || hoyISO()).split('-').map(Number);
  const [elegido, setMes] = useState(null);
  const mes = elegido || { a: base[0], m: base[1] - 1 }; // el mes del próximo evento, hasta que el visitante lo cambie
  const [registro, setRegistro] = useState(null);
  const [dia, setDia] = useState(null);
  const hoy = hoyISO();

  const porDia = useMemo(() => {
    const r = {};
    c.eventos.filter((e) => e.fecha).forEach((e) => {
      const [a, m, d] = e.fecha.split('-').map(Number);
      for (let i = 0; i < 31; i++) {
        const f = iso(new Date(a, m - 1, d + i));
        if (f > ultimoDia(e)) break;
        (r[f] ||= []).push(e);
      }
    });
    return r;
  }, [c.eventos]);

  const celdas = [];
  const inicio = (new Date(mes.a, mes.m, 1).getDay() + 6) % 7; // lunes primero
  const total = new Date(mes.a, mes.m + 1, 0).getDate();
  for (let i = 0; i < inicio; i++) celdas.push(null);
  for (let d = 1; d <= total; d++) celdas.push(iso(new Date(mes.a, mes.m, d)));
  const mover = (n) => { const f = new Date(mes.a, mes.m + n, 1); setMes({ a: f.getFullYear(), m: f.getMonth() }); setDia(null); };
  const lista = dia ? porDia[dia] || [] : proximos;
  const vacio = { cargando: 'Cargando el calendario…', error: 'No pudimos cargar el calendario. Vuelve a intentarlo en unos minutos.' }[calendario.fase] || 'No hay fechas programadas por ahora.';

  return (
    <>
      <Encabezado e={c.encabezados.eventos} />
      {realizados.length > 0 && (
        <section className="banda">
          <div className="ancho">
            <h2>Eventos realizados</h2>
            {realizados.map((e, i) => <EventoRealizado key={e.titulo + i} e={e} admin={admin} />)}
          </div>
        </section>
      )}
      <section className="banda gris">
        <div className="ancho calendario-bloque">
          <div>
            <h2>Calendario aeronáutico</h2>
            <h3>{dia ? fechaLarga(dia) : 'Próximos eventos'}</h3>
            {dia && <button type="button" className="boton-texto" onClick={() => setDia(null)}>Ver los próximos</button>}
            {lista.length === 0 ? <p role="status">{vacio}</p> : (
              <ul className="lista-eventos">
                {lista.map((e) => { const clave = `${e.fecha} ${e.hora} ${e.titulo}`; return (
                  <li key={clave}>
                    <p className="meta">{[fechaEvento(e), horario(e), e.lugar].filter(Boolean).join(', ')}</p>
                    <h4>{e.titulo}</h4>
                    {parrafos(e.descripcion)}
                    {ultimoDia(e) >= hoy && (
                      <div className="evento-acciones">
                        {e.enlace && <a href={e.enlace} target="_blank" rel="noopener">Registrarme</a>}
                        {seRegistra(e) && registro !== clave && <button type="button" className="boton chico" onClick={() => setRegistro(clave)}>Registrarme</button>}
                        <button type="button" className="boton-texto" onClick={() => descargarICS(e, c.sitio)}>Añadir a mi calendario</button>
                      </div>
                    )}
                    {seRegistra(e) && registro === clave && ultimoDia(e) >= hoy && (
                      <div className="evento-registro">
                        <Formulario enviar={enviar} asunto={`Registro a ${e.titulo}`} formulario="eventos" extra={{ evento: e.titulo, fecha_evento: e.fecha }}
                          boton="Enviar registro" exito="Gracias. Recibimos tu registro para este evento." campos={[
                            { n: 'nombre', l: 'Nombre completo', req: true },
                            { n: 'correo', l: 'Correo', t: 'email', req: true },
                            { n: 'telefono', l: 'Teléfono o WhatsApp', t: 'tel' },
                          ]} />
                      </div>
                    )}
                  </li>
                ); })}
              </ul>
            )}
          </div>
          <div className="calendario">
            <div className="cal-cabeza">
              <button type="button" onClick={() => mover(-1)} aria-label="Mes anterior">←</button>
              <strong aria-live="polite">{MESES[mes.m]} {mes.a}</strong>
              <button type="button" onClick={() => mover(1)} aria-label="Mes siguiente">→</button>
            </div>
            <div className="cal-grid">
              {DIAS.map((d, i) => <span key={i} className="cal-dia-nombre">{d}</span>)}
              {celdas.map((f, i) => f ? (
                <button type="button" key={i}
                  className={['cal-dia', porDia[f] && 'con-evento', f === hoy && 'hoy', f === dia && 'elegido'].filter(Boolean).join(' ')}
                  onClick={() => setDia(f === dia ? null : f)} disabled={!porDia[f]}
                  aria-label={fechaLarga(f) + (porDia[f] ? `: ${porDia[f].map((e) => e.titulo).join(', ')}` : '')}>
                  {Number(f.slice(8))}
                </button>
              ) : <span key={i} />)}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- Comunidad y registro ----------

export function Comunidad({ c }) {
  const k = c.comunidad;
  return (
    <>
      <Encabezado e={c.encabezados.comunidad} />
      <section className="banda">
        <div className="ancho dos-col centrado">
          <div className="destacado">{parrafos(k.texto)}</div>
          {k.foto && <Foto src={k.foto} />}
        </div>
      </section>
      <section className="banda gris">
        <div className="ancho">
          <h2>¿Quiénes forman parte?</h2>
          <Puntos lista={k.areas.map((a) => ({ titulo: a.nombre, texto: a.descripcion }))} />
        </div>
      </section>
      <section className="banda marino">
        <div className="ancho requisitos">
          <div>
            <h2>Requisitos para integrarte</h2>
            <a className="boton dorado" href="#/unete">Llenar registro</a>
          </div>
          <dl>{k.requisitos.map((r, i) => <div key={i}><dt>{r.titulo}</dt><dd>{r.texto}</dd></div>)}</dl>
        </div>
      </section>
      <Instagram c={c} />
    </>
  );
}

export function Registro({ c, enviar }) {
  return (
    <>
      <Encabezado e={{ titulo: 'Únete a la SOAC', texto: 'Completa tus datos y te contactamos para integrarte al área correspondiente.' }} />
      <section className="banda">
        <div className="ancho estrecho">
          <Formulario enviar={enviar} asunto="Registro de nuevo integrante" formulario="miembros" boton="Enviar registro" campos={[
            { n: 'nombre', l: 'Nombre completo', req: true },
            { n: 'correo', l: 'Correo', t: 'email', req: true },
            { n: 'telefono', l: 'Teléfono o WhatsApp', t: 'tel' },
            { n: 'area', l: '¿Con cuál te identificas?', opciones: c.comunidad.areas.map((a) => a.nombre) },
            { n: 'carrera', l: 'Carrera, profesión u organización' },
            { n: 'matricula', l: 'Matrícula (si eres estudiante de la UACJ)' },
            { n: 'motivo', l: '¿Qué te interesa hacer en la SOAC?', area: true },
          ]} />
        </div>
      </section>
    </>
  );
}

// ---------- Alianzas ----------

export function Alianzas({ c, enviar }) {
  const a = c.alianzas;
  const socios = a.socios.filter((s) => s.nombre);
  return (
    <>
      <Encabezado e={c.encabezados.alianzas} />
      <section className="banda">
        <div className="ancho dos-col">
          <div>
            <h2>{a.titulo}</h2>
            <div className="destacado"><p>{a.texto}</p></div>
            <h3 className="separado">¿Qué ofrecemos?</h3>
            <dl className="ofrecemos">{a.ofrecemos.map((o, i) => <div key={i}><dt>{o.titulo}</dt><dd>{o.texto}</dd></div>)}</dl>
          </div>
          <div className="caja-form">
            <h2>Portal de alianzas</h2>
            <p>Cuéntanos qué tienes en mente y te respondemos por correo.</p>
            <Formulario enviar={enviar} asunto="Propuesta de alianza" formulario="alianzas" boton="Enviar propuesta" campos={[
              { n: 'organizacion', l: 'Organización', req: true },
              { n: 'contacto', l: 'Nombre de contacto', req: true },
              { n: 'correo', l: 'Correo', t: 'email', req: true },
              { n: 'telefono', l: 'Teléfono', t: 'tel' },
              { n: 'tipo', l: 'Tipo de colaboración', opciones: ['Alianza institucional', 'Patrocinio', 'Evento conjunto', 'Proyecto de ingeniería', 'Vinculación con talento', 'Otro'] },
              { n: 'mensaje', l: 'Descripción', area: true, req: true },
            ]} />
          </div>
        </div>
      </section>
      {socios.length > 0 && (
        <section className="banda gris">
          <div className="ancho">
            <h2>Aliados</h2>
            <ul className="socios">
              {socios.map((s, i) => (
                <li key={i}>
                  <a href={s.url || undefined} target="_blank" rel="noopener">{s.logo ? <img src={s.logo} alt={s.nombre} /> : <strong>{s.nombre}</strong>}</a>
                  <small>{s.tipo}</small>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

// ---------- Galería ----------

export function Galeria({ c }) {
  const [abierta, setAbierta] = useState(null);
  const [album, setAlbum] = useState('Todas');
  // Las fotos de cada evento aparecen aquí solas, con el nombre del evento como álbum.
  const todas = [
    ...separar(c.eventos).realizados.flatMap((e) => (e.fotos || []).map((f) => ({ ...f, pie: f.pie || e.titulo, album: e.titulo }))),
    ...c.galeria,
  ].filter((f) => f.imagen);
  const albumes = [...new Set(todas.map((f) => f.album).filter(Boolean))];
  const fotos = album === 'Todas' ? todas : todas.filter((f) => f.album === album);
  return (
    <>
      <Encabezado e={c.encabezados.galeria} />
      <section className="banda">
        <div className="ancho">
          {albumes.length > 1 && (
            <div className="filtros" role="group" aria-label="Filtrar por álbum">
              {['Todas', ...albumes].map((a) => <button type="button" key={a} aria-pressed={album === a} onClick={() => setAlbum(a)}>{a}</button>)}
            </div>
          )}
          {fotos.length === 0 ? <p>Aún no hay fotos.</p> : (
            <ul className="galeria">
              {fotos.map((g, i) => (
                <li key={g.imagen.slice(-80) + i}>
                  <button type="button" onClick={() => setAbierta(i)} aria-label={`Ampliar: ${g.pie || 'foto'}`}><Imagen src={g.imagen} ancho={800} indice={i} loading="lazy" /></button>
                  <p>{g.pie}{g.fecha && <time dateTime={g.fecha}>{fechaLarga(g.fecha)}</time>}{g.credito && <small className="credito">{g.credito}</small>}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <Instagram c={c} />
      {abierta !== null && <Visor fotos={fotos} indice={abierta} cambiar={setAbierta} />}
    </>
  );
}

// ---------- Merchandising ----------

export function Merchandising({ c, enviar }) {
  const m = c.merchandising;
  const disponibles = m.productos.filter((p) => p.estado !== 'Agotado').map((p) => p.nombre);
  return (
    <>
      <Encabezado e={c.encabezados.merchandising} />
      {m.productos.length > 0 && (
        <section className="banda">
          <div className="ancho">
            <ul className="tarjetas productos">
              {m.productos.map((p, i) => (
                <li key={i}>
                  {p.imagen ? <Foto src={p.imagen} alt={p.nombre} ancho={800} /> : null}
                  <h3>{p.nombre}</h3>
                  <p className="precio">{[p.precio, p.estado !== 'Disponible' && p.estado].filter(Boolean).join(', ')}</p>
                  <p>{p.descripcion}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section className="banda gris">
        <div className="ancho dos-col">
          <div>
            <h2>{disponibles.length ? 'Haz tu pedido' : 'Todavía no hay artículos'}</h2>
            <div className="destacado"><p>{disponibles.length ? 'Dinos qué artículo quieres y te confirmamos por correo disponibilidad, pago y entrega.' : m.texto}</p></div>
          </div>
          <div className="caja-form">
            <Formulario enviar={enviar} asunto="Merchandising" campos={[
              { n: 'nombre', l: 'Nombre', req: true },
              { n: 'correo', l: 'Correo', t: 'email', req: true },
              ...(disponibles.length ? [{ n: 'articulo', l: 'Artículo', opciones: disponibles }] : []),
              { n: 'mensaje', l: disponibles.length ? 'Talla, color y cantidad' : '¿Qué te gustaría tener?', area: true, req: true },
            ]} />
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- Contacto ----------

export function Contacto({ c, enviar }) {
  const k = c.contacto, s = c.sitio;
  const redes = s.redes.filter((r) => r.url);
  return (
    <>
      <Encabezado e={c.encabezados.contacto} />
      <section className="banda">
        <div className="ancho dos-col">
          <dl className="datos">
            <div><dt>Correo</dt><dd><a href={`mailto:${s.correo}`}>{s.correo}</a></dd></div>
            {s.telefono && <div><dt>Teléfono</dt><dd>{s.telefono}</dd></div>}
            <div><dt>Dirección</dt><dd>{k.direccion}<br /><a className="enlace" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.direccion)}`} target="_blank" rel="noopener">Ver en el mapa</a></dd></div>
            <div><dt>Horario</dt><dd>{k.horario}</dd></div>
            {redes.length > 0 && <div><dt>Redes</dt><dd>{redes.map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)}</dd></div>}
          </dl>
          <div className="caja-form">
            <h2>Escríbenos</h2>
            <Formulario enviar={enviar} asunto="Mensaje desde el sitio" campos={[
              { n: 'nombre', l: 'Nombre', req: true },
              { n: 'correo', l: 'Correo', t: 'email', req: true },
              { n: 'mensaje', l: 'Mensaje', area: true, req: true },
            ]} />
          </div>
        </div>
      </section>
    </>
  );
}

export function PiePagina({ c, rutas }) {
  const s = c.sitio;
  return (
    <footer className="pie">
      <div className="ancho">
        <div className="pie-marca">
          <Logotipo s={s} className="pie-logo" />
          <p><strong>{s.nombreLargo} ({s.nombre})</strong>{s.institucion}</p>
        </div>
        <nav aria-label="Pie de página"><ul>{rutas.map(([clave, nombre]) => <li key={clave}><a href={`#/${clave}`}>{nombre}</a></li>)}</ul></nav>
        <address>
          <a href={`mailto:${s.correo}`}>{s.correo}</a>
          {s.redes.filter((r) => r.url).map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)}
          <span>{s.ciudad}</span>
        </address>
      </div>
      {s.creditoFotos && <p className="ancho pie-creditos">{s.creditoFotos}</p>}
      <p className="ancho pie-final"><span>© {new Date().getFullYear()} {s.nombreLargo}</span><a href="#/admin">Admin</a></p>
    </footer>
  );
}

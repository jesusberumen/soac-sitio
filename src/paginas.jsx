import { useState, useMemo, useEffect } from 'react';
import { Logotipo, Foto, Encabezado, Puntos, Visor, Instagram, Formulario } from './piezas.jsx';
import { idDe, useSitio } from './editor/contexto.js';
import { Texto, Enlace, Dato, Lista, Elemento, Secciones, NotaEdicion, BotonAgregar } from './editor/pagina.jsx';
import { Imagen, FotoPagina } from './editor/foto-pagina.jsx';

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
  if (!e.fecha) return 'Sin fecha: todavía no se muestra';
  const fin = ultimoDia(e);
  if (fin === e.fecha) return fechaLarga(e.fecha);
  return e.fecha.slice(0, 7) === fin.slice(0, 7) ? `${Number(e.fecha.slice(8))} y ${fechaLarga(fin)}`.replace(' y ', Number(fin.slice(8)) - Number(e.fecha.slice(8)) > 1 ? ' al ' : ' y ') : `${fechaLarga(e.fecha)} al ${fechaLarga(fin)}`;
};
// sinFecha: incluye al final de los próximos los que todavía no la tienen (solo al editar).
const separar = (eventos, sinFecha) => {
  const hoy = hoyISO();
  const orden = eventos.filter((e) => e.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return {
    proximos: [...orden.filter((e) => ultimoDia(e) >= hoy), ...(sinFecha ? eventos.filter((e) => !e.fecha) : [])],
    realizados: orden.filter((e) => ultimoDia(e) < hoy).reverse(),
  };
};
const rutaEvento = (c, e) => `eventos.${c.eventos.indexOf(e)}`;

// ---------- Inicio ----------

// Si se ocultó la presentación, la trayectoria se lee en Quiénes Somos.
function irATrayectoria() {
  const s = document.getElementById('impacto');
  if (s) s.scrollIntoView(); else location.hash = '#/nosotros';
}

export function Inicio({ c }) {
  const { ed } = useSitio();
  const { proximos, realizados } = separar(c.eventos);
  return (
    <>
      <section className="portada">
        <FotoPagina ruta="inicio" clave="foto" className="portada-foto" ancho={1920} sizes="100vw" loading={undefined} fetchpriority="high" />
        <div className="ancho">
          <Texto ruta="inicio.titulo" como="h1" vacio="Título principal" />
          <div>
            <Texto ruta="inicio.subtitulo" como="p" vacio="Subtítulo" />
            <div className="acciones">
              <Enlace ruta="inicio.botonPrincipal" className="boton dorado" onClick={irATrayectoria} />
              <Enlace ruta="inicio.botonSecundario" className="boton claro" href="#/alianzas" />
            </div>
          </div>
        </div>
      </section>
      {(c.inicio.aviso || ed) && <p className="franja-aviso"><Texto ruta="inicio.aviso" className="ancho" vacio="Aviso destacado (si lo dejas vacío, no se muestra)" /></p>}

      <Secciones pagina="inicio" partes={{
        presentacion: (
          <section className="banda" id="impacto">
            <div className="ancho dos-col">
              <div>
                <Texto ruta="inicio.trayectoriaTitulo" como="h2" />
                <div className="destacado"><Texto ruta="nosotros.texto" largo /></div>
                <Enlace ruta="rotulos.enlaceNosotros" className="enlace" href="#/nosotros" />
              </div>
              <div>
                {proximos.length > 0 && <><Texto ruta="rotulos.inicioProximos" como="h3" /><ListaBreve eventos={proximos.slice(0, 3)} /></>}
                {realizados.length > 0 && <><Texto ruta="rotulos.inicioRealizados" como="h3" /><ListaBreve eventos={realizados.slice(0, 5)} /></>}
                <NotaEdicion>Esta lista sale sola de los eventos. Se cambian en la página Eventos Sociales.</NotaEdicion>
                <Enlace ruta="rotulos.enlaceEventos" className="enlace" href="#/eventos" />
              </div>
            </div>
          </section>
        ),
        ejes: (c.ejes.length > 0 || ed) && <EjesInicio ejes={c.ejes} />,
        instagram: <Instagram />,
        empresas: <InvitacionEmpresas />,
      }} />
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
  const { ed } = useSitio();
  const [activo, setActivo] = useState(0);
  const visible = Math.min(activo, ejes.length - 1);
  const foto = { ancho: 1280, sizes: '(max-width: 860px) 100vw, 56vw' };
  return (
    <section className="ejes-inicio">
      <div className="ejes-foto">
        {ed ? ejes.length > 0 && <FotoPagina key={visible} ruta={`ejes.${visible}`} className="visible" {...foto} />
          : ejes.map((e, i) => e.imagen && <Imagen key={i} src={e.imagen} encuadre={e.encuadre} className={i === visible ? 'visible' : ''} loading="lazy" {...foto} />)}
      </div>
      <div className="ejes-lista">
        <Texto ruta="rotulos.ejes" como="h2" />
        <ul>
          {ejes.map((e, i) => {
            const senalar = { className: 'eje-nombre' + (i === visible ? ' activo' : ''), onMouseEnter: () => setActivo(i), onFocus: () => setActivo(i) };
            return <li key={i}>{ed ? <div {...senalar}><Texto ruta={`ejes.${i}.titulo`} vacio="Nombre del eje" /></div> : <a href="#/proyectos" {...senalar}>{e.titulo}</a>}</li>;
          })}
        </ul>
        <NotaEdicion>Los ejes se agregan, ordenan y quitan en la página Ejes y Proyectos.</NotaEdicion>
      </div>
    </section>
  );
}

function InvitacionEmpresas() {
  return (
    <section className="banda">
      <div className="ancho invitacion">
        <Texto ruta="alianzas.titulo" como="h2" />
        <div>
          <div className="destacado"><Texto ruta="alianzas.texto" largo /></div>
          <Enlace ruta="inicio.botonSecundario" className="boton" href="#/alianzas" />
        </div>
      </div>
      <FotoPagina ruta="alianzas" clave="foto" className="panoramica" ancho={1920} sizes="100vw" />
    </section>
  );
}

// ---------- Quiénes Somos ----------

export function Nosotros({ c }) {
  const { ed } = useSitio();
  const { directiva } = c.nosotros;
  const conRetratos = directiva.some((p) => p.foto);
  return (
    <>
      <Encabezado pagina="nosotros" />
      <Secciones pagina="nosotros" partes={{
        presentacion: (
          <section className="banda">
            <div className="ancho dos-col centrado">
              <div className="destacado"><Texto ruta="nosotros.texto" largo /></div>
              <Foto ruta="nosotros" clave="foto" credito="creditoFoto" siempre />
            </div>
          </section>
        ),
        mision: (
          <section className="banda marino">
            <div className="ancho dos-col">
              <div><Texto ruta="rotulos.mision" como="h2" /><Texto ruta="nosotros.mision" largo /></div>
              <div><Texto ruta="rotulos.vision" como="h2" /><Texto ruta="nosotros.vision" largo /></div>
            </div>
          </section>
        ),
        colaborar: (
          <section className="banda gris">
            <div className="ancho">
              <Texto ruta="nosotros.colaborarTitulo" como="h2" />
              <Puntos ruta="nosotros.colaborar" agregar="Agregar razón" />
              <Enlace ruta="inicio.botonSecundario" className="boton" href="#/alianzas" />
            </div>
          </section>
        ),
        directiva: (directiva.length > 0 || ed) && (
          <section className="banda">
            <div className="ancho">
              <Texto ruta="rotulos.directiva" como="h2" />
              <Lista ruta="nosotros.directiva" className={'personas' + (conRetratos ? ' con-retratos' : '')} agregar="Agregar persona" cuadricula mostrar={(p) => p.nombre || p.foto}>
                {(p, r) => (
                  <>
                    <FotoPagina ruta={r} clave="foto" className="retrato" ancho={640} sizes="(max-width: 860px) 50vw, 285px" />
                    <Texto ruta={`${r}.cargo`} vacio="Cargo" />
                    <Texto ruta={`${r}.nombre`} como="strong" vacio="Nombre" />
                  </>
                )}
              </Lista>
            </div>
          </section>
        ),
      }} />
    </>
  );
}

// ---------- Ejes y Proyectos ----------

export function Proyectos({ c }) {
  const { ed } = useSitio();
  return (
    <>
      <Encabezado pagina="proyectos" />
      <Secciones pagina="proyectos" partes={{
        ejes: (
          <section className="banda">
            <div className="ancho">
              <Lista ruta="ejes" como="div" elemento="article" className="ejes" claseElemento="eje" agregar="Agregar eje">
                {(e, r, i) => (
                  <>
                    <Foto ruta={r} indice={i} sizes="(max-width: 860px) 100vw, 460px" />
                    <div><Texto ruta={`${r}.titulo`} como="h2" vacio="Nombre del eje" /><Texto ruta={`${r}.texto`} largo vacio="Descripción" /></div>
                  </>
                )}
              </Lista>
            </div>
          </section>
        ),
        proyectos: (c.proyectos.length > 0 || ed) && (
          <section className="banda gris">
            <div className="ancho">
              <Texto ruta="rotulos.proyectos" como="h2" />
              <Lista ruta="proyectos" className="filas" agregar="Agregar proyecto">
                {(p, r) => (
                  <>
                    <div>
                      <Texto ruta={`${r}.titulo`} como="h3" vacio="Nombre del proyecto" />
                      <p className="meta">{ed ? <><Texto ruta={`${r}.area`} vacio="Área" />, <Dato ruta={r}>{p.estado || 'Estado'}</Dato></> : [p.area, p.estado].filter(Boolean).join(', ')}</p>
                    </div>
                    <div>
                      <Texto ruta={`${r}.resumen`} largo vacio="Descripción" />
                      {(p.lider || ed) && <p><Texto ruta="rotulos.responsable" /> <Texto ruta={`${r}.lider`} vacio="Nombre (opcional)" /></p>}
                      <Foto ruta={r} sizes="(max-width: 860px) 100vw, 680px" />
                    </div>
                  </>
                )}
              </Lista>
            </div>
          </section>
        ),
      }} />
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
    ...(e.hora ? [`DTSTART:${f}T${h}`] : [`DTSTART;VALUE=DATE:${f}`, `DTEND;VALUE=DATE:${fin}`]),
    `SUMMARY:${esc(e.titulo)}`, `LOCATION:${esc(e.lugar)}`, `DESCRIPTION:${esc(e.descripcion)} (${sitio.nombre})`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  Object.assign(document.createElement('a'), { href: url, download: 'evento-soac.ics' }).click();
}

function EventoRealizado({ e, ruta }) {
  const { ed } = useSitio();
  const [abierta, setAbierta] = useState(null);
  const fotos = (e.fotos || []).filter((f) => f.imagen);
  return (
    <Elemento ruta={ruta} como="article" className="realizado">
      <div>
        <p className="meta"><Dato ruta={ruta}><time dateTime={e.fecha}>{fechaEvento(e)}</time></Dato></p>
        <Texto ruta={`${ruta}.lugar`} como="p" vacio="Lugar" />
      </div>
      <div>
        <Texto ruta={`${ruta}.titulo`} como="h3" vacio="Nombre del evento" />
        <Texto ruta={`${ruta}.descripcion`} largo vacio="Cuenta qué se hizo" />
        <Foto ruta={ruta} sizes="(max-width: 860px) 100vw, 850px" />
      </div>
      {(fotos.length > 0 || ed) && (
        <div className="fotos-evento">
          <Lista ruta={`${ruta}.fotos`} className="tira" agregar="Agregar fotos del evento" fotos cuadricula mostrar={(f) => f.imagen}>
            {(f, r) => ed ? <FotoPagina ruta={r} sinQuitar className="cuadrada" ancho={480} sizes="200px" /> : (
              <button type="button" onClick={() => setAbierta(fotos.indexOf(f))} aria-label={`Ampliar foto: ${f.pie || fotos.indexOf(f) + 1}`}>
                <Imagen src={f.imagen} encuadre={f.encuadre} className="cuadrada" ancho={480} sizes="200px" loading="lazy" />
              </button>
            )}
          </Lista>
        </div>
      )}
      {abierta !== null && <Visor fotos={fotos} indice={abierta} cambiar={setAbierta} />}
    </Elemento>
  );
}

function EventoCalendario({ e, ruta, c }) {
  const { ed } = useSitio();
  return (
    <Elemento ruta={ruta}>
      <p className="meta">
        {ed ? <><Dato ruta={ruta}>{fechaEvento(e)}</Dato>, <Dato ruta={ruta}>{e.hora ? `${e.hora} h` : 'Hora'}</Dato>, <Texto ruta={`${ruta}.lugar`} vacio="Lugar" /></>
          : [fechaEvento(e), e.hora && `${e.hora} h`, e.lugar].filter(Boolean).join(', ')}
      </p>
      <Texto ruta={`${ruta}.titulo`} como="h4" vacio="Nombre del evento" />
      <Texto ruta={`${ruta}.descripcion`} largo vacio="Descripción" />
      <Foto ruta={ruta} sizes="(max-width: 860px) 100vw, 640px" />
      {ultimoDia(e) >= hoyISO() && (
        <div className="evento-acciones">
          {e.enlace && <Enlace ruta="rotulos.botonAsistir" className="asistir" href={e.enlace} target="_blank" rel="noopener" />}
          <Enlace ruta="rotulos.botonCalendario" className="boton-texto" onClick={() => descargarICS(e, c.sitio)} />
        </div>
      )}
    </Elemento>
  );
}

export function Eventos({ c }) {
  const { ed } = useSitio();
  const { proximos, realizados } = separar(c.eventos, ed);
  const base = (proximos[0]?.fecha || hoyISO()).split('-').map(Number);
  const [mes, setMes] = useState({ a: base[0], m: base[1] - 1 });
  const [dia, setDia] = useState(null);
  const hoy = hoyISO();
  // Al cambiar una fecha se deja de filtrar por día, para que el evento no desaparezca de la vista.
  const fechas = c.eventos.map((e) => e.fecha + e.fechaFin).join();
  useEffect(() => setDia(null), [fechas]);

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
  const agregar = ed && <BotonAgregar texto="Agregar evento" onClick={() => ed.agregar('eventos')} />;

  return (
    <>
      <Encabezado pagina="eventos" />
      <Secciones pagina="eventos" partes={{
        realizados: (realizados.length > 0 || ed) && (
          <section className="banda">
            <div className="ancho">
              <Texto ruta="rotulos.realizados" como="h2" />
              {realizados.map((e) => <EventoRealizado key={idDe(e)} e={e} ruta={rutaEvento(c, e)} />)}
              {agregar}
              <NotaEdicion>Los eventos se acomodan solos por fecha: aquí quedan los que ya pasaron y abajo, en el calendario, los que vienen.</NotaEdicion>
            </div>
          </section>
        ),
        calendario: (
          <section className="banda gris">
            <div className="ancho calendario-bloque">
              <div>
                <Texto ruta="rotulos.calendario" como="h2" />
                {dia ? <h3>{fechaLarga(dia)}</h3> : <Texto ruta="rotulos.proximos" como="h3" />}
                {dia && <button type="button" className="boton-texto" onClick={() => setDia(null)}>Ver los próximos</button>}
                {lista.length === 0 ? <Texto ruta="rotulos.sinEventos" como="p" />
                  : <ul className="lista-eventos">{lista.map((e) => <EventoCalendario key={idDe(e)} e={e} ruta={rutaEvento(c, e)} c={c} />)}</ul>}
                {agregar}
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
        ),
      }} />
    </>
  );
}

// ---------- Comunidad y registro ----------

export function Comunidad() {
  return (
    <>
      <Encabezado pagina="comunidad" />
      <Secciones pagina="comunidad" partes={{
        presentacion: (
          <section className="banda">
            <div className="ancho dos-col centrado">
              <div className="destacado"><Texto ruta="comunidad.texto" largo /></div>
              <Foto ruta="comunidad" clave="foto" />
            </div>
          </section>
        ),
        areas: (
          <section className="banda gris">
            <div className="ancho">
              <Texto ruta="rotulos.areas" como="h2" />
              <Puntos ruta="comunidad.areas" titulo="nombre" texto="descripcion" agregar="Agregar área" />
            </div>
          </section>
        ),
        requisitos: (
          <section className="banda marino">
            <div className="ancho requisitos">
              <div>
                <Texto ruta="rotulos.requisitos" como="h2" />
                <Enlace ruta="rotulos.botonUnete" className="boton dorado" href="#/unete" />
              </div>
              <Definiciones ruta="comunidad.requisitos" agregar="Agregar requisito" />
            </div>
          </section>
        ),
        instagram: <Instagram />,
      }} />
    </>
  );
}

// Lista de títulos con su texto debajo, en una columna.
const Definiciones = ({ ruta, className, agregar }) => (
  <div>
    <Lista ruta={ruta} como="dl" elemento="div" className={className} agregar={agregar}>
      {(x, r) => <><Texto ruta={`${r}.titulo`} como="dt" vacio="Título" /><dd><Texto ruta={`${r}.texto`} largo vacio="Escribe el texto" /></dd></>}
    </Lista>
  </div>
);

export function Registro({ c, enviar }) {
  return (
    <>
      <Encabezado pagina="unete" />
      <Secciones pagina="unete" partes={{
        formulario: (
          <section className="banda">
            <div className="ancho estrecho">
              <Formulario enviar={enviar} asunto="Registro de nuevo integrante" boton="rotulos.botonRegistro" campos={[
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
        ),
      }} />
    </>
  );
}

// ---------- Alianzas ----------

export function Alianzas({ c, enviar }) {
  const { ed } = useSitio();
  return (
    <>
      <Encabezado pagina="alianzas" />
      <Secciones pagina="alianzas" partes={{
        portal: (
          <section className="banda">
            <div className="ancho dos-col">
              <div>
                <Texto ruta="alianzas.titulo" como="h2" />
                <div className="destacado"><Texto ruta="alianzas.texto" largo /></div>
                <Texto ruta="rotulos.ofrecemos" como="h3" className="separado" />
                <Definiciones ruta="alianzas.ofrecemos" className="ofrecemos" agregar="Agregar punto" />
              </div>
              <div className="caja-form">
                <Texto ruta="rotulos.portal" como="h2" />
                <Texto ruta="rotulos.portalTexto" como="p" />
                <Formulario enviar={enviar} asunto="Propuesta de alianza" boton="rotulos.botonAlianza" campos={[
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
        ),
        socios: (c.alianzas.socios.some((s) => s.nombre) || ed) && (
          <section className="banda gris">
            <div className="ancho">
              <Texto ruta="rotulos.aliados" como="h2" />
              <Lista ruta="alianzas.socios" className="socios" agregar="Agregar aliado" cuadricula mostrar={(s) => s.nombre}>
                {(s, r) => {
                  const logo = { ancho: 320, sizes: '180px', alt: s.nombre, className: 'logo-socio' };
                  return (
                    <>
                      {ed ? <><div className="socio"><FotoPagina ruta={r} clave="logo" {...logo} /></div><Texto ruta={`${r}.nombre`} como="strong" vacio="Nombre" /></>
                        : <a className="socio" href={s.url || undefined} target="_blank" rel="noopener">{s.logo ? <Imagen src={s.logo} encuadre={s.encuadre} {...logo} /> : <strong>{s.nombre}</strong>}</a>}
                      <Texto ruta={`${r}.tipo`} como="small" vacio="Tipo de alianza" />
                    </>
                  );
                }}
              </Lista>
            </div>
          </section>
        ),
      }} />
    </>
  );
}

// ---------- Galería ----------

export function Galeria({ c }) {
  const { ed } = useSitio();
  return (
    <>
      <Encabezado pagina="galeria" />
      <Secciones pagina="galeria" partes={{
        fotos: <section className="banda"><div className="ancho">{ed ? <GaleriaEditable /> : <FotosGaleria c={c} />}</div></section>,
        instagram: <Instagram />,
      }} />
    </>
  );
}

const TAMANO_GALERIA = '(max-width: 560px) 100vw, (max-width: 860px) 50vw, 400px';

function GaleriaEditable() {
  return (
    <>
      <NotaEdicion>Las fotos de cada evento también se muestran aquí, pero se cambian en Eventos Sociales. El álbum y la fecha de una foto están en sus detalles.</NotaEdicion>
      <Lista ruta="galeria" className="galeria" agregar="Agregar fotos" fotos cuadricula>
        {(g, r, i) => (
          <>
            <FotoPagina ruta={r} sinQuitar className="foto" alt={g.pie} indice={i} sizes={TAMANO_GALERIA} />
            <p><Texto ruta={`${r}.pie`} vacio="Pie de foto" />{g.fecha && <Dato ruta={r}><time dateTime={g.fecha}>{fechaLarga(g.fecha)}</time></Dato>}{g.credito && <Texto ruta={`${r}.credito`} como="small" className="credito" />}</p>
          </>
        )}
      </Lista>
    </>
  );
}

function FotosGaleria({ c }) {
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
      {albumes.length > 1 && (
        <div className="filtros" role="group" aria-label="Filtrar por álbum">
          {['Todas', ...albumes].map((a) => <button type="button" key={a} aria-pressed={album === a} onClick={() => setAlbum(a)}>{a}</button>)}
        </div>
      )}
      {fotos.length === 0 ? <Texto ruta="rotulos.sinFotos" como="p" /> : (
        <ul className="galeria">
          {fotos.map((g, i) => (
            <li key={g.imagen.slice(-80) + i}>
              <button type="button" onClick={() => setAbierta(i)} aria-label={`Ampliar: ${g.pie || 'foto'}`}><Imagen src={g.imagen} encuadre={g.encuadre} className="foto" sizes={TAMANO_GALERIA} indice={i} loading="lazy" /></button>
              <p>{g.pie}{g.fecha && <time dateTime={g.fecha}>{fechaLarga(g.fecha)}</time>}{g.credito && <small className="credito">{g.credito}</small>}</p>
            </li>
          ))}
        </ul>
      )}
      {abierta !== null && <Visor fotos={fotos} indice={abierta} cambiar={setAbierta} />}
    </>
  );
}

// ---------- Merchandising ----------

export function Merchandising({ c, enviar }) {
  const { ed } = useSitio();
  const { productos } = c.merchandising;
  const disponibles = productos.filter((p) => p.estado !== 'Agotado').map((p) => p.nombre);
  const hay = disponibles.length > 0;
  return (
    <>
      <Encabezado pagina="merchandising" />
      <Secciones pagina="merchandising" partes={{
        productos: (productos.length > 0 || ed) && (
          <section className="banda">
            <div className="ancho">
              <Lista ruta="merchandising.productos" className="tarjetas productos" agregar="Agregar artículo" cuadricula>
                {(p, r) => (
                  <>
                    <Foto ruta={r} alt={p.nombre} sizes={TAMANO_GALERIA} />
                    <Texto ruta={`${r}.nombre`} como="h3" vacio="Nombre del artículo" />
                    <p className="precio">{ed ? <><Texto ruta={`${r}.precio`} vacio="Precio" />, <Dato ruta={r}>{p.estado}</Dato></> : [p.precio, p.estado !== 'Disponible' && p.estado].filter(Boolean).join(', ')}</p>
                    <Texto ruta={`${r}.descripcion`} largo vacio="Descripción, tallas o colores" />
                  </>
                )}
              </Lista>
            </div>
          </section>
        ),
        pedido: (
          <section className="banda gris">
            <div className="ancho dos-col">
              <div>
                <Texto ruta={hay ? 'rotulos.pedido' : 'rotulos.sinProductos'} como="h2" key={hay ? 'hay' : 'no'} />
                <div className="destacado"><Texto ruta={hay ? 'rotulos.pedidoTexto' : 'merchandising.texto'} largo /></div>
              </div>
              <div className="caja-form">
                <Formulario enviar={enviar} asunto="Merchandising" campos={[
                  { n: 'nombre', l: 'Nombre', req: true },
                  { n: 'correo', l: 'Correo', t: 'email', req: true },
                  ...(hay ? [{ n: 'articulo', l: 'Artículo', opciones: disponibles }] : []),
                  { n: 'mensaje', l: hay ? 'Talla, color y cantidad' : '¿Qué te gustaría tener?', area: true, req: true },
                ]} />
              </div>
            </div>
          </section>
        ),
      }} />
    </>
  );
}

// ---------- Contacto ----------

// Al editar se escribe; para el visitante es un enlace a su correo.
const Correo = ({ correo }) => (useSitio().ed ? <Texto ruta="sitio.correo" vacio="Correo" /> : <a href={`mailto:${correo}`}>{correo}</a>);

export function Contacto({ c, enviar }) {
  const { ed } = useSitio();
  const s = c.sitio;
  const redes = s.redes.filter((r) => r.url);
  const dato = (rotulo, contenido) => <div><Texto ruta={`rotulos.${rotulo}`} como="dt" /><dd>{contenido}</dd></div>;
  return (
    <>
      <Encabezado pagina="contacto" />
      <Secciones pagina="contacto" partes={{
        datos: (
          <section className="banda">
            <div className="ancho dos-col">
              <div>
                <dl className="datos">
                  {dato('correo', <Correo correo={s.correo} />)}
                  {(s.telefono || ed) && dato('telefono', <Texto ruta="sitio.telefono" vacio="Teléfono (si lo dejas vacío, no se muestra)" />)}
                  {dato('direccion', <><Texto ruta="contacto.direccion" vacio="Dirección" /><br /><Enlace ruta="rotulos.mapa" className="enlace" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.contacto.direccion)}`} target="_blank" rel="noopener" /></>)}
                  {dato('horario', <Texto ruta="contacto.horario" vacio="Horario" />)}
                  {redes.length > 0 && dato('redes', redes.map((r, i) => (ed ? <span key={i}>{r.red} </span> : <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)))}
                </dl>
                <NotaEdicion>Las redes y el correo de los formularios se cambian en Ajustes.</NotaEdicion>
              </div>
              <div className="caja-form">
                <Texto ruta="rotulos.escribenos" como="h2" />
                <Formulario enviar={enviar} asunto="Mensaje desde el sitio" campos={[
                  { n: 'nombre', l: 'Nombre', req: true },
                  { n: 'correo', l: 'Correo', t: 'email', req: true },
                  { n: 'mensaje', l: 'Mensaje', area: true, req: true },
                ]} />
              </div>
            </div>
          </section>
        ),
      }} />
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
          <p><strong>{s.nombreLargo} ({s.nombre})</strong><Texto ruta="sitio.institucion" vacio="Institución" /></p>
        </div>
        <nav aria-label="Pie de página"><ul>{rutas.map(([clave, nombre]) => <li key={clave}><a href={`#/${clave}`}>{nombre}</a></li>)}</ul></nav>
        <address>
          <Correo correo={s.correo} />
          {s.redes.filter((r) => r.url).map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener">{r.red}</a>)}
          <Texto ruta="sitio.ciudad" vacio="Ciudad" />
        </address>
      </div>
      <Texto ruta="sitio.creditoFotos" como="p" className="ancho pie-creditos" vacio="Créditos de fotografía" />
      <p className="ancho pie-final"><span>© {new Date().getFullYear()} {s.nombreLargo}</span><a href="#/admin">Admin</a></p>
    </footer>
  );
}

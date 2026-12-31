// Campos de formulario para lo que no se edita directamente sobre la página. Los tipos salen de esquema.js.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { prepararFoto } from '../almacen.js';
import { medida } from '../fotos.js';
import { Icono } from './iconos.jsx';

export function Campo({ campo, valor, cambiar }) {
  const id = useId();
  const { tipo, etiqueta, ayuda } = campo;
  if (tipo === 'grupo') {
    return (
      <fieldset className="ed-campo">
        <legend>{etiqueta}</legend>
        {campo.campos.map((c) => <Campo key={c.clave} campo={c} valor={valor?.[c.clave]} cambiar={(v) => cambiar({ ...valor, [c.clave]: v })} />)}
      </fieldset>
    );
  }
  if (tipo === 'imagen') return <CampoImagen campo={campo} valor={valor || ''} cambiar={cambiar} />;
  if (tipo === 'lista') return <CampoLista campo={campo} valor={valor || []} cambiar={cambiar} />;

  const props = { id, value: valor || '', onChange: (e) => cambiar(e.target.value), 'aria-describedby': ayuda && id + 'a' };
  // Un enlace pegado sin https:// llevaría a una página que no existe dentro de este sitio.
  if (campo.tipoInput === 'url') props.onBlur = () => { const u = props.value.trim(); if (/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(u)) cambiar(`https://${u}`); };
  const TIPOS = { fecha: 'date', hora: 'time', color: 'color' };
  return (
    <div className={'ed-campo' + (tipo === 'color' ? ' ed-color' : '')}>
      <label htmlFor={id}>{etiqueta}</label>
      {tipo === 'parrafo' ? <textarea rows={campo.filas || 4} {...props} />
        : tipo === 'opciones' ? <select {...props}>{campo.valores.map((v) => <option key={v}>{v}</option>)}</select>
          : <input type={TIPOS[tipo] || campo.tipoInput || 'text'} {...props} value={props.value || (tipo === 'color' ? '#000000' : '')} />}
      {ayuda && <small id={id + 'a'}>{ayuda}</small>}
    </div>
  );
}

function CampoImagen({ campo, valor, cambiar }) {
  const id = useId();
  const [error, setError] = useState('');
  const [preparando, setPreparando] = useState(false);
  const [encima, setEncima] = useState(false);
  const [enlace, setEnlace] = useState(null); // null: el campo para pegar un enlace está cerrado
  const archivo = useRef(null);
  // Preparar la foto tarda: al terminar se usa la función vigente, para no encimar lo que se editó mientras tanto.
  // Si se cierra la ventana antes, la foto se coloca de todos modos.
  const vigente = useRef(null);
  useEffect(() => { vigente.current = cambiar; });

  const usar = async (f) => {
    if (!f || preparando) return;
    setError(''); setPreparando(true);
    try { const ref = await prepararFoto(f); vigente.current(ref); setEnlace(null); } catch (e) { setError(e.message); }
    setPreparando(false);
  };
  const usarEnlace = () => {
    const u = enlace.trim();
    if (!/^https:\/\/\S+$/.test(u)) return setError('El enlace debe empezar con https:// y llevar directo a una imagen.');
    setError(''); cambiar(u); setEnlace(null);
  };
  return (
    <div className={'ed-campo ed-foto' + (encima ? ' encima' : '')} role="group" aria-labelledby={id}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.stopPropagation(); setEncima(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setEncima(false); }}
      onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); e.stopPropagation(); setEncima(false); usar(e.dataTransfer.files[0]); } }}>
      <span id={id} className="ed-etiqueta">{campo.etiqueta}</span>
      <div className="ed-foto-fila">
        <div className="ed-miniatura">{valor ? <img key={valor} src={medida(valor, 400)} alt="" /> : <Icono nombre="foto" />}</div>
        <div>
          <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { usar(e.target.files[0]); e.target.value = ''; }} />
          <div className="ed-botones">
            <button type="button" className="boton fantasma ed-boton" aria-disabled={preparando} onClick={() => !preparando && archivo.current.click()}>
              {preparando ? 'Preparando…' : valor ? 'Cambiar foto' : 'Elegir foto'}
            </button>
            {valor && !preparando && <button type="button" className="ed-enlace" onClick={() => cambiar('')}>Quitar</button>}
          </div>
          <small>{encima ? 'Suéltala aquí' : 'También puedes arrastrarla hasta aquí.'}{campo.medida && !encima && <> Medida recomendada: {campo.medida}.</>}</small>
        </div>
      </div>
      {enlace === null
        ? <button type="button" className="ed-enlace" onClick={() => setEnlace('')}>Usar el enlace de una imagen</button>
        : (
          <div className="ed-fila">
            <input type="url" autoFocus aria-label="Enlace de la imagen" placeholder="https://" value={enlace} onChange={(e) => setEnlace(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); usarEnlace(); } }} />
            <button type="button" className="boton fantasma ed-boton" onClick={usarEnlace}>Usar</button>
          </div>
        )}
      {error && <p className="ed-error" role="alert">{error}</p>}
    </div>
  );
}

const Agregar = ({ hacer }) => <button type="button" className="boton fantasma ed-boton" onClick={hacer}><Icono nombre="agregar" />Agregar</button>;

// Tras agregar, mover o quitar, lleva el foco al elemento que corresponde.
function useFoco() {
  const caja = useRef(null), destino = useRef('');
  useLayoutEffect(() => { if (destino.current) { caja.current.querySelector(destino.current)?.focus(); destino.current = ''; } });
  return [caja, (selector) => { destino.current = selector; }];
}

function CampoLista({ campo, valor, cambiar }) {
  const [abierto, setAbierto] = useState(null);
  const [caja, enfocar] = useFoco();
  const mover = (i, d) => {
    const j = i + d;
    if (!valor[j]) return;
    const copia = [...valor]; [copia[i], copia[j]] = [copia[j], copia[i]];
    enfocar(`[data-i="${j}"] [data-mover="${d}"]`);
    if (abierto !== null) setAbierto(abierto === i ? j : abierto === j ? i : abierto);
    cambiar(copia);
  };
  const quitar = (i) => {
    setAbierto(null); enfocar(`[data-i="${Math.min(i, valor.length - 2)}"] button, .ed-boton`);
    cambiar(valor.filter((_, j) => j !== i));
  };
  return (
    <fieldset className="ed-campo" ref={caja}>
      <legend>{campo.etiqueta}</legend>
      {valor.length > 0 && (
        <ul className="ed-lista">
          {valor.map((item, i) => {
            const nombre = campo.titulo(item) || 'Sin título', ver = abierto === i;
            return (
              <li key={i} data-i={i}>
                <div className="ed-item">
                  <button type="button" className="ed-item-titulo" aria-expanded={ver} onClick={() => setAbierto(ver ? null : i)}><Icono nombre="desplegar" /><span>{nombre}</span></button>
                  {valor.length > 1 && <>
                    <button type="button" className="ed-icono" data-mover="-1" aria-label={`Subir ${nombre}`} title="Subir" aria-disabled={i === 0} onClick={() => mover(i, -1)}><Icono nombre="subir" /></button>
                    <button type="button" className="ed-icono" data-mover="1" aria-label={`Bajar ${nombre}`} title="Bajar" aria-disabled={i === valor.length - 1} onClick={() => mover(i, 1)}><Icono nombre="bajar" /></button>
                  </>}
                  <button type="button" className="ed-icono" aria-label={`Quitar ${nombre}`} title="Quitar" onClick={() => quitar(i)}><Icono nombre="quitar" /></button>
                </div>
                {ver && (
                  <div className="ed-item-cuerpo">
                    {campo.campos.map((c) => <Campo key={c.clave} campo={c} valor={item[c.clave]} cambiar={(v) => cambiar(valor.map((x, j) => (j === i ? { ...item, [c.clave]: v } : x)))} />)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Agregar hacer={() => { setAbierto(valor.length); enfocar(`[data-i="${valor.length}"] .ed-item-cuerpo :is(input:not([type=file]), textarea, select, button)`); cambiar([...valor, { ...campo.nuevo }]); }} />
    </fieldset>
  );
}

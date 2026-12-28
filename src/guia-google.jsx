// Sección "Google" del panel: pasos para conectar la cuenta y estado de la conexión.
import { useRef, useState } from 'react';
import CODIGO from '../google/Codigo.gs';
import { esConexion } from './google.js';

export function EstadoGoogle({ conexion, calendario }) {
  if (!conexion?.trim()) return <p className="nota">Todavía no hay conexión. El sitio funciona igual: los eventos salen del panel y los formularios abren el correo del visitante.</p>;
  if (!esConexion(conexion)) return <p className="error" role="alert">Esa dirección no es la correcta. Debe empezar con https://script.google.com/ y terminar en /exec.</p>;
  if (calendario.fase === 'cargando') return <p className="aviso-panel" role="status">Probando la conexión…</p>;
  if (calendario.fase === 'error') return <p className="error" role="alert">{calendario.error || 'Google no respondió. Revisa que en el paso 5 hayas elegido “Cualquier usuario” (o “Cualquier persona”).'}</p>;
  const n = calendario.eventos.length;
  return <p className="aviso-panel" role="status">Conectado. {n === 0 ? 'El calendario todavía no tiene eventos.' : n === 1 ? 'Se leyó 1 evento del calendario.' : `Se leyeron ${n} eventos del calendario.`}</p>;
}

export function GuiaGoogle({ conectado }) {
  const caja = useRef(null);
  const [copiado, setCopiado] = useState(false);
  const copiar = () => { caja.current.select(); setCopiado(document.execCommand('copy')); };
  return (
    <>
      <details className="guia" open={!conectado}>
        <summary>Cómo conectar la cuenta (una sola vez)</summary>
        <p>Hazlo en una computadora, en una ventana de incógnito donde solo esté abierta la cuenta de Google de la SOAC.</p>
        <ol>
          <li>Copia este código.
            <textarea ref={caja} readOnly rows="4" value={CODIGO} aria-label="Código para Apps Script" />
            <button type="button" className="boton chico" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar código'}</button>
          </li>
          <li>Abre <a href="https://script.google.com/create" target="_blank" rel="noopener">un proyecto nuevo de Apps Script</a>, borra lo que trae, pega el código y guarda.</li>
          <li>Arriba, junto a “Ejecutar”, elige <strong>instalar</strong> y pulsa Ejecutar. Google pedirá permiso y avisará que no verificó la aplicación: es tu propio código. Entra a “Configuración avanzada”, luego “Ir a…”, y permite el acceso.</li>
          <li>Te llegará un correo con el enlace de la hoja. El calendario “Eventos SOAC (sitio web)” ya estará en Google Calendar.</li>
          <li>Pulsa Implementar, “Nueva implementación”, y en el engrane elige “Aplicación web”. En “Ejecutar como” deja tu cuenta y en “Quién tiene acceso” elige <strong>Cualquier usuario</strong> (no la opción que pide cuenta de Google). Pulsa Implementar.</li>
          <li>Copia la dirección de la aplicación web, que termina en /exec, y pégala arriba. Cuando diga “Conectado”, pulsa “Publicar cambios”.</li>
        </ol>
      </details>
      <details className="guia" open={conectado}>
        <summary>Uso diario</summary>
        <ul>
          <li><strong>Agregar un evento:</strong> créalo en Google Calendar y elige el calendario “Eventos SOAC (sitio web)”. Aparece en el sitio en unos cinco minutos.</li>
          <li><strong>Invitar personas:</strong> agrégalas como invitados del evento. Google les manda la invitación. El sitio nunca muestra la lista de invitados.</li>
          <li><strong>Recibir registros:</strong> escribe en la descripción una línea que diga <em>Registro: abierto</em>. Si usas otro formulario, escribe <em>Registro:</em> y su enlace.</li>
          <li><strong>Lo que no debe verse:</strong> en ese calendario todo es público, salvo los eventos con visibilidad “Privado”.</li>
          <li><strong>Fotos de un evento:</strong> agrégalo en la sección Eventos de este panel con el mismo nombre y fecha, y sube ahí las fotos.</li>
          <li><strong>Ver registros:</strong> están en la hoja “SOAC - Registros”, con una pestaña por formulario. No cambies los títulos de las columnas; puedes agregar otras.</li>
          <li><strong>Dar acceso a alguien:</strong> comparte con esa persona el calendario o la hoja desde Google.</li>
        </ul>
      </details>
    </>
  );
}

// Arrastrar para ordenar, con mouse, dedo o teclado. Solo se toma del asa, para no estorbar a los textos.
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Icono } from './iconos.jsx';

// nombre(id) se usa para lo que oye quien navega con lector de pantalla.
export function Ordenable({ ids, mover, nombre, cuadricula, children }) {
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const lugar = (o) => (o ? `lugar ${ids.indexOf(o.id) + 1} de ${ids.length}` : 'fuera de la lista');
  return (
    <DndContext sensors={sensores} collisionDetection={closestCenter} autoScroll={{ acceleration: 5 }}
      onDragEnd={({ active, over }) => { if (over && over.id !== active.id) mover(ids.indexOf(active.id), ids.indexOf(over.id)); }}
      accessibility={{
        screenReaderInstructions: { draggable: 'Pulsa espacio para tomarlo, muévelo con las flechas y pulsa espacio para soltarlo. Escape cancela.' },
        announcements: {
          onDragStart: ({ active }) => `Tomaste ${nombre(active.id)}.`,
          onDragOver: ({ over }) => `Ahora en ${lugar(over)}.`,
          onDragEnd: ({ active, over }) => `Soltaste ${nombre(active.id)} en ${lugar(over)}.`,
          onDragCancel: ({ active }) => `${nombre(active.id)} regresó a su lugar.`,
        },
      }}>
      <SortableContext items={ids} strategy={cuadricula ? rectSortingStrategy : verticalListSortingStrategy}>{children}</SortableContext>
    </DndContext>
  );
}

// { caja: props del elemento, asa: props de su asa, tomado }
export function useArrastre(id) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform: t, transition, isDragging } = useSortable({ id, attributes: { roleDescription: 'elemento que se puede mover' } });
  return {
    caja: { ref: setNodeRef, style: { transform: t ? `translate3d(${Math.round(t.x)}px, ${Math.round(t.y)}px, 0)` : undefined, transition } },
    asa: { ref: setActivatorNodeRef, ...attributes, ...listeners },
    tomado: isDragging,
  };
}

export const Asa = ({ asa, nombre }) => (
  <button type="button" {...asa.asa} className="ed-asa" aria-label={`Mover ${nombre}`} title="Arrastra para mover"><Icono nombre="mover" /></button>
);

import type { ReactNode } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import type { Item } from '../../lib/types'

type Props = {
  items: Item[]
  onReorder: (movedId: string, targetId: string) => void
  children: ReactNode
}

const INSTRUCTIONS =
  'To reorder, press Space or Enter to pick up the item, use the Up and Down arrow keys to move it, then press Space or Enter again to drop it. Press Escape to cancel.'

/**
 * Makes a group of <ItemRow>s reorderable with mouse, touch or keyboard.
 * Screen readers hear the item names as they move.
 */
export function SortableGroup({ items, onReorder, children }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), // small move before a drag starts, so clicks still work
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }), // long-press on phones, so scrolling still works
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const textOf = (id: string | number) => items.find((item) => item.id === id)?.text ?? 'item'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up "${textOf(active.id)}".`,
    onDragOver: ({ active, over }) =>
      over ? `"${textOf(active.id)}" is over "${textOf(over.id)}".` : `"${textOf(active.id)}" is no longer over a position.`,
    onDragEnd: ({ active, over }) =>
      over ? `"${textOf(active.id)}" was dropped at the position of "${textOf(over.id)}".` : `"${textOf(active.id)}" was dropped.`,
    onDragCancel: ({ active }) => `Reordering cancelled. "${textOf(active.id)}" went back to its place.`,
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={handleDragEnd}
      accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <ul className="items">{children}</ul>
      </SortableContext>
    </DndContext>
  )
}

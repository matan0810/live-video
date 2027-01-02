import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { dropPlace, keepInGroup, type RowBox } from './dropPlace';

/** This near the top or the bottom of the window, the page scrolls along (the save bar is there). */
const EDGE_PX = 110;
const MOST_PX_PER_FRAME = 14;

interface Held {
  from: number;
  rows: RowBox[];
  /** Where on the page it was taken, and where in the window the finger is now. */
  startY: number;
  pointerY: number;
}

export interface Drag {
  from: number;
  to: number;
  shift: number;
  /** From one row's top to the next one's: what the others move aside by. */
  step: number;
}

/**
 * Dragging the rows of a list by a handle, with a finger or a mouse. The list itself changes
 * only when the row is let go; Escape, or a gesture the phone takes over, leaves it as it was.
 */
export function useDragOrder(
  listRef: RefObject<HTMLElement | null>,
  onDrop: (from: number, to: number) => void,
) {
  const held = useRef<Held | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const isDragging = drag !== null;

  const follow = () => {
    if (!held.current) return;
    const { from, rows, startY, pointerY } = held.current;
    const shift = keepInGroup(rows, from, pointerY + window.scrollY - startY);
    setDrag({
      from,
      shift,
      to: dropPlace(rows, from, shift),
      step: (rows[1]?.top ?? 0) - (rows[0]?.top ?? 0),
    });
  };
  const letGo = () => {
    held.current = null;
    setDrag(null);
  };

  const followRef = useRef(follow);
  useEffect(() => {
    followRef.current = follow;
  });
  useEffect(() => {
    if (!isDragging) return;
    let frame = 0;
    const scroll = () => {
      const y = held.current?.pointerY ?? window.innerHeight / 2;
      const past = Math.min(0, y - EDGE_PX) + Math.max(0, y - window.innerHeight + EDGE_PX);
      if (past !== 0) {
        window.scrollBy(0, Math.max(-1, Math.min(1, past / EDGE_PX)) * MOST_PX_PER_FRAME);
        followRef.current();
      }
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      held.current = null;
      setDrag(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isDragging]);

  const handleProps = (from: number) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || held.current || !listRef.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const rows = [...listRef.current.children].map((row) => {
        const { top, height } = row.getBoundingClientRect();
        return { top: top + window.scrollY, height };
      });
      held.current = {
        from,
        rows,
        startY: event.clientY + window.scrollY,
        pointerY: event.clientY,
      };
      follow();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!held.current) return;
      held.current.pointerY = event.clientY;
      follow();
    },
    onPointerUp: () => {
      if (held.current && drag && drag.to !== drag.from) onDrop(drag.from, drag.to);
      letGo();
    },
    onPointerCancel: letGo,
  });

  return { drag, handleProps };
}

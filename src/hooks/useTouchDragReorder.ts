import { useCallback, useRef, useState } from "react";

export function useTouchDragReorder(
  onReorder: (fromIndex: number, toIndex: number) => void
) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const activePointerId = useRef<number | null>(null);
  const activeIndex = useRef<number | null>(null);
  const currentOverIndex = useRef<number | null>(null);

  const onPointerDown = useCallback((index: number, e: React.PointerEvent) => {
    // Only primary button for mouse, or touch/pen
    if (e.button !== 0 && e.pointerType === "mouse") return;

    // Prevent default scroll behavior when touching the handle
    if (e.cancelable) e.preventDefault();

    try {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      // Ignored if not supported
    }

    activePointerId.current = e.pointerId;
    activeIndex.current = index;
    currentOverIndex.current = index;
    setDraggedIndex(index);
    setDragOverIndex(index);

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (activePointerId.current === null || activeIndex.current === null) return;
      const element = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
      if (!element) return;

      const itemRow = element.closest("[data-drag-index]");
      if (itemRow) {
        const rawIndex = itemRow.getAttribute("data-drag-index");
        if (rawIndex !== null) {
          const targetIndex = Number.parseInt(rawIndex, 10);
          if (!Number.isNaN(targetIndex) && targetIndex !== currentOverIndex.current) {
            currentOverIndex.current = targetIndex;
            setDragOverIndex(targetIndex);
          }
        }
      }
    };

    const cleanup = () => {
      activePointerId.current = null;
      activeIndex.current = null;
      currentOverIndex.current = null;
      setDraggedIndex(null);
      setDragOverIndex(null);

      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", cleanup);
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      if (activePointerId.current === upEvent.pointerId) {
        const from = activeIndex.current;
        const to = currentOverIndex.current;
        if (from !== null && to !== null && from !== to) {
          onReorder(from, to);
        }
        cleanup();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", cleanup);
  }, [onReorder]);

  return {
    draggedIndex,
    dragOverIndex,
    getHandleProps: (index: number) => ({
      onPointerDown: (e: React.PointerEvent) => onPointerDown(index, e),
      style: { touchAction: "none" as const },
    }),
    getItemProps: (index: number) => ({
      "data-drag-index": index,
    }),
  };
}

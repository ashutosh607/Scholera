import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useReducedMotion } from "motion/react";

export function SortableModuleItem({
  mod,
  enabled = false,
  activeDragType = null,
  activeResourceModuleId = null,
  isDropHighlighted = false,
  innerRef,
  children,
}) {
  const reduced = useReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
    isOver: isOverSortable,
  } = useSortable({
    id: mod.id,
    data: { type: "module", module: mod },
    disabled: !enabled,
  });

  const { setNodeRef: setDropRef, isOver: isOverDrop } = useDroppable({
    id: `module-drop-${mod.id}`,
    data: { type: "module-drop", moduleId: mod.id },
    disabled: !enabled || activeDragType !== "resource",
  });

  const setCombinedRef = (node) => {
    setSortableRef(node);
    setDropRef(node);
    if (typeof innerRef === "function") innerRef(node);
  };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: reduced ? undefined : transition || "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
  };

  const isResourceTarget =
    enabled && activeDragType === "resource" && activeResourceModuleId !== mod.id;
  const isOver = isOverSortable || isOverDrop || isDropHighlighted;

  return children({
    setRef: setCombinedRef,
    style,
    isDragging,
    isOverModule: enabled && activeDragType === "module" && isOver && !isDragging,
    isResourceTarget,
    isResourceDropActive: isResourceTarget && isOver,
    dragHandleProps: enabled ? { attributes, listeners } : null,
  });
}

export function SortableResourceItem({ resource, enabled = false, children }) {
  const reduced = useReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: resource.id,
    data: { type: "resource", resource, moduleId: resource.moduleId },
    disabled: !enabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: reduced ? undefined : transition || "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  };

  return (
    <div ref={setNodeRef} style={style}>
      {children({
        dragHandleProps: enabled ? { attributes, listeners } : null,
        isDragging,
      })}
    </div>
  );
}

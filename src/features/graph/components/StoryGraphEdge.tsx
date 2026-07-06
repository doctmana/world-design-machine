import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from "reactflow";
import type { MouseEvent as ReactMouseEvent } from "react";

type StoryGraphEdgeData = {
  label: string;
  selected?: boolean;
  onSelectEdge?: (edgeId: string) => void;
  onOpenEdgeMenu?: (args: { edgeId: string; x: number; y: number }) => void;
};

export function StoryGraphEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  data,
}: EdgeProps<StoryGraphEdgeData>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  function handleLabelClick(event: ReactMouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    data?.onSelectEdge?.(id);
  }

  function handleLabelContextMenu(event: ReactMouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    data?.onOpenEdgeMenu?.({
      edgeId: id,
      x: event.clientX,
      y: event.clientY,
    });
  }

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={style}
        interactionWidth={32}
      />
      <EdgeLabelRenderer>
        <button
          type="button"
          className={`story-edge-label ${data?.selected ? "selected" : ""}`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY - 18}px)`,
          }}
          onMouseDown={(event) => event.stopPropagation()}
          onMouseUp={(event) => event.stopPropagation()}
          onClick={handleLabelClick}
          onContextMenu={handleLabelContextMenu}
        >
          {data?.label ?? ""}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

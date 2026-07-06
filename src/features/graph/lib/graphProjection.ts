import { MarkerType, type Edge, type Node } from "reactflow";
import type { StoryWorkspace } from "../../story/model";
import {
  getEdgeKindLabel,
  getThreadStateLabel,
} from "../../story/lib/storyLabels";

const kindColumns = {
  character: 0,
  event: 1,
  setting: 2,
  thread: 3,
} as const;

export function projectWorkspaceToGraph(
  workspace: StoryWorkspace,
  selectedNodeId: string | null,
  selectedEdgeId: string | null,
  options?: {
    onExpandNode?: (args: { nodeId: string; x: number; y: number }) => void;
    onSelectEdge?: (edgeId: string) => void;
    onOpenEdgeMenu?: (args: { edgeId: string; x: number; y: number }) => void;
  }
): {
  nodes: Node[];
  edges: Edge[];
} {
  const rowsByKind = new Map<string, number>();

  const nodes: Node[] = workspace.nodes.map((node) => {
    const row = rowsByKind.get(node.kind) ?? 0;
    rowsByKind.set(node.kind, row + 1);

    return {
      id: node.id,
      type: "storyNode",
      selected: node.id === selectedNodeId,
      position:
        node.position ?? {
          x: kindColumns[node.kind] * 260,
          y: row * 150,
        },
      data: {
        kind: node.kind,
        label: `${node.label}${node.kind === "thread" && node.threadState === "resolved" ? `（${getThreadStateLabel("resolved")}）` : ""}`,
        summary: node.summary,
        tags: node.tags,
        threadState: node.threadState,
        onExpandNode: options?.onExpandNode,
      },
      draggable: true,
    };
  });

  const edges: Edge[] = workspace.edges.map((edge) => {
    const stroke =
      edge.kind === "timeline-before"
        ? "#f3b452"
        : edge.kind === "causes"
          ? "#d67686"
          : edge.kind === "depends-on"
            ? "#7c9ab3"
            : edge.kind === "thread-links"
              ? "#9f7aea"
              : "#8fb0bb";

    return {
      id: edge.id,
      type: "storyEdge",
      source: edge.from,
      target: edge.to,
      selected: edge.id === selectedEdgeId,
      label: edge.label ?? getEdgeKindLabel(edge.kind),
      animated: edge.kind === "timeline-before" || edge.kind === "causes",
      interactionWidth: 42,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
        width: edge.id === selectedEdgeId ? 24 : 20,
        height: edge.id === selectedEdgeId ? 24 : 20,
      },
      style: {
        stroke,
        strokeWidth: edge.id === selectedEdgeId ? 5.2 : 3.6,
        strokeDasharray:
          edge.kind === "depends-on"
            ? "10 7"
            : edge.kind === "thread-links"
              ? "4 6"
              : undefined,
      },
      labelStyle: {
        fill: "#f7f4ea",
        fontSize: 13,
        fontWeight: edge.id === selectedEdgeId ? 800 : 700,
      },
      data: {
        label: edge.label ?? getEdgeKindLabel(edge.kind),
        selected: edge.id === selectedEdgeId,
        onSelectEdge: options?.onSelectEdge,
        onOpenEdgeMenu: options?.onOpenEdgeMenu,
      },
    };
  });

  return { nodes, edges };
}

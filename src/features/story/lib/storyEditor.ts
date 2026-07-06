import type {
  StoryEdge,
  StoryEdgeKind,
  StoryNode,
  StoryNodeKind,
  StoryThreadState,
  StoryWorkspace,
} from "../model";

export type StoryNodeEditorInput = {
  kind: StoryNodeKind;
  label: string;
  summary?: string;
  tags: string[];
  threadState?: StoryThreadState;
  position?: {
    x: number;
    y: number;
  };
};

export type StoryEdgeEditorInput = {
  from: string;
  to: string;
  kind: StoryEdgeKind;
  label?: string;
};

function now() {
  return new Date().toISOString();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanOptional(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function createNodeId(label: string) {
  return `${slugify(label) || "node"}-${Date.now()}`;
}

function createEdgeId(from: string, to: string, kind: StoryEdgeKind) {
  return `${slugify(from)}-${kind}-${slugify(to)}-${Date.now()}`;
}

export function createNodeFromEditor(input: StoryNodeEditorInput): StoryNode {
  const timestamp = now();

  return {
    id: createNodeId(input.label),
    kind: input.kind,
    label: input.label.trim(),
    summary: cleanOptional(input.summary),
    threadState: input.kind === "thread" ? input.threadState ?? "open" : undefined,
    tags: input.tags,
    position: input.position,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createEdgeFromEditor(input: StoryEdgeEditorInput): StoryEdge {
  return {
    id: createEdgeId(input.from, input.to, input.kind),
    from: input.from,
    to: input.to,
    kind: input.kind,
    label: cleanOptional(input.label),
    createdAt: now(),
  };
}

export function updateWorkspaceNode(
  workspace: StoryWorkspace,
  nodeId: string,
  input: StoryNodeEditorInput
): StoryWorkspace {
  return {
    ...workspace,
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    nodes: workspace.nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            kind: input.kind,
            label: input.label.trim(),
            summary: cleanOptional(input.summary),
            threadState: input.kind === "thread" ? input.threadState ?? "open" : undefined,
            tags: input.tags,
            position: input.position ?? node.position,
            updatedAt: now(),
          }
        : node
    ),
  };
}

export function updateWorkspaceNodePosition(
  workspace: StoryWorkspace,
  nodeId: string,
  position: { x: number; y: number }
): StoryWorkspace {
  return {
    ...workspace,
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    nodes: workspace.nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            position,
            updatedAt: now(),
          }
        : node
    ),
  };
}

export function addWorkspaceNode(
  workspace: StoryWorkspace,
  input: StoryNodeEditorInput
): { workspace: StoryWorkspace; node: StoryNode } {
  const node = createNodeFromEditor(input);

  return {
    node,
    workspace: {
      ...workspace,
      meta: {
        ...workspace.meta,
        updatedAt: now(),
      },
      nodes: [...workspace.nodes, node],
    },
  };
}

export function updateWorkspaceEdge(
  workspace: StoryWorkspace,
  edgeId: string,
  input: Pick<StoryEdgeEditorInput, "kind" | "label">
): StoryWorkspace {
  return {
    ...workspace,
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    edges: workspace.edges.map((edge) =>
      edge.id === edgeId
        ? {
            ...edge,
            kind: input.kind,
            label: cleanOptional(input.label),
          }
        : edge
    ),
  };
}

export function addWorkspaceEdge(
  workspace: StoryWorkspace,
  input: StoryEdgeEditorInput
): { workspace: StoryWorkspace; edge: StoryEdge } {
  const edge = createEdgeFromEditor(input);

  return {
    edge,
    workspace: {
      ...workspace,
      meta: {
        ...workspace.meta,
        updatedAt: now(),
      },
      edges: [...workspace.edges, edge],
    },
  };
}

export function removeWorkspaceEdge(workspace: StoryWorkspace, edgeId: string): StoryWorkspace {
  return {
    ...workspace,
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    edges: workspace.edges.filter((edge) => edge.id !== edgeId),
  };
}

export function removeWorkspaceNode(workspace: StoryWorkspace, nodeId: string): StoryWorkspace {
  return {
    ...workspace,
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    nodes: workspace.nodes.filter((node) => node.id !== nodeId),
    edges: workspace.edges.filter((edge) => edge.from !== nodeId && edge.to !== nodeId),
  };
}

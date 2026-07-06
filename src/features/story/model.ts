export type StoryNodeKind = "character" | "event" | "setting" | "thread";

export type StoryThreadState = "open" | "resolved";

export type StoryEdgeKind =
  | "relationship"
  | "participates-in"
  | "takes-place-in"
  | "timeline-before"
  | "causes"
  | "depends-on"
  | "thread-links";

export type StoryNode = {
  id: string;
  kind: StoryNodeKind;
  label: string;
  summary?: string;
  threadState?: StoryThreadState;
  tags: string[];
  position?: {
    x: number;
    y: number;
  };
  createdAt: string;
  updatedAt: string;
};

export type StoryEdge = {
  id: string;
  kind: StoryEdgeKind;
  from: string;
  to: string;
  label?: string;
  createdAt: string;
};

export type StoryWorkspaceMeta = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  version: 1;
};

export type StoryWorkspace = {
  meta: StoryWorkspaceMeta;
  nodes: StoryNode[];
  edges: StoryEdge[];
};

function createWorkspaceId() {
  return `workspace-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeWorkspaceTitle(title: string | undefined) {
  if (!title || title === "Untitled Story Workspace") {
    return "未命名故事图谱";
  }

  return title;
}

function createTimestamp() {
  return new Date().toISOString();
}

export function createEmptyWorkspace(title = "未命名故事图谱", id = createWorkspaceId()): StoryWorkspace {
  const timestamp = createTimestamp();

  return {
    meta: {
      id,
      title: normalizeWorkspaceTitle(title),
      createdAt: timestamp,
      updatedAt: timestamp,
      version: 1,
    },
    nodes: [],
    edges: [],
  };
}

export function normalizeWorkspace(candidate: unknown): StoryWorkspace {
  if (!candidate || typeof candidate !== "object") {
    return createEmptyWorkspace();
  }

  const objectCandidate = candidate as Partial<StoryWorkspace>;
  const fallback = createEmptyWorkspace(
    typeof objectCandidate.meta?.title === "string"
      ? normalizeWorkspaceTitle(objectCandidate.meta.title)
      : undefined
  );

  return {
    meta: {
      ...fallback.meta,
      ...objectCandidate.meta,
      id:
        typeof objectCandidate.meta?.id === "string" && objectCandidate.meta.id
          ? objectCandidate.meta.id
          : fallback.meta.id,
      title: normalizeWorkspaceTitle(objectCandidate.meta?.title ?? fallback.meta.title),
      version: 1,
    },
    nodes: Array.isArray(objectCandidate.nodes) ? objectCandidate.nodes : [],
    edges: Array.isArray(objectCandidate.edges) ? objectCandidate.edges : [],
  };
}

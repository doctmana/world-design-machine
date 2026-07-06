import { createEmptyWorkspace, normalizeWorkspace, type StoryWorkspace } from "../model";

export type StoryLibrary = {
  activeWorkspaceId: string;
  workspaces: StoryWorkspace[];
};

export function createEmptyStoryLibrary(): StoryLibrary {
  const workspace = createEmptyWorkspace();

  return {
    activeWorkspaceId: workspace.meta.id,
    workspaces: [workspace],
  };
}

export function normalizeStoryLibrary(candidate: unknown): StoryLibrary {
  if (!candidate || typeof candidate !== "object") {
    return createEmptyStoryLibrary();
  }

  const objectCandidate = candidate as Partial<StoryLibrary> & {
    nodes?: unknown;
    edges?: unknown;
    meta?: unknown;
  };

  if ("nodes" in objectCandidate || "edges" in objectCandidate || "meta" in objectCandidate) {
    const workspace = normalizeWorkspace(candidate);
    return {
      activeWorkspaceId: workspace.meta.id,
      workspaces: [workspace],
    };
  }

  const workspaces = Array.isArray(objectCandidate.workspaces)
    ? objectCandidate.workspaces.map((workspace) => normalizeWorkspace(workspace))
    : [];
  const fallback = createEmptyStoryLibrary();
  const safeWorkspaces = workspaces.length > 0 ? workspaces : fallback.workspaces;
  const firstWorkspace = safeWorkspaces[0] ?? createEmptyWorkspace();
  const activeWorkspaceId =
    typeof objectCandidate.activeWorkspaceId === "string" &&
    safeWorkspaces.some((workspace) => workspace.meta.id === objectCandidate.activeWorkspaceId)
      ? objectCandidate.activeWorkspaceId
      : firstWorkspace.meta.id;

  return {
    activeWorkspaceId,
    workspaces: safeWorkspaces,
  };
}

export interface StoryRepository {
  loadLibrary(): Promise<StoryLibrary>;
  saveLibrary(library: StoryLibrary): Promise<void>;
}

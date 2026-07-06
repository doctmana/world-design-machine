import { createEmptyWorkspace, type StoryWorkspace } from "../model";
import {
  applyStoryProposal,
  buildChangeProposal,
} from "../../ingest/lib/buildChangeProposal";
import { suggestStoryTitle } from "../../ingest/lib/suggestStoryTitle";
import type { StoryProposal } from "../../ingest/types";
import type {
  StoryEdgeEditorInput,
  StoryNodeEditorInput,
} from "../lib/storyEditor";
import {
  addWorkspaceEdge,
  addWorkspaceNode,
  removeWorkspaceNode,
  removeWorkspaceEdge,
  updateWorkspaceEdge,
  updateWorkspaceNode,
  updateWorkspaceNodePosition,
} from "../lib/storyEditor";
import {
  createEmptyStoryLibrary,
  type StoryLibrary,
  type StoryRepository,
} from "./storyRepository";

export type StoryWorkspaceListItem = {
  id: string;
  title: string;
  nodeCount: number;
  edgeCount: number;
};

export type StoryStoreState = {
  workspaces: StoryWorkspaceListItem[];
  activeWorkspaceId: string;
  workspace: StoryWorkspace;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  proposal: StoryProposal | null;
  status: "idle" | "loading" | "ready" | "error";
  errorMessage: string | null;
};

type Listener = () => void;

export type StoryStore = {
  getSnapshot: () => StoryStoreState;
  subscribe: (listener: Listener) => () => void;
  load: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  createWorkspace: (title?: string) => Promise<void>;
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  stageProposal: (rawInput: string) => void;
  stageProposalAsNewStory: (rawInput: string) => Promise<void>;
  confirmProposal: () => Promise<void>;
  rejectProposal: () => void;
  createNode: (input: StoryNodeEditorInput) => Promise<void>;
  deleteNode: (nodeId: string) => Promise<void>;
  updateNodePosition: (nodeId: string, position: { x: number; y: number }) => Promise<void>;
  updateNode: (nodeId: string, input: StoryNodeEditorInput) => Promise<void>;
  createEdge: (input: StoryEdgeEditorInput) => Promise<void>;
  updateEdge: (
    edgeId: string,
    input: Pick<StoryEdgeEditorInput, "kind" | "label">
  ) => Promise<void>;
  deleteEdge: (edgeId: string) => Promise<void>;
};

function summarizeWorkspaces(workspaces: StoryWorkspace[]): StoryWorkspaceListItem[] {
  return workspaces.map((workspace) => ({
    id: workspace.meta.id,
    title: workspace.meta.title,
    nodeCount: workspace.nodes.length,
    edgeCount: workspace.edges.length,
  }));
}

function getActiveWorkspace(library: StoryLibrary) {
  return (
    library.workspaces.find((workspace) => workspace.meta.id === library.activeWorkspaceId) ??
    library.workspaces[0] ??
    createEmptyWorkspace()
  );
}

function updateLibraryWorkspace(library: StoryLibrary, nextWorkspace: StoryWorkspace): StoryLibrary {
  return {
    ...library,
    workspaces: library.workspaces.map((workspace) =>
      workspace.meta.id === nextWorkspace.meta.id ? nextWorkspace : workspace
    ),
  };
}

function createNextUntitledStoryName(workspaces: StoryWorkspace[]) {
  const usedTitles = new Set(workspaces.map((workspace) => workspace.meta.title));
  if (!usedTitles.has("未命名故事")) {
    return "未命名故事";
  }

  let index = 2;
  while (usedTitles.has(`未命名故事 ${index}`)) {
    index += 1;
  }

  return `未命名故事 ${index}`;
}

export function createStoryStore(repository: StoryRepository): StoryStore {
  let library = createEmptyStoryLibrary();
  let state: StoryStoreState = {
    workspaces: summarizeWorkspaces(library.workspaces),
    activeWorkspaceId: library.activeWorkspaceId,
    workspace: getActiveWorkspace(library),
    selectedNodeId: null,
    selectedEdgeId: null,
    proposal: null,
    status: "idle",
    errorMessage: null,
  };
  const listeners = new Set<Listener>();

  function emit() {
    listeners.forEach((listener) => listener());
  }

  function setState(nextState: StoryStoreState) {
    state = nextState;
    emit();
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async load() {
      setState({ ...state, status: "loading", errorMessage: null });

      try {
        library = await repository.loadLibrary();
        const workspace = getActiveWorkspace(library);
        setState({
          workspaces: summarizeWorkspaces(library.workspaces),
          activeWorkspaceId: library.activeWorkspaceId,
          workspace,
          selectedNodeId: null,
          selectedEdgeId: null,
          proposal: null,
          status: "ready",
          errorMessage: null,
        });
      } catch (error) {
        setState({
          ...state,
          status: "error",
          errorMessage: error instanceof Error ? error.message : "Unknown load error",
        });
      }
    },
    async switchWorkspace(workspaceId) {
      if (workspaceId === library.activeWorkspaceId) {
        return;
      }

      library = {
        ...library,
        activeWorkspaceId: workspaceId,
      };
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        activeWorkspaceId: workspaceId,
        workspace: getActiveWorkspace(library),
        selectedNodeId: null,
        selectedEdgeId: null,
        proposal: null,
        errorMessage: null,
      });
    },
    async createWorkspace(title) {
      const nextTitle = title?.trim() || createNextUntitledStoryName(library.workspaces);
      const workspace = createEmptyWorkspace(nextTitle);
      library = {
        activeWorkspaceId: workspace.meta.id,
        workspaces: [...library.workspaces, workspace],
      };
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        activeWorkspaceId: workspace.meta.id,
        workspace,
        selectedNodeId: null,
        selectedEdgeId: null,
        proposal: null,
        errorMessage: null,
      });
    },
    selectNode(nodeId) {
      setState({ ...state, selectedNodeId: nodeId, selectedEdgeId: null });
    },
    selectEdge(edgeId) {
      setState({ ...state, selectedNodeId: null, selectedEdgeId: edgeId });
    },
    stageProposal(rawInput) {
      const proposal = buildChangeProposal(state.workspace, rawInput);
      setState({
        ...state,
        proposal,
        errorMessage: proposal.rawInput.trim() ? null : state.errorMessage,
      });
    },
    async stageProposalAsNewStory(rawInput) {
      const title = suggestStoryTitle(rawInput);
      const workspace = createEmptyWorkspace(title);
      const proposal = buildChangeProposal(workspace, rawInput);
      library = {
        activeWorkspaceId: workspace.meta.id,
        workspaces: [...library.workspaces, workspace],
      };
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        activeWorkspaceId: workspace.meta.id,
        workspace,
        proposal,
        selectedNodeId: null,
        selectedEdgeId: null,
        errorMessage: proposal.rawInput.trim() ? null : state.errorMessage,
      });
    },
    async confirmProposal() {
      if (!state.proposal) {
        return;
      }

      const nextWorkspace = applyStoryProposal(state.workspace, state.proposal);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        proposal: null,
        selectedNodeId: null,
        selectedEdgeId: null,
        status: "ready",
        errorMessage: null,
      });
    },
    rejectProposal() {
      setState({ ...state, proposal: null });
    },
    async createNode(input) {
      const result = addWorkspaceNode(state.workspace, input);
      library = updateLibraryWorkspace(library, result.workspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: result.workspace,
        selectedNodeId: result.node.id,
        selectedEdgeId: null,
        errorMessage: null,
      });
    },
    async updateNode(nodeId, input) {
      const nextWorkspace = updateWorkspaceNode(state.workspace, nodeId, input);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        selectedNodeId: nodeId,
        selectedEdgeId: null,
        errorMessage: null,
      });
    },
    async deleteNode(nodeId) {
      const nextWorkspace = removeWorkspaceNode(state.workspace, nodeId);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        selectedNodeId: null,
        selectedEdgeId: null,
        errorMessage: null,
      });
    },
    async updateNodePosition(nodeId, position) {
      const nextWorkspace = updateWorkspaceNodePosition(state.workspace, nodeId, position);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        selectedNodeId: nodeId,
        selectedEdgeId: null,
        errorMessage: null,
      });
    },
    async createEdge(input) {
      const result = addWorkspaceEdge(state.workspace, input);
      library = updateLibraryWorkspace(library, result.workspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: result.workspace,
        selectedNodeId: null,
        selectedEdgeId: result.edge.id,
        errorMessage: null,
      });
    },
    async updateEdge(edgeId, input) {
      const nextWorkspace = updateWorkspaceEdge(state.workspace, edgeId, input);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        selectedNodeId: null,
        selectedEdgeId: edgeId,
        errorMessage: null,
      });
    },
    async deleteEdge(edgeId) {
      const nextWorkspace = removeWorkspaceEdge(state.workspace, edgeId);
      library = updateLibraryWorkspace(library, nextWorkspace);
      await repository.saveLibrary(library);
      setState({
        ...state,
        workspaces: summarizeWorkspaces(library.workspaces),
        workspace: nextWorkspace,
        selectedNodeId: null,
        selectedEdgeId: null,
        errorMessage: null,
      });
    },
  };
}

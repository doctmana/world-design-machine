import type { StoryEdge, StoryNode, StoryNodeKind, StoryThreadState } from "../story/model";

export type ParsedStoryLine = {
  kind: StoryNodeKind;
  label: string;
  summary?: string;
  threadState?: StoryThreadState;
  tags?: string[];
};

export type ParsedStoryRelation = {
  from: string;
  to: string;
  label?: string;
  kind: StoryEdge["kind"];
};

export type ParsedStoryInput = {
  entries: ParsedStoryLine[];
  relations: ParsedStoryRelation[];
  unmatchedLines: string[];
};

export type ProposedNodeChange =
  | { mode: "create"; node: StoryNode }
  | { mode: "update"; nodeId: string; nextSummary?: string; nextThreadState?: StoryThreadState };

export type ProposedEdgeChange = {
  mode: "create";
  edge: StoryEdge;
};

export type StoryConflictSeverity = "warning" | "caution";

export type StoryConflict = {
  id: string;
  severity: StoryConflictSeverity;
  category: "identity" | "timeline" | "thread" | "relationship" | "worldbuilding";
  message: string;
};

export type StoryProposal = {
  rawInput: string;
  createdNodes: ProposedNodeChange[];
  createdEdges: ProposedEdgeChange[];
  conflicts: StoryConflict[];
  warnings: string[];
  notes: string[];
};

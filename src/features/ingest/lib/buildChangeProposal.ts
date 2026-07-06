import type { StoryEdge, StoryNode, StoryWorkspace } from "../../story/model";
import { detectConflicts } from "../../conflicts/lib/detectConflicts";
import { getEdgeKindLabel, getNodeKindLabel } from "../../story/lib/storyLabels";
import { parseStoryInput } from "./parseStoryInput";
import type {
  ProposedEdgeChange,
  ProposedNodeChange,
  StoryProposal,
} from "../types";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function now() {
  return new Date().toISOString();
}

function sameLabel(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function findExistingNode(workspace: StoryWorkspace, label: string) {
  return workspace.nodes.find((node) => sameLabel(node.label, label)) ?? null;
}

function createNodeId(label: string, fallbackIndex: number) {
  return `${slugify(label) || "node"}-${fallbackIndex}`;
}

function createEdgeId(from: string, to: string, kind: StoryEdge["kind"]) {
  return `${slugify(from)}-${kind}-${slugify(to)}`;
}

export function buildChangeProposal(
  workspace: StoryWorkspace,
  rawInput: string
): StoryProposal {
  const parsed = parseStoryInput(rawInput);
  const createdNodes: ProposedNodeChange[] = [];
  const createdEdges: ProposedEdgeChange[] = [];
  const notes: string[] = [];
  const warnings: string[] = [];
  const proposedLabelToId = new Map<string, string>();

  for (const node of workspace.nodes) {
    proposedLabelToId.set(node.label.toLowerCase(), node.id);
  }

  parsed.entries.forEach((entry, index) => {
    const existing = findExistingNode(workspace, entry.label);
    if (existing) {
      if (entry.summary && entry.summary !== existing.summary) {
        createdNodes.push({
          mode: "update",
          nodeId: existing.id,
          nextSummary: entry.summary,
          nextThreadState: entry.threadState,
        });
        warnings.push(`「${entry.label}」已存在。保存前请先确认这次更新是否合理。`);
      } else {
        notes.push(`已匹配到现有${getNodeKindLabel(existing.kind)}「${existing.label}」。`);
      }
      proposedLabelToId.set(entry.label.toLowerCase(), existing.id);
      return;
    }

    const timestamp = now();
    const node: StoryNode = {
      id: createNodeId(entry.label, index + 1),
      kind: entry.kind,
      label: entry.label,
      summary: entry.summary,
      threadState: entry.threadState,
      tags: entry.tags ?? [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    createdNodes.push({ mode: "create", node });
    proposedLabelToId.set(entry.label.toLowerCase(), node.id);
  });

  const conflicts = detectConflicts(workspace, parsed, proposedLabelToId);

  parsed.relations.forEach((relation) => {
    const fromId =
      proposedLabelToId.get(relation.from.toLowerCase());
    const toId =
      proposedLabelToId.get(relation.to.toLowerCase());

    if (!fromId || !toId) {
      warnings.push(
        `关系「${relation.from} -> ${relation.to}」未能完整连接，因为其中一端还不存在。`
      );
      return;
    }

    const alreadyExists = workspace.edges.some(
      (edge) => edge.from === fromId && edge.to === toId && edge.kind === relation.kind
    );
    if (alreadyExists) {
      notes.push(`已跳过重复的${getEdgeKindLabel(relation.kind)}关系：「${relation.from}」与「${relation.to}」。`);
      return;
    }

    createdEdges.push({
      mode: "create",
      edge: {
        id: createEdgeId(relation.from, relation.to, relation.kind),
        kind: relation.kind,
        from: fromId,
        to: toId,
        label: relation.label,
        createdAt: now(),
      },
    });
  });

  if (!rawInput.trim()) {
    notes.push("先输入几条故事信息，才能生成待确认变更。");
  } else if (/^##\s*NO\.\s*\d+/im.test(rawInput)) {
    notes.push("这类榜单文本默认只导入人物资料，不会自动猜测人物关系，请手动确认后再补关系。");
  } else if (parsed.unmatchedLines.length > 0) {
    notes.push(`有 ${parsed.unmatchedLines.length} 行不符合当前语法，已暂时跳过。`);
  } else if (createdNodes.length === 0 && createdEdges.length === 0 && warnings.length === 0) {
    notes.push("这次输入没有产生新的图谱变更。");
  }

  return {
    rawInput,
    createdNodes,
    createdEdges,
    conflicts,
    warnings,
    notes,
  };
}

export function applyStoryProposal(
  workspace: StoryWorkspace,
  proposal: StoryProposal
): StoryWorkspace {
  const nextNodes = workspace.nodes.map((node) => {
    const update = proposal.createdNodes.find(
      (candidate) => candidate.mode === "update" && candidate.nodeId === node.id
    );
    if (!update || update.mode !== "update") {
      return node;
    }

    return {
      ...node,
      summary: update.nextSummary ?? node.summary,
      threadState: update.nextThreadState ?? node.threadState,
      updatedAt: now(),
    };
  });

  const createdNodes = proposal.createdNodes
    .filter((candidate): candidate is Extract<ProposedNodeChange, { mode: "create" }> => candidate.mode === "create")
    .map((candidate) => candidate.node);

  const createdEdges = proposal.createdEdges.map((candidate) => candidate.edge);

  return {
    meta: {
      ...workspace.meta,
      updatedAt: now(),
    },
    nodes: [...nextNodes, ...createdNodes],
    edges: [...workspace.edges, ...createdEdges],
  };
}

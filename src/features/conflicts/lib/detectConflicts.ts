import type { StoryWorkspace } from "../../story/model";
import type { ParsedStoryInput, StoryConflict } from "../../ingest/types";
import { getEdgeKindLabel, getNodeKindLabel } from "../../story/lib/storyLabels";

type LabelToIdMap = Map<string, string>;

function createConflict(
  id: string,
  category: StoryConflict["category"],
  severity: StoryConflict["severity"],
  message: string
): StoryConflict {
  return { id, category, severity, message };
}

function sameLabel(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function isTimelineEdge(kind: string) {
  return kind === "timeline-before" || kind === "causes" || kind === "depends-on";
}

function addEdge(adjacency: Map<string, Set<string>>, from: string, to: string) {
  const targets = adjacency.get(from) ?? new Set<string>();
  targets.add(to);
  adjacency.set(from, targets);
}

function hasPath(adjacency: Map<string, Set<string>>, from: string, target: string): boolean {
  const visited = new Set<string>();
  const stack = [from];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || visited.has(current)) {
      continue;
    }
    if (current === target) {
      return true;
    }

    visited.add(current);
    const neighbors = adjacency.get(current);
    if (!neighbors) {
      continue;
    }

    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        stack.push(neighbor);
      }
    }
  }

  return false;
}

export function detectConflicts(
  workspace: StoryWorkspace,
  parsed: ParsedStoryInput,
  labelToId: LabelToIdMap
): StoryConflict[] {
  const conflicts: StoryConflict[] = [];

  for (const entry of parsed.entries) {
    const existing = workspace.nodes.find((node) => sameLabel(node.label, entry.label));
    if (!existing) {
      continue;
    }

    if (entry.kind !== existing.kind) {
      conflicts.push(
        createConflict(
          `identity-${entry.label}`,
          "identity",
          "warning",
          `「${entry.label}」当前已被记录为${getNodeKindLabel(existing.kind)}，但这次输入把它当成了${getNodeKindLabel(entry.kind)}。`
        )
      );
    }

    if (
      existing.kind === "thread" &&
      entry.kind === "thread" &&
      existing.threadState === "resolved" &&
      entry.threadState === "open"
    ) {
      conflicts.push(
        createConflict(
          `thread-${entry.label}`,
          "thread",
          "warning",
          `线索「${entry.label}」已经是已解决状态。若要重新打开，建议先确认是否真的要改动。`
        )
      );
    }

    if (
      existing.kind === "setting" &&
      entry.kind === "setting" &&
      entry.summary &&
      existing.summary &&
      entry.summary !== existing.summary
    ) {
      conflicts.push(
        createConflict(
          `worldbuilding-${entry.label}`,
          "worldbuilding",
          "warning",
          `设定「${entry.label}」已经有不同的已保存描述。请确认这是在更新正式设定，还是与现有世界观冲突。`
        )
      );
    }

    if (
      existing.kind === "character" &&
      entry.kind === "character" &&
      entry.summary &&
      existing.summary &&
      entry.summary !== existing.summary
    ) {
      conflicts.push(
        createConflict(
          `identity-summary-${entry.label}`,
          "identity",
          "caution",
          `人物「${entry.label}」已经有另一份摘要。请确认这是剧情进展带来的变化，还是前后设定不一致。`
        )
      );
    }
  }

  const adjacency = new Map<string, Set<string>>();
  for (const edge of workspace.edges) {
    if (!isTimelineEdge(edge.kind)) {
      continue;
    }
    addEdge(adjacency, edge.from, edge.to);
  }

  for (const relation of parsed.relations) {
    if (relation.kind === "relationship") {
      const fromId = labelToId.get(relation.from.toLowerCase());
      const toId = labelToId.get(relation.to.toLowerCase());

      if (fromId && toId) {
        const existingRelationship = workspace.edges.find(
          (edge) =>
            edge.kind === "relationship" &&
            ((edge.from === fromId && edge.to === toId) ||
              (edge.from === toId && edge.to === fromId))
        );

        if (
          existingRelationship &&
          relation.label &&
          existingRelationship.label &&
          relation.label !== existingRelationship.label
        ) {
          conflicts.push(
            createConflict(
              `relationship-${relation.from}-${relation.to}`,
              "relationship",
              "warning",
              `「${relation.from}」和「${relation.to}」之间目前记录的是「${existingRelationship.label}」，但这次输入写成了「${relation.label}」。`
            )
          );
        }
      }
    }

    if (!isTimelineEdge(relation.kind)) {
      continue;
    }

    const fromId = labelToId.get(relation.from.toLowerCase());
    const toId = labelToId.get(relation.to.toLowerCase());

    if (!fromId || !toId) {
      conflicts.push(
        createConflict(
          `timeline-${relation.from}-${relation.to}-${relation.kind}`,
          "timeline",
          "caution",
          `${getEdgeKindLabel(relation.kind)}关系「${relation.from} -> ${relation.to}」引用了缺失节点，暂时无法校验时间或依赖顺序。`
        )
      );
      continue;
    }

    if (fromId === toId) {
      conflicts.push(
        createConflict(
          `timeline-self-${relation.from}-${relation.kind}`,
          "timeline",
          "warning",
          `${getEdgeKindLabel(relation.kind)}关系「${relation.from}」指回了自己，这会让事件链产生自循环。`
        )
      );
      continue;
    }

    if (hasPath(adjacency, toId, fromId)) {
      conflicts.push(
        createConflict(
          `timeline-cycle-${relation.from}-${relation.to}-${relation.kind}`,
          "timeline",
          "warning",
          `${getEdgeKindLabel(relation.kind)}关系「${relation.from} -> ${relation.to}」会和现有顺序冲突，可能造成循环或依赖反转。`
        )
      );
      continue;
    }

    addEdge(adjacency, fromId, toId);
  }

  return conflicts;
}

import { describe, expect, it } from "vitest";
import { createEmptyWorkspace } from "../model";
import {
  addWorkspaceEdge,
  addWorkspaceNode,
  removeWorkspaceEdge,
  updateWorkspaceEdge,
  updateWorkspaceNode,
} from "../lib/storyEditor";

describe("storyEditor", () => {
  it("adds a node from direct editor input", () => {
    const workspace = createEmptyWorkspace();

    const result = addWorkspaceNode(workspace, {
      kind: "setting",
      label: "灰塔议会",
      summary: "管理档案库的议会组织",
      tags: ["组织"],
    });

    expect(result.workspace.nodes).toHaveLength(1);
    expect(result.node.label).toBe("灰塔议会");
  });

  it("updates a selected node in place", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push({
      id: "node-1",
      kind: "character",
      label: "林鸦",
      summary: "旧摘要",
      tags: [],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const nextWorkspace = updateWorkspaceNode(workspace, "node-1", {
      kind: "character",
      label: "林鸦",
      summary: "新摘要",
      tags: ["主角"],
    });

    expect(nextWorkspace.nodes[0]?.summary).toBe("新摘要");
    expect(nextWorkspace.nodes[0]?.tags).toEqual(["主角"]);
  });

  it("adds, updates, and removes an edge", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push(
      {
        id: "char-1",
        kind: "character",
        label: "林鸦",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      },
      {
        id: "event-1",
        kind: "event",
        label: "王城失火",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      }
    );

    const added = addWorkspaceEdge(workspace, {
      from: "char-1",
      to: "event-1",
      kind: "relationship",
      label: "见证",
    });

    expect(added.workspace.edges).toHaveLength(1);

    const updated = updateWorkspaceEdge(added.workspace, added.edge.id, {
      kind: "causes",
      label: "导火索",
    });

    expect(updated.edges[0]?.kind).toBe("causes");
    expect(updated.edges[0]?.label).toBe("导火索");

    const removed = removeWorkspaceEdge(updated, added.edge.id);
    expect(removed.edges).toEqual([]);
  });
});

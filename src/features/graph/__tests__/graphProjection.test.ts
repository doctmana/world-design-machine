import { describe, expect, it } from "vitest";
import { createEmptyWorkspace } from "../../story/model";
import { projectWorkspaceToGraph } from "../lib/graphProjection";

describe("projectWorkspaceToGraph", () => {
  it("projects story nodes and semantic edges into react-flow shapes", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push(
      {
        id: "c1",
        kind: "character",
        label: "Mina",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      },
      {
        id: "e1",
        kind: "event",
        label: "Archive Fire",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      }
    );
    workspace.edges.push({
      id: "edge-1",
      kind: "causes",
      from: "c1",
      to: "e1",
      createdAt: workspace.meta.createdAt,
    });

    const projection = projectWorkspaceToGraph(workspace, "c1", "edge-1");

    expect(projection.nodes).toHaveLength(2);
    expect(projection.nodes[0]?.selected).toBe(true);
    expect(projection.edges[0]?.animated).toBe(true);
    expect(projection.edges[0]?.selected).toBe(true);
    expect(projection.edges[0]?.label).toBe("因果");
  });
});

import { describe, expect, it } from "vitest";
import { createEmptyWorkspace } from "../../story/model";
import { applyStoryProposal, buildChangeProposal } from "../lib/buildChangeProposal";

describe("buildChangeProposal", () => {
  it("creates graph nodes from new story notes", () => {
    const workspace = createEmptyWorkspace();

    const proposal = buildChangeProposal(
      workspace,
      "人物: 林鸦 | 前王城档案官\n事件: 王城失火 | 夜里有人删改了记录"
    );

    expect(proposal.createdNodes).toHaveLength(2);
    expect(proposal.warnings).toEqual([]);
  });

  it("warns when a note updates an existing label", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push({
      id: "node-1",
      kind: "character",
      label: "林鸦",
      summary: "旧简介",
      tags: [],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const proposal = buildChangeProposal(workspace, "人物: 林鸦 | 新简介");

    expect(proposal.createdNodes[0]).toMatchObject({
      mode: "update",
      nodeId: "node-1",
      nextSummary: "新简介",
    });
    expect(proposal.warnings[0]).toContain("已存在");
    expect(proposal.conflicts[0]).toMatchObject({
      category: "identity",
      severity: "caution",
    });
  });

  it("applies a proposal by appending created nodes", () => {
    const workspace = createEmptyWorkspace();
    const proposal = buildChangeProposal(workspace, "设定: 灰塔档案库 | 只在月蚀夜开放");

    const nextWorkspace = applyStoryProposal(workspace, proposal);

    expect(nextWorkspace.nodes).toHaveLength(1);
    expect(nextWorkspace.nodes[0]?.label).toBe("灰塔档案库");
  });

  it("flags thread reopening as a conflict", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push({
      id: "thread-1",
      kind: "thread",
      label: "封印地图缺角",
      summary: "已经找回",
      threadState: "resolved",
      tags: [],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const proposal = buildChangeProposal(workspace, "线索: 封印地图缺角 | 尚未回收");

    expect(proposal.conflicts[0]?.category).toBe("thread");
    expect(proposal.conflicts[0]?.message).toContain("已经是已解决状态");
  });

  it("flags timeline relations that reference missing nodes", () => {
    const workspace = createEmptyWorkspace();

    const proposal = buildChangeProposal(workspace, "时间: 王城失火 -> 灰塔审判 | 先后");

    expect(proposal.conflicts[0]?.category).toBe("timeline");
    expect(proposal.conflicts[0]?.message).toContain("引用了缺失节点");
  });

  it("flags conflicting setting canon updates", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push({
      id: "setting-1",
      kind: "setting",
      label: "灰塔档案库",
      summary: "只在月蚀夜开放",
      tags: [],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const proposal = buildChangeProposal(workspace, "设定: 灰塔档案库 | 正午时任何人都能进入");

    expect(proposal.conflicts.some((conflict) => conflict.category === "worldbuilding")).toBe(true);
  });

  it("flags conflicting relationship labels for the same pair", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push(
      {
        id: "char-a",
        kind: "character",
        label: "林鸦",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      },
      {
        id: "char-b",
        kind: "character",
        label: "季衡",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      }
    );
    workspace.edges.push({
      id: "rel-1",
      kind: "relationship",
      from: "char-a",
      to: "char-b",
      label: "盟友",
      createdAt: workspace.meta.createdAt,
    });

    const proposal = buildChangeProposal(workspace, "关系: 林鸦 -> 季衡 | 仇敌");

    expect(proposal.conflicts.some((conflict) => conflict.category === "relationship")).toBe(true);
    expect(proposal.conflicts.find((conflict) => conflict.category === "relationship")?.message).toContain("目前记录的是");
  });

  it("flags timeline relations that would reverse an existing chain", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push(
      {
        id: "event-a",
        kind: "event",
        label: "王城失火",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      },
      {
        id: "event-b",
        kind: "event",
        label: "灰塔审判",
        tags: [],
        createdAt: workspace.meta.createdAt,
        updatedAt: workspace.meta.updatedAt,
      }
    );
    workspace.edges.push({
      id: "edge-1",
      kind: "timeline-before",
      from: "event-a",
      to: "event-b",
      createdAt: workspace.meta.createdAt,
    });

    const proposal = buildChangeProposal(workspace, "时间: 灰塔审判 -> 王城失火 | 倒置");

    expect(proposal.conflicts[0]?.category).toBe("timeline");
    expect(proposal.conflicts[0]?.message).toContain("可能造成循环");
  });

  it("flags self-referential timeline links", () => {
    const workspace = createEmptyWorkspace();
    workspace.nodes.push({
      id: "event-a",
      kind: "event",
      label: "王城失火",
      tags: [],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const proposal = buildChangeProposal(workspace, "时间: 王城失火 -> 王城失火 | 自指");

    expect(proposal.conflicts[0]?.message).toContain("指回了自己");
  });
});

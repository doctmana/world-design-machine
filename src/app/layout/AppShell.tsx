import { useState, useSyncExternalStore } from "react";
import { ProposalReviewPanel } from "../../features/ingest/components/ProposalReviewPanel";
import { StoryInputComposer } from "../../features/ingest/components/StoryInputComposer";
import { GraphInspectorPanel } from "../../features/graph/components/GraphInspectorPanel";
import { GraphLegend } from "../../features/graph/components/GraphLegend";
import { StoryGraphCanvas } from "../../features/graph/components/StoryGraphCanvas";
import type { StoryNodeKind } from "../../features/story/model";
import type { StoryStore } from "../../features/story/store/storyStore";

type AppShellProps = {
  store: StoryStore;
};

export function AppShell({ store }: AppShellProps) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isProposalOpen, setIsProposalOpen] = useState(false);
  const openThreads = state.workspace.nodes.filter(
    (node) => node.kind === "thread" && node.threadState !== "resolved"
  ).length;
  const activeConflicts = state.proposal?.conflicts.length ?? 0;
  const stagedItems =
    (state.proposal?.createdNodes.length ?? 0) + (state.proposal?.createdEdges.length ?? 0);

  function handleQuickCreate(kind: StoryNodeKind) {
    const labelMap: Record<StoryNodeKind, string> = {
      character: "新人物",
      event: "新事件",
      setting: "新设定",
      thread: "新线索",
    };

    void store.createNode({
      kind,
      label: labelMap[kind],
      summary: "",
      tags: [],
      threadState: kind === "thread" ? "open" : undefined,
      position: {
        x: 220 + state.workspace.nodes.length * 24,
        y: 180 + state.workspace.nodes.length * 18,
      },
    });
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-copy-block">
          <p className="eyebrow">单人创作关系图谱台</p>
          <h1>故事关系梳理器</h1>
          <p className="hero-copy">
            把人物、事件、设定和未收束的线索放进同一张图里，推进大纲时更容易看清关系与矛盾。
          </p>
          <div className="hero-ribbon">
            <span>1. 录入信息</span>
            <span>2. 预览冲突</span>
            <span>3. 确认入库</span>
          </div>
        </div>
        <div className="hero-summary">
          <div className="hero-card title-card">
            <span className="card-label">当前工作区</span>
            <div className="workspace-switcher">
              <select
                aria-label="故事切换"
                value={state.activeWorkspaceId}
                onChange={(event) => void store.switchWorkspace(event.target.value)}
              >
                {state.workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="secondary-button small-button"
                onClick={() => void store.createWorkspace()}
              >
                新建故事
              </button>
            </div>
            <strong>{state.workspace.meta.title}</strong>
            <div className="title-card-meta">
              <span>{`${state.workspace.nodes.length} 个节点`}</span>
              <span>{`${state.workspace.edges.length} 条连接`}</span>
            </div>
            <strong>纸感创作工作台</strong>
            <p>先看图谱，再确认变更，冲突优先提醒。</p>
          </div>
          <div className="hero-metrics">
            <div className="hero-card metric-card">
              <span>节点数</span>
              <strong>{state.workspace.nodes.length}</strong>
            </div>
            <div className="hero-card metric-card">
              <span>未收线索</span>
              <strong>{openThreads}</strong>
            </div>
            <div className="hero-card metric-card">
              <span>待确认冲突</span>
              <strong>{activeConflicts}</strong>
            </div>
            <div className="hero-card metric-card accent-card">
              <span>本次暂存变更</span>
              <strong>{stagedItems}</strong>
            </div>
          </div>
        </div>
      </header>

      <main className="workspace-layout">
        <section className="workspace-main">
          <div className="panel-header">
            <div>
              <h2>故事画布</h2>
              <p>拖拽摆放节点，直接拉线补关系，导入文本也收进画布工作台里。</p>
            </div>
            <GraphLegend />
          </div>
          <section className="canvas-workspace panel">
            <aside className="canvas-toolbar" aria-label="画布工具栏">
              <button type="button" className="toolbar-button" onClick={() => handleQuickCreate("character")}>
                + 人物
              </button>
              <button type="button" className="toolbar-button" onClick={() => handleQuickCreate("event")}>
                + 事件
              </button>
              <button type="button" className="toolbar-button" onClick={() => handleQuickCreate("setting")}>
                + 设定
              </button>
              <button type="button" className="toolbar-button" onClick={() => handleQuickCreate("thread")}>
                + 线索
              </button>
              <button type="button" className="toolbar-button accent-tool" onClick={() => setIsImportOpen((value) => !value)}>
                {isImportOpen ? "收起导入" : "打开导入"}
              </button>
              <button type="button" className="toolbar-button accent-tool" onClick={() => setIsProposalOpen((value) => !value)}>
                {isProposalOpen ? "收起提案" : "查看提案"}
              </button>
            </aside>

            <div className="canvas-stage">
              <StoryGraphCanvas
                workspace={state.workspace}
                selectedNodeId={state.selectedNodeId}
                selectedEdgeId={state.selectedEdgeId}
                onSelectNode={store.selectNode}
                onSelectEdge={store.selectEdge}
                onMoveNode={(nodeId, position) => void store.updateNodePosition(nodeId, position)}
                onConnectNodes={(connection) =>
                  void store.createEdge({
                    from: connection.from,
                    to: connection.to,
                    kind: connection.kind,
                    label: connection.label,
                  })
                }
                onCreateNode={(input) =>
                  void store.createNode({
                    ...input,
                  })
                }
                onUpdateNode={(nodeId, input) => void store.updateNode(nodeId, input)}
                onDeleteNode={(nodeId) => void store.deleteNode(nodeId)}
                onUpdateEdge={(edgeId, input) => void store.updateEdge(edgeId, input)}
                onDeleteEdge={(edgeId) => void store.deleteEdge(edgeId)}
              />

              {isImportOpen ? (
                <div className="canvas-drawer import-drawer">
                  <StoryInputComposer
                    onStage={store.stageProposal}
                    onStageAsNewStory={(value) => void store.stageProposalAsNewStory(value)}
                  />
                </div>
              ) : null}

              {isProposalOpen ? (
                <div className="canvas-drawer proposal-drawer">
                  <ProposalReviewPanel
                    proposal={state.proposal}
                    workspace={state.workspace}
                    onConfirm={() => void store.confirmProposal()}
                    onReject={store.rejectProposal}
                  />
                </div>
              ) : null}
            </div>
          </section>
        </section>

        <aside className="workspace-sidebar">
          <GraphInspectorPanel
            workspace={state.workspace}
            selectedNodeId={state.selectedNodeId}
            selectedEdgeId={state.selectedEdgeId}
            onSelectNode={store.selectNode}
            onSelectEdge={store.selectEdge}
            onCreateNode={(input) => void store.createNode(input)}
            onDeleteNode={(nodeId) => void store.deleteNode(nodeId)}
            onUpdateNode={(nodeId, input) => void store.updateNode(nodeId, input)}
            onCreateEdge={(input) => void store.createEdge(input)}
            onUpdateEdge={(edgeId, input) => void store.updateEdge(edgeId, input)}
            onDeleteEdge={(edgeId) => void store.deleteEdge(edgeId)}
          />
        </aside>
      </main>
    </div>
  );
}

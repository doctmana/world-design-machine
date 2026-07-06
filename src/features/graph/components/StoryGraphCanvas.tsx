import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Panel,
  type EdgeTypes,
  type NodeTypes,
  type ReactFlowInstance,
  type Connection,
  type EdgeMouseHandler,
  type NodeDragHandler,
  type NodeMouseHandler,
} from "reactflow";
import type { MouseEvent as ReactMouseEvent } from "react";
import { projectWorkspaceToGraph } from "../lib/graphProjection";
import { useEffect, useState } from "react";
import type {
  StoryEdgeKind,
  StoryNodeKind,
  StoryThreadState,
  StoryWorkspace,
} from "../../story/model";
import {
  getEdgeKindLabel,
  getNodeKindLabel,
  getThreadStateLabel,
} from "../../story/lib/storyLabels";
import { StoryCanvasNode } from "./StoryCanvasNode";
import type {
  StoryEdgeEditorInput,
  StoryNodeEditorInput,
} from "../../story/lib/storyEditor";
import { StoryGraphEdge } from "./StoryGraphEdge";

type StoryGraphCanvasProps = {
  workspace: StoryWorkspace;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onMoveNode: (nodeId: string, position: { x: number; y: number }) => void;
  onConnectNodes: (connection: {
    from: string;
    to: string;
    kind: StoryEdgeKind;
    label?: string;
  }) => void;
  onCreateNode: (input: StoryNodeEditorInput) => void;
  onUpdateNode: (nodeId: string, input: StoryNodeEditorInput) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateEdge: (edgeId: string, input: Pick<StoryEdgeEditorInput, "kind" | "label">) => void;
  onDeleteEdge: (edgeId: string) => void;
};

const edgeKindOptions: StoryEdgeKind[] = [
  "relationship",
  "participates-in",
  "takes-place-in",
  "timeline-before",
  "causes",
  "depends-on",
  "thread-links",
];

const nodeKindOptions: StoryNodeKind[] = ["character", "event", "setting", "thread"];

type ContextMenuState =
  | {
      type: "node";
      x: number;
      y: number;
      nodeId: string;
      confirmDelete: boolean;
    }
  | {
      type: "edge";
      x: number;
      y: number;
      edgeId: string;
      confirmDelete: boolean;
    }
  | {
      type: "pane";
      x: number;
      y: number;
      flowPosition: { x: number; y: number };
    };

type QuickEditorState =
  | {
      type: "node";
      x: number;
      y: number;
      nodeId: string;
    }
  | {
      type: "edge";
      x: number;
      y: number;
      edgeId: string;
    };

const nodeTypes: NodeTypes = {
  storyNode: StoryCanvasNode,
};

const edgeTypes: EdgeTypes = {
  storyEdge: StoryGraphEdge,
};

export function StoryGraphCanvas({
  workspace,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onMoveNode,
  onConnectNodes,
  onCreateNode,
  onUpdateNode,
  onDeleteNode,
  onUpdateEdge,
  onDeleteEdge,
}: StoryGraphCanvasProps) {
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [pendingConnection, setPendingConnection] = useState<{
    from: string;
    to: string;
    kind: StoryEdgeKind;
    label: string;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [quickEditor, setQuickEditor] = useState<QuickEditorState | null>(null);
  const [nodeDraft, setNodeDraft] = useState<{
    kind: StoryNodeKind;
    label: string;
    summary: string;
    tags: string;
    threadState: StoryThreadState;
  }>({
    kind: "character",
    label: "",
    summary: "",
    tags: "",
    threadState: "open",
  });
  const [edgeDraft, setEdgeDraft] = useState<{
    kind: StoryEdgeKind;
    label: string;
  }>({
    kind: "relationship",
    label: "",
  });

  const quickEditorNode =
    quickEditor?.type === "node"
      ? workspace.nodes.find((node) => node.id === quickEditor.nodeId) ?? null
      : null;
  const quickEditorEdge =
    quickEditor?.type === "edge"
      ? workspace.edges.find((edge) => edge.id === quickEditor.edgeId) ?? null
      : null;

  useEffect(() => {
    if (!quickEditorNode) {
      return;
    }

    setNodeDraft({
      kind: quickEditorNode.kind,
      label: quickEditorNode.label,
      summary: quickEditorNode.summary ?? "",
      tags: quickEditorNode.tags.join(", "),
      threadState: quickEditorNode.threadState ?? "open",
    });
  }, [quickEditorNode]);

  useEffect(() => {
    if (!quickEditorEdge) {
      return;
    }

    setEdgeDraft({
      kind: quickEditorEdge.kind,
      label: quickEditorEdge.label ?? "",
    });
  }, [quickEditorEdge]);

  useEffect(() => {
    if (!contextMenu && !quickEditor) {
      return;
    }

    function handleGlobalPointer() {
      setContextMenu(null);
      setQuickEditor(null);
    }

    function handleGlobalKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setContextMenu(null);
        setQuickEditor(null);
        setPendingConnection(null);
      }
    }

    window.addEventListener("pointerdown", handleGlobalPointer);
    window.addEventListener("keydown", handleGlobalKeydown);
    return () => {
      window.removeEventListener("pointerdown", handleGlobalPointer);
      window.removeEventListener("keydown", handleGlobalKeydown);
    };
  }, [contextMenu, quickEditor]);

  if (workspace.nodes.length === 0) {
    return (
      <section className="graph-empty-state panel">
        <h3>图谱已经准备好，等你录入第一条故事信息</h3>
        <p>
          从人物、事件、设定或线索开始都可以。录入后会先生成待确认变更，再写入正式图谱。
        </p>
      </section>
    );
  }

  function openEdgeContextMenu(edgeId: string, x: number, y: number) {
    onSelectEdge(edgeId);
    onSelectNode(null);
    setQuickEditor(null);
    setContextMenu({
      type: "edge",
      edgeId,
      confirmDelete: false,
      ...clampPoint(x, y),
    });
  }

  const projection = projectWorkspaceToGraph(workspace, selectedNodeId, selectedEdgeId, {
    onExpandNode: ({ nodeId, x, y }) => {
      openNodeEditor(nodeId, x, y);
    },
    onSelectEdge: (edgeId) => {
      onSelectEdge(edgeId);
      onSelectNode(null);
      setContextMenu(null);
    },
    onOpenEdgeMenu: ({ edgeId, x, y }) => {
      openEdgeContextMenu(edgeId, x, y);
    },
  });
  const handleNodeClick: NodeMouseHandler = (_event, node) => {
    onSelectNode(node.id);
  };
  const handleNodeDoubleClick: NodeMouseHandler = (event, node) => {
    event.preventDefault();
    event.stopPropagation();
    openNodeEditor(node.id, event.clientX, event.clientY);
  };
  const handleEdgeClick: EdgeMouseHandler = (_event, edge) => {
    onSelectEdge(edge.id);
  };
  const handleNodeDragStop: NodeDragHandler = (_event, node) => {
    onMoveNode(node.id, node.position);
  };
  function handleConnect(connection: Connection) {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return;
    }

    setPendingConnection({
      from: connection.source,
      to: connection.target,
      kind: "relationship",
      label: "",
    });
  }

  function stopOverlayPointer(event: ReactMouseEvent<HTMLElement>) {
    event.stopPropagation();
  }

  function clampPoint(x: number, y: number) {
    if (typeof window === "undefined") {
      return { x, y };
    }

    return {
      x: Math.min(x, window.innerWidth - 296),
      y: Math.min(y, window.innerHeight - 220),
    };
  }

  function openNodeEditor(nodeId: string, x: number, y: number) {
    onSelectNode(nodeId);
    onSelectEdge(null);
    setContextMenu(null);
    setQuickEditor({
      type: "node",
      nodeId,
      ...clampPoint(x + 14, y + 4),
    });
  }

  function openEdgeEditor(edgeId: string, x: number, y: number) {
    setContextMenu(null);
    setQuickEditor({
      type: "edge",
      edgeId,
      ...clampPoint(x + 14, y + 4),
    });
  }

  function formatTags(value: string) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function createPaneNode(kind: StoryNodeKind) {
    if (!contextMenu || contextMenu.type !== "pane") {
      return;
    }

    const labelMap: Record<StoryNodeKind, string> = {
      character: "新人物",
      event: "新事件",
      setting: "新设定",
      thread: "新线索",
    };

    onCreateNode({
      kind,
      label: labelMap[kind],
      summary: "",
      tags: [],
      threadState: kind === "thread" ? "open" : undefined,
      position: contextMenu.flowPosition,
    });
    setContextMenu(null);
  }

  return (
    <div className="graph-canvas" aria-label="故事图谱预览">
      <ReactFlow
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        nodes={projection.nodes}
        edges={projection.edges}
        nodesDraggable
        nodesConnectable
        elementsSelectable
        onPaneClick={(event) => {
          const target = event.target as HTMLElement | null;
          if (
            target?.closest(".story-edge-label") ||
            target?.closest(".canvas-context-menu") ||
            target?.closest(".canvas-quick-editor")
          ) {
            return;
          }
          onSelectNode(null);
          onSelectEdge(null);
        }}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onEdgeClick={handleEdgeClick}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          event.stopPropagation();
          onSelectNode(node.id);
          onSelectEdge(null);
          setQuickEditor(null);
          setContextMenu({
            type: "node",
            nodeId: node.id,
            confirmDelete: false,
            ...clampPoint(event.clientX, event.clientY),
          });
        }}
        onEdgeContextMenu={(event, edge) => {
          event.preventDefault();
          event.stopPropagation();
          openEdgeContextMenu(edge.id, event.clientX, event.clientY);
        }}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!flowInstance) {
            return;
          }

          onSelectNode(null);
          onSelectEdge(null);
          setQuickEditor(null);
          setContextMenu({
            type: "pane",
            flowPosition: flowInstance.screenToFlowPosition({
              x: event.clientX,
              y: event.clientY,
            }),
            ...clampPoint(event.clientX, event.clientY),
          });
        }}
          onDoubleClick={(event: ReactMouseEvent<HTMLDivElement>) => {
          if ((event.target as HTMLElement | null)?.closest(".react-flow__node")) {
            return;
          }
          if (!flowInstance) {
            return;
          }

          const position = flowInstance.screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          });
          onCreateNode({
            kind: "character",
            label: "新卡片",
            summary: "",
            tags: [],
            position,
          });
        }}
        onInit={setFlowInstance}
        fitViewOptions={{ padding: 0.18 }}
      >
        {pendingConnection ? (
          <Panel position="top-center">
            <section className="connection-popover">
              <strong>新建关系线</strong>
              <p>
                {workspace.nodes.find((node) => node.id === pendingConnection.from)?.label ?? pendingConnection.from}
                {" -> "}
                {workspace.nodes.find((node) => node.id === pendingConnection.to)?.label ?? pendingConnection.to}
              </p>
              <label className="editor-field">
                <span>关系类型</span>
                <select
                  value={pendingConnection.kind}
                  onChange={(event) =>
                    setPendingConnection((current) =>
                      current
                        ? {
                            ...current,
                            kind: event.target.value as StoryEdgeKind,
                          }
                        : null
                    )
                  }
                >
                  {edgeKindOptions.map((kind) => (
                    <option key={kind} value={kind}>
                      {getEdgeKindLabel(kind)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="editor-field">
                <span>关系说明</span>
                <input
                  value={pendingConnection.label}
                  onChange={(event) =>
                    setPendingConnection((current) =>
                      current
                        ? {
                            ...current,
                            label: event.target.value,
                          }
                        : null
                    )
                  }
                  placeholder="比如：宿敌、盟友、导火索"
                />
              </label>
              <div className="connection-actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    onConnectNodes(pendingConnection);
                    setPendingConnection(null);
                  }}
                >
                  确认连线
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setPendingConnection(null)}
                >
                  取消
                </button>
              </div>
            </section>
          </Panel>
        ) : null}
        <MiniMap
          pannable
          zoomable
          style={{ background: "rgba(17, 20, 24, 0.88)" }}
        />
        <Controls />
        <Background color="rgba(247, 244, 234, 0.08)" gap={24} />
      </ReactFlow>

      {contextMenu ? (
        <div
          className="canvas-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onPointerDown={stopOverlayPointer}
          onClick={stopOverlayPointer}
        >
          {contextMenu.type === "node" ? (
            <>
              <div className="context-menu-label">
                {workspace.nodes.find((node) => node.id === contextMenu.nodeId)?.label ?? "当前节点"}
              </div>
              <button type="button" className="menu-item" onClick={() => openNodeEditor(contextMenu.nodeId, contextMenu.x, contextMenu.y)}>
                编辑卡片
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onSelectNode(contextMenu.nodeId);
                  setContextMenu(null);
                }}
              >
                在右侧查看详情
              </button>
              <div className="menu-separator" />
              <button
                type="button"
                className={`menu-item danger ${contextMenu.confirmDelete ? "danger-confirm" : ""}`}
                onClick={() => {
                  if (!contextMenu.confirmDelete) {
                    setContextMenu({ ...contextMenu, confirmDelete: true });
                    return;
                  }
                  onDeleteNode(contextMenu.nodeId);
                  setContextMenu(null);
                  setQuickEditor(null);
                }}
              >
                {contextMenu.confirmDelete ? "确认删除节点（含相关连线）" : "删除节点"}
              </button>
            </>
          ) : null}

          {contextMenu.type === "edge" ? (
            <>
              <div className="context-menu-label">
                {workspace.edges.find((edge) => edge.id === contextMenu.edgeId)?.label ?? "当前关系线"}
              </div>
              <button type="button" className="menu-item" onClick={() => openEdgeEditor(contextMenu.edgeId, contextMenu.x, contextMenu.y)}>
                编辑关系
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onSelectEdge(contextMenu.edgeId);
                  setContextMenu(null);
                }}
              >
                在右侧查看详情
              </button>
              <div className="menu-separator" />
              <button
                type="button"
                className={`menu-item danger ${contextMenu.confirmDelete ? "danger-confirm" : ""}`}
                onClick={() => {
                  if (!contextMenu.confirmDelete) {
                    setContextMenu({ ...contextMenu, confirmDelete: true });
                    return;
                  }
                  onDeleteEdge(contextMenu.edgeId);
                  setContextMenu(null);
                  setQuickEditor(null);
                }}
              >
                {contextMenu.confirmDelete ? "确认删除这条关系线" : "删除关系线"}
              </button>
            </>
          ) : null}

          {contextMenu.type === "pane" ? (
            <>
              <div className="context-menu-label">在这里创建</div>
              {nodeKindOptions.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className="menu-item"
                  onClick={() => createPaneNode(kind)}
                >
                  {`新建${getNodeKindLabel(kind)}`}
                </button>
              ))}
            </>
          ) : null}
        </div>
      ) : null}

      {quickEditorNode && quickEditor?.type === "node" ? (
        <div
          className="canvas-quick-editor"
          style={{ left: quickEditor.x, top: quickEditor.y }}
          onPointerDown={stopOverlayPointer}
          onClick={stopOverlayPointer}
        >
          <div className="quick-editor-header">
            <strong>快速编辑节点</strong>
            <button type="button" className="quick-editor-close" onClick={() => setQuickEditor(null)}>
              关闭
            </button>
          </div>
          <label className="editor-field">
            <span>节点类型</span>
            <select
              value={nodeDraft.kind}
              onChange={(event) =>
                setNodeDraft((current) => ({
                  ...current,
                  kind: event.target.value as StoryNodeKind,
                }))
              }
            >
              {nodeKindOptions.map((kind) => (
                <option key={kind} value={kind}>
                  {getNodeKindLabel(kind)}
                </option>
              ))}
            </select>
          </label>
          <label className="editor-field">
            <span>名称</span>
            <input
              value={nodeDraft.label}
              onChange={(event) =>
                setNodeDraft((current) => ({
                  ...current,
                  label: event.target.value,
                }))
              }
            />
          </label>
          <label className="editor-field">
            <span>摘要</span>
            <textarea
              rows={4}
              value={nodeDraft.summary}
              onChange={(event) =>
                setNodeDraft((current) => ({
                  ...current,
                  summary: event.target.value,
                }))
              }
            />
          </label>
          <label className="editor-field">
            <span>标签</span>
            <input
              value={nodeDraft.tags}
              onChange={(event) =>
                setNodeDraft((current) => ({
                  ...current,
                  tags: event.target.value,
                }))
              }
              placeholder="用逗号分隔"
            />
          </label>
          {nodeDraft.kind === "thread" ? (
            <label className="editor-field">
              <span>线索状态</span>
              <select
                value={nodeDraft.threadState}
                onChange={(event) =>
                  setNodeDraft((current) => ({
                    ...current,
                    threadState: event.target.value as StoryThreadState,
                  }))
                }
              >
                <option value="open">{getThreadStateLabel("open")}</option>
                <option value="resolved">{getThreadStateLabel("resolved")}</option>
              </select>
            </label>
          ) : null}
          <div className="connection-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                const label = nodeDraft.label.trim();
                if (!label) {
                  return;
                }
                onUpdateNode(quickEditorNode.id, {
                  kind: nodeDraft.kind,
                  label,
                  summary: nodeDraft.summary,
                  tags: formatTags(nodeDraft.tags),
                  threadState: nodeDraft.kind === "thread" ? nodeDraft.threadState : undefined,
                  position: quickEditorNode.position,
                });
                setQuickEditor(null);
              }}
            >
              保存节点
            </button>
          </div>
        </div>
      ) : null}

      {quickEditorEdge && quickEditor?.type === "edge" ? (
        <div
          className="canvas-quick-editor compact-editor"
          style={{ left: quickEditor.x, top: quickEditor.y }}
          onPointerDown={stopOverlayPointer}
          onClick={stopOverlayPointer}
        >
          <div className="quick-editor-header">
            <strong>快速编辑关系</strong>
            <button type="button" className="quick-editor-close" onClick={() => setQuickEditor(null)}>
              关闭
            </button>
          </div>
          <label className="editor-field">
            <span>关系类型</span>
            <select
              value={edgeDraft.kind}
              onChange={(event) =>
                setEdgeDraft((current) => ({
                  ...current,
                  kind: event.target.value as StoryEdgeKind,
                }))
              }
            >
              {edgeKindOptions.map((kind) => (
                <option key={kind} value={kind}>
                  {getEdgeKindLabel(kind)}
                </option>
              ))}
            </select>
          </label>
          <label className="editor-field">
            <span>关系说明</span>
            <input
              value={edgeDraft.label}
              onChange={(event) =>
                setEdgeDraft((current) => ({
                  ...current,
                  label: event.target.value,
                }))
              }
              placeholder="比如：盟友、宿敌、导火索"
            />
          </label>
          <div className="connection-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                onUpdateEdge(quickEditorEdge.id, edgeDraft);
                setQuickEditor(null);
              }}
            >
              保存关系
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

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
import type {
  StoryEdgeEditorInput,
  StoryNodeEditorInput,
} from "../../story/lib/storyEditor";

type GraphInspectorPanelProps = {
  workspace: StoryWorkspace;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onCreateNode: (input: StoryNodeEditorInput) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateNode: (nodeId: string, input: StoryNodeEditorInput) => void;
  onCreateEdge: (input: StoryEdgeEditorInput) => void;
  onUpdateEdge: (
    edgeId: string,
    input: Pick<StoryEdgeEditorInput, "kind" | "label">
  ) => void;
  onDeleteEdge: (edgeId: string) => void;
};

const nodeKindOptions: StoryNodeKind[] = ["character", "event", "setting", "thread"];
const edgeKindOptions: StoryEdgeKind[] = [
  "relationship",
  "participates-in",
  "takes-place-in",
  "timeline-before",
  "causes",
  "depends-on",
  "thread-links",
];

function formatTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function groupNodesByKind(workspace: StoryWorkspace) {
  return {
    character: workspace.nodes.filter((node) => node.kind === "character"),
    event: workspace.nodes.filter((node) => node.kind === "event"),
    setting: workspace.nodes.filter((node) => node.kind === "setting"),
    thread: workspace.nodes.filter((node) => node.kind === "thread"),
  };
}

export function GraphInspectorPanel({
  workspace,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onCreateNode,
  onDeleteNode,
  onUpdateNode,
  onCreateEdge,
  onUpdateEdge,
  onDeleteEdge,
}: GraphInspectorPanelProps) {
  const selectedNode = workspace.nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedEdge = workspace.edges.find((edge) => edge.id === selectedEdgeId) ?? null;
  const groupedNodes = groupNodesByKind(workspace);
  const unresolvedThreads = groupedNodes.thread.filter((node) => node.threadState !== "resolved");
  const resolvedThreads = groupedNodes.thread.filter((node) => node.threadState === "resolved");
  const linkedEdges = selectedNode
    ? workspace.edges.filter(
        (edge) => edge.from === selectedNode.id || edge.to === selectedNode.id
      )
    : [];

  const [newNodeKind, setNewNodeKind] = useState<StoryNodeKind>("character");
  const [newNodeLabel, setNewNodeLabel] = useState("");
  const [newNodeSummary, setNewNodeSummary] = useState("");
  const [newNodeTags, setNewNodeTags] = useState("");
  const [newThreadState, setNewThreadState] = useState<StoryThreadState>("open");

  const [nodeKind, setNodeKind] = useState<StoryNodeKind>("character");
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeSummary, setNodeSummary] = useState("");
  const [nodeTags, setNodeTags] = useState("");
  const [nodeThreadState, setNodeThreadState] = useState<StoryThreadState>("open");

  const [edgeKind, setEdgeKind] = useState<StoryEdgeKind>("relationship");
  const [edgeLabel, setEdgeLabel] = useState("");

  const [relationTargetId, setRelationTargetId] = useState("");
  const [relationKind, setRelationKind] = useState<StoryEdgeKind>("relationship");
  const [relationLabel, setRelationLabel] = useState("");

  useEffect(() => {
    if (!selectedNode) {
      return;
    }

    setNodeKind(selectedNode.kind);
    setNodeLabel(selectedNode.label);
    setNodeSummary(selectedNode.summary ?? "");
    setNodeTags(selectedNode.tags.join(", "));
    setNodeThreadState(selectedNode.threadState ?? "open");

    const nextTarget =
      workspace.nodes.find((node) => node.id !== selectedNode.id)?.id ?? "";
    setRelationTargetId(nextTarget);
    setRelationKind("relationship");
    setRelationLabel("");
  }, [selectedNode, workspace.nodes]);

  useEffect(() => {
    if (!selectedEdge) {
      return;
    }

    setEdgeKind(selectedEdge.kind);
    setEdgeLabel(selectedEdge.label ?? "");
  }, [selectedEdge]);

  function handleCreateNode() {
    const label = newNodeLabel.trim();
    if (!label) {
      return;
    }

    onCreateNode({
      kind: newNodeKind,
      label,
      summary: newNodeSummary,
      tags: formatTags(newNodeTags),
      threadState: newNodeKind === "thread" ? newThreadState : undefined,
    });

    setNewNodeLabel("");
    setNewNodeSummary("");
    setNewNodeTags("");
    setNewThreadState("open");
  }

  function handleUpdateNode() {
    if (!selectedNode) {
      return;
    }

    const label = nodeLabel.trim();
    if (!label) {
      return;
    }

    onUpdateNode(selectedNode.id, {
      kind: nodeKind,
      label,
      summary: nodeSummary,
      tags: formatTags(nodeTags),
      threadState: nodeKind === "thread" ? nodeThreadState : undefined,
    });
  }

  function handleCreateEdge() {
    if (!selectedNode || !relationTargetId) {
      return;
    }

    onCreateEdge({
      from: selectedNode.id,
      to: relationTargetId,
      kind: relationKind,
      label: relationLabel,
    });
  }

  function handleUpdateEdge() {
    if (!selectedEdge) {
      return;
    }

    onUpdateEdge(selectedEdge.id, {
      kind: edgeKind,
      label: edgeLabel,
    });
  }

  return (
    <section className="panel inspector-panel">
      <h2>详情面板</h2>

      <details className="inspector-section" open>
        <summary>图谱目录</summary>
        <div className="inspector-library">
          <details className="library-group" open>
            <summary>{`人物 (${groupedNodes.character.length})`}</summary>
            <div className="library-list">
              {groupedNodes.character.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`library-item ${selectedNodeId === node.id ? "active" : ""}`}
                  onClick={() => onSelectNode(node.id)}
                >
                  <strong>{node.label}</strong>
                  <span>{node.summary?.trim() || "暂无摘要"}</span>
                </button>
              ))}
            </div>
          </details>

          <details className="library-group" open>
            <summary>{`事件 (${groupedNodes.event.length})`}</summary>
            <div className="library-list">
              {groupedNodes.event.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`library-item ${selectedNodeId === node.id ? "active" : ""}`}
                  onClick={() => onSelectNode(node.id)}
                >
                  <strong>{node.label}</strong>
                  <span>{node.summary?.trim() || "暂无摘要"}</span>
                </button>
              ))}
            </div>
          </details>

          <details className="library-group" open>
            <summary>{`设定 (${groupedNodes.setting.length})`}</summary>
            <div className="library-list">
              {groupedNodes.setting.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`library-item ${selectedNodeId === node.id ? "active" : ""}`}
                  onClick={() => onSelectNode(node.id)}
                >
                  <strong>{node.label}</strong>
                  <span>{node.summary?.trim() || "暂无摘要"}</span>
                </button>
              ))}
            </div>
          </details>

          <details className="library-group" open>
            <summary>{`未收线索 (${unresolvedThreads.length})`}</summary>
            <div className="library-list">
              {unresolvedThreads.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`library-item ${selectedNodeId === node.id ? "active" : ""}`}
                  onClick={() => onSelectNode(node.id)}
                >
                  <strong>{node.label}</strong>
                  <span>{node.summary?.trim() || "暂无摘要"}</span>
                </button>
              ))}
              {unresolvedThreads.length === 0 ? <p className="library-empty">当前没有未收线索</p> : null}
            </div>
          </details>

          <details className="library-group">
            <summary>{`已解决线索 (${resolvedThreads.length})`}</summary>
            <div className="library-list">
              {resolvedThreads.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`library-item ${selectedNodeId === node.id ? "active" : ""}`}
                  onClick={() => onSelectNode(node.id)}
                >
                  <strong>{node.label}</strong>
                  <span>{node.summary?.trim() || "暂无摘要"}</span>
                </button>
              ))}
              {resolvedThreads.length === 0 ? <p className="library-empty">当前没有已解决线索</p> : null}
            </div>
          </details>
        </div>
      </details>

      <label className="editor-field">
        <span>节点快速切换</span>
        <select
          value={selectedNodeId ?? ""}
          onChange={(event) => onSelectNode(event.target.value || null)}
        >
          <option value="">未选中节点</option>
          {workspace.nodes.map((node) => (
            <option key={node.id} value={node.id}>
              {node.label}
            </option>
          ))}
        </select>
      </label>

      {selectedEdge ? (
        <>
          <div className="inspector-node-header">
            <strong>关系线编辑</strong>
            <div className="inspector-meta-row">
              <span className="inspector-chip">{getEdgeKindLabel(selectedEdge.kind)}</span>
              <button
                type="button"
                className="text-button"
                onClick={() => onSelectEdge(null)}
              >
                返回概览
              </button>
            </div>
          </div>

          <details className="inspector-section" open>
            <summary>编辑关系线</summary>
            <div className="editor-form">
              <label className="editor-field">
                <span>起点</span>
                <input
                  value={workspace.nodes.find((node) => node.id === selectedEdge.from)?.label ?? selectedEdge.from}
                  disabled
                />
              </label>
              <label className="editor-field">
                <span>终点</span>
                <input
                  value={workspace.nodes.find((node) => node.id === selectedEdge.to)?.label ?? selectedEdge.to}
                  disabled
                />
              </label>
              <label className="editor-field">
                <span>关系类型</span>
                <select value={edgeKind} onChange={(event) => setEdgeKind(event.target.value as StoryEdgeKind)}>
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
                  value={edgeLabel}
                  onChange={(event) => setEdgeLabel(event.target.value)}
                  placeholder="比如：盟友、见证、导火索"
                />
              </label>
            </div>

            <div className="composer-actions">
              <button type="button" className="primary-button" onClick={handleUpdateEdge}>
                保存关系线
              </button>
              <button
                type="button"
                className="secondary-button danger-button"
                onClick={() => onDeleteEdge(selectedEdge.id)}
              >
                删除关系线
              </button>
            </div>
          </details>
        </>
      ) : selectedNode ? (
        <>
          <div className="inspector-node-header">
            <strong>{selectedNode.label}</strong>
            <div className="inspector-meta-row">
              <span className="inspector-chip">{getNodeKindLabel(selectedNode.kind)}</span>
              {selectedNode.threadState ? (
                <span className="inspector-chip subtle-chip">
                  {getThreadStateLabel(selectedNode.threadState)}
                </span>
              ) : null}
            </div>
          </div>

          <details className="inspector-section" open>
            <summary>编辑当前节点</summary>
            <div className="editor-form compact-form">
              <label className="editor-field">
                <span>节点类型</span>
                <select value={nodeKind} onChange={(event) => setNodeKind(event.target.value as StoryNodeKind)}>
                  {nodeKindOptions.map((kind) => (
                    <option key={kind} value={kind}>
                      {getNodeKindLabel(kind)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="editor-field">
                <span>名称</span>
                <input value={nodeLabel} onChange={(event) => setNodeLabel(event.target.value)} />
              </label>
              <label className="editor-field">
                <span>摘要</span>
                <textarea
                  value={nodeSummary}
                  onChange={(event) => setNodeSummary(event.target.value)}
                  rows={4}
                />
              </label>
              <label className="editor-field">
                <span>标签</span>
                <input
                  value={nodeTags}
                  onChange={(event) => setNodeTags(event.target.value)}
                  placeholder="用逗号分隔，比如：主角, 档案官"
                />
              </label>
              {nodeKind === "thread" ? (
                <label className="editor-field">
                  <span>线索状态</span>
                  <select
                    value={nodeThreadState}
                    onChange={(event) => setNodeThreadState(event.target.value as StoryThreadState)}
                  >
                    <option value="open">未解决</option>
                    <option value="resolved">已解决</option>
                  </select>
                </label>
              ) : null}
            </div>
            <div className="composer-actions">
              <button type="button" className="primary-button" onClick={handleUpdateNode}>
                保存节点
              </button>
              <button
                type="button"
                className="secondary-button danger-button"
                onClick={() => onDeleteNode(selectedNode.id)}
              >
                删除卡片
              </button>
              <button type="button" className="secondary-button" onClick={() => onSelectNode(null)}>
                结束编辑
              </button>
            </div>
          </details>

          <details className="inspector-section">
            <summary>新增关系线</summary>
            <div className="editor-form compact-form">
              <label className="editor-field">
                <span>连到</span>
                <select
                  value={relationTargetId}
                  onChange={(event) => setRelationTargetId(event.target.value)}
                >
                  <option value="">选择目标节点</option>
                  {workspace.nodes
                    .filter((node) => node.id !== selectedNode.id)
                    .map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.label}
                      </option>
                    ))}
                </select>
              </label>
              <label className="editor-field">
                <span>关系类型</span>
                <select
                  value={relationKind}
                  onChange={(event) => setRelationKind(event.target.value as StoryEdgeKind)}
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
                  value={relationLabel}
                  onChange={(event) => setRelationLabel(event.target.value)}
                  placeholder="可选，比如：师徒、目击、触发"
                />
              </label>
            </div>
            <button type="button" className="primary-button" onClick={handleCreateEdge}>
              新增关系线
            </button>
          </details>

          <details className="inspector-section">
            <summary>查看关联关系</summary>
            <div className="inspector-links">
              <ul>
                {linkedEdges.length === 0 ? (
                  <li>目前还没有关联关系。</li>
                ) : (
                  linkedEdges.map((edge) => {
                    const isOutgoing = edge.from === selectedNode.id;
                    const targetNodeId = isOutgoing ? edge.to : edge.from;
                    const targetNode =
                      workspace.nodes.find((node) => node.id === targetNodeId)?.label ?? targetNodeId;

                    return (
                      <li key={edge.id} className="editable-edge-item">
                        <button
                          type="button"
                          className="edge-select-button"
                          onClick={() => onSelectEdge(edge.id)}
                        >
                          <strong>{getEdgeKindLabel(edge.kind)}</strong>
                          <span>
                            {isOutgoing ? "指向" : "来自"} {targetNode}
                            {edge.label ? ` · ${edge.label}` : ""}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </details>
        </>
      ) : (
        <>
          <strong>当前图谱概览</strong>
          <p>
            现在可以直接从这里新建节点，或在主图谱中点选节点、关系线后直接修改，不用只靠纯文字输入。
          </p>

          <details className="inspector-section" open>
            <summary>新建节点</summary>
            <div className="editor-form compact-form">
              <label className="editor-field">
                <span>节点类型</span>
                <select
                  value={newNodeKind}
                  onChange={(event) => setNewNodeKind(event.target.value as StoryNodeKind)}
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
                  value={newNodeLabel}
                  onChange={(event) => setNewNodeLabel(event.target.value)}
                  placeholder="比如：灰塔议会"
                />
              </label>
              <label className="editor-field">
                <span>摘要</span>
                <textarea
                  value={newNodeSummary}
                  onChange={(event) => setNewNodeSummary(event.target.value)}
                  rows={3}
                />
              </label>
              <label className="editor-field">
                <span>标签</span>
                <input
                  value={newNodeTags}
                  onChange={(event) => setNewNodeTags(event.target.value)}
                  placeholder="用逗号分隔"
                />
              </label>
              {newNodeKind === "thread" ? (
                <label className="editor-field">
                  <span>线索状态</span>
                  <select
                    value={newThreadState}
                    onChange={(event) => setNewThreadState(event.target.value as StoryThreadState)}
                  >
                    <option value="open">未解决</option>
                    <option value="resolved">已解决</option>
                  </select>
                </label>
              ) : null}
            </div>
            <button type="button" className="primary-button" onClick={handleCreateNode}>
              新建节点
            </button>
          </details>
        </>
      )}

      <dl className="inspector-stats">
        <div>
          <dt>人物</dt>
          <dd>{workspace.nodes.filter((node) => node.kind === "character").length}</dd>
        </div>
        <div>
          <dt>事件</dt>
          <dd>{workspace.nodes.filter((node) => node.kind === "event").length}</dd>
        </div>
        <div>
          <dt>设定</dt>
          <dd>{workspace.nodes.filter((node) => node.kind === "setting").length}</dd>
        </div>
        <div>
          <dt>未收线索</dt>
          <dd>
            {
              workspace.nodes.filter(
                (node) => node.kind === "thread" && node.threadState !== "resolved"
              ).length
            }
          </dd>
        </div>
      </dl>
    </section>
  );
}

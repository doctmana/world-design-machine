import type { StoryProposal } from "../types";
import {
  getConflictCategoryLabel,
  getEdgeKindLabel,
  getNodeKindLabel,
} from "../../story/lib/storyLabels";
import type { StoryWorkspace } from "../../story/model";

type ProposalReviewPanelProps = {
  proposal: StoryProposal | null;
  workspace: StoryWorkspace;
  onConfirm: () => void;
  onReject: () => void;
};

export function ProposalReviewPanel({
  proposal,
  workspace,
  onConfirm,
  onReject,
}: ProposalReviewPanelProps) {
  const warnings = proposal?.conflicts.filter((conflict) => conflict.severity === "warning") ?? [];
  const cautions = proposal?.conflicts.filter((conflict) => conflict.severity === "caution") ?? [];

  function getNodeLabel(nodeId: string) {
    return workspace.nodes.find((node) => node.id === nodeId)?.label ?? nodeId;
  }

  return (
    <section className="panel proposal-panel">
      <div className="panel-header">
        <div>
          <h2>待确认变更</h2>
          <p>这里确认之前，任何内容都不会真正写入图谱。</p>
        </div>
        {proposal ? (
          <div className="proposal-badge">
            {proposal.createdNodes.length + proposal.createdEdges.length} 项待处理
          </div>
        ) : null}
      </div>

      {!proposal ? (
        <p className="muted-copy">
          先录入一段信息，这里会预览新节点、关系连接和可能的冲突。
        </p>
      ) : (
        <>
          <div className="proposal-grid">
            <article>
              <h3>节点变更</h3>
              <ul>
                {proposal.createdNodes.length === 0 ? (
                  <li>这次没有识别出新的节点变更。</li>
                ) : (
                  proposal.createdNodes.map((change) => (
                    <li
                      key={change.mode === "create" ? change.node.id : change.nodeId}
                      className="proposal-list-item"
                    >
                      {change.mode === "create"
                        ? `新建${getNodeKindLabel(change.node.kind)}「${change.node.label}」`
                        : `更新已有节点「${getNodeLabel(change.nodeId)}」`}
                    </li>
                  ))
                )}
              </ul>
            </article>

            <article>
              <h3>关系变更</h3>
              <ul>
                {proposal.createdEdges.length === 0 ? (
                  <li>这次没有新增关系连接。</li>
                ) : (
                  proposal.createdEdges.map((change) => (
                    <li key={change.edge.id} className="proposal-list-item">
                      {`添加${getEdgeKindLabel(change.edge.kind)}：${getNodeLabel(change.edge.from)} -> ${getNodeLabel(change.edge.to)}`}
                    </li>
                  ))
                )}
              </ul>
            </article>
          </div>

          {proposal.warnings.length > 0 ? (
            <div className="proposal-callout warning">
              <h3>提醒</h3>
              <ul>
                {proposal.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {proposal.conflicts.length > 0 ? (
            <div className="proposal-callout caution">
              <h3>冲突检查</h3>
              {warnings.length > 0 ? (
                <div className="conflict-group">
                  <h4>建议立刻确认</h4>
                  <ul>
                    {warnings.map((conflict) => (
                      <li key={conflict.id} className="conflict-item">
                        <span className="conflict-chip warning-chip">
                          {getConflictCategoryLabel(conflict.category)}
                        </span>
                        <span>{conflict.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {cautions.length > 0 ? (
                <div className="conflict-group">
                  <h4>建议补充上下文</h4>
                  <ul>
                    {cautions.map((conflict) => (
                      <li key={conflict.id} className="conflict-item">
                        <span className="conflict-chip caution-chip">
                          {getConflictCategoryLabel(conflict.category)}
                        </span>
                        <span>{conflict.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {proposal.notes.length > 0 ? (
            <div className="proposal-callout note">
              <h3>备注</h3>
              <ul>
                {proposal.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="composer-actions">
            <button type="button" className="primary-button" onClick={onConfirm}>
              确认并保存
            </button>
            <button type="button" className="secondary-button" onClick={onReject}>
              放弃这次变更
            </button>
          </div>
        </>
      )}
    </section>
  );
}

import { Handle, Position, type NodeProps } from "reactflow";
import type { MouseEvent as ReactMouseEvent } from "react";
import type { StoryNodeKind, StoryThreadState } from "../../story/model";
import {
  getNodeKindLabel,
  getThreadStateLabel,
} from "../../story/lib/storyLabels";

type StoryCanvasNodeData = {
  kind: StoryNodeKind;
  label: string;
  summary?: string;
  tags: string[];
  threadState?: StoryThreadState;
  onExpandNode?: (args: { nodeId: string; x: number; y: number }) => void;
};

const nodeToneCopy: Record<StoryNodeKind, { crest: string; note: string }> = {
  character: {
    crest: "角色档案",
    note: "聚焦身份、关系与动机",
  },
  event: {
    crest: "剧情节点",
    note: "记录触发、转折与结果",
  },
  setting: {
    crest: "世界设定",
    note: "沉淀规则、地点与背景",
  },
  thread: {
    crest: "线索追踪",
    note: "标记未收束的问题与回收点",
  },
};

export function StoryCanvasNode({ id, data, selected }: NodeProps<StoryCanvasNodeData>) {
  function handleExpand(event: ReactMouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    data.onExpandNode?.({
      nodeId: id,
      x: event.clientX,
      y: event.clientY,
    });
  }

  const toneCopy = nodeToneCopy[data.kind];

  return (
    <div className={`story-canvas-node ${selected ? "selected" : ""} ${data.kind}`}>
      <Handle type="target" position={Position.Left} className="story-node-handle" />
      <div className="story-node-brow">
        <span className="story-node-crest">{toneCopy.crest}</span>
        <button type="button" className="story-node-expand" onClick={handleExpand}>
          展开
        </button>
      </div>
      <div className="story-node-header">
        <span className="story-node-kind">{getNodeKindLabel(data.kind)}</span>
        {data.threadState ? <span className="story-node-state">{getThreadStateLabel(data.threadState)}</span> : null}
      </div>
      <strong className="story-node-title">{data.label}</strong>
      <p className="story-node-summary">
        {data.summary?.trim() || "双击空白可快速新建卡片，选中后在右侧补全细节。"}
      </p>
      {data.tags.length > 0 ? (
        <div className="story-node-tags">
          {data.tags.slice(0, 3).map((tag) => (
            <span key={tag}>#{tag}</span>
          ))}
        </div>
      ) : null}
      <div className="story-node-note">{toneCopy.note}</div>
      <Handle type="source" position={Position.Right} className="story-node-handle" />
    </div>
  );
}

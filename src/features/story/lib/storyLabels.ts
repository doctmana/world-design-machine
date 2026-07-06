import type {
  StoryEdgeKind,
  StoryNodeKind,
  StoryThreadState,
} from "../model";
import type { StoryConflict } from "../../ingest/types";

const nodeKindLabels: Record<StoryNodeKind, string> = {
  character: "人物",
  event: "事件",
  setting: "设定",
  thread: "线索",
};

const edgeKindLabels: Record<StoryEdgeKind, string> = {
  relationship: "关系",
  "participates-in": "参与",
  "takes-place-in": "发生于",
  "timeline-before": "时间先后",
  causes: "因果",
  "depends-on": "依赖",
  "thread-links": "线索关联",
};

const conflictCategoryLabels: Record<StoryConflict["category"], string> = {
  identity: "身份设定",
  timeline: "时间线",
  thread: "线索状态",
  relationship: "人物关系",
  worldbuilding: "世界观",
};

const threadStateLabels: Record<StoryThreadState, string> = {
  open: "未解决",
  resolved: "已解决",
};

export function getNodeKindLabel(kind: StoryNodeKind) {
  return nodeKindLabels[kind];
}

export function getEdgeKindLabel(kind: StoryEdgeKind) {
  return edgeKindLabels[kind];
}

export function getConflictCategoryLabel(category: StoryConflict["category"]) {
  return conflictCategoryLabels[category];
}

export function getThreadStateLabel(state: StoryThreadState) {
  return threadStateLabels[state];
}

import { useState } from "react";

type StoryInputComposerProps = {
  onStage: (value: string) => void;
  onStageAsNewStory: (value: string) => void;
};

const starterPrompt = [
  "人物: 林鸦 | 前王城档案官",
  "事件: 王城失火 | 夜里有人删改了记录",
  "设定: 灰塔档案库 | 只在月蚀夜开放 | 标签: 档案, 禁地",
  "线索: 封印地图缺角 | 尚未回收 | 状态: open",
  "关系: 林鸦 -> 王城失火 | 见证",
].join("\n");

const quickTemplates = [
  "人物: 名称 | 简述 | 标签: 主角, 阵营",
  "事件: 名称 | 发生了什么 | 标签: 主线",
  "设定: 地点或规则 | 当前说明 | 标签: 世界观",
  "线索: 名称 | 目前状态 | 状态: open",
  "关系: A -> B | 盟友",
  "时间: 事件A -> 事件B | 先后",
] as const;

export function StoryInputComposer({ onStage, onStageAsNewStory }: StoryInputComposerProps) {
  const [value, setValue] = useState(starterPrompt);

  function appendTemplate(template: string) {
    setValue((current) => `${current.trim()}\n${template}`);
  }

  return (
    <section className="panel composer-panel">
      <div className="panel-header">
        <div>
          <h2>故事信息录入</h2>
          <p>用轻量语法逐条补充人物、事件和设定，系统会先整理成待确认的图谱变更。</p>
        </div>
      </div>

      <div className="composer-steps">
        <div className="composer-step">
          <strong>先写一条</strong>
          <span>从人物、事件、设定或线索任意开始。</span>
        </div>
        <div className="composer-step">
          <strong>再补关系</strong>
          <span>用 `A -&gt; B` 串起人物、时间线和因果。</span>
        </div>
        <div className="composer-step">
          <strong>最后确认</strong>
          <span>保存前会先提醒可能的冲突和重复。</span>
        </div>
      </div>

      <div className="composer-guides">
        {quickTemplates.map((template) => (
          <button
            key={template}
            type="button"
            className="template-chip"
            onClick={() => appendTemplate(template)}
          >
            {template}
          </button>
        ))}
      </div>

      <textarea
        className="story-composer"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        spellCheck={false}
        aria-label="故事信息输入框"
      />

      <p className="composer-help">
        支持 <code>#</code>、<code>//</code> 注释，支持列表符号，也支持
        <code>标签: ...</code>、<code>状态: resolved</code> 这类附加字段。
      </p>

      <div className="composer-actions">
        <button type="button" className="primary-button" onClick={() => onStage(value)}>
          生成待确认变更
        </button>
        <button type="button" className="secondary-button" onClick={() => onStageAsNewStory(value)}>
          作为新故事导入
        </button>
      </div>
    </section>
  );
}

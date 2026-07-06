const legendItems = [
  { label: "人物", tone: "character" },
  { label: "事件", tone: "event" },
  { label: "设定", tone: "setting" },
  { label: "线索", tone: "thread" },
] as const;

export function GraphLegend() {
  return (
    <ul className="graph-legend" aria-label="图谱节点类型">
      {legendItems.map((item) => (
        <li key={item.label}>
          <span className={`legend-dot ${item.tone}`} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

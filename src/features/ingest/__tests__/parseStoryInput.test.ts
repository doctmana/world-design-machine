import { describe, expect, it } from "vitest";
import { parseStoryInput } from "../lib/parseStoryInput";

describe("parseStoryInput", () => {
  it("parses typed story lines into semantic entries", () => {
    const parsed = parseStoryInput([
      "人物: 林鸦 | 前王城档案官",
      "事件: 王城失火 | 夜里有人删改了记录",
      "线索: 封印地图缺角 | 尚未回收",
    ].join("\n"));

    expect(parsed.entries).toHaveLength(3);
    expect(parsed.entries[0]).toMatchObject({
      kind: "character",
      label: "林鸦",
    });
    expect(parsed.entries[2]?.kind).toBe("thread");
  });

  it("parses relationship lines when both endpoints are named", () => {
    const parsed = parseStoryInput("关系: 林鸦 -> 王城失火 | 见证");

    expect(parsed.relations).toEqual([
      {
        from: "林鸦",
        to: "王城失火",
        label: "见证",
        kind: "relationship",
      },
    ]);
  });

  it("supports lightweight attributes, bullets, and comments", () => {
    const parsed = parseStoryInput([
      "# current chapter draft",
      "- 设定: 灰塔档案库 | 只在月蚀夜开放 | 标签: 档案, 禁地",
      "// relation draft",
      "时间: 王城失火 => 灰塔审判 | 先后",
      "线索: 封印地图缺角 | 尚未回收 | 状态: resolved",
    ].join("\n"));

    expect(parsed.entries[0]).toMatchObject({
      kind: "setting",
      tags: ["档案", "禁地"],
    });
    expect(parsed.entries[1]).toMatchObject({
      kind: "thread",
      threadState: "resolved",
    });
    expect(parsed.relations[0]).toMatchObject({
      kind: "timeline-before",
      from: "王城失火",
      to: "灰塔审判",
    });
  });

  it("parses ranked markdown profiles into character entries without auto-linking relations", () => {
    const parsed = parseStoryInput([
      "# 花溪商界江湖·KO榜 精简完整版",
      "## NO.4 史塔克工业 根总",
      "代号：钢铁穹主·机械霸尊",
      "常态战力：9200",
      "形态：神龙形态·钢甲天宸龙尊",
      "简介：花溪工业科技掌权人，统筹三线产业。",
      "",
      "## NO.9 科学龙博士",
      "身份：史塔克首席科研大师，根总同父异母胞弟",
      "代号：幽械狂儒·暗龙博士",
      "简介：与根总身负同源神龙血脉，却理念相悖彻底决裂。兄弟二人互为宿敌，同阵营却离心离德，彼此制衡暗自较劲。",
      "",
      "## NO.16 杨姐",
      "尊号：万匹丝",
      "简介：西南丝绸行业绝对女王，人脉深厚，与谢老板、秀总、东哥交好，不主动惹事但绝不容人欺凌。",
      "",
      "## NO.3 外贸大佬 谢老板",
      "称号：瀚海商尊",
      "简介：榜三顶尖外贸巨擘。",
      "",
      "## NO.8 乐器批发商 秀总",
      "称号：地狱爵士·秀总",
      "简介：乐道邪魅强者。",
      "",
      "## NO.15 商会会长·东哥",
      "代号：镇商盟主·东阙定盘",
      "简介：商界老牌掌舵人。",
    ].join("\n"));

    expect(parsed.entries).toHaveLength(6);
    expect(parsed.entries[0]).toMatchObject({
      kind: "character",
      label: "根总",
    });
    expect(parsed.entries.find((entry) => entry.label === "科学龙博士")?.summary).toContain("同父异母胞弟");
    expect(parsed.relations).toEqual([]);
  });
});

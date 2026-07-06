import type { StoryEdge } from "../../story/model";
import type { ParsedStoryInput, ParsedStoryLine, ParsedStoryRelation } from "../types";

const prefixKinds: Array<{ prefixes: string[]; kind: ParsedStoryLine["kind"] }> = [
  { prefixes: ["人物:", "角色:", "character:"], kind: "character" },
  { prefixes: ["事件:", "剧情:", "event:"], kind: "event" },
  { prefixes: ["设定:", "地点:", "组织:", "setting:"], kind: "setting" },
  { prefixes: ["线索:", "伏笔:", "thread:"], kind: "thread" },
];

const relationKindMap: Record<string, StoryEdge["kind"]> = {
  关系: "relationship",
  关系线: "relationship",
  参与: "participates-in",
  时间: "timeline-before",
  因果: "causes",
  依赖: "depends-on",
  relation: "relationship",
  timeline: "timeline-before",
  cause: "causes",
  dependency: "depends-on",
};

function normalizeText(text: string) {
  return text.trim();
}

function splitFieldLine(line: string) {
  const match = line.match(/^([^:：]+)[:：]\s*(.+)$/);
  if (!match) {
    return null;
  }

  return {
    key: normalizeText(match[1] ?? ""),
    value: normalizeText(match[2] ?? ""),
  };
}

function stripListMarker(line: string) {
  return line.replace(/^[-*•]\s*/, "");
}

function parseAttributes(parts: string[]) {
  const attributes = new Map<string, string>();

  for (const part of parts) {
    const [rawKey, ...rawValue] = part.split(":");
    const key = normalizeText(rawKey ?? "").toLowerCase();
    const value = normalizeText(rawValue.join(":"));
    if (key && value) {
      attributes.set(key, value);
    }
  }

  return attributes;
}

function inferEntry(line: string): ParsedStoryLine {
  const normalized = normalizeText(stripListMarker(line));
  for (const entry of prefixKinds) {
    const matchedPrefix = entry.prefixes.find((prefix) =>
      normalized.toLowerCase().startsWith(prefix.toLowerCase())
    );
    if (matchedPrefix) {
      const body = normalizeText(normalized.slice(matchedPrefix.length));
      const [label, summary, ...attributeParts] = body
        .split("|")
        .map((part) => normalizeText(part));
      const attributes = parseAttributes(attributeParts);
      const status = attributes.get("状态") ?? attributes.get("status");
      const tags = attributes
        .get("标签")?.split(",")
        .map((tag) => normalizeText(tag))
        .filter(Boolean)
        ?? attributes
            .get("tags")
            ?.split(",")
            .map((tag) => normalizeText(tag))
            .filter(Boolean);

      return {
        kind: entry.kind,
        label: label || "Untitled",
        summary: summary || undefined,
        threadState:
          entry.kind === "thread" && /已解决|resolved/i.test(status ?? body) ? "resolved" : "open",
        tags: tags?.length ? tags : undefined,
      };
    }
  }

  const [label, summary, ...attributeParts] = normalized
    .split("|")
    .map((part) => normalizeText(part));
  const attributes = parseAttributes(attributeParts);
  return {
    kind: "event",
    label: label || "Untitled",
    summary: summary || undefined,
    tags:
      attributes
        .get("标签")
        ?.split(",")
        .map((tag) => normalizeText(tag))
        .filter(Boolean)
      ?? attributes
        .get("tags")
        ?.split(",")
        .map((tag) => normalizeText(tag))
        .filter(Boolean),
  };
}

function parseRelation(line: string): ParsedStoryRelation | null {
  const [relationType, rest] = stripListMarker(line)
    .split(":")
    .map((part) => normalizeText(part));
  if (!relationType || !rest) {
    return null;
  }

  const relationKind = relationKindMap[relationType];
  if (!relationKind) {
    return null;
  }

  const [path, label] = rest.split("|").map((part) => normalizeText(part));
  if (!path) {
    return null;
  }
  const edgeSeparator = path.includes("->") ? "->" : path.includes("=>") ? "=>" : null;
  if (!edgeSeparator) {
    return null;
  }
  const [from, to] = path.split(edgeSeparator).map((part) => normalizeText(part));
  if (!from || !to) {
    return null;
  }

  return {
    from,
    to,
    label: label || undefined,
    kind: relationKind,
  };
}

type RankedProfile = {
  heading: string;
  rank: string | null;
  label: string;
  fields: Map<string, string>;
};

function extractRank(heading: string) {
  const match = heading.match(/NO\.\s*(\d+)/i);
  return match ? `NO.${match[1]}` : null;
}

function deriveProfileLabel(heading: string) {
  const withoutRank = normalizeText(heading.replace(/^NO\.\s*\d+\s*/i, ""));
  const splitBySpace = withoutRank.split(/\s+/).filter(Boolean);
  const lastBySpace = splitBySpace.at(-1) ?? withoutRank;
  const splitByDot = lastBySpace.split("·").filter(Boolean);
  const candidate = splitByDot.at(-1) ?? lastBySpace;

  return candidate || withoutRank || "Untitled";
}

function collectProfileSummary(profile: RankedProfile) {
  const orderedKeys = [
    "尊号",
    "称号",
    "雅称",
    "身份",
    "外号",
    "绰号",
    "代号",
    "气质",
    "昔日排位",
    "常态战力",
    "现常态战力",
    "终极形态",
    "形态",
    "专属形态",
    "现形态",
    "爆发战力",
    "极限战力",
    "极限爆发",
    "雨天满力战力",
    "理论极限",
    "巅峰常态",
    "巅峰形态",
    "巅峰满力",
    "隐藏形态",
  ] as const;

  const parts: string[] = [];

  if (profile.rank) {
    parts.push(`排名：${profile.rank}`);
  }

  for (const key of orderedKeys) {
    const value = profile.fields.get(key);
    if (value) {
      parts.push(`${key}：${value}`);
    }
  }

  const description = profile.fields.get("简介");
  if (description) {
    parts.push(`简介：${description}`);
  }

  return parts.join("；");
}

function parseRankedProfiles(rawInput: string): ParsedStoryInput | null {
  const lines = rawInput.split("\n").map((line) => line.trim());
  const profiles: RankedProfile[] = [];
  let current: RankedProfile | null = null;

  for (const line of lines) {
    if (!line || line.startsWith("# ") || line.startsWith("###")) {
      continue;
    }

    if (line.startsWith("## ")) {
      const heading = normalizeText(line.slice(3));
      current = {
        heading,
        rank: extractRank(heading),
        label: deriveProfileLabel(heading),
        fields: new Map<string, string>(),
      };
      profiles.push(current);
      continue;
    }

    if (!current) {
      continue;
    }

    const field = splitFieldLine(line);
    if (field) {
      current.fields.set(field.key, field.value);
    }
  }

  if (profiles.length === 0) {
    return null;
  }

  const titleLine = lines.find((line) => line.startsWith("# "));
  const sourceTag = titleLine ? normalizeText(titleLine.slice(2)) : "榜单导入";
  const entries: ParsedStoryLine[] = profiles.map((profile) => ({
    kind: "character",
    label: profile.label,
    summary: collectProfileSummary(profile),
    tags: [sourceTag, profile.rank ?? "未分级"].filter(Boolean),
  }));

  return {
    entries,
    relations: [],
    unmatchedLines: [],
  };
}

export function parseStoryInput(rawInput: string): ParsedStoryInput {
  const rankedProfiles = parseRankedProfiles(rawInput);
  if (rankedProfiles) {
    return rankedProfiles;
  }

  const lines = rawInput
    .split("\n")
    .map((line) => normalizeText(line))
    .filter((line) => !line.startsWith("#") && !line.startsWith("//"))
    .filter(Boolean);

  const entries: ParsedStoryLine[] = [];
  const relations: ParsedStoryRelation[] = [];
  const unmatchedLines: string[] = [];

  for (const line of lines) {
    const relation = parseRelation(line);
    if (relation) {
      relations.push(relation);
      continue;
    }

    const entry = inferEntry(line);
    if (!entry.label) {
      unmatchedLines.push(line);
      continue;
    }

    entries.push(entry);
  }

  return { entries, relations, unmatchedLines };
}

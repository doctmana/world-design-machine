function normalizeText(value: string) {
  return value.trim();
}

export function suggestStoryTitle(rawInput: string) {
  const lines = rawInput
    .split("\n")
    .map((line) => normalizeText(line))
    .filter(Boolean);

  const markdownTitle = lines.find((line) => line.startsWith("# "));
  if (markdownTitle) {
    return normalizeText(markdownTitle.slice(2));
  }

  const rankedHeading = lines.find((line) => line.startsWith("## "));
  if (rankedHeading) {
    return normalizeText(rankedHeading.slice(3));
  }

  const firstLine = lines[0];
  if (!firstLine) {
    return "未命名故事图谱";
  }

  return firstLine.slice(0, 24) || "未命名故事图谱";
}

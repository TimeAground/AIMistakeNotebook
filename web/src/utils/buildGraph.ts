import type { MistakeItem, Subject } from "@/types";

export interface GraphNode {
  id: string;
  name: string;
  subject: Subject;
  /** 关联错题数 */
  mistakeCount: number;
  /** 综合掌握度：薄弱占比越高越红 */
  mastery: "薄弱" | "一般" | "熟练";
  /** 主要错因 */
  topCause: string;
  /** 关联的错题 id 列表 */
  mistakeIds: string[];
}

export interface GraphEdge {
  source: string;
  target: string;
  /** 共现次数 */
  weight: number;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  links: GraphEdge[];
}

const SUBJECT_COLORS: Record<Subject, string> = {
  数学: "#3b82f6",
  物理: "#f97316",
  化学: "#10b981",
  英语: "#a855f7",
  语文: "#ec4899",
};

const MASTERY_COLORS: Record<string, string> = {
  薄弱: "#ef4444",
  一般: "#eab308",
  熟练: "#22c55e",
};

export function getSubjectColor(subject: Subject) {
  return SUBJECT_COLORS[subject];
}

export function getMasteryColor(mastery: string) {
  return MASTERY_COLORS[mastery] ?? "#9ca3af";
}

export function buildGraph(mistakes: MistakeItem[]): KnowledgeGraph {
  // 1. 聚合知识点节点
  const nodeMap = new Map<
    string,
    {
      id: string;
      name: string;
      subject: Subject;
      mistakeIds: Set<string>;
      masteries: ("薄弱" | "一般" | "熟练")[];
      causes: string[];
    }
  >();

  for (const m of mistakes) {
    for (const kp of m.knowledgePoints) {
      let entry = nodeMap.get(kp.id);
      if (!entry) {
        entry = {
          id: kp.id,
          name: kp.name,
          subject: kp.subject,
          mistakeIds: new Set(),
          masteries: [],
          causes: [],
        };
        nodeMap.set(kp.id, entry);
      }
      entry.mistakeIds.add(m.id);
      entry.masteries.push(m.mastery);
      entry.causes.push(...m.causes);
    }
  }

  const nodes: GraphNode[] = [];
  for (const entry of nodeMap.values()) {
    // 综合掌握度：取最差的
    const mastery = entry.masteries.includes("薄弱")
      ? "薄弱"
      : entry.masteries.includes("一般")
      ? "一般"
      : "熟练";

    // 最频繁错因
    const causeCount: Record<string, number> = {};
    entry.causes.forEach((c) => (causeCount[c] = (causeCount[c] ?? 0) + 1));
    const topCause =
      Object.entries(causeCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    nodes.push({
      id: entry.id,
      name: entry.name,
      subject: entry.subject,
      mistakeCount: entry.mistakeIds.size,
      mastery,
      topCause,
      mistakeIds: [...entry.mistakeIds],
    });
  }

  // 2. 构建共现边：同一道错题中出现的多个知识点之间建立连线
  const edgeMap = new Map<string, number>();
  for (const m of mistakes) {
    const kpIds = m.knowledgePoints.map((kp) => kp.id);
    for (let i = 0; i < kpIds.length; i++) {
      for (let j = i + 1; j < kpIds.length; j++) {
        const key = [kpIds[i], kpIds[j]].sort().join("__");
        edgeMap.set(key, (edgeMap.get(key) ?? 0) + 1);
      }
    }
  }

  const links: GraphEdge[] = [];
  for (const [key, weight] of edgeMap) {
    const [source, target] = key.split("__");
    links.push({ source, target, weight });
  }

  return { nodes, links };
}

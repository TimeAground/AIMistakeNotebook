import type { ErrorCause, MistakeItem, UserSegment } from "@/types";

/**
 * AI 服务适配层
 * - 默认实现：本地规则引擎（mock），开箱即跑
 * - 预留 LLM 适配器接口，未来可替换为真实大模型 API
 */
export interface AIService {
  /** 错因归纳：返回错因标签 + 自然语言总结 */
  classifyCauses(input: ClassifyInput): Promise<ClassifyResult>;
  /** 智能推送优先级：综合掌握度、遗忘曲线、用户分群、黄金时段 */
  rankForPush(items: MistakeItem[], segment: UserSegment): Promise<MistakeItem[]>;
  /** 生成变式题（demo 用规则）*/
  generateVariants(item: MistakeItem, n?: number): Promise<MistakeItem["variants"]>;
  /** 生成推送理由 */
  getPushReason(item: MistakeItem, segment: UserSegment): string;
}

export interface ClassifyInput {
  stem: string;
  myAnswer: string;
  correctAnswer: string;
  subject: string;
}

export interface ClassifyResult {
  causes: ErrorCause[];
  summary: string;
  knowledgePointHints: string[];
}

/* ---------------- 规则引擎实现 ---------------- */

const causeKeywords: Array<[ErrorCause, RegExp[]]> = [
  ["概念不清", [/定义|概念|属于|判定|定理/]],
  ["审题失误", [/漏|没看到|忽略|条件/]],
  ["计算粗心", [/算错|符号|加减|乘除|约分/]],
  ["方法缺失", [/方法|套路|不会|怎么做/]],
  ["逻辑漏洞", [/分类|讨论|情况|遗漏|考虑/]],
  ["知识遗忘", [/忘|记不住|不熟/]],
];

function diffCauses(input: ClassifyInput): ErrorCause[] {
  const blob = `${input.stem} ${input.correctAnswer}`;
  const found = new Set<ErrorCause>();

  // 简单数值/符号差异 → 计算粗心
  const myNums = input.myAnswer.match(/-?\d+(\.\d+)?/g) ?? [];
  const okNums = input.correctAnswer.match(/-?\d+(\.\d+)?/g) ?? [];
  if (myNums.length && okNums.length && myNums[0] !== okNums[0]) {
    found.add("计算粗心");
  }

  // 答案长度差异大 → 逻辑漏洞 / 方法缺失
  if (input.correctAnswer.length > input.myAnswer.length * 1.8) {
    found.add("逻辑漏洞");
  }

  // 关键词命中
  for (const [cause, regs] of causeKeywords) {
    if (regs.some((r) => r.test(blob))) {
      found.add(cause);
    }
  }

  if (found.size === 0) found.add("概念不清");
  return [...found].slice(0, 3);
}

class RuleBasedAIService implements AIService {
  async classifyCauses(input: ClassifyInput): Promise<ClassifyResult> {
    await delay(200);
    const causes = diffCauses(input);
    const summary =
      `识别出 ${causes.length} 个错因：${causes.join("、")}。建议从「${causes[0]}」入手，先建立正确认知再做 2 道变式巩固。`;
    return {
      causes,
      summary,
      knowledgePointHints: extractHints(input.stem),
    };
  }

  async rankForPush(items: MistakeItem[], segment: UserSegment) {
    await delay(120);
    const now = Date.now();
    const score = (m: MistakeItem) => {
      const masteryW = m.mastery === "薄弱" ? 3 : m.mastery === "一般" ? 2 : 1;
      // 已到期或过期的题目得高分，越过期越紧急
      const dueTime = m.nextReviewAt ? new Date(m.nextReviewAt).getTime() : 0;
      const due = m.nextReviewAt
        ? (dueTime <= now
          ? 1 + Math.min(1, (now - dueTime) / (7 * 24 * 3600 * 1000)) // 过期加分
          : Math.max(0, 1 - (dueTime - now) / (24 * 3600 * 1000)))   // 未到期衰减
        : 0.3;
      const recency =
        1 - Math.min(1, (now - new Date(m.createdAt).getTime()) / (14 * 24 * 3600 * 1000));
      const segmentBoost =
        segment === "松鼠症型" && m.reviewedCount === 0 ? 1.4 :
        segment === "刷题型" && m.causes.length >= 2 ? 1.3 :
        segment === "精英型" && m.mastery === "薄弱" ? 1.5 : 1;
      return (masteryW * 1.2 + due * 2 + recency * 0.8) * segmentBoost;
    };
    return [...items].sort((a, b) => score(b) - score(a));
  }

  async generateVariants(item: MistakeItem, n = 2) {
    await delay(180);
    const out: NonNullable<MistakeItem["variants"]> = [];
    for (let i = 0; i < n; i++) {
      out.push({
        id: `${item.id}_v${i + 1}`,
        stem: `【${item.subject}·变式 ${i + 1}】基于「${item.knowledgePoints[0]?.name ?? "本题考点"}」改编：${
          mutateStem(item.stem, i)
        }`,
        answer: "（请独立完成后查看解析）",
        difficulty: ((i + 2) as 2 | 3),
      });
    }
    return out;
  }

  getPushReason(item: MistakeItem, segment: UserSegment): string {
    const reasons: string[] = [];

    // 遗忘曲线
    if (item.nextReviewAt) {
      const diff = new Date(item.nextReviewAt).getTime() - Date.now();
      if (diff <= 24 * 3600 * 1000) reasons.push("遗忘曲线到期");
    }

    // 掌握度
    if (item.mastery === "薄弱") reasons.push("掌握度薄弱");

    // 未复习
    if (item.reviewedCount === 0) reasons.push("录入后从未复习");

    // 分群策略
    if (segment === "松鼠症型" && item.reviewedCount === 0) {
      reasons.push("松鼠症型：优先激活沉睡错题");
    } else if (segment === "刷题型" && item.causes.length >= 2) {
      reasons.push("刷题型：多重错因需深度归纳");
    } else if (segment === "精英型" && item.mastery === "薄弱") {
      reasons.push("精英型：精准补齐弱项");
    }

    return reasons.length > 0 ? reasons.join(" · ") : "综合排序推荐";
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function extractHints(stem: string): string[] {
  const hints: string[] = [];
  if (/函数|f\(x\)/.test(stem)) hints.push("函数");
  if (/导数|f'/.test(stem)) hints.push("导数");
  if (/概率|P\(/.test(stem)) hints.push("概率");
  if (/绝对值|\|/.test(stem)) hints.push("绝对值");
  if (/方程|解/.test(stem)) hints.push("方程");
  if (/不等式|>|<|≥|≤/.test(stem)) hints.push("不等式");
  if (/向量|a⃗|b⃗/.test(stem)) hints.push("向量");
  if (/数列|aₙ|通项/.test(stem)) hints.push("数列");
  if (/三角|sin|cos|tan/.test(stem)) hints.push("三角函数");
  if (/集合|∩|∪|⊂/.test(stem)) hints.push("集合");
  if (/对数|log|ln/.test(stem)) hints.push("对数");
  if (/极限|lim/.test(stem)) hints.push("极限");
  if (/力|加速度|速度|牛顿/.test(stem)) hints.push("力学");
  if (/电|电阻|电场|电路/.test(stem)) hints.push("电学");
  if (/折射|光|反射/.test(stem)) hints.push("光学");
  if (/反应|化合|氧化/.test(stem)) hints.push("化学反应");
  if (/时态|完成时|过去|现在/.test(stem)) hints.push("时态");
  if (/倒装|从句|定语/.test(stem)) hints.push("语法");
  if (/诗|词|文言/.test(stem)) hints.push("古诗文");
  if (/语病|病句/.test(stem)) hints.push("病句");
  return hints;
}

function mutateStem(stem: string, seed: number): string {
  // demo 用：将题干中的第一个数字 +1 / +2
  return stem.replace(/(-?\d+)/, (m) => String(Number(m) + seed + 1));
}

/* ---------------- LLM 适配器（占位） ---------------- */

class LLMAIService implements AIService {
  constructor(_opts: { apiKey?: string; model?: string }) {}
  async classifyCauses(input: ClassifyInput): Promise<ClassifyResult> {
    // TODO: 调用真实大模型；当前回退到规则引擎
    return ruleBased.classifyCauses(input);
  }
  rankForPush = (items: MistakeItem[], segment: UserSegment) =>
    ruleBased.rankForPush(items, segment);
  generateVariants = (item: MistakeItem, n?: number) =>
    ruleBased.generateVariants(item, n);
  getPushReason = (item: MistakeItem, segment: UserSegment) =>
    ruleBased.getPushReason(item, segment);
}

const ruleBased = new RuleBasedAIService();

/** 工厂：按环境变量选择实现 */
export function createAIService(): AIService {
  const useLLM = import.meta.env.VITE_USE_LLM === "true";
  if (useLLM) {
    return new LLMAIService({
      apiKey: import.meta.env.VITE_LLM_API_KEY,
      model: import.meta.env.VITE_LLM_MODEL,
    });
  }
  return ruleBased;
}

export const ai = createAIService();

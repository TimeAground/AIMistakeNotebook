export type Subject = "数学" | "物理" | "化学" | "英语" | "语文";

/** 错因分类（多维归纳的核心维度之一） */
export type ErrorCause =
  | "概念不清"
  | "审题失误"
  | "计算粗心"
  | "方法缺失"
  | "逻辑漏洞"
  | "知识遗忘";

export type Mastery = "薄弱" | "一般" | "熟练";

export interface KnowledgePoint {
  id: string;
  name: string;
  subject: Subject;
}

export interface VariantQuestion {
  id: string;
  stem: string;
  answer: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
}

export interface MistakeItem {
  id: string;
  subject: Subject;
  stem: string;                // 题干
  myAnswer: string;            // 学生作答
  correctAnswer: string;       // 正确答案
  knowledgePoints: KnowledgePoint[];
  causes: ErrorCause[];        // AI 归纳的错因
  mastery: Mastery;            // 当前掌握度
  source: "拍照" | "手动" | "导入";
  ocrConfidence?: number;      // 0~1，<0.75 视为有偏差
  createdAt: string;           // ISO
  reviewedCount: number;       // 已复习次数
  lastReviewedAt?: string;
  nextReviewAt?: string;       // 遗忘曲线推荐复习时间
  aiSummary?: string;          // AI 错因/思路归纳
  variants?: VariantQuestion[];// 变式题
}

/** 用户分群，用于差异化推送 */
export type UserSegment = "松鼠症型" | "刷题型" | "精英型";

export interface UserProfile {
  id: string;
  name: string;
  segment: UserSegment;
  goldenHour: [string, string]; // 黄金推送时段
}

export interface PushItem {
  id: string;
  mistakeId: string;
  reason: string;       // 推送理由
  scheduledAt: string;  // 推送时间
  type: "每日复盘" | "错因专题" | "弱项专攻" | "对比复盘";
}

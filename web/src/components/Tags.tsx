import type { ErrorCause, Mastery } from "@/types";

const causeColor: Record<ErrorCause, string> = {
  概念不清: "bg-red-50 text-red-600",
  审题失误: "bg-orange-50 text-orange-600",
  计算粗心: "bg-yellow-50 text-yellow-700",
  方法缺失: "bg-purple-50 text-purple-600",
  逻辑漏洞: "bg-pink-50 text-pink-600",
  知识遗忘: "bg-blue-50 text-blue-600",
};

export function CauseTag({ cause }: { cause: ErrorCause }) {
  return <span className={`tag ${causeColor[cause]}`}>{cause}</span>;
}

const masteryColor: Record<Mastery, string> = {
  薄弱: "bg-red-100 text-red-700",
  一般: "bg-yellow-100 text-yellow-700",
  熟练: "bg-green-100 text-green-700",
};
export function MasteryTag({ value }: { value: Mastery }) {
  return <span className={`tag ${masteryColor[value]}`}>{value}</span>;
}

export function SubjectTag({ subject }: { subject: string }) {
  return <span className="tag bg-gray-100 text-gray-700">{subject}</span>;
}

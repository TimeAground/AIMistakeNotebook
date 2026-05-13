import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "@/store";
import type { ErrorCause, Mastery, Subject } from "@/types";
import { CauseTag, MasteryTag, SubjectTag } from "@/components/Tags";

const subjects: (Subject | "全部")[] = ["全部", "数学", "物理", "化学", "英语", "语文"];
const causes: (ErrorCause | "全部")[] = [
  "全部",
  "概念不清",
  "审题失误",
  "计算粗心",
  "方法缺失",
  "逻辑漏洞",
  "知识遗忘",
];
const masteries: (Mastery | "全部")[] = ["全部", "薄弱", "一般", "熟练"];

export default function MistakesPage() {
  const mistakes = useStore((s) => s.mistakes);
  const [subject, setSubject] = useState<(typeof subjects)[number]>("全部");
  const [cause, setCause] = useState<(typeof causes)[number]>("全部");
  const [mastery, setMastery] = useState<(typeof masteries)[number]>("全部");
  const [keyword, setKeyword] = useState("");

  const filtered = useMemo(() => {
    return mistakes.filter((m) => {
      if (subject !== "全部" && m.subject !== subject) return false;
      if (cause !== "全部" && !m.causes.includes(cause as ErrorCause)) return false;
      if (mastery !== "全部" && m.mastery !== mastery) return false;
      if (keyword && !m.stem.includes(keyword)) return false;
      return true;
    });
  }, [mistakes, subject, cause, mastery, keyword]);

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold">错题列表</h2>
          <span className="text-xs text-gray-400">多维筛选 · 共 {filtered.length} 题</span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索题干..."
            className="ml-auto px-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500"
          />
        </div>

        <FilterRow label="科目" value={subject} options={subjects} onChange={setSubject} />
        <FilterRow label="错因" value={cause} options={causes} onChange={setCause} />
        <FilterRow label="掌握度" value={mastery} options={masteries} onChange={setMastery} />
      </div>

      <ul className="space-y-3">
        {filtered.map((m) => (
          <li key={m.id}>
            <Link
              to={`/mistakes/${m.id}`}
              className="card p-4 block hover:border-brand-200 hover:shadow"
            >
              <div className="flex items-center gap-2 text-xs mb-2">
                <SubjectTag subject={m.subject} />
                <MasteryTag value={m.mastery} />
                {m.causes.map((c) => (
                  <CauseTag key={c} cause={c} />
                ))}
                <span className="ml-auto text-gray-400">
                  {new Date(m.createdAt).toLocaleString("zh-CN", {
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-sm text-gray-800 line-clamp-2">{m.stem}</p>
              <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                <span>知识点：{m.knowledgePoints.map((k) => k.name).join(" / ")}</span>
                {m.ocrConfidence !== undefined && m.ocrConfidence < 0.75 && (
                  <span className="text-orange-500">⚠ OCR 置信度低，请校对</span>
                )}
                <span className="ml-auto">已复习 {m.reviewedCount} 次</span>
              </div>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="text-center text-sm text-gray-400 py-12">
            没有匹配的错题
          </li>
        )}
      </ul>
    </div>
  );
}

function FilterRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-gray-500 w-12">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`px-2.5 py-1 rounded-md border ${
              o === value
                ? "bg-brand-500 text-white border-brand-500"
                : "bg-white text-gray-600 border-gray-200 hover:border-brand-300"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "@/store";
import { ai } from "@/services/ai";
import type { ErrorCause, MistakeItem } from "@/types";
import { CauseTag, MasteryTag, SubjectTag } from "@/components/Tags";

export default function HomePage() {
  const { user, mistakes } = useStore();
  const [pushList, setPushList] = useState<MistakeItem[]>([]);

  useEffect(() => {
    ai.rankForPush(mistakes, user.segment).then((ranked) =>
      setPushList(ranked.slice(0, 3))
    );
  }, [mistakes, user.segment]);

  const stats = useMemo(() => computeStats(mistakes), [mistakes]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 6) return "夜深了";
    if (h < 12) return "上午好";
    if (h < 14) return "中午好";
    if (h < 18) return "下午好";
    return "晚上好";
  })();

  return (
    <div className="space-y-6">
      {/* 顶部欢迎 */}
      <section className="card p-5">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">
              {greeting}，{user.name} 👋
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              你最近 7 天新增 {stats.recent7d} 条错题，黄金复习时段{" "}
              <b className="text-brand-600">
                {user.goldenHour[0]}–{user.goldenHour[1]}
              </b>
              。今天 5 分钟，搞定 3 道关键题。
            </p>
          </div>
          <Link to="/review" className="btn-primary">
            开始今日复盘 →
          </Link>
        </div>
      </section>

      {/* 指标卡 */}
      <section className="grid grid-cols-4 gap-4">
        <Stat label="错题总数" value={stats.total} />
        <Stat label="薄弱知识点" value={stats.weakKp} suffix="个" />
        <Stat
          label="错因覆盖率"
          value={`${stats.causeCoverage}%`}
          tone={stats.causeCoverage >= 90 ? "good" : "warn"}
          tooltip="目标 ≥ 90%"
        />
        <Stat
          label="近 7 天复练率"
          value={`${stats.reviewRate}%`}
          tone={stats.reviewRate >= 15 ? "good" : "warn"}
          tooltip="目标 ≥ 15%"
        />
      </section>

      {/* 智能推送 */}
      <section className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">
            🎯 今日精选（AI 智能推送 · {user.segment}策略）
          </h2>
          <span className="text-xs text-gray-400">
            综合掌握度 / 遗忘曲线 / 用户分群
          </span>
        </div>
        <ul className="space-y-3">
          {pushList.map((m, idx) => (
            <li key={m.id}>
              <Link
                to={`/mistakes/${m.id}`}
                className="block p-4 rounded-xl bg-gray-50 hover:bg-brand-50/60 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <span className="w-5 h-5 rounded-full bg-brand-500 text-white grid place-items-center font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  <SubjectTag subject={m.subject} />
                  <MasteryTag value={m.mastery} />
                  {m.causes.map((c) => (
                    <CauseTag key={c} cause={c} />
                  ))}
                </div>
                <p className="text-sm text-gray-800 line-clamp-2">{m.stem}</p>
                <p className="text-xs text-gray-400 mt-1">
                  📌 推送理由：{ai.getPushReason(m, user.segment)}
                </p>
                {m.aiSummary && (
                  <p className="text-xs text-brand-700 mt-1">💡 {m.aiSummary}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 错因分布 */}
      <section className="card p-5">
        <h2 className="font-semibold mb-3">📊 近期错因分布</h2>
        <div className="space-y-2">
          {Object.entries(stats.causeDist)
            .sort((a, b) => b[1] - a[1])
            .map(([cause, count]) => {
              const pct = Math.round((count / stats.total) * 100);
              return (
                <div key={cause} className="flex items-center gap-3">
                  <CauseTag cause={cause as ErrorCause} />
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-16 text-right">
                    {count} 题 · {pct}%
                  </span>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  tone = "default",
  tooltip,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  tone?: "default" | "good" | "warn";
  tooltip?: string;
}) {
  const toneCls =
    tone === "good"
      ? "text-green-600"
      : tone === "warn"
      ? "text-orange-500"
      : "text-gray-900";
  return (
    <div className="card p-4" title={tooltip}>
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${toneCls}`}>
        {value}
        {suffix && <span className="text-sm font-normal ml-0.5">{suffix}</span>}
      </div>
    </div>
  );
}

function computeStats(items: MistakeItem[]) {
  const total = items.length;
  const weakKp = new Set(
    items
      .filter((m) => m.mastery === "薄弱")
      .flatMap((m) => m.knowledgePoints.map((k) => k.id))
  ).size;

  const withCauses = items.filter((m) => m.causes.length > 0).length;
  const causeCoverage = total ? Math.round((withCauses / total) * 100) : 0;

  const now = Date.now();
  const recent7d = items.filter(
    (m) => now - new Date(m.createdAt).getTime() <= 7 * 86400000
  ).length;

  const reviewedRecently = items.filter(
    (m) =>
      m.lastReviewedAt &&
      now - new Date(m.lastReviewedAt).getTime() <= 7 * 86400000
  ).length;
  const reviewRate = total ? Math.round((reviewedRecently / total) * 100) : 0;

  const causeDist: Record<string, number> = {};
  items.forEach((m) =>
    m.causes.forEach((c) => (causeDist[c] = (causeDist[c] ?? 0) + 1))
  );

  return { total, weakKp, causeCoverage, recent7d, reviewRate, causeDist };
}

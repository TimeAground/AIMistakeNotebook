import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import { useStore } from "@/store";
import type { ErrorCause, MistakeItem } from "@/types";

type Range = "7d" | "30d" | "all";

export default function ReportPage() {
  const mistakes = useStore((s) => s.mistakes);
  const [range, setRange] = useState<Range>("7d");

  const filtered = useMemo(() => {
    const now = Date.now();
    const ms =
      range === "7d"
        ? 7 * 86400000
        : range === "30d"
        ? 30 * 86400000
        : Infinity;
    return mistakes.filter(
      (m) => now - new Date(m.createdAt).getTime() <= ms
    );
  }, [mistakes, range]);

  const stats = useMemo(() => computeReport(filtered, mistakes), [filtered, mistakes]);

  return (
    <div className="space-y-6">
      {/* 标题 + 时间范围 */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">📊 学习报告</h2>
        <div className="flex gap-1.5">
          {(["7d", "30d", "all"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-md text-xs border ${
                r === range
                  ? "bg-brand-500 text-white border-brand-500"
                  : "bg-white text-gray-600 border-gray-200 hover:border-brand-300"
              }`}
            >
              {r === "7d" ? "近 7 天" : r === "30d" ? "近 30 天" : "全部"}
            </button>
          ))}
        </div>
      </div>

      {/* 概览指标卡 */}
      <section className="grid grid-cols-5 gap-3">
        <StatCard label="错题总数" value={stats.total} />
        <StatCard label="已复习" value={stats.reviewed} />
        <StatCard
          label="复练率"
          value={`${stats.reviewRate}%`}
          tone={stats.reviewRate >= 15 ? "good" : "warn"}
        />
        <StatCard label="薄弱知识点" value={stats.weakKpCount} suffix="个" />
        <StatCard
          label="错因覆盖率"
          value={`${stats.causeCoverage}%`}
          tone={stats.causeCoverage >= 90 ? "good" : "warn"}
        />
      </section>

      <div className="grid grid-cols-2 gap-4">
        {/* 错因分布饼图 */}
        <section className="card p-5">
          <h3 className="font-semibold mb-3">错因分布</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={stats.causeData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label={({ name, percent }) =>
                  `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                labelLine={false}
              >
                {stats.causeData.map((_: unknown, i: number) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </section>

        {/* 科目分布柱状图 */}
        <section className="card p-5">
          <h3 className="font-semibold mb-3">科目错题量</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.subjectData}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2f6bff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      {/* 掌握度趋势（按录入日期聚合） */}
      <section className="card p-5">
        <h3 className="font-semibold mb-3">每日新增 & 复习趋势</h3>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={stats.dailyTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="新增"
              stroke="#2f6bff"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="复习"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </section>

      {/* 薄弱知识点 TOP 5 */}
      <section className="card p-5">
        <h3 className="font-semibold mb-3">🔴 薄弱知识点 TOP 5</h3>
        <div className="space-y-2">
          {stats.weakKps.slice(0, 5).map(({ name, count, pct }) => (
            <div key={name} className="flex items-center gap-3">
              <span className="text-sm w-32 truncate">{name}</span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-400 rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs text-gray-500 w-14 text-right">
                {count} 题
              </span>
            </div>
          ))}
          {stats.weakKps.length === 0 && (
            <p className="text-sm text-gray-400">暂无薄弱知识点，继续保持！</p>
          )}
        </div>
      </section>

      {/* 建议 */}
      <section className="card p-5">
        <h3 className="font-semibold mb-2">💡 AI 学习建议</h3>
        <ul className="space-y-1.5 text-sm text-gray-700">
          {stats.suggestions.map((s, i) => (
            <li key={i}>• {s}</li>
          ))}
        </ul>
      </section>

      {/* 知识图谱入口 */}
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">🕸️ 知识图谱</h3>
            <p className="text-sm text-gray-500 mt-1">
              可视化展示知识点之间的关联关系，直观定位薄弱区域和错因传播链
            </p>
          </div>
          <Link
            to="/graph"
            className="px-4 py-2 bg-brand-500 text-white text-sm rounded-lg hover:bg-brand-600 transition"
          >
            查看图谱 →
          </Link>
        </div>
      </section>
    </div>
  );
}

/* ---------- helpers ---------- */

const PIE_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#a855f7",
  "#ec4899",
  "#3b82f6",
];

function StatCard({
  label,
  value,
  suffix,
  tone = "default",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  tone?: "default" | "good" | "warn";
}) {
  const cls =
    tone === "good"
      ? "text-green-600"
      : tone === "warn"
      ? "text-orange-500"
      : "text-gray-900";
  return (
    <div className="card p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-xl font-bold mt-0.5 ${cls}`}>
        {value}
        {suffix && <span className="text-sm font-normal ml-0.5">{suffix}</span>}
      </div>
    </div>
  );
}

interface ReportStats {
  total: number;
  reviewed: number;
  reviewRate: number;
  weakKpCount: number;
  causeCoverage: number;
  causeData: { name: string; value: number }[];
  subjectData: { name: string; count: number }[];
  dailyTrend: { date: string; 新增: number; 复习: number }[];
  weakKps: { name: string; count: number; pct: number }[];
  suggestions: string[];
}

function computeReport(
  filtered: MistakeItem[],
  all: MistakeItem[]
): ReportStats {
  const total = filtered.length;
  const reviewed = filtered.filter((m) => m.reviewedCount > 0).length;
  const reviewRate = total ? Math.round((reviewed / total) * 100) : 0;

  const withCauses = filtered.filter((m) => m.causes.length > 0).length;
  const causeCoverage = total ? Math.round((withCauses / total) * 100) : 0;

  // 错因分布
  const causeMap: Record<string, number> = {};
  filtered.forEach((m) =>
    m.causes.forEach((c) => (causeMap[c] = (causeMap[c] ?? 0) + 1))
  );
  const causeData = Object.entries(causeMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  // 科目分布
  const subjectMap: Record<string, number> = {};
  filtered.forEach((m) => (subjectMap[m.subject] = (subjectMap[m.subject] ?? 0) + 1));
  const subjectData = Object.entries(subjectMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  // 薄弱知识点
  const kpMap: Record<string, number> = {};
  filtered
    .filter((m) => m.mastery === "薄弱")
    .forEach((m) =>
      m.knowledgePoints.forEach((kp) => (kpMap[kp.name] = (kpMap[kp.name] ?? 0) + 1))
    );
  const weakKpCount = Object.keys(kpMap).length;
  const maxKp = Math.max(1, ...Object.values(kpMap));
  const weakKps = Object.entries(kpMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count, pct: Math.round((count / maxKp) * 100) }));

  // 每日趋势
  const dayMap: Record<string, { added: number; reviewed: number }> = {};
  const ensureDay = (d: string) => {
    if (!dayMap[d]) dayMap[d] = { added: 0, reviewed: 0 };
  };
  filtered.forEach((m) => {
    const d = m.createdAt.slice(0, 10);
    ensureDay(d);
    dayMap[d].added++;
  });
  all.forEach((m) => {
    if (m.lastReviewedAt) {
      const d = m.lastReviewedAt.slice(0, 10);
      ensureDay(d);
      dayMap[d].reviewed++;
    }
  });
  const dailyTrend = Object.entries(dayMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({
      date: date.slice(5), // MM-DD
      新增: v.added,
      复习: v.reviewed,
    }));

  // 建议
  const suggestions: string[] = [];
  const topCause = causeData[0];
  if (topCause) {
    suggestions.push(
      `你的第一大错因是「${topCause.name}」（${topCause.value} 次），建议集中攻克这类问题。`
    );
  }
  if (reviewRate < 15) {
    suggestions.push(
      `当前复练率 ${reviewRate}%，距离目标 15% 还有差距。试试每天花 5 分钟完成"今日复盘"。`
    );
  } else {
    suggestions.push(`复练率已达 ${reviewRate}%，保持住！`);
  }
  if (weakKps.length > 0) {
    suggestions.push(
      `薄弱知识点「${weakKps[0].name}」出现 ${weakKps[0].count} 次，建议优先复习相关变式题。`
    );
  }
  const ocrLow = filtered.filter(
    (m) => m.ocrConfidence !== undefined && m.ocrConfidence < 0.75
  ).length;
  if (ocrLow > 0) {
    suggestions.push(
      `有 ${ocrLow} 道题 OCR 置信度偏低，建议去详情页校对，避免归纳偏差。`
    );
  }

  return {
    total,
    reviewed,
    reviewRate,
    weakKpCount,
    causeCoverage,
    causeData,
    subjectData,
    dailyTrend,
    weakKps,
    suggestions,
  };
}

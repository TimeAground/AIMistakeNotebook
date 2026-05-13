import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { ai } from "@/services/ai";
import { CauseTag, MasteryTag, SubjectTag } from "@/components/Tags";
import type { MistakeItem } from "@/types";

export default function MistakeDetailPage() {
  const { id } = useParams();
  const item = useStore((s) => s.mistakes.find((m) => m.id === id));
  const upsert = useStore((s) => s.upsert);
  const [variants, setVariants] = useState<MistakeItem["variants"]>([]);
  const [reAnalyzing, setReAnalyzing] = useState(false);

  useEffect(() => {
    if (!item) return;
    if (item.variants?.length) {
      setVariants(item.variants);
    } else {
      ai.generateVariants(item, 2).then((vs) => {
        setVariants(vs);
        // 持久化变式题，避免每次重新生成
        if (vs?.length) upsert({ ...item, variants: vs });
      });
    }
  }, [item?.id]); // eslint-disable-line

  if (!item) {
    return (
      <div className="text-center text-gray-500 py-16">
        错题不存在 · <Link to="/mistakes" className="text-brand-600">返回列表</Link>
      </div>
    );
  }

  const handleReclassify = async () => {
    setReAnalyzing(true);
    const res = await ai.classifyCauses({
      stem: item.stem,
      myAnswer: item.myAnswer,
      correctAnswer: item.correctAnswer,
      subject: item.subject,
    });
    upsert({ ...item, causes: res.causes, aiSummary: res.summary });
    setReAnalyzing(false);
  };

  return (
    <div className="space-y-4">
      <div className="text-sm">
        <Link to="/mistakes" className="text-brand-600">← 返回错题列表</Link>
      </div>

      <section className="card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <SubjectTag subject={item.subject} />
          <MasteryTag value={item.mastery} />
          {item.causes.map((c) => (
            <CauseTag key={c} cause={c} />
          ))}
          <span className="ml-auto text-xs text-gray-400">
            录入：{new Date(item.createdAt).toLocaleString("zh-CN")} · {item.source}
            {item.ocrConfidence !== undefined &&
              ` · OCR ${Math.round(item.ocrConfidence * 100)}%`}
          </span>
        </div>

        <div>
          <div className="text-xs text-gray-500 mb-1">题干</div>
          <p className="text-sm">{item.stem}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-red-50 p-3">
            <div className="text-xs text-red-600 mb-1">我的作答</div>
            <p className="text-sm">{item.myAnswer}</p>
          </div>
          <div className="rounded-lg bg-green-50 p-3">
            <div className="text-xs text-green-600 mb-1">正确答案</div>
            <p className="text-sm">{item.correctAnswer}</p>
          </div>
        </div>

        <div className="text-xs text-gray-500">
          知识点：{item.knowledgePoints.map((k) => k.name).join(" / ")}
        </div>
      </section>

      {/* AI 归纳卡片 */}
      <section className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">🧠 AI 多维归纳</h3>
          <button
            onClick={handleReclassify}
            className="btn-ghost text-xs"
            disabled={reAnalyzing}
          >
            {reAnalyzing ? "重新分析中..." : "重新归纳"}
          </button>
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">
          {item.aiSummary ?? "暂无总结，点击「重新归纳」生成。"}
        </p>
        <div className="mt-3 text-xs text-gray-500">
          下次推荐复习时间：
          <b className="text-brand-600 ml-1">
            {item.nextReviewAt
              ? new Date(item.nextReviewAt).toLocaleString("zh-CN")
              : "—"}
          </b>
          （基于遗忘曲线）
        </div>
      </section>

      {/* 变式题 */}
      <section className="card p-5">
        <h3 className="font-semibold mb-3">🎯 变式题（AI 生成）</h3>
        <ul className="space-y-3">
          {(variants ?? []).map((v) => (
            <li key={v.id} className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-500 mb-1">
                难度：{"★".repeat(v.difficulty)}
              </div>
              <p className="text-sm">{v.stem}</p>
              <details className="mt-2 text-xs text-gray-500">
                <summary className="cursor-pointer">查看参考答案</summary>
                <p className="mt-1">{v.answer}</p>
              </details>
            </li>
          ))}
        </ul>
        <Link
          to="/review"
          className="btn-primary mt-4 inline-flex"
        >
          进入复习模式 →
        </Link>
      </section>
    </div>
  );
}

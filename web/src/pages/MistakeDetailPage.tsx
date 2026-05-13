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
  const [editing, setEditing] = useState(false);
  const [editStem, setEditStem] = useState("");
  const [editMyAnswer, setEditMyAnswer] = useState("");
  const [editCorrectAnswer, setEditCorrectAnswer] = useState("");

  useEffect(() => {
    if (!item) return;
    if (item.variants?.length) {
      setVariants(item.variants);
    } else {
      ai.generateVariants(item, 2).then((vs) => {
        setVariants(vs);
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

  const isOcrLow =
    item.ocrConfidence !== undefined && item.ocrConfidence < 0.75;

  const startEdit = () => {
    setEditStem(item.stem);
    setEditMyAnswer(item.myAnswer);
    setEditCorrectAnswer(item.correctAnswer);
    setEditing(true);
  };

  const saveEdit = async () => {
    const updated = {
      ...item,
      stem: editStem.trim() || item.stem,
      myAnswer: editMyAnswer.trim() || item.myAnswer,
      correctAnswer: editCorrectAnswer.trim() || item.correctAnswer,
      ocrConfidence: 1, // 人工校对后置信度设为 100%
    };
    // 校对后自动重新归纳
    const res = await ai.classifyCauses({
      stem: updated.stem,
      myAnswer: updated.myAnswer,
      correctAnswer: updated.correctAnswer,
      subject: updated.subject,
    });
    upsert({
      ...updated,
      causes: res.causes,
      aiSummary: res.summary,
    });
    setEditing(false);
  };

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

        {/* OCR 低置信度告警 */}
        {isOcrLow && !editing && (
          <div className="flex items-center gap-2 rounded-lg bg-orange-50 border border-orange-200 p-3">
            <span className="text-orange-500 text-sm">
              ⚠ OCR 置信度较低（{Math.round(item.ocrConfidence! * 100)}%），识别结果可能有误
            </span>
            <button onClick={startEdit} className="ml-auto btn text-xs bg-orange-100 text-orange-700 hover:bg-orange-200">
              一键校对
            </button>
          </div>
        )}

        {editing ? (
          /* 内联编辑模式 */
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">题干（可修改）</label>
              <textarea
                value={editStem}
                onChange={(e) => setEditStem(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 text-sm rounded-lg border border-brand-200 focus:outline-none focus:ring-2 focus:ring-brand-100 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-red-500 mb-1 block">我的作答</label>
                <textarea
                  value={editMyAnswer}
                  onChange={(e) => setEditMyAnswer(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-red-200 focus:outline-none focus:ring-2 focus:ring-red-100 resize-none"
                />
              </div>
              <div>
                <label className="text-xs text-green-500 mb-1 block">正确答案</label>
                <textarea
                  value={editCorrectAnswer}
                  onChange={(e) => setEditCorrectAnswer(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-100 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEditing(false)} className="btn-ghost text-xs">
                取消
              </button>
              <button onClick={saveEdit} className="btn-primary text-xs">
                保存并重新归纳
              </button>
            </div>
          </div>
        ) : (
          /* 只读展示 */
          <>
            <div className="flex items-center justify-between">
              <div className="text-xs text-gray-500">题干</div>
              {!isOcrLow && (
                <button onClick={startEdit} className="text-xs text-brand-600 hover:underline">
                  编辑
                </button>
              )}
            </div>
            <p className="text-sm">{item.stem}</p>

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
          </>
        )}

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

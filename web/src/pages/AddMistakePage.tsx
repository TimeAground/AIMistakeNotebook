import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store";
import { ai } from "@/services/ai";
import type { ErrorCause, MistakeItem, Subject } from "@/types";

const subjects: Subject[] = ["数学", "物理", "化学", "英语", "语文"];
const sources: MistakeItem["source"][] = ["拍照", "手动", "导入"];

export default function AddMistakePage() {
  const navigate = useNavigate();
  const upsert = useStore((s) => s.upsert);

  const [subject, setSubject] = useState<Subject>("数学");
  const [source, setSource] = useState<MistakeItem["source"]>("手动");
  const [stem, setStem] = useState("");
  const [myAnswer, setMyAnswer] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    causes: ErrorCause[];
    summary: string;
    knowledgePointHints: string[];
  } | null>(null);

  const canSubmit = stem.trim() && myAnswer.trim() && correctAnswer.trim();
  const autoTriggered = useRef(false);

  // 三个字段都填写后自动触发 AI 归纳
  useEffect(() => {
    if (canSubmit && !result && !loading && !autoTriggered.current) {
      autoTriggered.current = true;
      handleClassify();
    }
    if (!canSubmit) {
      autoTriggered.current = false;
    }
  }, [canSubmit]); // eslint-disable-line

  const handleClassify = async () => {
    if (!canSubmit) return;
    setLoading(true);
    const res = await ai.classifyCauses({
      stem,
      myAnswer,
      correctAnswer,
      subject,
    });
    setResult(res);
    setLoading(false);
  };

  const handleSave = () => {
    if (!result) return;
    const now = new Date();
    const nextReview = new Date(now);
    nextReview.setDate(nextReview.getDate() + 1);

    const item: MistakeItem = {
      id: `m_${Date.now()}`,
      subject,
      stem: stem.trim(),
      myAnswer: myAnswer.trim(),
      correctAnswer: correctAnswer.trim(),
      knowledgePoints: result.knowledgePointHints.map((name, i) => ({
        id: `kp_new_${Date.now()}_${i}`,
        name,
        subject,
      })),
      causes: result.causes,
      mastery: "薄弱",
      source,
      ocrConfidence: source === "拍照" ? 0.6 + Math.random() * 0.35 : undefined,
      createdAt: now.toISOString(),
      reviewedCount: 0,
      nextReviewAt: nextReview.toISOString(),
      aiSummary: result.summary,
    };
    upsert(item);
    navigate(`/mistakes/${item.id}`);
  };

  return (
    <div className="space-y-4">
      <h2 className="font-semibold text-lg">录入错题</h2>

      <section className="card p-5 space-y-4">
        {/* 科目 & 来源 */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">科目</label>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <button
                  key={s}
                  onClick={() => setSubject(s)}
                  className={`px-2.5 py-1 rounded-md border text-xs ${
                    s === subject
                      ? "bg-brand-500 text-white border-brand-500"
                      : "bg-white text-gray-600 border-gray-200 hover:border-brand-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">来源</label>
            <div className="flex flex-wrap gap-1.5">
              {sources.map((s) => (
                <button
                  key={s}
                  onClick={() => setSource(s)}
                  className={`px-2.5 py-1 rounded-md border text-xs ${
                    s === source
                      ? "bg-brand-500 text-white border-brand-500"
                      : "bg-white text-gray-600 border-gray-200 hover:border-brand-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 题干 */}
        <div>
          <label className="text-xs text-gray-500 mb-1 block">题干</label>
          <textarea
            value={stem}
            onChange={(e) => setStem(e.target.value)}
            rows={3}
            placeholder="粘贴或输入题目内容..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 resize-none"
          />
        </div>

        {/* 我的作答 */}
        <div>
          <label className="text-xs text-gray-500 mb-1 block">我的作答</label>
          <textarea
            value={myAnswer}
            onChange={(e) => setMyAnswer(e.target.value)}
            rows={2}
            placeholder="你当时写的答案..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 resize-none"
          />
        </div>

        {/* 正确答案 */}
        <div>
          <label className="text-xs text-gray-500 mb-1 block">正确答案</label>
          <textarea
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            rows={2}
            placeholder="正确的解答..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 resize-none"
          />
        </div>

        <button
          onClick={handleClassify}
          disabled={!canSubmit || loading}
          className="btn-primary w-full"
        >
          {loading ? "AI 分析中..." : "🧠 AI 错因归纳"}
        </button>
      </section>

      {/* AI 归纳结果 */}
      {result && (
        <section className="card p-5 space-y-3">
          <h3 className="font-semibold">🧠 AI 归纳结果</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-500">错因：</span>
            {result.causes.map((c) => (
              <span
                key={c}
                className="tag bg-red-50 text-red-600"
              >
                {c}
              </span>
            ))}
          </div>
          {result.knowledgePointHints.length > 0 && (
            <div className="text-xs text-gray-500">
              识别知识点：{result.knowledgePointHints.join(" / ")}
            </div>
          )}
          <p className="text-sm text-gray-700 leading-relaxed">
            {result.summary}
          </p>
          <button onClick={handleSave} className="btn-primary w-full">
            ✓ 保存到错题本
          </button>
        </section>
      )}
    </div>
  );
}

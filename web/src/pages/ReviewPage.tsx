import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "@/store";
import { ai } from "@/services/ai";
import type { MistakeItem } from "@/types";
import { CauseTag, MasteryTag, SubjectTag } from "@/components/Tags";

interface ReviewResult {
  mistakeId: string;
  correct: boolean;
}

export default function ReviewPage() {
  const { user, mistakes, markReviewed } = useStore();
  const [queue, setQueue] = useState<MistakeItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const [initialized, setInitialized] = useState(false);

  // 仅在首次加载或重置时排序，复习过程中不重排
  useEffect(() => {
    if (!initialized) {
      ai.rankForPush(mistakes, user.segment).then((ranked) => {
        setQueue(ranked.slice(0, 3));
        setInitialized(true);
      });
    }
  }, [initialized, mistakes, user.segment]);

  const finished = queue.length > 0 && idx >= queue.length;

  if (queue.length === 0) {
    return <p className="text-center text-gray-400 py-12">加载中...</p>;
  }

  if (finished) {
    const correctCnt = results.filter((r) => r.correct).length;
    return (
      <div className="card p-8 text-center space-y-4">
        <div className="text-5xl">🎉</div>
        <h2 className="text-xl font-bold">今日复盘完成！</h2>
        <p className="text-gray-600">
          共 {queue.length} 题 · 答对 {correctCnt} 题 · 正确率{" "}
          <b className="text-brand-600">
            {Math.round((correctCnt / queue.length) * 100)}%
          </b>
        </p>
        <p className="text-sm text-gray-500">
          根据本次表现，AI 已为你重新计算下次推送时间，明晚 {user.goldenHour[0]} 准时见～
        </p>
        <div className="flex justify-center gap-2">
          <Link to="/" className="btn-primary">
            返回首页
          </Link>
          <button
            onClick={() => {
              setIdx(0);
              setRevealed(false);
              setResults([]);
              setInitialized(false);
            }}
            className="btn-ghost"
          >
            再来一轮
          </button>
        </div>
      </div>
    );
  }

  const current = queue[idx];

  const handleAnswer = (correct: boolean) => {
    markReviewed(current.id, correct);
    setResults((rs) => [...rs, { mistakeId: current.id, correct }]);
    setRevealed(false);
    setIdx((i) => i + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">
          复习模式 · 第 {idx + 1} / {queue.length} 题
        </span>
        <div className="flex-1 mx-4 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-500 transition-all"
            style={{ width: `${((idx + 1) / queue.length) * 100}%` }}
          />
        </div>
        <Link to="/" className="text-gray-400 text-xs">
          退出
        </Link>
      </div>

      <section className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SubjectTag subject={current.subject} />
          <MasteryTag value={current.mastery} />
          {current.causes.map((c) => (
            <CauseTag key={c} cause={c} />
          ))}
        </div>

        <div>
          <div className="text-xs text-gray-500 mb-1">题目</div>
          <p className="text-base">{current.stem}</p>
        </div>

        {!revealed ? (
          <div className="text-center pt-4">
            <button
              onClick={() => setRevealed(true)}
              className="btn-ghost"
            >
              先思考一下，再点击查看答案
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-red-50 p-3">
                <div className="text-xs text-red-600 mb-1">上次的错答</div>
                <p className="text-sm">{current.myAnswer}</p>
              </div>
              <div className="rounded-lg bg-green-50 p-3">
                <div className="text-xs text-green-600 mb-1">正确答案</div>
                <p className="text-sm">{current.correctAnswer}</p>
              </div>
            </div>

            {current.aiSummary && (
              <div className="rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
                💡 {current.aiSummary}
              </div>
            )}

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => handleAnswer(false)}
                className="btn bg-red-100 text-red-700 hover:bg-red-200"
              >
                还是不会
              </button>
              <button
                onClick={() => handleAnswer(true)}
                className="btn-primary"
              >
                我会了 ✓
              </button>
            </div>
          </>
        )}
      </section>

      <p className="text-center text-xs text-gray-400">
        {user.segment}用户专属：本轮选题侧重「
        {user.segment === "松鼠症型"
          ? "未复习的薄弱题"
          : user.segment === "刷题型"
          ? "多重错因深度归纳"
          : "弱项专攻"}
        」
      </p>
    </div>
  );
}

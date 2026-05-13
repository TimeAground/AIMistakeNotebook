import { create } from "zustand";
import type { MistakeItem } from "@/types";
import { mockMistakes, currentUser } from "@/mock/mistakes";

interface State {
  user: typeof currentUser;
  mistakes: MistakeItem[];
  upsert: (m: MistakeItem) => void;
  markReviewed: (id: string, correct: boolean) => void;
}

export const useStore = create<State>((set) => ({
  user: currentUser,
  mistakes: mockMistakes,
  upsert: (m) =>
    set((s) => {
      const idx = s.mistakes.findIndex((x) => x.id === m.id);
      if (idx === -1) return { mistakes: [m, ...s.mistakes] };
      const next = s.mistakes.slice();
      next[idx] = m;
      return { mistakes: next };
    }),
  markReviewed: (id, correct) =>
    set((s) => ({
      mistakes: s.mistakes.map((m) => {
        if (m.id !== id) return m;
        // 遗忘曲线：答对 → 间隔指数翻倍(1,2,4,8...)；答错 → 1 天后再来
        const base = correct ? Math.pow(2, m.reviewedCount) : 1;
        const next = new Date();
        next.setDate(next.getDate() + base);
        return {
          ...m,
          reviewedCount: m.reviewedCount + 1,
          lastReviewedAt: new Date().toISOString(),
          nextReviewAt: next.toISOString(),
          mastery: correct
            ? m.mastery === "薄弱"
              ? "一般"
              : "熟练"
            : "薄弱",
        };
      }),
    })),
}));

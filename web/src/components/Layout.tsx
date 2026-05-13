import { NavLink, Outlet } from "react-router-dom";
import { useStore } from "@/store";

const navItems = [
  { to: "/", label: "今日复盘", end: true },
  { to: "/mistakes", label: "错题列表" },
  { to: "/add", label: "+ 录入" },
  { to: "/review", label: "复习模式" },
  { to: "/report", label: "学习报告" },
  { to: "/graph", label: "知识图谱" },
];

export default function Layout() {
  const user = useStore((s) => s.user);
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-500 text-white grid place-items-center font-bold">
              AI
            </div>
            <span className="font-semibold">AI 错题本</span>
            <span className="text-xs text-gray-400 ml-2">让错题从死档案变成活教练</span>
          </div>
          <nav className="flex items-center gap-1">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm ${
                    isActive
                      ? "bg-brand-50 text-brand-700 font-medium"
                      : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <span className="ml-3 text-xs text-gray-500">
              {user.name} · <span className="text-brand-600">{user.segment}</span>
            </span>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>
      <footer className="text-center text-xs text-gray-400 py-4">
        Demo · 数据均为本地 mock，不会上传
      </footer>
    </div>
  );
}

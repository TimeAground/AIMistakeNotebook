import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import ForceGraph2D from "react-force-graph-2d";
import { useStore } from "@/store";
import {
  buildGraph,
  getMasteryColor,
  getSubjectColor,
  type GraphNode,
} from "@/utils/buildGraph";

export default function GraphPage() {
  const mistakes = useStore((s) => s.mistakes);
  const graph = useMemo(() => buildGraph(mistakes), [mistakes]);

  const [selected, setSelected] = useState<GraphNode | null>(null);
  const [hovered, setHovered] = useState<GraphNode | null>(null);
  const [colorMode, setColorMode] = useState<"mastery" | "subject">("mastery");
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 900, height: 500 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () =>
      setDimensions({ width: el.clientWidth, height: Math.max(460, window.innerHeight - 260) });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const maxCount = useMemo(
    () => Math.max(1, ...graph.nodes.map((n) => n.mistakeCount)),
    [graph]
  );

  const nodeColor = useCallback(
    (node: GraphNode) =>
      colorMode === "mastery"
        ? getMasteryColor(node.mastery)
        : getSubjectColor(node.subject),
    [colorMode]
  );

  const nodeVal = useCallback(
    (node: GraphNode) => 2 + (node.mistakeCount / maxCount) * 10,
    [maxCount]
  );

  const nodeCanvasObject = useCallback(
    (node: GraphNode & { x?: number; y?: number }, ctx: CanvasRenderingContext2D) => {
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const r = 4 + (node.mistakeCount / maxCount) * 12;

      // 圆形节点
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = nodeColor(node);
      ctx.fill();

      // 选中/悬停高亮
      if (selected?.id === node.id || hovered?.id === node.id) {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // 标签
      const label = node.name;
      const fontSize = Math.max(9, 11 - graph.nodes.length * 0.05);
      ctx.font = `${fontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#374151";
      ctx.fillText(label, x, y + r + 2);
    },
    [maxCount, nodeColor, selected, hovered, graph.nodes.length]
  );

  const selectedMistakes = useMemo(() => {
    if (!selected) return [];
    return mistakes.filter((m) => selected.mistakeIds.includes(m.id));
  }, [selected, mistakes]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">🕸️ 知识图谱</h2>
        <div className="flex items-center gap-3">
          {/* 着色模式切换 */}
          <div className="flex gap-1 text-xs">
            <button
              onClick={() => setColorMode("mastery")}
              className={`px-2.5 py-1 rounded-md border ${
                colorMode === "mastery"
                  ? "bg-brand-500 text-white border-brand-500"
                  : "bg-white text-gray-600 border-gray-200"
              }`}
            >
              按掌握度着色
            </button>
            <button
              onClick={() => setColorMode("subject")}
              className={`px-2.5 py-1 rounded-md border ${
                colorMode === "subject"
                  ? "bg-brand-500 text-white border-brand-500"
                  : "bg-white text-gray-600 border-gray-200"
              }`}
            >
              按科目着色
            </button>
          </div>
          <Link to="/report" className="text-xs text-brand-600 hover:underline">
            ← 返回报告
          </Link>
        </div>
      </div>

      {/* 图例 */}
      <div className="flex gap-4 text-xs text-gray-500">
        {colorMode === "mastery" ? (
          <>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" /> 薄弱
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-yellow-500" /> 一般
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500" /> 熟练
            </span>
          </>
        ) : (
          <>
            {(["数学", "物理", "化学", "英语", "语文"] as const).map((s) => (
              <span key={s} className="flex items-center gap-1">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: getSubjectColor(s) }}
                />
                {s}
              </span>
            ))}
          </>
        )}
        <span className="ml-auto text-gray-400">节点大小 = 错题数量 · 连线 = 知识点共现关系</span>
      </div>

      {/* 图谱 */}
      <div ref={containerRef} className="card overflow-hidden relative">
        <ForceGraph2D
          graphData={graph as any}
          width={dimensions.width}
          height={dimensions.height}
          nodeId="id"
          nodeCanvasObject={nodeCanvasObject as any}
          nodePointerAreaPaint={(node: GraphNode & { x?: number; y?: number }, color, ctx) => {
            const r = 4 + (node.mistakeCount / maxCount) * 12;
            ctx.beginPath();
            ctx.arc(node.x ?? 0, node.y ?? 0, r + 4, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
          }}
          linkWidth={(link: any) => Math.min(4, 1 + (link.weight ?? 1))}
          linkColor={() => "#d1d5db"}
          onNodeClick={(node: any) => setSelected(node as GraphNode)}
          onNodeHover={(node: any) => setHovered(node as GraphNode | null)}
          cooldownTicks={80}
          d3AlphaDecay={0.03}
          d3VelocityDecay={0.3}
        />

        {/* Hover tooltip */}
        {hovered && !selected && (
          <div className="absolute top-3 right-3 card p-3 text-xs space-y-1 min-w-[160px] pointer-events-none">
            <div className="font-semibold text-sm">{hovered.name}</div>
            <div>科目：{hovered.subject}</div>
            <div>错题数：{hovered.mistakeCount}</div>
            <div>主要错因：{hovered.topCause || "—"}</div>
            <div>
              掌握度：
              <span style={{ color: getMasteryColor(hovered.mastery) }}>
                {hovered.mastery}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 节点详情面板 */}
      {selected && (
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              📌 {selected.name}
              <span className="text-xs font-normal text-gray-500 ml-2">
                {selected.subject} · {selected.mistakeCount} 道错题 ·{" "}
                <span style={{ color: getMasteryColor(selected.mastery) }}>
                  {selected.mastery}
                </span>
              </span>
            </h3>
            <button
              onClick={() => setSelected(null)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              收起 ✕
            </button>
          </div>
          <div className="space-y-2">
            {selectedMistakes.map((m) => (
              <Link
                key={m.id}
                to={`/mistakes/${m.id}`}
                className="block p-3 rounded-lg bg-gray-50 hover:bg-brand-50 transition"
              >
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <span className="px-1.5 py-0.5 bg-gray-200 rounded text-gray-600">
                    {m.subject}
                  </span>
                  {m.causes.map((c) => (
                    <span key={c} className="px-1.5 py-0.5 bg-red-50 text-red-600 rounded">
                      {c}
                    </span>
                  ))}
                  <span
                    className="ml-auto"
                    style={{ color: getMasteryColor(m.mastery) }}
                  >
                    {m.mastery}
                  </span>
                </div>
                <div className="text-sm text-gray-700 line-clamp-2">{m.stem}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 统计概览 */}
      <div className="grid grid-cols-4 gap-3 text-center text-sm">
        <div className="card p-3">
          <div className="text-xs text-gray-500">知识点总数</div>
          <div className="text-xl font-bold mt-0.5">{graph.nodes.length}</div>
        </div>
        <div className="card p-3">
          <div className="text-xs text-gray-500">关联连线</div>
          <div className="text-xl font-bold mt-0.5">{graph.links.length}</div>
        </div>
        <div className="card p-3">
          <div className="text-xs text-gray-500">薄弱知识点</div>
          <div className="text-xl font-bold mt-0.5 text-red-500">
            {graph.nodes.filter((n) => n.mastery === "薄弱").length}
          </div>
        </div>
        <div className="card p-3">
          <div className="text-xs text-gray-500">跨知识点错题</div>
          <div className="text-xl font-bold mt-0.5">
            {new Set(graph.links.flatMap((l) => {
              const sn = graph.nodes.find((n) => n.id === (typeof l.source === 'string' ? l.source : (l.source as any).id));
              const tn = graph.nodes.find((n) => n.id === (typeof l.target === 'string' ? l.target : (l.target as any).id));
              return sn && tn ? [...sn.mistakeIds.filter((id) => tn.mistakeIds.includes(id))] : [];
            })).size}
          </div>
        </div>
      </div>
    </div>
  );
}

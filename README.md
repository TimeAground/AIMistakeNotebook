# AI 错题本

> 让错题本从"死档案"变成"活教练"。

## 功能概述

通过 AI 多维错因归纳 + 遗忘曲线 + 分群差异化推送，打通"录入→归纳→推送→微练习→反馈"闭环。

### 核心能力
- **AI 多维错因归纳**：录入即自动分析错因（概念/审题/粗心/方法/逻辑/遗忘）+ 知识点关联 + 掌握度评估
- **智能推送**：基于遗忘曲线 × 用户分群（松鼠症型/刷题型/精英型）× 黄金时段
- **5 分钟微闭环**：今日精选 → 闪卡复习 → 自评 → AI 更新掌握度
- **变式题生成**：基于原错题知识点自动生成难度递增的练习题
- **OCR 校对**：低置信度自动告警 + 一键校对 + 重新归纳
- **学习报告**：多维图表 + 薄弱知识点排行 + AI 学习建议
- **知识图谱**：力导向图可视化知识点关联，直观定位薄弱区域

## 项目结构

```
AIMistakeNotebook/
├── docs/
│   ├── PRD.md              ← 产品需求文档
│   └── DEMO_GUIDE.md       ← Demo 使用指南
├── web/                    ← React Web 项目
│   ├── src/
│   │   ├── pages/          7 个页面（首页/列表/详情/录入/复习/报告/图谱）
│   │   ├── components/     通用组件
│   │   ├── mock/           28 条模拟数据
│   │   ├── services/       AI 适配层（规则引擎 / LLM）
│   │   ├── utils/          工具函数
│   │   ├── store.ts        Zustand 状态管理
│   │   └── types.ts        类型定义
│   └── package.json
└── README.md
```

## 快速开始

```bash
cd web
npm install
npm run dev
```

浏览器打开 `http://localhost:5173` 即可体验。

## 技术栈

- React 18 + TypeScript
- Vite
- TailwindCSS
- Zustand
- React Router v6
- Recharts（图表）
- react-force-graph-2d（知识图谱）

> 默认使用本地规则引擎模拟 AI 能力，开箱即跑，无需 API Key。  
> 设置 `VITE_USE_LLM=true` 可切换为真实大模型调用。

详细功能说明请参阅 [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)。

## 作者

李林

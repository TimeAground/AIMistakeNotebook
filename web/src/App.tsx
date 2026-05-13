import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import MistakesPage from "./pages/MistakesPage";
import MistakeDetailPage from "./pages/MistakeDetailPage";
import ReviewPage from "./pages/ReviewPage";
import AddMistakePage from "./pages/AddMistakePage";
import ReportPage from "./pages/ReportPage";
import GraphPage from "./pages/GraphPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="mistakes" element={<MistakesPage />} />
        <Route path="mistakes/:id" element={<MistakeDetailPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="add" element={<AddMistakePage />} />
        <Route path="report" element={<ReportPage />} />
        <Route path="graph" element={<GraphPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

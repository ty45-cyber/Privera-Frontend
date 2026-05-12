import { Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import RoundDetail from "@/pages/RoundDetail";
import Apply from "@/pages/Apply";
import JudgeDashboard from "@/pages/JudgeDashboard";
import OrganizerAdmin from "@/pages/OrganizerAdmin";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/rounds/:id" element={<RoundDetail />} />
        <Route path="/rounds/:id/apply" element={<Apply />} />
        <Route path="/rounds/:id/judge" element={<JudgeDashboard />} />
        <Route path="/rounds/:id/admin" element={<OrganizerAdmin />} />
      </Route>
    </Routes>
  );
}
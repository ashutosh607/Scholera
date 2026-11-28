import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { AppShell } from "@/components/layout/AppShell";
import { ModulesPage } from "@/pages/ModulesPage";
import { AnnouncementsPage } from "@/pages/AnnouncementsPage";
import { DesignRationalePage } from "@/pages/DesignRationalePage";

export function App() {
  return (
    <BrowserRouter>
      <CourseFlowProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/modules" replace />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/design-rationale" element={<DesignRationalePage />} />
            <Route path="*" element={<Navigate to="/modules" replace />} />
          </Routes>
        </AppShell>
      </CourseFlowProvider>
    </BrowserRouter>
  );
}

export default App;

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { AppShell } from "@/components/layout/AppShell";
import { ModulesPage } from "@/pages/ModulesPage";
import { MyLearningPage } from "@/pages/MyLearningPage";
import { StudyPlanPage } from "@/pages/StudyPlanPage";
import { LearningInsightsPage } from "@/pages/LearningInsightsPage";
import { AssessmentsPage } from "@/pages/AssessmentsPage";
import { AnnouncementsPage } from "@/pages/AnnouncementsPage";
import { ClarificationsPage } from "@/pages/ClarificationsPage";
import { DesignRationalePage } from "@/pages/DesignRationalePage";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

export function App() {
  return (
    <BrowserRouter>
      <SmoothScroll />
      <CourseFlowProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/modules" replace />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/my-learning" element={<MyLearningPage />} />
            <Route path="/study-plan" element={<StudyPlanPage />} />
            <Route path="/learning-insights" element={<LearningInsightsPage />} />
            <Route path="/assessments" element={<AssessmentsPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/clarifications" element={<ClarificationsPage />} />
            <Route path="/design-rationale" element={<DesignRationalePage />} />
            <Route path="*" element={<Navigate to="/modules" replace />} />
          </Routes>
        </AppShell>
      </CourseFlowProvider>
    </BrowserRouter>
  );
}

export default App;

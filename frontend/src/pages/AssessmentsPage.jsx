import { useState, useMemo } from "react";
import {
  FileQuestion,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Edit2,
  Copy,
  Eye,
  Send,
  GitBranch,
  Award,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { SmartQuestionBuilder } from "@/components/assessment/SmartQuestionBuilder";
import { ManualQuestionEditor } from "@/components/assessment/ManualQuestionEditor";
import { FormalAssessmentBuilder } from "@/components/assessment/FormalAssessmentBuilder";
import { FormalAssessmentRunner } from "@/components/assessment/FormalAssessmentRunner";
import { LearningPathView } from "@/components/learning/LearningPathView";
import { GuidedPracticeQuestion } from "@/components/learning/GuidedPracticeQuestion";
import { cn } from "@/lib/utils";

export function AssessmentsPage() {
  const {
    state,
    activeCourse,
    updateQuestion,
    duplicateQuestion,
    publishQuestion,
    unpublishQuestion,
    deleteQuestion,
    bulkPublishQuestions,
    bulkArchiveQuestions,
    bulkAssignTopic,
    createQuestionBatch,
    createAssessment,
    updateAssessment,
    deleteAssessment,
    submitAssessmentAttempt,
  } = useCourseFlow();

  const courseId = state.activeCourseId;
  const courseConcepts = useMemo(
    () => (state.concepts || []).filter((c) => c.courseId === courseId),
    [state.concepts, courseId]
  );
  const courseQuestions = useMemo(
    () => (state.conceptQuestions || []).filter((q) => q.courseId === courseId),
    [state.conceptQuestions, courseId]
  );
  const courseAssessments = useMemo(
    () => (state.assessments || []).filter((a) => a.courseId === courseId),
    [state.assessments, courseId]
  );
  const courseAttempts = useMemo(
    () => (state.assessmentAttempts || []).filter((att) => att.courseId === courseId),
    [state.assessmentAttempts, courseId]
  );

  // Tabs: "bank" | "builder" | "drafts" | "results" | "learning-path"
  const [activeTab, setActiveTab] = useState("bank");
  const isStudent = state.role === "student";
  const [studentTab, setStudentTab] = useState("available");
  const [viewingAttempt, setViewingAttempt] = useState(null);

  // Modals & Sub-views
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [previewingQuestion, setPreviewingQuestion] = useState(null);
  const [assessmentBuilderOpen, setAssessmentBuilderOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState(null);
  const [runningAssessment, setRunningAssessment] = useState(null);

  // Question Bank Filters & Search
  const [search, setSearch] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Bulk Selection
  const [selectedQuestionIds, setSelectedQuestionIds] = useState(new Set());

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return courseQuestions.filter((q) => {
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesPrompt = q.prompt.toLowerCase().includes(query);
        const matchesExplanation = q.explanation?.toLowerCase().includes(query);
        if (!matchesPrompt && !matchesExplanation) return false;
      }
      if (selectedTopic !== "all" && q.conceptId !== selectedTopic) return false;
      if (selectedDifficulty !== "all" && q.difficulty !== selectedDifficulty) return false;
      if (selectedType !== "all" && q.type !== selectedType) return false;
      if (selectedStatus !== "all" && q.status !== selectedStatus) return false;
      return true;
    });
  }, [courseQuestions, search, selectedTopic, selectedDifficulty, selectedType, selectedStatus]);

  // Statistics
  const totalQuestions = courseQuestions.length;
  const publishedCount = courseQuestions.filter((q) => q.status === "published").length;
  const draftCount = courseQuestions.filter((q) => q.status === "draft").length;
  const coveredTopicsCount = new Set(courseQuestions.map((q) => q.conceptId)).size;

  const handleToggleSelectQuestion = (id) => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedQuestionIds.size === filteredQuestions.length) {
      setSelectedQuestionIds(new Set());
    } else {
      setSelectedQuestionIds(new Set(filteredQuestions.map((q) => q.id)));
    }
  };

  if (isStudent) {
    const publishedAssessments = courseAssessments.filter((a) => a.status === "published");
    const myAttempts = courseAttempts.filter((att) => att.studentId === "demo-student");

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[var(--accent)] uppercase tracking-wider">
              {activeCourse?.code} · Student Workspace
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Course Assessments & Quizzes
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Take formal examinations, test your understanding before deadlines, and review your performance breakdown.
            </p>
          </div>
        </div>

        {/* Student Tabs */}
        <div className="flex items-center gap-1 border-b border-[var(--border)] pb-px">
          <button
            type="button"
            onClick={() => setStudentTab("available")}
            className={cn(
              "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
              studentTab === "available"
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            <Award className="h-4 w-4" />
            <span>Available Assessments</span>
            <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10.5px]">
              {publishedAssessments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab("results")}
            className={cn(
              "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
              studentTab === "results"
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>My Results</span>
            <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10.5px]">
              {myAttempts.length}
            </span>
          </button>
        </div>

        {studentTab === "available" ? (
          publishedAssessments.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
              <Award className="h-8 w-8 text-[var(--muted)] mx-auto opacity-50" />
              <h3 className="text-sm font-semibold text-[var(--ink)]">No assessments published yet</h3>
              <p className="text-xs text-[var(--muted)]">
                Your professor hasn't published any formal assessments for this course yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {publishedAssessments.map((asmt) => {
                const asmtAttempts = myAttempts.filter((att) => att.assessmentId === asmt.id);
                const attemptsUsed = asmtAttempts.length;
                const maxAttempts = asmt.allowedAttempts || 1;
                const canAttempt = attemptsUsed < maxAttempts;
                const lastAttempt = asmtAttempts[asmtAttempts.length - 1];

                return (
                  <div
                    key={asmt.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hover:border-[var(--accent)]/50 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[var(--accent)] bg-[var(--soft-blue)] px-2 py-0.5 rounded-full">
                          Formal Assessment
                        </span>
                        {asmt.dueDate && (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
                            <Clock className="h-3.5 w-3.5" />
                            Due {asmt.dueDate}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-[var(--ink)]">{asmt.title}</h3>
                      {asmt.description && (
                        <p className="text-xs text-[var(--muted)] line-clamp-2">{asmt.description}</p>
                      )}

                      <div className="flex flex-wrap gap-3 pt-2 text-[11.5px] text-[var(--muted)] border-t border-[var(--border)]">
                        <div>
                          <strong className="text-[var(--ink)]">{(asmt.questionIds || []).length}</strong> questions
                        </div>
                        <div>
                          <strong className="text-[var(--ink)]">{asmt.totalMarks || (asmt.questionIds || []).length}</strong> marks
                        </div>
                        <div>
                          <strong className="text-[var(--ink)]">
                            {asmt.timeLimitMinutes ? `${asmt.timeLimitMinutes} min` : "Untimed"}
                          </strong>
                        </div>
                        <div>
                          Passing: <strong className="text-[var(--ink)]">{asmt.passingPercentage || 70}%</strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                      <div className="text-xs text-[var(--muted)]">
                        Attempts: <span className="font-semibold text-[var(--ink)]">{attemptsUsed}</span> / {maxAttempts}
                      </div>

                      <div className="flex items-center gap-2">
                        {lastAttempt && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingAttempt(lastAttempt)}
                            className="text-xs"
                          >
                            View Result ({lastAttempt.percentage}%)
                          </Button>
                        )}
                        {canAttempt ? (
                          <Button
                            type="button"
                            variant="accent"
                            size="sm"
                            onClick={() => setRunningAssessment(asmt)}
                            className="text-xs gap-1"
                          >
                            <Award className="h-3.5 w-3.5" />
                            {attemptsUsed > 0 ? "Retake" : "Start Assessment"}
                          </Button>
                        ) : (
                          <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded-md">
                            All attempts used
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : myAttempts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-[var(--muted)] mx-auto opacity-50" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">No assessment attempts yet</h3>
            <p className="text-xs text-[var(--muted)]">
              Take an assessment from the Available tab to see your scores and feedback here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myAttempts.map((att) => {
              const asmt = courseAssessments.find((a) => a.id === att.assessmentId);
              return (
                <div
                  key={att.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[var(--ink)]">
                        {asmt?.title || "Assessment"}
                      </h4>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                          att.passed
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        )}
                      >
                        {att.passed ? "Passed" : "Needs Retake"}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      Submitted on {new Date(att.submittedAt).toLocaleDateString()} · Time spent: {Math.round((att.timeSpentSeconds || 0) / 60)} min
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {att.score} / {att.totalMarks} ({att.percentage}%)
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Target: {asmt?.passingPercentage || 70}%
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setViewingAttempt(att)}
                      className="text-xs"
                    >
                      Inspect Answers
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL RUNNERS FOR STUDENT */}
        {runningAssessment && (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-2xl my-auto">
              <FormalAssessmentRunner
                assessment={runningAssessment}
                questions={courseQuestions}
                onSubmitAttempt={submitAssessmentAttempt}
                onExit={() => setRunningAssessment(null)}
              />
            </div>
          </div>
        )}

        {viewingAttempt && (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-2xl my-auto">
              <FormalAssessmentRunner
                assessment={
                  courseAssessments.find((a) => a.id === viewingAttempt.assessmentId) || {
                    id: viewingAttempt.assessmentId,
                    title: "Assessment Result",
                  }
                }
                questions={courseQuestions}
                initialResult={viewingAttempt}
                onSubmitAttempt={() => {}}
                onExit={() => setViewingAttempt(null)}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--accent)] uppercase tracking-wider">
              {activeCourse?.code} · Publishing Tools
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
            Assessments
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Create, import, organize and publish practice questions and formal examinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveTab("learning-path")}
            className="text-xs gap-1.5"
          >
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
            Learning Path
          </Button>

          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => setBuilderOpen(true)}
            className="text-xs gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Create Questions
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab("bank")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0",
            activeTab === "bank"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          )}
        >
          <FileQuestion className="h-4 w-4" />
          <span>Question Bank</span>
          <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10.5px]">
            {totalQuestions}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("builder")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0",
            activeTab === "builder"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          )}
        >
          <Award className="h-4 w-4" />
          <span>Assessment Builder</span>
          <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10.5px]">
            {courseAssessments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("drafts")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0",
            activeTab === "drafts"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          )}
        >
          <Clock className="h-4 w-4" />
          <span>Drafts</span>
          {draftCount > 0 && (
            <span className="rounded-full bg-amber-100 text-amber-800 px-1.5 py-0.2 text-[10.5px] font-bold">
              {draftCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("results")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0",
            activeTab === "results"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          )}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Results</span>
          <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.2 text-[10.5px]">
            {courseAttempts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("learning-path")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0",
            activeTab === "learning-path"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          )}
        >
          <GitBranch className="h-4 w-4" />
          <span>Learning Path</span>
        </button>
      </div>

      {/* TAB 1: QUESTION BANK */}
      {activeTab === "bank" && (
        <div className="space-y-5">
          {/* 4 Summary Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--muted)]">Total Questions</span>
              <div className="text-xl font-bold text-[var(--ink)]">{totalQuestions}</div>
              <span className="text-[10.5px] text-[var(--muted)]">Across curriculum</span>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--muted)]">Published to Students</span>
              <div className="text-xl font-bold text-[var(--success)]">{publishedCount}</div>
              <span className="text-[10.5px] text-[var(--muted)]">Active in practice pool</span>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--muted)]">Unpublished Drafts</span>
              <div className="text-xl font-bold text-amber-600">{draftCount}</div>
              <span className="text-[10.5px] text-[var(--muted)]">Pending review</span>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--muted)]">Topics Covered</span>
              <div className="text-xl font-bold text-[var(--accent)]">
                {coveredTopicsCount} / {courseConcepts.length}
              </div>
              <span className="text-[10.5px] text-[var(--muted)]">Curriculum concepts</span>
            </div>
          </div>

          {/* Search, Filters & Bulk Action Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-44 flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--muted)]" />
                <input
                  type="text"
                  placeholder="Search questions or keywords..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>

              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none"
              >
                <option value="all">All Topics</option>
                {courseConcepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel || c.title}
                  </option>
                ))}
              </select>

              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none"
              >
                <option value="all">All Question Types</option>
                <option value="single_choice">Single Choice</option>
                <option value="multiple_choice">Multiple Choice</option>
                <option value="true_false">True / False</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {/* Bulk Actions */}
            {selectedQuestionIds.size > 0 && (
              <div className="flex items-center gap-2 shrink-0 border-t md:border-t-0 pt-2 md:pt-0">
                <span className="text-xs font-semibold text-[var(--accent)]">
                  {selectedQuestionIds.size} selected
                </span>
                <select
                  aria-label="Assign topic to selected questions"
                  onChange={(e) => {
                    if (e.target.value) {
                      bulkAssignTopic(Array.from(selectedQuestionIds), e.target.value);
                      setSelectedQuestionIds(new Set());
                    }
                  }}
                  defaultValue=""
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--ink)] h-7"
                >
                  <option value="" disabled>Reassign topic...</option>
                  {courseConcepts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortLabel || c.title}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    bulkPublishQuestions(Array.from(selectedQuestionIds));
                    setSelectedQuestionIds(new Set());
                  }}
                  className="text-xs h-7"
                >
                  Publish
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    bulkArchiveQuestions(Array.from(selectedQuestionIds));
                    setSelectedQuestionIds(new Set());
                  }}
                  className="text-xs h-7"
                >
                  Archive
                </Button>
              </div>
            )}
          </div>

          {/* Question List */}
          {filteredQuestions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] p-12 text-center space-y-3">
              <FileQuestion className="h-10 w-10 text-[var(--muted)] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[var(--ink)]">No questions found</h3>
                <p className="text-xs text-[var(--muted)]">
                  Try adjusting your filters, or click &quot;Create Questions&quot; to build or import new items.
                </p>
              </div>
              <Button size="sm" variant="accent" onClick={() => setBuilderOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Create Questions
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--muted)] px-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={
                      selectedQuestionIds.size > 0 &&
                      selectedQuestionIds.size === filteredQuestions.length
                    }
                    onChange={handleToggleSelectAll}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  <span>Select all {filteredQuestions.length} questions</span>
                </label>
                <span>Showing {filteredQuestions.length} items</span>
              </div>

              {filteredQuestions.map((q) => {
                const isSelected = selectedQuestionIds.has(q.id);
                const concept = courseConcepts.find((c) => c.id === q.conceptId);

                return (
                  <div
                    key={q.id}
                    className={cn(
                      "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 transition-all text-xs",
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--soft-blue)]/30 ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50"
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectQuestion(q.id)}
                        className="mt-1 h-4 w-4 rounded accent-[var(--accent)] cursor-pointer shrink-0"
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[var(--soft-blue)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)]">
                            {concept?.shortLabel || 'Topic'}
                          </span>
                          <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--muted)] capitalize">
                            {q.type ? q.type.replace("_", " ") : "Single choice"}
                          </span>
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-[10.5px] font-semibold capitalize",
                              q.status === "published"
                                ? "bg-[var(--success-bg)] text-[var(--success)]"
                                : q.status === "draft"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-[var(--surface-muted)] text-[var(--muted)]"
                            )}
                          >
                            {q.status || "published"}
                          </span>
                          <span className="text-[10.5px] text-[var(--muted)]">
                            {q.difficulty || "medium"}
                          </span>
                        </div>
                        <p className="font-semibold text-[var(--ink)] leading-snug line-clamp-2">
                          {q.prompt}
                        </p>
                        <p className="text-[11px] text-[var(--muted)] truncate">
                          {q.options?.map((o) => (typeof o === "object" ? o.text : o)).join(" · ")}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setPreviewingQuestion(q)}
                        title="Preview question"
                        className="h-8 w-8 text-[var(--muted)] hover:text-[var(--accent)]"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingQuestion(q)}
                        title="Edit question"
                        className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => duplicateQuestion(q.id)}
                        title="Duplicate question"
                        className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      {q.status === "draft" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => publishQuestion(q.id)}
                          title="Publish question"
                          className="h-8 w-8 text-[var(--muted)] hover:text-[var(--success)]"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => unpublishQuestion(q.id)}
                          title="Unpublish to draft"
                          className="h-8 w-8 text-[var(--muted)] hover:text-amber-600"
                        >
                          <Clock className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteQuestion(q.id)}
                        title="Delete question"
                        className="h-8 w-8 text-[var(--muted)] hover:text-[var(--error)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ASSESSMENT BUILDER */}
      {activeTab === "builder" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">Formal Assessments & Quizzes</h3>
              <p className="text-xs text-[var(--muted)]">
                Assign structured examinations with deadlines, time limits, and question snapshots.
              </p>
            </div>
            <Button
              size="sm"
              variant="accent"
              onClick={() => setAssessmentBuilderOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Build New Assessment
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courseAssessments.map((asmt) => (
              <div
                key={asmt.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider",
                        asmt.status === "published"
                          ? "bg-[var(--success-bg)] text-[var(--success)]"
                          : "bg-amber-100 text-amber-800"
                      )}
                    >
                      {asmt.status}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--muted)]">
                      Due: {asmt.dueDate || "No deadline"}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[var(--ink)]">{asmt.title}</h3>
                  <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
                    {asmt.description || "Formal student assessment"}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-[var(--body)]">
                    <span>
                      <strong>{asmt.questionIds?.length || 0}</strong> Questions
                    </span>
                    <span>·</span>
                    <span>
                      {asmt.timeLimitMinutes ? `${asmt.timeLimitMinutes} min limit` : "Untimed"}
                    </span>
                    <span>·</span>
                    <span>{asmt.allowedAttempts || 1} allowed attempts</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRunningAssessment(asmt)}
                    className="text-xs gap-1"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview Assessment
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingAssessment(asmt)}
                      className="text-xs"
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteAssessment(asmt.id)}
                      className="text-xs text-[var(--muted)] hover:text-[var(--error)]"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DRAFTS */}
      {activeTab === "drafts" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-bold text-[var(--ink)]">Pending Drafts ({draftCount})</h3>
            <p className="text-xs text-[var(--muted)]">
              Draft questions are invisible to students until you review and publish them.
            </p>
          </div>

          <div className="space-y-2.5">
            {courseQuestions
              .filter((q) => q.status === "draft")
              .map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold text-[var(--ink)]">{q.prompt}</p>
                    <p className="text-[11px] text-[var(--muted)] truncate">
                      {q.options?.map((o) => (typeof o === "object" ? o.text : o)).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingQuestion(q)}
                      className="text-xs"
                    >
                      Review
                    </Button>
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => publishQuestion(q.id)}
                      className="text-xs gap-1"
                    >
                      <Send className="h-3 w-3" /> Publish
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 4: RESULTS */}
      {activeTab === "results" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              Assessment Results ({courseAttempts.length} submissions)
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Real-time student attempt logs and percentage mastery scores.
            </p>
          </div>

          {courseAttempts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] p-12 text-center text-xs text-[var(--muted)]">
              No formal assessment submissions recorded yet. Students can take published assessments from their dashboard.
            </div>
          ) : (
            <div className="space-y-2">
              {courseAttempts.map((att) => {
                const asmt = courseAssessments.find((a) => a.id === att.assessmentId);
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs"
                  >
                    <div>
                      <h4 className="font-bold text-[var(--ink)]">
                        {asmt?.title || "Assessment Submission"}
                      </h4>
                      <p className="text-[11px] text-[var(--muted)]">
                        Student: {att.studentId} · Time: {att.timeSpentSeconds}s · Submitted:{" "}
                        {att.submittedAt?.slice(0, 10)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-bold text-[var(--ink)]">
                          {att.score} / {att.totalMarks}
                        </div>
                        <div
                          className={cn(
                            "text-[11px] font-semibold",
                            att.passed ? "text-[var(--success)]" : "text-[var(--error)]"
                          )}
                        >
                          {att.percentage}% ({att.passed ? "Pass" : "Fail"})
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: LEARNING PATH */}
      {activeTab === "learning-path" && (
        <LearningPathView embedded={false} />
      )}

      {/* SMART QUESTION BUILDER MODAL */}
      {builderOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-3xl my-auto">
            <SmartQuestionBuilder
              courseId={courseId}
              concepts={courseConcepts}
              resources={state.resources || []}
              onQuestionsCreated={(questions) => {
                createQuestionBatch(questions);
                setBuilderOpen(false);
              }}
              onClose={() => setBuilderOpen(false)}
            />
          </div>
        </div>
      )}

      {/* EDIT SINGLE QUESTION MODAL */}
      {editingQuestion && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-3xl my-auto max-h-[88vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 shrink-0 bg-[var(--surface)]">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">Edit Question</h2>
                <p className="text-xs text-[var(--muted)]">Update question prompt, options, answer key, and 4-stage hints.</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setEditingQuestion(null)}
                aria-label="Close dialog"
                className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <ManualQuestionEditor
                initialQuestion={editingQuestion}
                concepts={courseConcepts}
                courseId={courseId}
                onSave={(updated) => {
                  updateQuestion(editingQuestion.id, updated);
                  setEditingQuestion(null);
                }}
                onCancel={() => setEditingQuestion(null)}
              />
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW SINGLE QUESTION MODAL */}
      {previewingQuestion && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-xl my-auto max-h-[88vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 shrink-0 bg-[var(--surface)]">
              <h3 className="text-sm font-bold text-[var(--ink)]">Student Preview</h3>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setPreviewingQuestion(null)}
                aria-label="Close preview"
                className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <GuidedPracticeQuestion
                question={{
                  ...previewingQuestion,
                  options: previewingQuestion.options.map((o) => (typeof o === "object" ? o.text : o)),
                  correctIndex: previewingQuestion.correctIndex || 0,
                }}
                conceptTitle={
                  courseConcepts.find((c) => c.id === previewingQuestion.conceptId)?.title || "Topic"
                }
                onSubmitAttempt={() => ({ isCorrect: true, independent: true })}
              />
            </div>
          </div>
        </div>
      )}

      {/* FORMAL ASSESSMENT BUILDER MODAL */}
      {(assessmentBuilderOpen || editingAssessment) && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-3xl my-auto">
            <FormalAssessmentBuilder
              initialAssessment={editingAssessment}
              questions={courseQuestions}
              concepts={courseConcepts}
              courseId={courseId}
              onSave={(data) => {
                if (editingAssessment) updateAssessment(editingAssessment.id, data);
                else createAssessment(data);
                setAssessmentBuilderOpen(false);
                setEditingAssessment(null);
              }}
              onCancel={() => {
                setAssessmentBuilderOpen(false);
                setEditingAssessment(null);
              }}
            />
          </div>
        </div>
      )}

      {/* FORMAL ASSESSMENT RUNNER MODAL */}
      {runningAssessment && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-2xl my-auto">
            <FormalAssessmentRunner
              assessment={runningAssessment}
              questions={courseQuestions}
              onSubmitAttempt={submitAssessmentAttempt}
              onExit={() => setRunningAssessment(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

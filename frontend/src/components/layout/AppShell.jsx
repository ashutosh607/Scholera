import { useMemo } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  Bookmark,
  ChevronDown,
  Clock,
  Eye,
  FileEdit,
  GraduationCap,
  HelpCircle,
  Megaphone,
  RotateCcw,
  Info,
  X,
} from "lucide-react";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getClarificationNavCounts } from "@/utils/learningRepair";
import { cn } from "@/lib/utils";

export function AppShell({ children }) {
  const {
    state,
    storageWarning,
    dismissStorageWarning,
    activeCourse,
    setRole,
    setActiveCourseId,
    moduleFilterPreset,
    setModuleFilterPreset,
    resetDemoData,
  } = useCourseFlow();

  const navigate = useNavigate();
  const location = useLocation();
  const isStudent = state.role === "student";

  const unreadCount = useMemo(() => {
    return state.announcements.filter(
      (a) =>
        a.courseId === activeCourse?.id &&
        a.status === "published" &&
        !state.readAnnouncementIds.includes(a.id)
    ).length;
  }, [state.announcements, state.readAnnouncementIds, activeCourse?.id]);

  const clarificationNavCounts = useMemo(
    () => (activeCourse?.id ? getClarificationNavCounts(state, activeCourse.id) : { studentUnreadCount: 0, professorPendingCount: 0 }),
    [state, activeCourse]
  );
  const clarificationBadgeCount = isStudent
    ? clarificationNavCounts.studentUnreadCount
    : clarificationNavCounts.professorPendingCount;

  const draftResourceCount = useMemo(() => {
    return state.resources.filter(
      (r) => r.courseId === activeCourse?.id && r.status === "draft"
    ).length;
  }, [state.resources, activeCourse?.id]);

  const savedCount = useMemo(() => {
    return state.bookmarkedResourceIds.filter((id) =>
      state.resources.some(
        (r) =>
          r.id === id &&
          r.courseId === activeCourse?.id &&
          r.status === "published"
      )
    ).length;
  }, [state.bookmarkedResourceIds, state.resources, activeCourse?.id]);

  const handleQuickFilter = (preset) => {
    setModuleFilterPreset(preset);
    if (location.pathname !== "/modules") {
      navigate("/modules");
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        "Reset all demo courses, uploaded files, and corrections back to the initial seeded state?"
      )
    ) {
      resetDemoData();
    }
  };

  const semesterShort = (activeCourse?.semester || "Semester IV").split("·")[0].trim();

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sidebar)] px-3.5 py-2.5 lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)]">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-none text-[var(--ink)]">
              Scholera
            </span>
            <label htmlFor="mobile-course-select" className="sr-only">
              Select course
            </label>
            <select
              id="mobile-course-select"
              value={activeCourse?.id || ""}
              onChange={(e) => setActiveCourseId(e.target.value)}
              className="mt-0.5 w-full max-w-full truncate bg-transparent text-[13px] font-medium text-[var(--ink)] focus:outline-none"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id} className="bg-[var(--surface)] text-[var(--ink)]">
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          role="group"
          aria-label="Demo role switch"
          className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-0.5 text-[13px]"
        >
          <button
            type="button"
            onClick={() => setRole("student")}
            aria-pressed={isStudent}
            className={cn(
              "min-h-11 rounded-[3px] px-2.5 font-medium cursor-pointer transition-colors duration-120",
              isStudent
                ? "bg-[var(--primary)] text-[var(--on-primary)]"
                : "text-[var(--ink)]"
            )}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setRole("professor")}
            aria-pressed={!isStudent}
            className={cn(
              "min-h-11 rounded-[3px] px-2.5 font-medium cursor-pointer transition-colors duration-120",
              !isStudent
                ? "bg-[var(--primary)] text-[var(--on-primary)]"
                : "text-[var(--ink)]"
            )}
          >
            Prof
          </button>
        </div>
      </header>

      <div className="app-frame flex w-full">
        {/* Desktop Sidebar (~225px Linear/Notion workspace rail) */}
        <aside
          aria-label="Course navigation"
          className="hidden lg:flex lg:w-[225px] course-sidebar lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[var(--border)] lg:bg-[var(--sidebar)] lg:min-h-dvh lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto"
        >
          <div className="p-3.5">
            {/* Brand */}
            <div className="flex items-center gap-2 px-1 py-0.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold leading-tight tracking-tight text-[var(--ink)]">
                  Scholera
                </div>
                <div className="text-[12px] font-medium text-[var(--muted)]">
                  CourseFlow
                </div>
              </div>
            </div>

            {/* Course Selector Card */}
            <div className="mt-3">
              <div className="relative rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 transition-colors duration-120 hover:border-[var(--border-control)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[var(--primary)]">
                    {activeCourse?.code}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--ink)]">
                  {activeCourse?.title}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                  {semesterShort}
                </div>

                <label htmlFor="desktop-course-select" className="sr-only">
                  Current course
                </label>
                <select
                  id="desktop-course-select"
                  value={activeCourse?.id || ""}
                  onChange={(e) => setActiveCourseId(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Course Navigation */}
            <div className="mt-4">
              <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Course
              </div>
              <nav className="mt-1 space-y-0.5" aria-label="Main sections">
                <NavLink
                  to="/modules"
                  onClick={() => {
                    if (
                      moduleFilterPreset === "saved" ||
                      moduleFilterPreset === "recent" ||
                      moduleFilterPreset === "drafts"
                    ) {
                      setModuleFilterPreset("byModule");
                    }
                  }}
                  className={({ isActive }) =>
                    cn(
                      "relative flex min-h-8 items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13.5px] font-medium transition-colors duration-120",
                      isActive &&
                        moduleFilterPreset !== "saved" &&
                        moduleFilterPreset !== "recent" &&
                        moduleFilterPreset !== "drafts"
                        ? "border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] font-semibold"
                        : "border border-transparent text-[var(--sidebar-text)] hover:bg-[var(--mist)]"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive &&
                        moduleFilterPreset !== "saved" &&
                        moduleFilterPreset !== "recent" &&
                        moduleFilterPreset !== "drafts" && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[var(--primary)]"
                          />
                        )}
                      <span className="flex items-center gap-2.5">
                        <BookOpen className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Modules</span>
                      </span>
                    </>
                  )}
                </NavLink>

                <NavLink
                  to="/announcements"
                  className={({ isActive }) =>
                    cn(
                      "relative flex min-h-10 items-center justify-between rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-120",
                      isActive
                        ? "bg-[var(--surface)] text-[var(--primary)] font-semibold"
                        : "text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[var(--primary)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Megaphone className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Announcements</span>
                      </span>
                      {isStudent && unreadCount > 0 && (
                        <span className="rounded-full bg-[var(--border)]/80 px-2 py-0.5 text-[13px] font-semibold tabular-nums text-[var(--ink)]">
                          {unreadCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>

                <NavLink
                  to="/clarifications"
                  className={({ isActive }) =>
                    cn(
                      "relative flex min-h-10 items-center justify-between rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-120",
                      isActive
                        ? "bg-[var(--surface)] text-[var(--primary)] font-semibold"
                        : "text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[var(--primary)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <HelpCircle className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Clarifications</span>
                      </span>
                      {clarificationBadgeCount > 0 && (
                        <span className="rounded-full bg-[var(--border)]/80 px-2 py-0.5 text-[13px] font-semibold tabular-nums text-[var(--ink)]">
                          {clarificationBadgeCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </nav>
            </div>

            {/* Role-specific Quick Links */}
            <div className="mt-6">
              <div className="px-2 text-[13px] font-semibold uppercase tracking-wider text-[var(--ink)]">
                {isStudent ? "Your library" : "Publishing tools"}
              </div>
              <div className="mt-1.5 space-y-1">
                {isStudent ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("saved")}
                      className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-120 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "saved"
                          ? "bg-[var(--surface)] text-[var(--primary)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Saved materials</span>
                      </span>
                      {savedCount > 0 && (
                        <span className="text-[13px] tabular-nums text-[var(--ink)]">
                          {savedCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("recent")}
                      className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-120 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "recent"
                          ? "bg-[var(--surface)] text-[var(--primary)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Clock className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Recently opened</span>
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("drafts")}
                      className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-120 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "drafts"
                          ? "bg-[var(--surface)] text-[var(--primary)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <FileEdit className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                        <span>Drafts</span>
                      </span>
                      {draftResourceCount > 0 && (
                        <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[13px] font-semibold tabular-nums text-[var(--ink)]">
                          {draftResourceCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[14px] font-medium text-[var(--sidebar-text)] hover:bg-[var(--mist)]/80 cursor-pointer transition-colors duration-120"
                    >
                      <Eye className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                      <span>Preview as student</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Footer: Avatar + Demo Role Switch + Design Rationale */}
          <div className="border-t border-[var(--border)] p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[12px] font-semibold text-[var(--primary)] border border-[var(--border)]"
              >
                {isStudent ? "AS" : "PS"}
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight text-[var(--ink)]">
                  {isStudent ? "Student view" : "Professor view"}
                </div>
                <div className="text-[11.5px] text-[var(--muted)]">Demo role switch</div>
              </div>
            </div>

            <div
              role="group"
              aria-label="Switch between student and professor views"
              className="grid grid-cols-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[12.5px]"
            >
              <button
                type="button"
                onClick={() => setRole("student")}
                aria-pressed={isStudent}
                className={cn(
                  "min-h-8 rounded-[4px] font-medium transition-colors duration-120 cursor-pointer",
                  isStudent
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                )}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole("professor")}
                aria-pressed={!isStudent}
                className={cn(
                  "min-h-8 rounded-[4px] font-medium transition-colors duration-120 cursor-pointer",
                  !isStudent
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                )}
              >
                Professor
              </button>
            </div>

            <div className="flex items-center justify-between pt-1 text-[13px]">
              <NavLink
                to="/design-rationale"
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1 font-medium hover:underline",
                    isActive ? "text-[var(--primary)]" : "text-[var(--ink)]"
                  )
                }
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Design rationale</span>
              </NavLink>
              <button
                type="button"
                onClick={handleReset}
                title="Reset demo data to initial seeded state"
                className="inline-flex items-center gap-1 text-[var(--ink)] hover:text-[var(--ink)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main
          id="main-content"
          className="workspace min-w-0 flex-1 bg-[var(--surface)] px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10"
        >
          <div className="mx-auto max-w-[1500px]">
            {storageWarning && (
              <div
                role="alert"
                className="mb-4 flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3.5 py-2.5 text-sm text-[var(--correction)]"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{storageWarning}</span>
                </div>
                <button
                  type="button"
                  onClick={dismissStorageWarning}
                  aria-label="Dismiss storage notice"
                  className="rounded p-1 hover:bg-black/5 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <NavLink
          to="/modules"
          onClick={() => {
            if (moduleFilterPreset === "saved" || moduleFilterPreset === "drafts") {
              setModuleFilterPreset("byModule");
            }
          }}
          className={({ isActive }) =>
            cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-medium",
              isActive &&
                moduleFilterPreset !== "saved" &&
                moduleFilterPreset !== "drafts"
                ? "text-[var(--primary)]"
                : "text-[var(--ink)]"
            )
          }
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span>Modules</span>
        </NavLink>

        <NavLink
          to="/announcements"
          className={({ isActive }) =>
            cn(
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-medium",
              isActive ? "text-[var(--primary)]" : "text-[var(--ink)]"
            )
          }
        >
          <Megaphone className="h-5 w-5" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <span>Updates</span>
            {isStudent && unreadCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[11px] font-semibold leading-none text-[var(--on-primary)] tabular-nums">
                {unreadCount}
              </span>
            )}
          </span>
        </NavLink>

        <NavLink
          to="/clarifications"
          aria-label="Clarifications"
          className={({ isActive }) =>
            cn(
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium",
              isActive ? "text-[var(--primary)]" : "text-[var(--ink)]"
            )
          }
        >
          <HelpCircle className="h-5 w-5" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <span>Clarify</span>
            {clarificationBadgeCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[11px] font-semibold leading-none text-[var(--on-primary)] tabular-nums">
                {clarificationBadgeCount}
              </span>
            )}
          </span>
        </NavLink>

        {isStudent ? (
          <button
            type="button"
            onClick={() => handleQuickFilter("saved")}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "saved"
                ? "text-[var(--primary)]"
                : "text-[var(--ink)]"
            )}
          >
            <Bookmark className="h-5 w-5" aria-hidden="true" />
            <span>Saved</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleQuickFilter("drafts")}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "drafts"
                ? "text-[var(--primary)]"
                : "text-[var(--ink)]"
            )}
          >
            <FileEdit className="h-5 w-5" aria-hidden="true" />
            <span>Drafts</span>
          </button>
        )}
      </nav>
    </div>
  );
}

import { useMemo } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Bookmark,
  Clock,
  Eye,
  FileEdit,
  GraduationCap,
  Megaphone,
  RotateCcw,
  Info,
} from "lucide-react";
import { useCourseFlow } from "@/store/CourseFlowContext";
import { cn } from "@/lib/utils";

export function AppShell({ children }) {
  const {
    state,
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

  const draftResourceCount = useMemo(() => {
    return state.resources.filter(
      (r) => r.courseId === activeCourse?.id && r.status === "draft"
    ).length;
  }, [state.resources, activeCourse?.id]);

  const handleQuickFilter = (preset) => {
    setModuleFilterPreset(preset);
    if (location.pathname !== "/modules") {
      navigate("/modules");
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sidebar)] px-4 py-2.5 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block font-editorial text-base font-semibold leading-none text-[var(--ink)]">
              Scholera
            </span>
            <label htmlFor="mobile-course-select" className="sr-only">
              Select course
            </label>
            <select
              id="mobile-course-select"
              value={activeCourse?.id || ""}
              onChange={(e) => setActiveCourseId(e.target.value)}
              className="mt-0.5 max-w-[145px] truncate bg-transparent text-xs font-medium text-[var(--muted)] focus:outline-none"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Demo role switch"
            className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setRole("student")}
              aria-pressed={isStudent}
              className={cn(
                "min-h-8 rounded-[3px] px-2.5 font-medium cursor-pointer",
                isStudent
                  ? "bg-[var(--primary)] text-[var(--on-primary)]"
                  : "text-[var(--muted)]"
              )}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole("professor")}
              aria-pressed={!isStudent}
              className={cn(
                "min-h-8 rounded-[3px] px-2.5 font-medium cursor-pointer",
                !isStudent
                  ? "bg-[var(--primary)] text-[var(--on-primary)]"
                  : "text-[var(--muted)]"
              )}
            >
              Prof
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Course navigation"
          className="hidden md:flex md:w-[236px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--border)] md:bg-[var(--sidebar)] md:min-h-dvh md:sticky md:top-0 md:max-h-dvh md:overflow-y-auto"
        >
          <div className="p-4">
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-1 py-1">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="font-editorial text-[17px] font-semibold leading-tight text-[var(--ink)]">
                  Scholera
                </div>
                <div className="text-[11px] font-medium tracking-wide text-[var(--muted)]">
                  CourseFlow
                </div>
              </div>
            </div>

            {/* Course Selector */}
            <div className="mt-5">
              <label
                htmlFor="desktop-course-select"
                className="block px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Current course
              </label>
              <select
                id="desktop-course-select"
                value={activeCourse?.id || ""}
                onChange={(e) => setActiveCourseId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm font-medium text-[var(--ink)]"
              >
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <p className="mt-1 px-1 text-xs text-[var(--muted)]">
                {activeCourse?.instructor} · {activeCourse?.semester}
              </p>
            </div>

            {/* Primary Navigation */}
            <nav className="mt-6 space-y-1" aria-label="Main sections">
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
                    "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[15px] font-medium transition-colors duration-120",
                    isActive &&
                      moduleFilterPreset !== "saved" &&
                      moduleFilterPreset !== "recent" &&
                      moduleFilterPreset !== "drafts"
                      ? "bg-[var(--selected)] text-[var(--primary)]"
                      : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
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
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--primary)]"
                        />
                      )}
                    <span className="flex items-center gap-2.5">
                      <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
                      <span>Modules</span>
                    </span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/announcements"
                className={({ isActive }) =>
                  cn(
                    "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[15px] font-medium transition-colors duration-120",
                    isActive
                      ? "bg-[var(--selected)] text-[var(--primary)]"
                      : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--primary)]"
                      />
                    )}
                    <span className="flex items-center gap-2.5">
                      <Megaphone className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
                      <span>Announcements</span>
                    </span>
                    {isStudent && unreadCount > 0 && (
                      <span className="rounded-[var(--radius-sm)] bg-[var(--primary)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--on-primary)]">
                        {unreadCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </nav>

            {/* Role-specific Quick Links */}
            <div className="mt-6">
              <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                {isStudent ? "Your library" : "Publishing tools"}
              </div>
              <div className="mt-1.5 space-y-1">
                {isStudent ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("saved")}
                      className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "saved"
                          ? "bg-[var(--selected)] text-[var(--primary)]"
                          : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                        <span>Saved materials</span>
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        {
                          state.bookmarkedResourceIds.filter((id) =>
                            state.resources.some(
                              (r) =>
                                r.id === id &&
                                r.courseId === activeCourse?.id &&
                                r.status === "published"
                            )
                          ).length
                        }
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("recent")}
                      className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "recent"
                          ? "bg-[var(--selected)] text-[var(--primary)]"
                          : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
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
                        "flex min-h-10 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "drafts"
                          ? "bg-[var(--selected)] text-[var(--primary)]"
                          : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <FileEdit className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                        <span>Drafts</span>
                      </span>
                      {draftResourceCount > 0 && (
                        <span className="rounded-[var(--radius-sm)] bg-[var(--surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--muted)] border border-[var(--border)]">
                          {draftResourceCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-[var(--teal)] hover:bg-[var(--sage)]/60 cursor-pointer"
                    >
                      <Eye className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                      <span>Preview as student</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Footer: Demo Role Switch + Design Rationale */}
          <div className="border-t border-[var(--border)] p-4 space-y-3">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Demo role switch
              </span>
              <div
                role="group"
                aria-label="Switch between student and professor views"
                className="mt-1.5 grid grid-cols-2 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  aria-pressed={isStudent}
                  className={cn(
                    "min-h-8 rounded-[3px] font-medium transition-colors cursor-pointer",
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
                    "min-h-8 rounded-[3px] font-medium transition-colors cursor-pointer",
                    !isStudent
                      ? "bg-[var(--primary)] text-[var(--on-primary)]"
                      : "text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                  )}
                >
                  Professor
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <NavLink
                to="/design-rationale"
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1 font-medium hover:underline",
                    isActive ? "text-[var(--primary)]" : "text-[var(--muted)]"
                  )
                }
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Design rationale</span>
              </NavLink>
              <button
                type="button"
                onClick={resetDemoData}
                title="Reset demo data to initial seeded state"
                className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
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
          className="min-w-0 flex-1 px-4 py-5 pb-24 sm:px-6 md:px-8 md:py-7 md:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] md:hidden"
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
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              isActive &&
                moduleFilterPreset !== "saved" &&
                moduleFilterPreset !== "drafts"
                ? "text-[var(--primary)]"
                : "text-[var(--muted)]"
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
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              isActive ? "text-[var(--primary)]" : "text-[var(--muted)]"
            )
          }
        >
          <Megaphone className="h-5 w-5" aria-hidden="true" />
          <span>Updates</span>
          {isStudent && unreadCount > 0 && (
            <span className="absolute right-1/4 top-1.5 rounded-full bg-[var(--primary)] px-1.5 text-[10px] font-semibold text-[var(--on-primary)]">
              {unreadCount}
            </span>
          )}
        </NavLink>

        {isStudent ? (
          <button
            type="button"
            onClick={() => handleQuickFilter("saved")}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "saved"
                ? "text-[var(--primary)]"
                : "text-[var(--muted)]"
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
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "drafts"
                ? "text-[var(--primary)]"
                : "text-[var(--muted)]"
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

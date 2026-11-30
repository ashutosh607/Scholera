import { useMotionReduced } from "@/components/motion/preferences";
import { AnimatePresence, motion } from "motion/react";
import { useDialogFocus } from "@/components/common/useDialogFocus";
import { ContentTransition, AnimatedNumber, NavigationSurface } from "@/components/motion/MotionSystem";
import { scrollToTop } from "@/components/motion/scroll";
import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Brain,
  CalendarClock,
  Clock,
  Eye,
  FileEdit,
  GraduationCap,
  HelpCircle,
  Megaphone,
  Menu,
  RotateCcw,
  Info,
  X,
} from "lucide-react";
import { CourseSwitcher } from "@/components/layout/CourseSwitcher";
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const mobilePanelRef = useRef(null);
  const reduced = useMotionReduced();
  useDialogFocus(mobileNavOpen, mobilePanelRef, () => setMobileNavOpen(false));

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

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
    scrollToTop();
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

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--sidebar)] px-2.5 py-2 sm:px-4 lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink)] hover:bg-white/60 cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="hidden min-[360px]:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold leading-none text-[var(--ink)]">
              Scholera
            </span>
            <CourseSwitcher
              courses={state.courses}
              activeCourse={activeCourse}
              onSelectCourse={setActiveCourseId}
              variant="compact"
              label="Select course"
            />
          </div>
        </div>

        <div
          role="group"
          aria-label="Demo role switch"
          className="inline-flex shrink-0 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[12px] sm:text-[13px]"
        >
          <button
            type="button"
            onClick={() => setRole("student")}
            aria-pressed={isStudent}
            className={cn(
              "min-h-9 rounded-[6px] px-2 sm:px-2.5 font-medium cursor-pointer transition-colors duration-150",
              isStudent
                ? "bg-[var(--primary)] text-[var(--on-primary)]"
                : "text-[var(--body)]"
            )}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setRole("professor")}
            aria-pressed={!isStudent}
            className={cn(
              "min-h-9 rounded-[6px] px-2 sm:px-2.5 font-medium cursor-pointer transition-colors duration-150",
              !isStudent
                ? "bg-[var(--primary)] text-[var(--on-primary)]"
                : "text-[var(--body)]"
            )}
          >
            Prof
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Slide-over Navigation Drawer */}
      <AnimatePresence>
      {mobileNavOpen && (
        <NavigationSurface
          className="fixed inset-0 z-50 flex overflow-hidden lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Course navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#243247]/30 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside ref={mobilePanelRef} tabIndex={-1} className="relative z-10 flex w-[272px] max-w-[85vw] flex-col justify-between border-r border-[var(--border)] bg-[var(--sidebar)] overflow-y-auto">
            <div className="p-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-[14.5px] font-semibold leading-tight text-[var(--ink)]">
                      Scholera
                    </div>
                    <div className="text-[12px] font-medium text-[var(--muted)]">
                      CourseFlow
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-white/60 hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-5">
                <div>
                  <div className="px-2.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                    Course
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    <NavLink
                      to="/modules"
                      onClick={() => {
                        if (["saved", "recent", "drafts"].includes(moduleFilterPreset)) {
                          setModuleFilterPreset("byModule");
                        }
                        setMobileNavOpen(false);
                      }}
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-10 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                          isActive && !["saved", "recent", "drafts"].includes(moduleFilterPreset)
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60"
                        )
                      }
                    >
                      <BookOpen className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Modules</span>
                    </NavLink>
                    <NavLink
                      to="/announcements"
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60"
                        )
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Megaphone className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Announcements</span>
                      </span>
                      {isStudent && unreadCount > 0 && (
                        <span className="rounded-full bg-[var(--soft-blue)] px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[var(--accent)]">
                          <AnimatedNumber value={unreadCount} initialAnimation={false} />
                        </span>
                      )}
                    </NavLink>
                    <NavLink
                      to="/clarifications"
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60"
                        )
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <HelpCircle className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Clarifications</span>
                      </span>
                      {clarificationBadgeCount > 0 && (
                        <span className="rounded-full bg-[var(--soft-blue)] px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[var(--accent)]">
                          <AnimatedNumber value={clarificationBadgeCount} initialAnimation={false} />
                        </span>
                      )}
                    </NavLink>

                    {isStudent ? (
                      <>
                        <NavLink
                          to="/my-learning"
                          onClick={() => setMobileNavOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                              isActive
                                ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                                : "text-[var(--sidebar-text)] hover:bg-white/60"
                            )
                          }
                        >
                          <span className="flex items-center gap-2.5">
                            <Brain className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>My Learning</span>
                          </span>
                        </NavLink>
                        <NavLink
                          to="/study-plan"
                          onClick={() => setMobileNavOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                              isActive
                                ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                                : "text-[var(--sidebar-text)] hover:bg-white/60"
                            )
                          }
                        >
                          <span className="flex items-center gap-2.5">
                            <CalendarClock className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Study Plan</span>
                          </span>
                        </NavLink>
                        <NavLink
                          to="/assessments"
                          onClick={() => setMobileNavOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                              isActive
                                ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                                : "text-[var(--sidebar-text)] hover:bg-white/60"
                            )
                          }
                        >
                          <span className="flex items-center gap-2.5">
                            <Award className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Assessments</span>
                          </span>
                        </NavLink>
                      </>
                    ) : (
                      <NavLink
                        to="/learning-insights"
                        onClick={() => setMobileNavOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                            isActive
                              ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                              : "text-[var(--sidebar-text)] hover:bg-white/60"
                          )
                        }
                      >
                        <span className="flex items-center gap-2.5">
                          <BarChart3 className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Learning Insights</span>
                        </span>
                      </NavLink>
                    )}
                  </div>
                </div>

                <div>
                  <div className="px-2.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                    {isStudent ? "Your Library" : "Publishing Tools"}
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {isStudent ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            handleQuickFilter("saved");
                            setMobileNavOpen(false);
                          }}
                          className={cn(
                            "flex min-h-10 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium cursor-pointer",
                            location.pathname === "/modules" && moduleFilterPreset === "saved"
                              ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                              : "text-[var(--sidebar-text)] hover:bg-white/60"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <Bookmark className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Saved materials</span>
                          </span>
                          {savedCount > 0 && (
                            <span className="text-[12px] font-medium tabular-nums text-[var(--muted)]">
                              <AnimatedNumber value={savedCount} initialAnimation={false} />
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleQuickFilter("recent");
                            setMobileNavOpen(false);
                          }}
                          className={cn(
                            "flex min-h-10 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium cursor-pointer",
                            location.pathname === "/modules" && moduleFilterPreset === "recent"
                              ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                              : "text-[var(--sidebar-text)] hover:bg-white/60"
                          )}
                        >
                          <Clock className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Recently opened</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <NavLink
                          to="/assessments"
                          onClick={() => setMobileNavOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "relative flex min-h-10 items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium",
                              isActive
                                ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                                : "text-[var(--sidebar-text)] hover:bg-white/60"
                            )
                          }
                        >
                          <span className="flex items-center gap-2.5">
                            <Award className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Assessments</span>
                          </span>
                        </NavLink>
                        <button
                          type="button"
                          onClick={() => {
                            handleQuickFilter("drafts");
                            setMobileNavOpen(false);
                          }}
                          className={cn(
                            "flex min-h-10 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium cursor-pointer",
                            location.pathname === "/modules" && moduleFilterPreset === "drafts"
                              ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                              : "text-[var(--sidebar-text)] hover:bg-white/60"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <FileEdit className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Drafts</span>
                          </span>
                          {draftResourceCount > 0 && (
                            <span className="text-[12px] font-semibold tabular-nums text-[var(--muted)]">
                              {draftResourceCount}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRole("student");
                            setMobileNavOpen(false);
                          }}
                          className="flex min-h-10 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-[14px] font-medium text-[var(--sidebar-text)] hover:bg-white/60 cursor-pointer"
                        >
                          <Eye className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Preview as student</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--border)] p-4 flex items-center justify-between text-[13px]">
              <NavLink
                to="/design-rationale"
                onClick={() => setMobileNavOpen(false)}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--body)] hover:text-[var(--ink)]"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Design rationale</span>
              </NavLink>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleReset();
                }}
                className="inline-flex items-center gap-1 font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </aside>
        </NavigationSurface>
      )}
      </AnimatePresence>

      <div className="app-frame flex w-full">
        {/* Desktop Sidebar (~225px Linear/Notion workspace rail) */}
        <aside
          aria-label="Course navigation"
          className="hidden lg:flex lg:w-[225px] course-sidebar lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[var(--border)] lg:bg-[var(--sidebar)] lg:min-h-dvh lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto"
        >
          <div className="p-4">
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-1 py-0.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold leading-tight tracking-tight text-[var(--ink)]">
                  Scholera
                </div>
                <div className="text-[12px] font-medium text-[var(--muted)]">
                  CourseFlow
                </div>
              </div>
            </div>

            {/* Course Selector */}
            <div className="mt-3.5">
              <CourseSwitcher
                courses={state.courses}
                activeCourse={activeCourse}
                onSelectCourse={setActiveCourseId}
                variant="sidebar"
                label="Current course"
              />
            </div>

            {/* Course Navigation */}
            <div className="mt-5">
              <div className="px-2.5 text-[11.5px] font-semibold tracking-[0.04em] text-[var(--muted)]">
                Course
              </div>
              <nav className="mt-1.5 space-y-0.5" aria-label="Main sections">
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
                      "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                      isActive &&
                        moduleFilterPreset !== "saved" &&
                        moduleFilterPreset !== "recent" &&
                        moduleFilterPreset !== "drafts"
                        ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                        : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive &&
                        moduleFilterPreset !== "saved" &&
                        moduleFilterPreset !== "recent" &&
                        moduleFilterPreset !== "drafts" && (
                          <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                          />
                        )}
                      <span className="flex items-center gap-2.5">
                        <BookOpen className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Modules</span>
                      </span>
                    </>
                  )}
                </NavLink>

                <NavLink
                  to="/announcements"
                  className={({ isActive }) =>
                    cn(
                      "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                      isActive
                        ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                        : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Megaphone className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Announcements</span>
                      </span>
                      {isStudent && unreadCount > 0 && (
                        <span className="rounded-full bg-[var(--soft-blue)] px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[var(--accent)]">
                          <AnimatedNumber value={unreadCount} initialAnimation={false} />
                        </span>
                      )}
                    </>
                  )}
                </NavLink>

                <NavLink
                  to="/clarifications"
                  className={({ isActive }) =>
                    cn(
                      "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                      isActive
                        ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                        : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <HelpCircle className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Clarifications</span>
                      </span>
                      {clarificationBadgeCount > 0 && (
                        <span className="rounded-full bg-[var(--soft-blue)] px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[var(--accent)]">
                          <AnimatedNumber value={clarificationBadgeCount} initialAnimation={false} />
                        </span>
                      )}
                    </>
                  )}
                </NavLink>

                {isStudent ? (
                  <>
                    <NavLink
                      to="/my-learning"
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                            />
                          )}
                          <span className="flex items-center gap-2.5">
                            <Brain className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>My Learning</span>
                          </span>
                        </>
                      )}
                    </NavLink>
                    <NavLink
                      to="/study-plan"
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                            />
                          )}
                          <span className="flex items-center gap-2.5">
                            <CalendarClock className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Study Plan</span>
                          </span>
                        </>
                      )}
                    </NavLink>
                    <NavLink
                      to="/assessments"
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="sidebar-active"
                              transition={{ duration: reduced ? 0 : 0.22, ease: [0.2, 0, 0, 1] }}
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                            />
                          )}
                          <span className="flex items-center gap-2.5">
                            <Award className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                            <span>Assessments</span>
                          </span>
                        </>
                      )}
                    </NavLink>
                  </>
                ) : (
                  <NavLink
                    to="/learning-insights"
                    className={({ isActive }) =>
                      cn(
                        "relative flex min-h-9 items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                        isActive
                          ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                          />
                        )}
                        <span className="flex items-center gap-2.5">
                          <BarChart3 className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Learning Insights</span>
                        </span>
                      </>
                    )}
                  </NavLink>
                )}
              </nav>
            </div>

            {/* Role-specific Quick Links */}
            <div className="mt-6">
              <div className="px-2.5 text-[11.5px] font-semibold tracking-[0.04em] text-[var(--muted)]">
                {isStudent ? "Your Library" : "Publishing Tools"}
              </div>
              <div className="mt-1.5 space-y-0.5">
                {isStudent ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("saved")}
                      className={cn(
                        "relative flex min-h-9 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "saved"
                          ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                      )}
                    >
                      {location.pathname === "/modules" && moduleFilterPreset === "saved" && (
                        <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Bookmark className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Saved materials</span>
                      </span>
                      {savedCount > 0 && (
                        <span className="text-[12px] font-medium tabular-nums text-[var(--muted)]">
                          <AnimatedNumber value={savedCount} initialAnimation={false} />
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("recent")}
                      className={cn(
                        "relative flex min-h-9 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "recent"
                          ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                      )}
                    >
                      {location.pathname === "/modules" && moduleFilterPreset === "recent" && (
                        <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Clock className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Recently opened</span>
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <NavLink
                      to="/assessments"
                      className={({ isActive }) =>
                        cn(
                          "relative flex min-h-9 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                          isActive
                            ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                            : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                        )
                      }
                    >
                      {location.pathname === "/assessments" && (
                        <motion.span
                          layoutId="sidebar-active"
                          transition={{ duration: reduced ? 0 : 0.22, ease: [0.2, 0, 0, 1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Award className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Assessments</span>
                      </span>
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => handleQuickFilter("drafts")}
                      className={cn(
                        "relative flex min-h-9 w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer",
                        location.pathname === "/modules" && moduleFilterPreset === "drafts"
                          ? "bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                          : "text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)]"
                      )}
                    >
                      {location.pathname === "/modules" && moduleFilterPreset === "drafts" && (
                        <motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <FileEdit className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Drafts</span>
                      </span>
                      {draftResourceCount > 0 && (
                        <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[var(--ink)]">
                          {draftResourceCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      className="flex min-h-9 w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-[13.5px] font-medium text-[var(--sidebar-text)] hover:bg-white/60 hover:text-[var(--ink)] cursor-pointer transition-colors duration-150"
                    >
                      <Eye className="h-[16px] w-[16px]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Preview as student</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Footer: Avatar + Demo Role Switch + Design Rationale */}
          <div className="border-t border-[var(--border)] p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[11.5px] font-semibold text-[var(--primary)] border border-[var(--border)]"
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
                  "min-h-8 rounded-[6px] font-medium transition-colors duration-150 cursor-pointer",
                  isStudent
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--body)] hover:bg-[var(--surface-muted)]"
                )}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole("professor")}
                aria-pressed={!isStudent}
                className={cn(
                  "min-h-8 rounded-[6px] font-medium transition-colors duration-150 cursor-pointer",
                  !isStudent
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--body)] hover:bg-[var(--surface-muted)]"
                )}
              >
                Professor
              </button>
            </div>

            <div className="flex items-center justify-between pt-0.5 text-[12.5px]">
              <NavLink
                to="/design-rationale"
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1 font-medium hover:underline",
                    isActive ? "text-[var(--accent)]" : "text-[var(--body)]"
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
          className="workspace min-w-0 flex-1 bg-[var(--canvas)] px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:py-8 lg:pb-12"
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
            <ContentTransition identity={`${location.pathname}:${state.role}:${activeCourse?.id}`}>{children}</ContentTransition>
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
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium",
              isActive &&
                moduleFilterPreset !== "saved" &&
                moduleFilterPreset !== "drafts"
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--body)]"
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
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium",
              isActive ? "text-[var(--accent)] font-semibold" : "text-[var(--body)]"
            )
          }
        >
          <Megaphone className="h-5 w-5" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <span>Updates</span>
            {isStudent && unreadCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10.5px] font-semibold leading-none text-[var(--on-primary)] tabular-nums">
                <AnimatedNumber value={unreadCount} initialAnimation={false} />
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
              isActive ? "text-[var(--accent)] font-semibold" : "text-[var(--body)]"
            )
          }
        >
          <HelpCircle className="h-5 w-5" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <span>Clarify</span>
            {clarificationBadgeCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10.5px] font-semibold leading-none text-[var(--on-primary)] tabular-nums">
                <AnimatedNumber value={clarificationBadgeCount} initialAnimation={false} />
              </span>
            )}
          </span>
        </NavLink>

        {isStudent ? (
          <button
            type="button"
            onClick={() => handleQuickFilter("saved")}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "saved"
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--body)]"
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
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium cursor-pointer",
              location.pathname === "/modules" && moduleFilterPreset === "drafts"
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--body)]"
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

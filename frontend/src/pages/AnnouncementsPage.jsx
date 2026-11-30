import { scrollToElement } from "@/components/motion/scroll";
import { MotionList } from "@/components/motion/MotionSystem";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { AnnouncementItem } from "@/components/announcements/AnnouncementItem";
import { AnnouncementsOverview } from "@/components/announcements/AnnouncementsOverview";
import { AnnouncementComposerModal } from "@/components/announcements/AnnouncementComposerModal";
import { ResourcePassport } from "@/components/resources/ResourcePassport";
import { PrepPackDrawer } from "@/components/modules/PrepPackDrawer";
import { ClassReadinessDrawer } from "@/components/progress/ClassReadinessDrawer";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getAnnouncementImpact } from "@/utils/learningEngine";
import {
  getAnnouncementStats,
  getCorrectionAckStats,
  getCourseStudents,
} from "@/utils/progress";

export function AnnouncementsPage() {
  const {
    state,
    activeCourse,
    getLinkedFactsForEntity,
    markAnnouncementRead,
    recordAnnouncementOpen,
    toggleAnnouncementAcknowledge,
    acknowledgeCorrection,
    recordAccess,
  } = useCourseFlow();

  const isStudent = state.role === "student";
  const courseId = activeCourse?.id;

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [passportResource, setPassportResource] = useState(null);
  const [activePrepPack, setActivePrepPack] = useState(null);
  const [correctionDrawerState, setCorrectionDrawerState] = useState({
    open: false,
    correctionId: "",
  });

  const courseStudents = useMemo(
    () => getCourseStudents(state, courseId),
    [state, courseId]
  );

  const courseAnnouncements = useMemo(() => {
    return state.announcements
      .filter((a) => {
        if (a.courseId !== courseId) return false;
        if (isStudent && a.status !== "published") return false;
        return true;
      })
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.publishedAt) - new Date(a.publishedAt);
      });
  }, [state.announcements, courseId, isStudent]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courseAnnouncements.filter((a) => {
      if (isStudent) {
        if (activeTab === "unread" && state.readAnnouncementIds.includes(a.id)) return false;
        if (activeTab === "important" && !a.pinned && a.priority !== "important") return false;
        if (
          activeTab === "corrections" &&
          a.category !== "deadline_change" &&
          !a.factChangeId &&
          getLinkedFactsForEntity("announcement", a.id).every((f) => f.fact.revision <= 1)
        ) {
          return false;
        }
        if (activeTab === "action" && !a.requiresAcknowledgement && !a.prepPackId) return false;
      } else {
        if (activeTab === "all" && a.status !== "published") return false;
        if (activeTab === "drafts" && a.status !== "draft") return false;
        if (
          activeTab === "corrections" &&
          a.category !== "deadline_change" &&
          !a.factChangeId
        ) {
          return false;
        }
      }

      if (q) {
        const hay = `${a.title} ${a.message} ${a.author} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    courseAnnouncements,
    activeTab,
    isStudent,
    searchQuery,
    state.readAnnouncementIds,
    getLinkedFactsForEntity,
  ]);

  const tabs = isStudent
    ? [
        { id: "all", label: "All", count: courseAnnouncements.length },
        {
          id: "unread",
          label: "Unread",
          count: courseAnnouncements.filter(
            (a) => !state.readAnnouncementIds.includes(a.id)
          ).length,
        },
        {
          id: "important",
          label: "Important",
          count: courseAnnouncements.filter((a) => a.pinned || a.priority === "important")
            .length,
        },
        {
          id: "corrections",
          label: "Corrections",
          count: courseAnnouncements.filter(
            (a) =>
              a.category === "deadline_change" ||
              a.factChangeId ||
              getLinkedFactsForEntity("announcement", a.id).some((f) => f.fact.revision > 1)
          ).length,
        },
        {
          id: "action",
          label: "Action required",
          count: courseAnnouncements.filter(
            (a) => a.requiresAcknowledgement || a.prepPackId
          ).length,
        },
      ]
    : [
        {
          id: "all",
          label: "Published",
          count: courseAnnouncements.filter((a) => a.status === "published").length,
        },
        {
          id: "drafts",
          label: "Drafts",
          count: courseAnnouncements.filter((a) => a.status === "draft").length,
        },
        {
          id: "corrections",
          label: "Corrections",
          count: courseAnnouncements.filter(
            (a) => a.category === "deadline_change" || a.factChangeId
          ).length,
        },
      ];

  const handleFocusAnnouncement = (annId) => {
    setActiveTab("all");
    setSearchQuery("");
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      scrollToElement(document.getElementById(`announcement-${annId}`), {
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }, 60);
  };

  return (
    <div className="space-y-5">
      {/* Compact Header matching ModulesPage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[13px] text-[var(--muted)]">
            <span className="hidden sm:inline">My courses</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="font-medium text-[var(--ink)]">{activeCourse?.code}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">Announcements</span>
          </div>

          <span className="inline-flex shrink-0 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[13px] font-medium text-[var(--muted)]">
            Week 14 of 15
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              Announcements
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {activeCourse?.title} ·{" "}
              {isStudent
                ? "Official updates, class preparations, and deadline corrections"
                : `Communicate with ${activeCourse?.enrolledCount ?? 200} enrolled demo students`}
            </p>
          </div>

          {!isStudent && (
            <Button
              onClick={() => {
                setEditingDraft(null);
                setComposerOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New announcement</span>
            </Button>
          )}
        </div>
      </div>

      {/* Search */}
      <SearchField
        id="announcement-search"
        label="Search announcements"
        placeholder="Search course announcements, deadlines, or topics..."
        value={searchQuery}
        onChange={setSearchQuery}
      />

      {/* Tabs */}
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Announcement filters"
      />

      {/* Two-Column Content Grid (~74% Feed / ~26% Contextual Sidebar) */}
      <div className="announcements-grid">
        <AnnouncementsOverview
          role={state.role}
          courseId={courseId}
          announcements={courseAnnouncements}
          readAnnouncementIds={state.readAnnouncementIds}
          facts={state.facts}
          factLinks={state.factLinks}
          resources={state.resources}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenResource={(res) => setPassportResource(res)}
          onFocusAnnouncement={handleFocusAnnouncement}
        />

        <div className="announcements-main min-w-0 space-y-4">
          <p className="text-[12.5px] text-[var(--muted)]">
            {!isStudent
              ? activeTab === "drafts"
                ? "Draft announcements stay hidden from students until published."
                : "Published posts are immediately visible to students and track simulated read/acknowledgement counts."
              : activeTab === "unread"
              ? "Showing announcements you have not yet marked as read."
              : activeTab === "important"
              ? "Showing pinned or high-priority notices from your instructor."
              : activeTab === "corrections"
              ? "Showing schedule or deadline corrections synced from the Freshness Layer."
              : activeTab === "action"
              ? "Showing posts that request your acknowledgement or include a Preparation Pack."
              : "Showing all course announcements, sorted newest and pinned first."}
          </p>

          {/* Feed */}
          {filteredAnnouncements.length === 0 ? (
            <EmptyState
              title={
                courseAnnouncements.length === 0
                  ? `No announcements yet in ${activeCourse?.code}`
                  : "No matching announcements"
              }
              description={
                courseAnnouncements.length === 0
                  ? isStudent
                    ? "Your professor has not posted any announcements for this course yet."
                    : "Create an announcement to share updates, preparation readings, or schedule changes."
                  : "Try clearing your search or switching to the All tab."
              }
              action={
                !isStudent && courseAnnouncements.length === 0 ? (
                  <Button
                    onClick={() => {
                      setEditingDraft(null);
                      setComposerOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Create first announcement</span>
                  </Button>
                ) : searchQuery || activeTab !== "all" ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveTab("all");
                    }}
                  >
                    Show all announcements
                  </Button>
                ) : null
              }
            />
          ) : (
            <MotionList identity={filteredAnnouncements.map(a => a.id).join(":")} className="space-y-4">
          {filteredAnnouncements.map((ann) => {
            const allLinkedIds = ann.linkedResourceIds || [];
            const linkedResources = allLinkedIds
              .map((id) =>
                state.resources.find(
                  (r) => r.id === id && r.courseId === courseId && (!isStudent || (r.status === "published" && state.modules.some(m => m.id === r.moduleId && m.status === "published")))
                )
              )
              .filter(Boolean);
            const unavailableResourceCount = Math.max(
              0,
              allLinkedIds.length - linkedResources.length
            );

            const prepPack = ann.prepPackId
              ? state.prepPacks.find(
                  (p) => p.id === ann.prepPackId && (!isStudent || p.status !== "draft")
                ) || null
              : null;

            const linkedFacts = getLinkedFactsForEntity("announcement", ann.id);
            const annStats = !isStudent ? getAnnouncementStats(ann, courseStudents, state) : null;
            let correctionInfo = null;
            if (!isStudent) {
              const targetChange =
                (ann.factChangeId
                  ? state.factChanges.find((c) => c.id === ann.factChangeId)
                  : null) ||
                linkedFacts.find((item) => item.latestChange && item.fact.revision > 1)
                  ?.latestChange ||
                null;
              if (targetChange) {
                const targetFact = state.facts.find((f) => f.id === targetChange.factId) || null;
                const linkedFactResIds = state.factLinks
                  .filter((l) => l.factId === targetChange.factId && l.entityType === "resource")
                  .map((l) => l.entityId);
                correctionInfo = {
                  change: targetChange,
                  stats: getCorrectionAckStats(
                    targetChange,
                    targetFact,
                    linkedFactResIds,
                    courseStudents
                  ),
                };
              }
            }

            return (
              <AnnouncementItem
                key={ann.id}
                announcement={ann}
                role={state.role}
                isRead={state.readAnnouncementIds.includes(ann.id)}
                isAcknowledged={state.acknowledgedAnnouncementIds.includes(ann.id)}
                linkedResources={linkedResources}
                unavailableResourceCount={unavailableResourceCount}
                linkedFacts={linkedFacts}
                prepPack={prepPack}
                stats={annStats}
                correctionInfo={correctionInfo}
                impact={isStudent ? getAnnouncementImpact(state, ann, "demo-student") : null}
                acknowledgedCorrections={state.acknowledgedCorrections}
                onToggleRead={markAnnouncementRead}
                onToggleAcknowledge={toggleAnnouncementAcknowledge}
                onAcknowledgeCorrection={acknowledgeCorrection}
                onOpenCorrectionStats={(changeId) =>
                  setCorrectionDrawerState({ open: true, correctionId: changeId })
                }
                onOpenResource={(res) => {
                  if (isStudent) {
                    recordAnnouncementOpen(ann.id);
                    recordAccess(res.id, "open");
                  }
                  setPassportResource(res);
                }}
                onOpenPrepPack={(pack) => {
                  if (isStudent) recordAnnouncementOpen(ann.id);
                  setActivePrepPack(pack);
                }}
                onEditDraft={(draft) => {
                  setEditingDraft(draft);
                  setComposerOpen(true);
                }}
              />
            );
          })}
            </MotionList>
          )}
        </div>
      </div>

      {/* Shared Announcement Composer Modal */}
      <AnnouncementComposerModal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingDraft(null);
        }}
        courseId={courseId}
        initialDraft={editingDraft}
      />

      {/* Resource Passport Drawer */}
      <ResourcePassport
        open={Boolean(passportResource)}
        onClose={() => setPassportResource(null)}
        resource={
          passportResource
            ? state.resources.find((r) => r.id === passportResource.id) || passportResource
            : null
        }
        onSelectResource={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
      />

      {/* Prep Pack Drawer */}
      <PrepPackDrawer
        open={Boolean(activePrepPack)}
        onClose={() => setActivePrepPack(null)}
        prepPack={activePrepPack}
        onOpenResource={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
      />

      {/* Professor Correction Acknowledgement & Class Readiness Drawer */}
      {!isStudent && (
        <ClassReadinessDrawer
          open={correctionDrawerState.open}
          onClose={() => setCorrectionDrawerState({ open: false, correctionId: "" })}
          initialTab="corrections"
          initialCorrectionId={correctionDrawerState.correctionId}
          course={activeCourse}
          students={courseStudents}
          modules={state.modules.filter((m) => m.courseId === courseId && m.status === "published")}
          resources={state.resources.filter((r) => r.courseId === courseId)}
          prepPacks={state.prepPacks.filter((p) => p.courseId === courseId)}
          facts={state.facts}
          factLinks={state.factLinks}
          factChanges={state.factChanges}
          announcements={courseAnnouncements.filter((a) => a.status === "published")}
          onOpenResource={(r) => setPassportResource(r)}
        />
      )}
    </div>
  );
}

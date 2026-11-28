import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { AnnouncementItem } from "@/components/announcements/AnnouncementItem";
import { AnnouncementComposerModal } from "@/components/announcements/AnnouncementComposerModal";
import { ResourcePassport } from "@/components/resources/ResourcePassport";
import { PrepPackDrawer } from "@/components/modules/PrepPackDrawer";
import { useCourseFlow } from "@/store/useCourseFlow";

export function AnnouncementsPage() {
  const {
    state,
    activeCourse,
    getLinkedFactsForEntity,
    markAnnouncementRead,
    toggleAnnouncementAcknowledge,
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

  return (
    <div className="space-y-5">
      {/* Compact Header matching ModulesPage */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
            <span>My courses</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[var(--ink)]">{activeCourse?.code}</span>
            <span aria-hidden="true">/</span>
            <span>Announcements</span>
          </div>

          <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]">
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
                : `Communicate with ${activeCourse?.enrolledCount || 200} enrolled demo students`}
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
        <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
          {filteredAnnouncements.map((ann) => {
            const allLinkedIds = ann.linkedResourceIds || [];
            const linkedResources = allLinkedIds
              .map((id) =>
                state.resources.find(
                  (r) => r.id === id && (!isStudent || r.status === "published")
                )
              )
              .filter(Boolean);
            const unavailableResourceCount = Math.max(
              0,
              allLinkedIds.length - linkedResources.length
            );

            const prepPack = ann.prepPackId
              ? state.prepPacks.find((p) => p.id === ann.prepPackId) || null
              : null;

            const linkedFacts = getLinkedFactsForEntity("announcement", ann.id);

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
                onToggleRead={markAnnouncementRead}
                onToggleAcknowledge={toggleAnnouncementAcknowledge}
                onOpenResource={(res) => {
                  if (isStudent) recordAccess(res.id, "open");
                  setPassportResource(res);
                }}
                onOpenPrepPack={(pack) => setActivePrepPack(pack)}
                onEditDraft={(draft) => {
                  setEditingDraft(draft);
                  setComposerOpen(true);
                }}
              />
            );
          })}
        </div>
      )}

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
          recordAccess(r.id, "open");
          setPassportResource(r);
        }}
      />
    </div>
  );
}

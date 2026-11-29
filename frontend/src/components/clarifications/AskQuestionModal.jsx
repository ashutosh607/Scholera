import { useMemo, useState } from "react";
import { AlertCircle, BookOpen } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import {
  DIFFICULTY_CATEGORIES,
  getAnchorGuideForFormat,
  getPublishedClarificationsForResource,
} from "@/utils/learningRepair";

function AskQuestionBody({
  courseId,
  initialResource = null,
  initialModuleId = "",
  onSubmitted,
  onClose,
}) {
  const { state, submitDifficultyReport } = useCourseFlow();

  const publishedModules = useMemo(
    () =>
      (state.modules || [])
        .filter((m) => m.courseId === courseId && m.status === "published")
        .sort((a, b) => a.number - b.number),
    [state.modules, courseId]
  );

  const publishedModuleIds = useMemo(
    () => new Set(publishedModules.map((m) => m.id)),
    [publishedModules]
  );

  const publishedResources = useMemo(
    () =>
      (state.resources || []).filter(
        (r) =>
          r.courseId === courseId &&
          r.status === "published" &&
          publishedModuleIds.has(r.moduleId)
      ),
    [state.resources, courseId, publishedModuleIds]
  );

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("concept");
  const [moduleId, setModuleId] = useState(
    initialResource?.moduleId || initialModuleId || ""
  );
  const [resourceId, setResourceId] = useState(initialResource?.id || "");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const filteredResources = useMemo(() => {
    if (!moduleId) return publishedResources;
    return publishedResources.filter((r) => r.moduleId === moduleId);
  }, [publishedResources, moduleId]);

  const selectedResource = useMemo(
    () => publishedResources.find((r) => r.id === resourceId) || null,
    [publishedResources, resourceId]
  );

  const existingSharedForResource = useMemo(
    () =>
      selectedResource
        ? getPublishedClarificationsForResource(state, selectedResource.id)
        : [],
    [state, selectedResource]
  );

  const anchorGuide = getAnchorGuideForFormat(
    selectedResource?.formatKey || selectedResource?.fileType || "pdf"
  );

  const handleModuleChange = (nextModuleId) => {
    setModuleId(nextModuleId);
    if (nextModuleId && resourceId) {
      const stillMatches = publishedResources.some(
        (r) => r.id === resourceId && r.moduleId === nextModuleId
      );
      if (!stillMatches) setResourceId("");
    }
  };

  const handleResourceChange = (nextResId) => {
    setResourceId(nextResId);
    if (nextResId) {
      const res = publishedResources.find((r) => r.id === nextResId);
      if (res && !moduleId) setModuleId(res.moduleId);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Please add a short question title.");
      return;
    }
    try {
      const res = submitDifficultyReport({
        courseId,
        moduleId: moduleId || null,
        resourceId: resourceId || null,
        title: title.trim(),
        category,
        location: location.trim() || "General",
        note: note.trim(),
      });
      if (!res.ok) {
        setError(res.error || "Unable to submit question.");
        return;
      }
      onSubmitted?.(res.report);
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save question. Your text is preserved.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-[13px] text-[var(--muted)]">
        Describe what you are struggling with so your professor can provide a relevant explanation. Avoid including sensitive personal information.
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] px-3 py-2 text-sm font-medium text-[var(--error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="ask-q-title" className="block text-[13px] font-medium text-[var(--ink)]">
          Question title <span className="text-[var(--error)]">*</span>
        </label>
        <input
          id="ask-q-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Why does Dijkstra fail on negative edge weights?"
          className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="ask-q-category" className="block text-[13px] font-medium text-[var(--ink)]">
            Question category
          </label>
          <select
            id="ask-q-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
          >
            {DIFFICULTY_CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ask-q-module" className="block text-[13px] font-medium text-[var(--ink)]">
            Module (optional)
          </label>
          <select
            id="ask-q-module"
            value={moduleId}
            onChange={(e) => handleModuleChange(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
          >
            <option value="">General course question</option>
            {publishedModules.map((m) => (
              <option key={m.id} value={m.id}>
                Week {String(m.number).padStart(2, "0")} · {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="ask-q-resource" className="block text-[13px] font-medium text-[var(--ink)]">
            Learning resource (optional)
          </label>
          <select
            id="ask-q-resource"
            value={resourceId}
            onChange={(e) => handleResourceChange(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
          >
            <option value="">None (general question)</option>
            {filteredResources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} (v{r.version || 1})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ask-q-location" className="block text-[13px] font-medium text-[var(--ink)]">
            Page, slide, timestamp, or section (optional)
          </label>
          <input
            id="ask-q-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={selectedResource ? anchorGuide.placeholder : "e.g., Lecture 14 or Section 2"}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      {existingSharedForResource.length > 0 && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--primary)]/25 bg-[var(--selected)] px-3 py-2 text-[13px] text-[var(--ink)]">
          <div className="flex items-center gap-1.5 font-medium text-[var(--primary)]">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Your professor has already clarified {existingSharedForResource.length}{" "}
              {existingSharedForResource.length === 1 ? "question" : "questions"} about this material:
            </span>
          </div>
          <ul className="mt-1 list-disc pl-5 text-[12px] text-[var(--muted)]">
            {existingSharedForResource.slice(0, 2).map((clr) => (
              <li key={clr.id}>{clr.title}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label htmlFor="ask-q-description" className="block text-[13px] font-medium text-[var(--ink)]">
          Question description <span className="text-[var(--error)]">*</span>
        </label>
        <textarea
          id="ask-q-description"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Explain the concept, step, or instruction that is unclear..."
          className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-3 text-sm text-[var(--ink)]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Submit question</Button>
      </div>
    </form>
  );
}

export function AskQuestionModal({
  open,
  onClose,
  courseId,
  initialResource = null,
  initialModuleId = "",
  onSubmitted,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ask a question"
      subtitle="Submit a general course question or link it to a specific learning material"
      maxWidth="max-w-xl"
    >
      <AskQuestionBody
        key={`${courseId}-${initialResource?.id || "general"}-${open}`}
        courseId={courseId}
        initialResource={initialResource}
        initialModuleId={initialModuleId}
        onSubmitted={onSubmitted}
        onClose={onClose}
      />
    </Modal>
  );
}

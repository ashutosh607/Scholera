import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Eye, Search } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { FileTile } from "@/components/common/FileTile";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatFactDate } from "@/utils/format";
import { evaluatePublishingHealth } from "@/utils/learningRepair";

function PrepPackEditorBody({
  courseId,
  modules = [],
  defaultModuleId = "",
  initialPack = null,
  onPublished,
  onClose,
}) {
  const { state, saveOrPublishPrepPack } = useCourseFlow();

  const existingPrepFact = initialPack?.prepFactId
    ? state.facts.find((f) => f.id === initialPack.prepFactId) || null
    : null;

  const initialReqIds = useMemo(
    () => Array.from(new Set(initialPack?.requiredResourceIds || [])),
    [initialPack]
  );
  const initialOptIds = useMemo(() => {
    const reqSet = new Set(initialReqIds);
    return Array.from(new Set((initialPack?.resourceIds || []).filter((id) => !reqSet.has(id))));
  }, [initialPack, initialReqIds]);

  const [title, setTitle] = useState(initialPack?.title || "");
  const [moduleId, setModuleId] = useState(
    initialPack?.moduleId || defaultModuleId || modules[0]?.id || ""
  );
  const [subtitle, setSubtitle] = useState(initialPack?.subtitle || "Class preparation pack");
  const [instructions, setInstructions] = useState(initialPack?.instructions || "");
  const [prepDeadline, setPrepDeadline] = useState(existingPrepFact?.value || "");
  const [requiredIds, setRequiredIds] = useState(initialReqIds);
  const [optionalIds, setOptionalIds] = useState(initialOptIds);
  const [estimatedOverride, setEstimatedOverride] = useState(
    initialPack?.estimatedMinutes ? String(initialPack.estimatedMinutes) : ""
  );
  const [resourceFilter, setResourceFilter] = useState("");
  const [previewAsStudent, setPreviewAsStudent] = useState(false);
  const [error, setError] = useState("");

  const courseResources = useMemo(
    () => state.resources.filter((r) => r.courseId === courseId),
    [state.resources, courseId]
  );

  const visiblePickerResources = useMemo(() => {
    const q = resourceFilter.trim().toLowerCase();
    return [...courseResources]
      .filter((r) => {
        if (!q) return true;
        return `${r.title} ${r.originalFilename}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aInMod = a.moduleId === moduleId ? 0 : 1;
        const bInMod = b.moduleId === moduleId ? 0 : 1;
        if (aInMod !== bInMod) return aInMod - bInMod;
        return (a.order || 0) - (b.order || 0);
      });
  }, [courseResources, resourceFilter, moduleId]);

  const requiredResourceObjs = useMemo(
    () => requiredIds.map((id) => courseResources.find((r) => r.id === id)).filter(Boolean),
    [requiredIds, courseResources]
  );
  const optionalResourceObjs = useMemo(
    () => optionalIds.map((id) => courseResources.find((r) => r.id === id)).filter(Boolean),
    [optionalIds, courseResources]
  );

  const computedMinutes = requiredResourceObjs.reduce(
    (sum, r) => sum + (typeof r.estimatedMinutes === "number" ? r.estimatedMinutes : 0),
    0
  );
  const missingEstimateCount = requiredResourceObjs.filter(
    (r) => typeof r.estimatedMinutes !== "number" || r.estimatedMinutes <= 0
  ).length;
  const draftSelectedCount = [...requiredResourceObjs, ...optionalResourceObjs].filter(
    (r) => r.status === "draft"
  ).length;

  const toggleRequired = (id) => {
    setRequiredIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setOptionalIds((prev) => prev.filter((x) => x !== id));
  };

  const toggleOptional = (id) => {
    setOptionalIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setRequiredIds((prev) => prev.filter((x) => x !== id));
  };

  const handleSave = (targetStatus) => {
    if (!title.trim()) {
      setError("Please enter a preparation pack title.");
      return;
    }
    if (!moduleId) {
      setError("Please select an associated module.");
      return;
    }

    setError("");
    try {
      const saved = saveOrPublishPrepPack({
        id: initialPack?.id,
        courseId,
        moduleId,
        title: title.trim(),
        subtitle: subtitle.trim(),
        instructions: instructions.trim(),
        prepDeadline: prepDeadline || undefined,
        requiredResourceIds: requiredIds,
        optionalResourceIds: optionalIds,
        estimatedMinutes: estimatedOverride ? Number(estimatedOverride) : computedMinutes,
        status: targetStatus,
      });
      if (targetStatus === "published") {
        onPublished?.({ id: saved?.packId, moduleId });
      }
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save preparation pack.");
    }
  };

  if (previewAsStudent) {
    const studentVisibleReq = requiredResourceObjs.filter((r) => r.status === "published");
    const studentVisibleOpt = optionalResourceObjs.filter((r) => r.status === "published");
    const displayMinutes = estimatedOverride ? Number(estimatedOverride) : computedMinutes;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--primary)]">
            Student preview (unpublished drafts are hidden automatically)
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setPreviewAsStudent(false)}
          >
            Back to editor
          </Button>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--powder)] bg-[var(--mist)] p-4 space-y-2">
          <div className="text-[12px] font-medium text-[var(--primary)]">
            Prepare for your next class{prepDeadline ? ` · ${formatFactDate(prepDeadline)}` : ""}
          </div>
          <h3 className="text-[18px] font-semibold text-[var(--ink)]">
            {title || "Untitled preparation pack"}
          </h3>
          <p className="text-sm text-[var(--muted)]">
            {instructions || "Your professor has selected these materials to help you prepare for the upcoming lecture."}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--muted)] tabular-nums">
            <span>{studentVisibleReq.length} required readings</span>
            {studentVisibleOpt.length > 0 && <span>· {studentVisibleOpt.length} optional</span>}
            <span>· {displayMinutes} min estimated</span>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-[13px] font-semibold text-[var(--muted)]">
            Required preparation ({studentVisibleReq.length})
          </h4>
          {studentVisibleReq.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No published required materials selected yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
              {studentVisibleReq.map((r) => (
                <div key={r.id} className="flex items-center gap-2.5 px-3 py-2 text-sm">
                  <FileTile type={r.fileType} size="sm" />
                  <span className="font-medium text-[var(--ink)]">{r.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {(() => {
        const health = evaluatePublishingHealth({
          kind: "prepPack",
          title,
          estimatedMinutes: Number(estimatedOverride || 0),
          instructions,
        });
        if (health.healthy) return null;
        return (
          <div className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-2 text-[12px] text-[var(--correction)] space-y-0.5">
            <p className="font-semibold">Publishing health check</p>
            {health.warnings.map((w) => (
              <p key={w}>• {w}</p>
            ))}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
          <Button variant="outline" onClick={() => setPreviewAsStudent(false)}>
            Edit details
          </Button>
          <Button variant="outline" onClick={() => handleSave("draft")}>
            Save as draft
          </Button>
          <Button onClick={() => handleSave("published")}>
            Publish preparation pack
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      id="prep-pack-editor-form"
      onSubmit={(e) => {
        e.preventDefault();
        handleSave("published");
      }}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[13px] text-[var(--muted)]">
        <span>
          Select existing published readings from modules so students study key items without duplicating files.
        </span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => setPreviewAsStudent(true)}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Preview as student</span>
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="prep-title" className="block text-[13px] font-medium text-[var(--ink)]">
            Preparation title <span className="text-[var(--error)]">*</span>
          </label>
          <input
            id="prep-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Week 08 Preparation: Rotations & AVL Trees"
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            required
          />
        </div>

        <div>
          <label htmlFor="prep-mod" className="block text-[13px] font-medium text-[var(--ink)]">
            Associated module
          </label>
          <select
            id="prep-mod"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
          >
            {modules
              .slice()
              .sort((a, b) => a.number - b.number)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  Week {String(m.number).padStart(2, "0")} · {m.title} ({m.status})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="prep-date" className="block text-[13px] font-medium text-[var(--ink)]">
            Preparation target date (optional)
          </label>
          <input
            id="prep-date"
            type="date"
            value={prepDeadline}
            onChange={(e) => setPrepDeadline(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="prep-subtitle" className="block text-[13px] font-medium text-[var(--ink)]">
            Short topic focus
          </label>
          <input
            id="prep-subtitle"
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g., Shortest Paths & MST"
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
        <div>
          <label htmlFor="prep-minutes" className="block text-[13px] font-medium text-[var(--ink)]">
            Estimated study duration (min)
          </label>
          <input
            id="prep-minutes"
            type="number"
            min={1}
            max={300}
            value={estimatedOverride}
            onChange={(e) => setEstimatedOverride(e.target.value)}
            placeholder={`Calculated from required (${computedMinutes} min)`}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="prep-instructions" className="block text-[13px] font-medium text-[var(--ink)]">
          Preparation instructions
        </label>
        <textarea
          id="prep-instructions"
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Explain what students should read or understand before class..."
          className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
        />
      </div>

      {/* Resource Selector */}
      <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--ink)]">
            Select learning materials ({requiredIds.length} required · {optionalIds.length} optional)
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] text-[var(--muted)] tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Calculated: {computedMinutes} min
              {missingEstimateCount > 0 ? ` (${missingEstimateCount} missing estimate)` : ""}
            </span>
          </span>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter materials for preparation pack"
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            placeholder="Filter materials by title or filename..."
            className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] pl-8 pr-3 text-sm text-[var(--ink)]"
          />
        </div>

        {draftSelectedCount > 0 && (
          <p className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2.5 py-1.5 text-[12px] text-[var(--correction)]">
            {draftSelectedCount} selected {draftSelectedCount === 1 ? "item is" : "items are"} currently Draft — students will not see unpublished drafts until published.
          </p>
        )}

        <div className="max-h-56 divide-y divide-[var(--border)] overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)]">
          {visiblePickerResources.map((r) => {
            const isReq = requiredIds.includes(r.id);
            const isOpt = optionalIds.includes(r.id);
            return (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <FileTile type={r.fileType} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--ink)]">{r.title}</div>
                    <div className="truncate text-[12px] text-[var(--muted)] tabular-nums">
                      {r.status === "draft" ? "Draft · " : ""}
                      {r.estimatedMinutes ? `${r.estimatedMinutes} min` : "No duration"}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <label className="flex items-center gap-1 cursor-pointer text-[var(--ink)]">
                    <input
                      type="checkbox"
                      checked={isReq}
                      onChange={() => toggleRequired(r.id)}
                      className="accent-[var(--primary)]"
                    />
                    <span>Required</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer text-[var(--muted)]">
                    <input
                      type="checkbox"
                      checked={isOpt}
                      onChange={() => toggleOptional(r.id)}
                      className="accent-[var(--primary)]"
                    />
                    <span>Optional</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {requiredIds.length === 0 && (
        <p className="text-[12px] text-[var(--muted)]">
          Note: With zero required readings selected, students will see no required completion count until a required item is included.
        </p>
      )}

      {(() => {
        const health = evaluatePublishingHealth({
          kind: "prepPack",
          title,
          estimatedMinutes: Number(estimatedOverride || 0),
          instructions,
        });
        if (health.healthy) return null;
        return (
          <div className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-2 text-[12px] text-[var(--correction)] space-y-0.5">
            <p className="font-semibold">Publishing health check</p>
            {health.warnings.map((w) => (
              <p key={w}>• {w}</p>
            ))}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="outline" onClick={() => handleSave("draft")}>
          Save as draft
        </Button>
        <Button type="submit">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Publish preparation pack</span>
        </Button>
      </div>
    </form>
  );
}

export function PrepPackEditorModal({
  open,
  onClose,
  courseId,
  modules = [],
  defaultModuleId = "",
  initialPack = null,
  onPublished,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialPack ? "Edit class preparation pack" : "Create class preparation pack"}
      subtitle="Curate existing module materials into a guided lecture preparation checklist"
      maxWidth="max-w-2xl"
    >
      <PrepPackEditorBody
        key={`${initialPack?.id || "new"}-${defaultModuleId}-${open}`}
        courseId={courseId}
        modules={modules}
        defaultModuleId={defaultModuleId}
        initialPack={initialPack}
        onPublished={onPublished}
        onClose={onClose}
      />
    </Modal>
  );
}


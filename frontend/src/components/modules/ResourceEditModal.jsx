import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { ACADEMIC_PURPOSES, formatFactDisplayValue, getResourcePurposeLabel } from "@/utils/format";

function ResourceEditForm({
  resource,
  modules,
  linkedFacts = [],
  onSave,
  onOpenFactEditor,
  onClose,
}) {
  const [title, setTitle] = useState(resource.title || "");
  const [moduleId, setModuleId] = useState(resource.moduleId || "");
  const [purpose, setPurpose] = useState(
    resource.purpose ||
      ACADEMIC_PURPOSES.find((p) => p.label === getResourcePurposeLabel(resource))?.value ||
      "reading"
  );
  const [description, setDescription] = useState(resource.description || "");
  const [whyItMatters, setWhyItMatters] = useState(resource.whyItMatters || "");
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    resource.estimatedMinutes ? String(resource.estimatedMinutes) : ""
  );
  const [required, setRequired] = useState(Boolean(resource.required));
  const [error, setError] = useState("");

  const primaryFact = linkedFacts[0]?.fact || null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Resource title is required.");
      return;
    }
    onSave(resource.id, {
      title: title.trim(),
      moduleId,
      purpose,
      description: description.trim(),
      whyItMatters: whyItMatters.trim(),
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : undefined,
      required,
    });
    onClose();
  };

  return (
    <form id="resource-edit-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--error)]">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="res-edit-title" className="block text-[13px] font-medium text-[var(--ink)]">
          Resource title <span className="text-[var(--error)]">*</span>
        </label>
        <input
          id="res-edit-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="res-edit-module" className="block text-[13px] font-medium text-[var(--ink)]">
            Module location
          </label>
          <select
            id="res-edit-module"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          >
            {modules
              .slice()
              .sort((a, b) => a.number - b.number)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {String(m.number).padStart(2, "0")} — {m.title}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="res-edit-purpose" className="block text-[13px] font-medium text-[var(--ink)]">
            Academic purpose
          </label>
          <select
            id="res-edit-purpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          >
            {ACADEMIC_PURPOSES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="res-edit-mins" className="block text-[13px] font-medium text-[var(--ink)]">
            Estimated study time (min)
          </label>
          <input
            id="res-edit-mins"
            type="number"
            min={1}
            max={300}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
            placeholder="e.g., 15"
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <span>Required for course completion</span>
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="res-edit-why" className="block text-[13px] font-medium text-[var(--ink)]">
          Academic guidance / why it matters (optional)
        </label>
        <input
          id="res-edit-why"
          type="text"
          value={whyItMatters}
          onChange={(e) => setWhyItMatters(e.target.value)}
          placeholder="Brief study priority note for students"
          className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

      <div>
        <label htmlFor="res-edit-desc" className="block text-[13px] font-medium text-[var(--ink)]">
          Description (optional)
        </label>
        <textarea
          id="res-edit-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
        />
      </div>

      {onOpenFactEditor && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[13px]">
          <div className="min-w-0">
            <span className="font-semibold text-[var(--ink)]">
              Course information / deadline
            </span>
            <p className="text-[var(--muted)]">
              {primaryFact
                ? `${primaryFact.label}: ${formatFactDisplayValue(primaryFact, primaryFact.value, false)}`
                : "No submission deadline or synchronized course fact attached yet."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onClose();
              onOpenFactEditor(resource);
            }}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{primaryFact ? "Edit deadline" : "Add deadline"}</span>
          </Button>
        </div>
      )}
    </form>
  );
}

export function ResourceEditModal({
  open,
  onClose,
  resource,
  modules = [],
  linkedFacts = [],
  onSave,
  onOpenFactEditor,
}) {
  if (!resource) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit or move resource"
      subtitle={resource.originalFilename}
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="resource-edit-form">
            Save changes
          </Button>
        </>
      }
    >
      <ResourceEditForm
        key={`${resource.id}-${open}`}
        resource={resource}
        modules={modules}
        linkedFacts={linkedFacts}
        onSave={onSave}
        onOpenFactEditor={onOpenFactEditor}
        onClose={onClose}
      />
    </Modal>
  );
}

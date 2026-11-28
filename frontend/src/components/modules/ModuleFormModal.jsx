import { useEffect, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";

export function ModuleFormModal({
  open,
  onClose,
  mode = "create",
  initialModule = null,
  suggestedNumber = 1,
  onSubmit,
}) {
  const [title, setTitle] = useState("");
  const [number, setNumber] = useState(suggestedNumber);
  const [objective, setObjective] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("published");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialModule) {
      setTitle(initialModule.title || "");
      setNumber(initialModule.number || 1);
      setObjective(initialModule.objective || "");
      setDescription(initialModule.description || "");
      setStatus(initialModule.status || "published");
    } else {
      setTitle("");
      setNumber(suggestedNumber);
      setObjective("");
      setDescription("");
      setStatus("published");
    }
    setError("");
  }, [open, mode, initialModule, suggestedNumber]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Module title is required.");
      return;
    }
    onSubmit({
      title: title.trim(),
      number: Number(number) || suggestedNumber,
      objective: objective.trim(),
      description: description.trim(),
      status,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "edit" ? "Edit module" : "Create module"}
      subtitle={
        mode === "edit"
          ? "Update module details or visibility."
          : "Add a structured module to organize course readings and labs."
      }
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="module-form">
            {mode === "edit" ? "Save changes" : "Create module"}
          </Button>
        </>
      }
    >
      <form id="module-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--error)]">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-1">
            <label htmlFor="mod-number" className="block text-xs font-medium text-[var(--ink)]">
              Week / #
            </label>
            <input
              id="mod-number"
              type="number"
              min={1}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="mod-title" className="block text-xs font-medium text-[var(--ink)]">
              Module title <span className="text-[var(--error)]">*</span>
            </label>
            <input
              id="mod-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dynamic Programming"
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="mod-objective" className="block text-xs font-medium text-[var(--ink)]">
            Learning objective (optional)
          </label>
          <input
            id="mod-objective"
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="What students should understand after this module"
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>

        <div>
          <label htmlFor="mod-desc" className="block text-xs font-medium text-[var(--ink)]">
            Description (optional)
          </label>
          <textarea
            id="mod-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief context for students"
            className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--ink)]">Visibility</span>
          <div className="mt-1.5 flex gap-3">
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
              <input
                type="radio"
                name="mod-status"
                value="published"
                checked={status === "published"}
                onChange={() => setStatus("published")}
                className="accent-[var(--primary)]"
              />
              <span>Published (visible to students)</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
              <input
                type="radio"
                name="mod-status"
                value="draft"
                checked={status === "draft"}
                onChange={() => setStatus("draft")}
                className="accent-[var(--primary)]"
              />
              <span>Draft (hidden)</span>
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}

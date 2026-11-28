import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";

function ModuleFormBody({ mode, initialModule, suggestedNumber, onSubmit, onClose }) {
  const [title, setTitle] = useState(
    mode === "edit" && initialModule ? initialModule.title || "" : ""
  );
  const [number, setNumber] = useState(
    mode === "edit" && initialModule ? initialModule.number || 1 : suggestedNumber
  );
  const [objective, setObjective] = useState(
    mode === "edit" && initialModule ? initialModule.objective || "" : ""
  );
  const [description, setDescription] = useState(
    mode === "edit" && initialModule ? initialModule.description || "" : ""
  );
  const [status, setStatus] = useState(
    mode === "edit" && initialModule ? initialModule.status || "published" : "published"
  );
  const [error, setError] = useState("");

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
    <form id="module-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--error)]">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-1">
          <label htmlFor="mod-number" className="block text-[13px] font-medium text-[var(--ink)]">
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
          <label htmlFor="mod-title" className="block text-[13px] font-medium text-[var(--ink)]">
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
        <label htmlFor="mod-objective" className="block text-[13px] font-medium text-[var(--ink)]">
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
        <label htmlFor="mod-desc" className="block text-[13px] font-medium text-[var(--ink)]">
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
        <span className="block text-[13px] font-medium text-[var(--ink)]">Visibility</span>
        <div className="mt-1.5 flex flex-wrap gap-3">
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
  );
}

export function ModuleFormModal({
  open,
  onClose,
  mode = "create",
  initialModule = null,
  suggestedNumber = 1,
  onSubmit,
}) {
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
      <ModuleFormBody
        key={`${mode}-${initialModule?.id || "new"}-${open}`}
        mode={mode}
        initialModule={initialModule}
        suggestedNumber={suggestedNumber}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </Modal>
  );
}

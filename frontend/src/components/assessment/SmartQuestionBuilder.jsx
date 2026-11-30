import { useState } from "react";
import {
  Sparkles,
  ClipboardCopy,
  UploadCloud,
  PenTool,
  X,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManualQuestionEditor } from "@/components/assessment/ManualQuestionEditor";
import { SmartPasteImporter } from "@/components/assessment/SmartPasteImporter";
import { AiQuestionGenerator } from "@/components/assessment/AiQuestionGenerator";
import { FileUrlImporter } from "@/components/assessment/FileUrlImporter";
import { cn } from "@/lib/utils";

const CREATION_METHODS = [
  {
    id: "ai",
    title: "Generate with AI",
    badge: "Fastest",
    description: "Synthesize curriculum-aligned practice questions and 4-stage hints from course materials.",
    icon: Sparkles,
    colorClass: "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/40",
  },
  {
    id: "paste",
    title: "Smart Copy & Paste",
    badge: "Popular",
    description: "Paste questions directly from ChatGPT, Gemini, Word, or Google Docs with instant auto-parsing.",
    icon: ClipboardCopy,
    colorClass: "bg-[var(--soft-blue)] text-[var(--accent)] border-[var(--border)]",
  },
  {
    id: "import",
    title: "Import Link or Document",
    badge: "CSV / PDF / URL",
    description: "Upload existing question banks from CSV, PDF, Word documents, or web links.",
    icon: UploadCloud,
    colorClass: "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40",
  },
  {
    id: "manual",
    title: "Create Manually",
    badge: "Precise",
    description: "Write single-choice, multiple-choice, or True/False questions with the full editor and hint ladder.",
    icon: PenTool,
    colorClass: "bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-900/40",
  },
];

export function SmartQuestionBuilder({
  courseId = "cs201",
  concepts = [],
  resources = [],
  onQuestionsCreated,
  onClose,
  initialMethod = null,
}) {
  const [selectedMethod, setSelectedMethod] = useState(initialMethod);

  const handleCreated = (questions) => {
    const list = Array.isArray(questions) ? questions : [questions];
    onQuestionsCreated(list);
    onClose?.();
  };

  return (
    <div className="flex flex-col max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
      {/* Sticky Pinned Header with Title and Cross Button */}
      <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 shrink-0 bg-[var(--surface)]">
        <div className="flex items-center gap-3 min-w-0">
          {selectedMethod && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSelectedMethod(null)}
              aria-label="Back to methods"
              className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--ink)] truncate">
              {selectedMethod
                ? CREATION_METHODS.find((m) => m.id === selectedMethod)?.title
                : "Create Questions"}
            </h2>
            <p className="text-xs text-[var(--muted)] truncate">
              {selectedMethod
                ? CREATION_METHODS.find((m) => m.id === selectedMethod)?.description
                : "Choose how you would like to build or import questions for this course."}
            </p>
          </div>
        </div>

        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close builder"
            className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full shrink-0 ml-2"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Screen 1: Four Method Cards Selection */}
        {!selectedMethod ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CREATION_METHODS.map((method) => {
              const Icon = method.icon;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setSelectedMethod(method.id)}
                  className="group relative flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-all hover:border-[var(--accent)] hover:shadow-md cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl border", method.colorClass)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--muted)]">
                        {method.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                        {method.title}
                      </h3>
                      <p className="text-xs text-[var(--body)] mt-1 leading-relaxed">
                        {method.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center text-xs font-semibold text-[var(--accent)]">
                    <span>Start building</span>
                    <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Screen 2: Active Creation Component */
          <div>
            {selectedMethod === "manual" && (
              <ManualQuestionEditor
                courseId={courseId}
                concepts={concepts}
                onSave={handleCreated}
                onCancel={() => setSelectedMethod(null)}
              />
            )}

            {selectedMethod === "paste" && (
              <SmartPasteImporter
                courseId={courseId}
                concepts={concepts}
                onImportComplete={handleCreated}
                onCancel={() => setSelectedMethod(null)}
              />
            )}

            {selectedMethod === "ai" && (
              <AiQuestionGenerator
                courseId={courseId}
                concepts={concepts}
                resources={resources}
                onGenerateComplete={handleCreated}
                onCancel={() => setSelectedMethod(null)}
              />
            )}

            {selectedMethod === "import" && (
              <FileUrlImporter
                courseId={courseId}
                concepts={concepts}
                onImportComplete={handleCreated}
                onCancel={() => setSelectedMethod(null)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

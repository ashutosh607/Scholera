import { useState, useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Search,
  Plus,
  X,
  BookOpen,
  GitBranch,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { checkPrerequisiteAllowed } from "@/utils/learningEngine";
import { cn } from "@/lib/utils";

export function LearningPathView({ onClose, embedded = false }) {
  const { state, updateConceptPrerequisites, resetCourseLearningPath } = useCourseFlow();
  const courseId = state.activeCourseId;
  const courseConcepts = useMemo(
    () => (state.concepts || []).filter((c) => c.courseId === courseId),
    [state.concepts, courseId]
  );

  const [search, setSearch] = useState("");
  const [selectedConceptId, setSelectedConceptId] = useState(
    courseConcepts[0]?.id || ""
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);

  const selectedConcept =
    courseConcepts.find((c) => c.id === selectedConceptId) || courseConcepts[0];

  const filteredConcepts = useMemo(() => {
    if (!search.trim()) return courseConcepts;
    const q = search.toLowerCase();
    return courseConcepts.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.shortLabel && c.shortLabel.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [courseConcepts, search]);

  // Current prerequisites of the selected topic
  const currentPrereqs = useMemo(() => {
    if (!selectedConcept) return [];
    const ids = selectedConcept.prerequisiteIds || [];
    return ids.map((id) => courseConcepts.find((c) => c.id === id)).filter(Boolean);
  }, [selectedConcept, courseConcepts]);

  // Topics that require this selected topic as prior knowledge (unlocked next)
  const unlocksTopics = useMemo(() => {
    if (!selectedConcept) return [];
    return courseConcepts.filter((c) =>
      (c.prerequisiteIds || []).includes(selectedConcept.id)
    );
  }, [selectedConcept, courseConcepts]);

  // Handle adding a prerequisite
  const handleAddPrereq = (prereqId) => {
    if (!selectedConcept) return;
    setErrorMsg("");
    setSuccessMsg("");

    const prereqConcept = courseConcepts.find((c) => c.id === prereqId);
    if (!prereqConcept) return;

    // Check allowance
    const check = checkPrerequisiteAllowed(state.concepts || [], selectedConcept.id, prereqId);
    if (!check.allowed) {
      setErrorMsg(
        check.reason ||
          `You cannot add "${prereqConcept.title}" as a prerequisite for "${selectedConcept.title}" because it creates a circular learning loop.`
      );
      return;
    }

    try {
      const nextPrereqs = [...(selectedConcept.prerequisiteIds || []), prereqId];
      updateConceptPrerequisites(selectedConcept.id, nextPrereqs);
      setSuccessMsg(
        `Added "${prereqConcept.shortLabel || prereqConcept.title}" as recommended prior knowledge.`
      );
    } catch (err) {
      setErrorMsg(err.message || "Failed to update learning path.");
    }
  };

  // Handle removing a prerequisite
  const handleRemovePrereq = (prereqId) => {
    if (!selectedConcept) return;
    setErrorMsg("");
    setSuccessMsg("");
    const prereqConcept = courseConcepts.find((c) => c.id === prereqId);

    try {
      const nextPrereqs = (selectedConcept.prerequisiteIds || []).filter((id) => id !== prereqId);
      updateConceptPrerequisites(selectedConcept.id, nextPrereqs);
      setSuccessMsg(
        `Removed "${prereqConcept?.shortLabel || prereqConcept?.title || 'topic'}" from prerequisites.`
      );
    } catch (err) {
      setErrorMsg(err.message || "Failed to remove prerequisite.");
    }
  };

  // AI-assisted learning path suggestions
  const handleSuggestPrerequisites = () => {
    setErrorMsg("");
    // Pedagogical heuristics based on data structures curriculum
    const suggestions = [];
    courseConcepts.forEach((c) => {
      const current = c.prerequisiteIds || [];
      if (c.id === "cpt-cs201-avl" && !current.includes("cpt-cs201-bst")) {
        suggestions.push({
          conceptId: c.id,
          conceptTitle: c.title,
          suggestedPrereqId: "cpt-cs201-bst",
          suggestedPrereqTitle: "Binary Search Tree Operations",
          reason: "AVL trees extend BST operations with height-balancing rotations.",
        });
      }
      if (c.id === "cpt-cs201-bst" && !current.includes("cpt-cs201-recursion")) {
        suggestions.push({
          conceptId: c.id,
          conceptTitle: c.title,
          suggestedPrereqId: "cpt-cs201-recursion",
          suggestedPrereqTitle: "Recursion & Call-Stack Tracing",
          reason: "Tree insertions, traversals, and queries depend fundamentally on recursive divide-and-conquer.",
        });
      }
      if (c.id === "cpt-cs201-graphs" && !current.includes("cpt-cs201-heaps")) {
        suggestions.push({
          conceptId: c.id,
          conceptTitle: c.title,
          suggestedPrereqId: "cpt-cs201-heaps",
          suggestedPrereqTitle: "Heaps, Priority Queues & Hashing",
          reason: "Dijkstra's shortest path algorithm relies on a priority queue for optimal O((V+E) log V) time.",
        });
      }
    });

    if (suggestions.length === 0) {
      setSuccessMsg("The current Learning Path is already optimized and logically sequenced!");
      setAiSuggestions([]);
    } else {
      setAiSuggestions(suggestions);
    }
  };

  const handleApplyAiSuggestion = (suggestion) => {
    try {
      const target = courseConcepts.find((c) => c.id === suggestion.conceptId);
      if (!target) return;
      const nextPrereqs = [...(target.prerequisiteIds || []), suggestion.suggestedPrereqId];
      updateConceptPrerequisites(target.id, nextPrereqs);
      setAiSuggestions((prev) => prev.filter((s) => s !== suggestion));
      setSuccessMsg(`Applied suggestion for ${target.shortLabel}.`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div
      className={cn(
        "space-y-6",
        !embedded &&
          "flex flex-col max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden space-y-0"
      )}
    >
      {/* Pinned Header */}
      <div
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]",
          !embedded && "px-6 py-4 shrink-0 bg-[var(--surface)]"
        )}
      >
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--soft-blue)] text-[var(--accent)]">
              <GitBranch className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--ink)]">Learning Path</h2>
              <p className="text-xs text-[var(--muted)]">
                Help students understand which topics they should learn first.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSuggestPrerequisites}
            className="text-xs gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Suggest learning path
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              resetCourseLearningPath(courseId);
              setSuccessMsg("Reset curriculum to recommended learning path.");
            }}
            className="text-xs text-[var(--muted)] hover:text-[var(--ink)] gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to default
          </Button>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close Learning Path"
              className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className={cn("space-y-6", !embedded && "flex-1 overflow-y-auto p-6")}>
        {/* Notifications */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]"
          >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Unable to set prerequisite</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--success)]/40 bg-[var(--success-bg)] p-3 text-xs text-[var(--success)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* AI Suggestions Banner */}
      {aiSuggestions && aiSuggestions.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <Sparkles className="h-4 w-4 text-amber-600" />
            <span>AI Suggested Prior Knowledge Links ({aiSuggestions.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {aiSuggestions.map((s, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-lg border border-amber-200/70 bg-white p-3 text-xs shadow-sm dark:bg-[var(--surface)] dark:border-amber-900/30"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-[var(--ink)]">
                    {s.suggestedPrereqTitle} ──→ {s.conceptTitle}
                  </div>
                  <p className="text-[var(--muted)] text-[11px] leading-relaxed">{s.reason}</p>
                </div>
                <div className="mt-2.5 flex justify-end">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => handleApplyAiSuggestion(s)}
                    className="h-7 text-xs px-2.5"
                  >
                    Accept suggestion
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Topic Selector on left, Topic Workspace on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Topic List (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--muted)]" />
            <input
              type="text"
              placeholder="Search topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredConcepts.map((concept) => {
              const isSelected = concept.id === selectedConcept?.id;
              const prereqCount = (concept.prerequisiteIds || []).length;

              return (
                <button
                  key={concept.id}
                  type="button"
                  onClick={() => {
                    setSelectedConceptId(concept.id);
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className={cn(
                    "w-full text-left rounded-lg p-2.5 transition-all cursor-pointer border",
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--soft-blue)]/50 shadow-xs"
                      : "border-transparent bg-[var(--surface-muted)]/40 hover:bg-[var(--surface-muted)]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink)] line-clamp-1">
                      {concept.shortLabel || concept.title}
                    </span>
                    <span className="text-[10px] text-[var(--muted)] shrink-0 font-medium ml-2">
                      {prereqCount === 0 ? "Foundational" : `${prereqCount} prior`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)] line-clamp-1 mt-0.5">
                    {concept.description || "Core curriculum concept"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Topic Configuration (8 cols) */}
        {selectedConcept && (
          <div className="lg:col-span-8 space-y-5">
            {/* Topic Details Card */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/20 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Selected Topic</span>
              </div>
              <h3 className="text-base font-bold text-[var(--ink)]">{selectedConcept.title}</h3>
              <p className="text-xs text-[var(--body)] leading-relaxed">
                {selectedConcept.description ||
                  "Students will be guided to master foundational topics before tackling this module."}
              </p>
            </div>

            {/* Visual Learning Path Flow Preview */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Learning Path Preview</span>
              </h4>

              <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-[var(--surface-muted)]/30 min-h-[70px]">
                {currentPrereqs.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {currentPrereqs.map((prereq) => (
                      <div
                        key={prereq.id}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--body)] shadow-2xs"
                      >
                        {prereq.shortLabel || prereq.title}
                      </div>
                    ))}
                    <ArrowRight className="h-4 w-4 text-[var(--accent)] shrink-0 mx-1" />
                  </div>
                ) : (
                  <div className="text-xs text-[var(--muted)] italic flex items-center gap-1.5">
                    <span>(Start directly — no prior requirements)</span>
                    <ArrowRight className="h-4 w-4 text-[var(--muted)] shrink-0" />
                  </div>
                )}

                {/* The Current Concept */}
                <div className="rounded-md border-2 border-[var(--accent)] bg-[var(--soft-blue)] px-3 py-1 text-xs font-bold text-[var(--accent)] shadow-xs">
                  ★ {selectedConcept.shortLabel || selectedConcept.title}
                </div>

                {unlocksTopics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ArrowRight className="h-4 w-4 text-[var(--accent)] shrink-0 mx-1" />
                    {unlocksTopics.map((next) => (
                      <div
                        key={next.id}
                        className="rounded-md border border-dashed border-[var(--border)] bg-[var(--surface)]/70 px-2 py-0.5 text-[11px] text-[var(--muted)]"
                      >
                        Unlocks: {next.shortLabel || next.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Prerequisite Management: Remove existing or Add new */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[var(--ink)] block mb-1.5">
                  Recommended Prior Knowledge (Prerequisites)
                </label>
                {currentPrereqs.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border)] p-3 text-center text-xs text-[var(--muted)]">
                    No prerequisites configured. Students can start this topic without completing other concepts first.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {currentPrereqs.map((prereq) => (
                      <div
                        key={prereq.id}
                        className="flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--soft-blue)] pl-3 pr-1.5 py-1 text-xs font-medium text-[var(--accent)]"
                      >
                        <span>{prereq.title}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePrereq(prereq.id)}
                          aria-label={`Remove ${prereq.title}`}
                          className="h-4 w-4 rounded-full flex items-center justify-center hover:bg-[var(--accent)] hover:text-white transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Prior Knowledge Picker */}
              <div>
                <label className="text-xs font-bold text-[var(--ink)] block mb-1.5">
                  Add Recommended Prior Knowledge
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {courseConcepts
                    .filter((c) => c.id !== selectedConcept.id)
                    .map((candidate) => {
                      const isAlreadyPrereq = (selectedConcept.prerequisiteIds || []).includes(
                        candidate.id
                      );
                      const check = checkPrerequisiteAllowed(
                        state.concepts || [],
                        selectedConcept.id,
                        candidate.id
                      );
                      const isCycle = !check.allowed;

                      if (isAlreadyPrereq) return null;

                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          disabled={isCycle}
                          onClick={() => handleAddPrereq(candidate.id)}
                          title={isCycle ? check.reason : `Add ${candidate.title}`}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1",
                            isCycle
                              ? "opacity-40 cursor-not-allowed border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:border-[var(--accent)] hover:bg-[var(--soft-blue)]/30 hover:text-[var(--accent)]"
                          )}
                        >
                          <Plus className="h-3 w-3" />
                          <span>{candidate.shortLabel || candidate.title}</span>
                          {isCycle && (
                            <span className="text-[9.5px] px-1 py-0.2 rounded bg-amber-100 text-amber-700 ml-1">
                              Cycle
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

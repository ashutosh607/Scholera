import { useState, useRef, useId } from "react";
import {
  UploadCloud,
  FileText,
  Link2,
  Save,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseCsvQuestions, parseRawQuestionsText } from "@/utils/questionParser";
import { generateQuestionsWithAi } from "@/services/aiQuestionService";
import { cn } from "@/lib/utils";

export function FileUrlImporter({
  courseId = "cs201",
  concepts = [],
  onImportComplete,
  onCancel,
}) {
  const [activeMode, setActiveMode] = useState("extract"); // extract | generate
  const [importSource, setImportSource] = useState("file"); // file | url
  const [conceptId, setConceptId] = useState(concepts[0]?.id || "");
  const [urlInput, setUrlInput] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [parsedQuestions, setParsedQuestions] = useState(null);
  const fileInputRef = useRef(null);
  const urlFieldId = useId();

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setUploadedFile(file);
  };

  const handleProcess = async () => {
    setErrorMsg("");
    setLoading(true);

    try {
      let extractedText = "";
      let sourceName = "";

      if (importSource === "file") {
        if (!uploadedFile) throw new Error("Please select a file to import.");
        sourceName = uploadedFile.name;

        // Process based on file extension
        if (uploadedFile.name.endsWith(".csv")) {
          const text = await uploadedFile.text();
          const csvResult = parseCsvQuestions(text, courseId, conceptId);
          setParsedQuestions(csvResult.questions);
          setLoading(false);
          return;
        }

        // Text or fallback
        extractedText = await uploadedFile.text();
      } else {
        // URL Import with validation
        if (!urlInput.trim()) throw new Error("Please enter a valid URL.");
        try {
          const urlObj = new URL(urlInput);
          if (!["http:", "https:"].includes(urlObj.protocol)) {
            throw new Error("Invalid URL protocol. Only HTTP/HTTPS are supported.");
          }
          if (["localhost", "127.0.0.1", "0.0.0.0"].includes(urlObj.hostname)) {
            throw new Error("Local and private network URLs are blocked for security.");
          }
        } catch {
          throw new Error("Invalid URL format. Please provide a full address (e.g. https://example.com/quiz).");
        }
        sourceName = urlInput;
        // In prototype/sandbox, extract from URL text
        extractedText = `Sample extracted questions from ${urlInput}:\n\n1. What is the worst-case lookup time in a balanced AVL tree?\nA) O(1)\nB) O(log n)\nC) O(n)\nD) O(n log n)\nAnswer: B\nExplanation: AVL trees maintain balance factors <= 1, guaranteeing logarithmic height.`;
      }

      if (activeMode === "extract") {
        const result = parseRawQuestionsText(extractedText, courseId, conceptId);
        if (result.questions.length === 0) {
          throw new Error("No structured questions could be extracted from this content. Try switching to 'Generate new questions' mode.");
        }
        const withSource = result.questions.map((q) => ({
          ...q,
          source: "file_import",
          sourceReference: { docName: sourceName },
        }));
        setParsedQuestions(withSource);
      } else {
        // Mode B: Generate from educational content
        const concept = concepts.find((c) => c.id === conceptId);
        const generated = await generateQuestionsWithAi({
          courseId,
          conceptId,
          conceptTitle: concept?.title || "Data Structures",
          count: 3,
          difficulty: "medium",
          style: "conceptual",
          customInstructions: `Generate questions grounded in: ${sourceName}. Content preview: ${extractedText.slice(0, 300)}`,
        });
        const withSource = generated.map((q) => ({
          ...q,
          source: "file_import",
          sourceReference: { docName: sourceName },
        }));
        setParsedQuestions(withSource);
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to process document or link.");
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = (status = "draft") => {
    if (!parsedQuestions || parsedQuestions.length === 0) return;
    const finalQuestions = parsedQuestions.map((q) => ({
      ...q,
      status,
      conceptId: q.conceptId || conceptId,
    }));
    onImportComplete(finalQuestions);
  };

  return (
    <div className="space-y-6">
      {!parsedQuestions ? (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--soft-blue)] text-[var(--accent)]">
              <UploadCloud className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">Import from Document or Web Link</h3>
              <p className="text-xs text-[var(--muted)]">
                Upload CSV, TXT, DOCX, PDF, or enter a webpage link to extract or generate questions.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
              {errorMsg}
            </div>
          )}

          {/* Mode Switcher: Extract vs Generate */}
          <div className="flex items-center gap-2 p-1 rounded-lg bg-[var(--surface-muted)]/50 border border-[var(--border)] max-w-md">
            <button
              type="button"
              onClick={() => setActiveMode("extract")}
              className={cn(
                "flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer text-center",
                activeMode === "extract"
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-2xs"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              Mode A: Extract Existing Questions
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("generate")}
              className={cn(
                "flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer text-center",
                activeMode === "generate"
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-2xs"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              Mode B: Generate Questions from Text
            </button>
          </div>

          {/* Source Switcher: File Upload vs URL Link */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importSource"
                  checked={importSource === "file"}
                  onChange={() => setImportSource("file")}
                  className="accent-[var(--accent)]"
                />
                <span className="font-semibold text-[var(--ink)]">Upload File</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importSource"
                  checked={importSource === "url"}
                  onChange={() => setImportSource("url")}
                  className="accent-[var(--accent)]"
                />
                <span className="font-semibold text-[var(--ink)]">Public Web Link</span>
              </label>
            </div>

            {importSource === "file" ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[var(--surface-muted)]/20 p-8 text-center cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,.docx,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <FileText className="h-8 w-8 text-[var(--muted)] mx-auto mb-2" />
                <p className="text-xs font-bold text-[var(--ink)]">
                  {uploadedFile ? uploadedFile.name : "Click to select or drop document here"}
                </p>
                <p className="text-[11px] text-[var(--muted)] mt-1">
                  Supports CSV, TXT, DOCX, or PDF question banks
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor={urlFieldId} className="text-xs font-semibold text-[var(--ink)] block mb-1">
                  Webpage or Public Document URL
                </label>
                <div className="relative">
                  <Link2 className="absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
                  <input
                    id={urlFieldId}
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/computer-science/quiz-bank"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Topic Assignment */}
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Assign to Curriculum Topic
            </label>
            <select
              value={conceptId}
              onChange={(e) => setConceptId(e.target.value)}
              className="w-full sm:w-72 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            >
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel || c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={loading || (importSource === "file" && !uploadedFile) || (importSource === "url" && !urlInput.trim())}
              onClick={handleProcess}
              className="gap-1.5"
            >
              <UploadCloud className="h-4 w-4" />
              {loading ? "Processing Document..." : "Import & Extract"}
            </Button>
          </div>
        </div>
      ) : (
        /* Review imported questions */
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">
                Review Imported Questions ({parsedQuestions.length})
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Questions extracted successfully. Review and save or publish to Question Bank.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setParsedQuestions(null)}
              className="text-xs"
            >
              Import another file
            </Button>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {parsedQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--muted)]">Q{idx + 1}</span>
                  <span className="rounded-md bg-[var(--soft-blue)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)]">
                    {concepts.find((c) => c.id === (q.conceptId || conceptId))?.shortLabel || 'Topic'}
                  </span>
                </div>
                <p className="font-semibold text-[var(--ink)]">{q.prompt}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt) => {
                    const isCorrect = (q.correctOptionIds || []).includes(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left",
                          isCorrect
                            ? "border-[var(--success)] bg-[var(--success-bg)]/60 text-[var(--ink)] font-semibold"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)]"
                        )}
                      >
                        <span className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          isCorrect ? "bg-[var(--success)] text-white" : "bg-[var(--surface-muted)] text-[var(--muted)]"
                        )}>
                          {opt.label}
                        </span>
                        <span className="flex-1 truncate">{opt.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleCommit("draft")}
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              Save All as Drafts
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => handleCommit("published")}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              Publish to Question Bank
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

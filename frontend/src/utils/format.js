const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Parse a YYYY-MM-DD prefix safely without local timezone day shifts.
 */
function parseDateParts(isoString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoString || "");
  if (!match) return null;
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

export function formatFactDate(isoDate) {
  if (!isoDate) return "";
  const parts = parseDateParts(isoDate);
  if (parts) {
    const month = MONTHS[parts.monthIndex] || "";
    return `${parts.day} ${month} ${parts.year}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const parts = parseDateParts(isoDate);
  if (parts) {
    const month = MONTHS[parts.monthIndex] || "";
    return `${parts.day} ${month}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function formatTimestamp(isoString) {
  return formatFactDate(isoString);
}

function formatClockTime(d) {
  const hours24 = d.getHours();
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${hours12}:${mins} ${period}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return formatFactDate(isoString);
  const datePart = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return `${datePart}, ${formatClockTime(d)}`;
}

export function formatShortDateTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return formatShortDate(isoString);
  const datePart = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${datePart}, ${formatClockTime(d)}`;
}

export function isDateFactKind(kind) {
  return !kind || kind === "deadline" || kind === "prep_date" || kind === "class_date";
}

export function formatFactDisplayValue(fact, overrideValue, short = false) {
  const val = overrideValue !== undefined ? overrideValue : fact?.value;
  if (!val) return "";
  if (!fact || isDateFactKind(fact.kind)) {
    return short ? formatShortDate(val) : formatFactDate(val);
  }
  return String(val);
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileTypeLabel(type) {
  const labels = {
    pdf: "PDF",
    slides: "Slides",
    video: "Video",
    code: "Code",
    lab: "Lab",
    reference: "Reference",
  };
  return labels[type] || "File";
}

export const FILE_FORMAT_GROUPS = [
  { key: "pdf", label: "PDF document", groupHeading: "PDF documents", tileType: "pdf" },
  { key: "presentation", label: "Presentation", groupHeading: "Presentations", tileType: "slides" },
  { key: "document", label: "Document", groupHeading: "Documents", tileType: "reference" },
  { key: "spreadsheet", label: "Spreadsheet or dataset", groupHeading: "Spreadsheets & datasets", tileType: "reference" },
  { key: "video", label: "Video", groupHeading: "Videos", tileType: "video" },
  { key: "audio", label: "Audio", groupHeading: "Audio", tileType: "video" },
  { key: "code", label: "Code", groupHeading: "Code", tileType: "code" },
  { key: "image", label: "Image", groupHeading: "Images", tileType: "reference" },
  { key: "link", label: "Link", groupHeading: "Links", tileType: "reference" },
  { key: "other", label: "Other file", groupHeading: "Other files", tileType: "reference" },
];

export const ACADEMIC_PURPOSES = [
  { value: "lecture", label: "Lecture material" },
  { value: "lab", label: "Laboratory material" },
  { value: "assignment", label: "Assignment instructions" },
  { value: "practice", label: "Practice material" },
  { value: "revision", label: "Revision resource" },
  { value: "worked_example", label: "Worked examples" },
  { value: "reading", label: "Reference reading" },
];

export function getPurposeLabel(purpose) {
  return ACADEMIC_PURPOSES.find((p) => p.value === purpose)?.label || "";
}

/** Deterministic format classification from filename + MIME type (format suggestion only, never security validation). */
export function detectFileFormat(filename = "", mimeType = "", externalUrl = "") {
  if (externalUrl) {
    return FILE_FORMAT_GROUPS.find((g) => g.key === "link");
  }
  const lower = (filename || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase();

  if (lower.endsWith(".pdf") || mime.includes("application/pdf")) {
    return FILE_FORMAT_GROUPS[0];
  }
  if (
    lower.endsWith(".ppt") ||
    lower.endsWith(".pptx") ||
    lower.endsWith(".key") ||
    lower.endsWith(".odp") ||
    mime.includes("presentation") ||
    mime.includes("powerpoint")
  ) {
    return FILE_FORMAT_GROUPS[1];
  }
  if (
    lower.endsWith(".doc") ||
    lower.endsWith(".docx") ||
    lower.endsWith(".odt") ||
    lower.endsWith(".rtf") ||
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    mime.includes("wordprocessing") ||
    mime.includes("msword") ||
    mime === "text/plain" ||
    mime === "text/markdown"
  ) {
    return FILE_FORMAT_GROUPS[2];
  }
  if (
    lower.endsWith(".xls") ||
    lower.endsWith(".xlsx") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".tsv") ||
    lower.endsWith(".ods") ||
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv"
  ) {
    return FILE_FORMAT_GROUPS[3];
  }
  if (
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mov") ||
    lower.endsWith(".mkv") ||
    mime.startsWith("video/")
  ) {
    return FILE_FORMAT_GROUPS[4];
  }
  if (
    lower.endsWith(".mp3") ||
    lower.endsWith(".wav") ||
    lower.endsWith(".ogg") ||
    lower.endsWith(".m4a") ||
    mime.startsWith("audio/")
  ) {
    return FILE_FORMAT_GROUPS[5];
  }
  if (
    lower.endsWith(".cpp") ||
    lower.endsWith(".c") ||
    lower.endsWith(".h") ||
    lower.endsWith(".hpp") ||
    lower.endsWith(".py") ||
    lower.endsWith(".ipynb") ||
    lower.endsWith(".java") ||
    lower.endsWith(".js") ||
    lower.endsWith(".jsx") ||
    lower.endsWith(".ts") ||
    lower.endsWith(".tsx") ||
    lower.endsWith(".html") ||
    lower.endsWith(".css") ||
    lower.endsWith(".json") ||
    lower.endsWith(".sql") ||
    lower.endsWith(".sh") ||
    lower.endsWith(".yaml") ||
    lower.endsWith(".yml") ||
    lower.endsWith(".xml")
  ) {
    return FILE_FORMAT_GROUPS[6];
  }
  if (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".gif") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".svg") ||
    lower.endsWith(".avif") ||
    lower.endsWith(".bmp") ||
    mime.startsWith("image/")
  ) {
    return FILE_FORMAT_GROUPS[7];
  }
  return FILE_FORMAT_GROUPS[9];
}

export function getResourceFormatMeta(resource) {
  if (!resource) return FILE_FORMAT_GROUPS[9];
  if (resource.formatKey) {
    const found = FILE_FORMAT_GROUPS.find((g) => g.key === resource.formatKey);
    if (found) return found;
  }
  if (resource.externalUrl) {
    return FILE_FORMAT_GROUPS.find((g) => g.key === "link");
  }
  const byName = detectFileFormat(resource.originalFilename || "", resource.mimeType || "");
  if (byName.key !== "other") return byName;

  if (resource.fileType === "slides") return FILE_FORMAT_GROUPS[1];
  if (resource.fileType === "video") return FILE_FORMAT_GROUPS[4];
  if (resource.fileType === "code") return FILE_FORMAT_GROUPS[6];
  if (resource.fileType === "pdf" || resource.fileType === "lab") return FILE_FORMAT_GROUPS[0];
  return FILE_FORMAT_GROUPS[9];
}

/** Simple filename-based suggestion for academic purpose (never claims semantic understanding). */
export function suggestAcademicPurpose(filename = "", formatKey = "") {
  const lower = (filename || "").toLowerCase();
  if (/\blab\b|lab[_-]?\d+/i.test(lower) || lower.includes("laboratory")) {
    return { purpose: "lab", label: "Laboratory material", uncertain: false };
  }
  if (/\bassign|homework|\bhw[_-]?\d*|submission/i.test(lower)) {
    return { purpose: "assignment", label: "Assignment instructions", uncertain: false };
  }
  if (/\brevision|\breview|\bcheat|\bexam|midterm|final/i.test(lower)) {
    return { purpose: "revision", label: "Revision resource", uncertain: false };
  }
  if (/\bpractice|exercise|problem|worksheet|drill|quiz/i.test(lower)) {
    return { purpose: "practice", label: "Practice material", uncertain: false };
  }
  if (/\bexample|worked|trace|demo|walkthrough/i.test(lower)) {
    return { purpose: "worked_example", label: "Worked examples", uncertain: false };
  }
  if (/\blecture|\bslide|\bnotes|\bweek|\bmod(ule)?/i.test(lower) || formatKey === "presentation") {
    return { purpose: "lecture", label: "Lecture material", uncertain: false };
  }
  return { purpose: "reading", label: "Reference reading", uncertain: true };
}

export function getResourcePurposeLabel(resource) {
  if (!resource) return "";
  if (resource.purpose) return getPurposeLabel(resource.purpose);
  if (resource.fileType === "lab") return "Laboratory material";
  if (resource.fileType === "slides") return "Lecture material";
  if (resource.fileType === "code") return "Worked examples";
  if (resource.fileType === "video") return "Lecture recording / walkthrough";
  return suggestAcademicPurpose(resource.originalFilename || resource.title).label;
}

export function inferFileTypeFromName(filename) {
  const lower = (filename || "").toLowerCase();
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx") || lower.endsWith(".key")) {
    return "slides";
  }
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) {
    return "video";
  }
  if (
    lower.endsWith(".cpp") ||
    lower.endsWith(".c") ||
    lower.endsWith(".py") ||
    lower.endsWith(".ipynb") ||
    lower.endsWith(".js") ||
    lower.endsWith(".java") ||
    lower.endsWith(".ts")
  ) {
    return "code";
  }
  if (lower.includes("lab")) {
    return "lab";
  }
  if (lower.endsWith(".pdf")) {
    return "pdf";
  }
  return "reference";
}

export function cleanTitleFromFilename(filename) {
  return (filename || "Untitled resource")
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function suggestModulesForFilename(filename, modules) {
  if (!filename || !modules?.length) return { suggested: null, candidates: [] };
  const lower = filename.toLowerCase();

  const numMatch = /(?:week|module|mod|w)[_ -]?0?(\d{1,2})(?!\d)/i.exec(lower);
  if (numMatch) {
    const targetNum = Number(numMatch[1]);
    const exactByNum = modules.filter((m) => m.number === targetNum);
    if (exactByNum.length === 1) {
      return { suggested: exactByNum[0], candidates: exactByNum };
    }
  }

  const tokens = lower
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(
      (t) =>
        t.length >= 3 &&
        !["pdf", "pptx", "ppt", "docx", "doc", "txt", "mp4", "notes", "slides", "week"].includes(t)
    );

  const scored = [];
  for (const mod of modules) {
    const titleLower = mod.title.toLowerCase();
    const descLower = (mod.description || "").toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (titleLower.includes(token)) score += 2;
      if (descLower.includes(token)) score += 1;
    }
    if (score > 0) {
      scored.push({ mod, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  if (scored.length === 0) return { suggested: null, candidates: [] };
  const topScore = scored[0].score;
  const topMatches = scored.filter((s) => s.score === topScore).map((s) => s.mod);
  if (topMatches.length === 1) {
    return { suggested: topMatches[0], candidates: topMatches };
  }
  return { suggested: null, candidates: topMatches.slice(0, 4) };
}

export function suggestModuleForFilename(filename, modules) {
  return suggestModulesForFilename(filename, modules).suggested;
}

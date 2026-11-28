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
    lower.endsWith(".js") ||
    lower.endsWith(".java") ||
    lower.endsWith(".ts")
  ) {
    return "code";
  }
  if (lower.includes("lab")) {
    return "lab";
  }
  if (lower.endsWith(".url") || lower.endsWith(".html")) {
    return "reference";
  }
  return "pdf";
}

export function cleanTitleFromFilename(filename) {
  return (filename || "Untitled resource")
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function suggestModuleForFilename(filename, modules) {
  if (!filename || !modules?.length) return null;
  const tokens = filename
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((t) => t.length >= 3);

  let best = null;
  let bestScore = 0;

  for (const mod of modules) {
    const titleLower = mod.title.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (titleLower.includes(token)) score += 2;
      if ((mod.description || "").toLowerCase().includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = mod;
    }
  }

  return bestScore > 0 ? best : null;
}

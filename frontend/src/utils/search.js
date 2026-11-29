import { FILE_FORMAT_GROUPS, getFileTypeLabel, getPurposeLabel, getResourceFormatMeta } from "./format";

/**
 * Multi-token, case-insensitive course search with deterministic relevance ranking.
 * Exact title/filename matches rank first, followed by prefix, phrase, and token matches.
 */
export function searchCourseResources({
  resources,
  query,
  moduleMap,
  publishedAnnouncements = [],
}) {
  const trimmed = (query || "").trim().toLowerCase();
  if (!trimmed) {
    return resources.map((r) => ({ resource: r, score: 0 }));
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);

  const annByResource = new Map();
  for (const ann of publishedAnnouncements) {
    for (const rId of ann.linkedResourceIds || []) {
      const existing = annByResource.get(rId) || "";
      annByResource.set(rId, `${existing} ${ann.title} ${ann.message}`.toLowerCase());
    }
  }

  const scored = [];

  for (const r of resources) {
    const titleLower = (r.title || "").toLowerCase();
    const fileLower = (r.originalFilename || "").toLowerCase();
    const mod = moduleMap.get(r.moduleId);
    const modText = mod
      ? `week ${mod.number} module ${mod.number} ${mod.title} ${mod.objective || ""}`.toLowerCase()
      : "";
    const tagsText = (r.tags || []).join(" ").toLowerCase();
    const purposeText = getPurposeLabel(r.purpose).toLowerCase();
    const descText = `${r.description || ""} ${r.whyItMatters || ""}`.toLowerCase();
    const annText = annByResource.get(r.id) || "";

    const fullHaystack = `${titleLower} ${fileLower} ${tagsText} ${purposeText} ${modText} ${descText} ${annText}`;

    // Every token must match somewhere in the resource's searchable context
    const allMatch = tokens.every((tok) => fullHaystack.includes(tok));
    if (!allMatch) continue;

    let score = 0;
    if (fileLower === trimmed || titleLower === trimmed) score += 120;
    else if (titleLower.startsWith(trimmed) || fileLower.startsWith(trimmed)) score += 70;
    else if (titleLower.includes(trimmed) || fileLower.includes(trimmed)) score += 40;

    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 15;
      if (fileLower.includes(tok)) score += 12;
      if (tagsText.includes(tok)) score += 8;
      if (modText.includes(tok)) score += 6;
      if (descText.includes(tok)) score += 3;
      if (annText.includes(tok)) score += 2;
    }

    scored.push({ resource: r, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const modA = moduleMap.get(a.resource.moduleId)?.number ?? 999;
    const modB = moduleMap.get(b.resource.moduleId)?.number ?? 999;
    if (modA !== modB) return modA - modB;
    return (a.resource.order || 0) - (b.resource.order || 0);
  });

  return scored;
}

const TYPE_GROUP_ORDER = ["lab", "pdf", "slides", "code", "video", "reference"];

export function groupResourcesByType(resources) {
  const groupsMap = new Map();
  for (const r of resources) {
    const key = r.fileType || "pdf";
    if (!groupsMap.has(key)) groupsMap.set(key, []);
    groupsMap.get(key).push(r);
  }

  return TYPE_GROUP_ORDER.filter((type) => groupsMap.has(type)).map((type) => ({
    type,
    label: getFileTypeLabel(type),
    items: groupsMap.get(type),
  }));
}

/**
 * Organizes module resources into clear display groups by actual detected format without duplicating items
 * or altering the canonical teaching sequence (`resource.order`).
 */
export function groupResourcesForModule(resources) {
  const groupsMap = new Map();
  for (const res of resources || []) {
    const fmt = getResourceFormatMeta(res);
    if (!groupsMap.has(fmt.key)) groupsMap.set(fmt.key, []);
    groupsMap.get(fmt.key).push(res);
  }

  return FILE_FORMAT_GROUPS.filter((g) => groupsMap.has(g.key)).map((g) => ({
    key: g.key,
    label: g.groupHeading,
    tileType: g.tileType,
    items: groupsMap.get(g.key),
  }));
}

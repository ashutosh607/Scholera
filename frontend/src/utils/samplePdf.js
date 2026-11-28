/**
 * Pure-JS multi-page PDF 1.4 generator for seeded demo materials.
 * Produces valid PDF Blobs with readable text so inline preview and downloads
 * serve genuine files with accurate byte sizes.
 */
function escapePdfText(str) {
  return String(str)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function createSamplePdfBlob(pages) {
  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const fontObjId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
  );
  const boldFontObjId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"
  );

  const pageObjIds = [];
  const pagesPlaceholderId = addObject("");

  for (const pageLines of pages) {
    const streamLines = ["BT", "/F2 16 Tf", "56 740 Td"];
    pageLines.forEach((line, idx) => {
      if (idx === 0) {
        streamLines.push(`(${escapePdfText(line)}) Tj`);
        streamLines.push("/F1 11 Tf");
        streamLines.push("0 -28 Td");
      } else {
        streamLines.push(`(${escapePdfText(line)}) Tj`);
        streamLines.push("0 -18 Td");
      }
    });
    streamLines.push("ET");
    const streamContent = streamLines.join("\n");
    const contentObjId = addObject(
      `<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream`
    );
    const pageObjId = addObject(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontObjId} 0 R /F2 ${boldFontObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    pageObjIds.push(pageObjId);
  }

  objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageObjIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageObjIds.length} >>`;

  const catalogObjId = addObject(
    `<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`
  );

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function createSeededResourceBlob(resource) {
  if (resource.id === "res-lab-7") {
    return createSamplePdfBlob([
      [
        "CS201: Data Structures & Algorithms — Lab 7",
        "Topic: AVL Trees & Tree Traversal Handout (Week 8)",
        "Instructor: Prof. Sharma",
        "",
        "Objectives:",
        "1. Implement LL, RR, LR, and RL rotations in C++ or Python.",
        "2. Verify balance factors after sequential insertions and deletions.",
        "3. Compare in-order and level-order traversal outputs.",
        "",
        "See Page 2 for submission instructions and deadline.",
      ],
      [
        "Lab 7 — Submission Instructions (Page 2)",
        "",
        "Original Handout Notice:",
        "Submission Deadline: 30 Nov 2026, 11:59 PM IST",
        "",
        "Deliverables:",
        "- avl_tree.cpp / avl_tree.py",
        "- Test run screenshots and complexity analysis",
        "",
        "Note: Always check CourseFlow for live professor corrections.",
      ],
    ]);
  }

  if (resource.fileType === "code") {
    const code = `// ${resource.title}\n// File: ${resource.originalFilename}\n\n#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "Scholera CourseFlow — ${resource.title}" << endl;\n  return 0;\n}\n`;
    return new Blob([code], { type: "text/plain" });
  }

  if (resource.fileType === "slides") {
    const slideOutline = [
      `${resource.title} — Slide Outline`,
      `Original file: ${resource.originalFilename}`,
      "",
      "Slide 1: Learning Objectives & Context",
      "Slide 2: Core Invariants & Complexity Bounds",
      "Slide 3: Worked Trace & Edge Cases",
      "Slide 4: Practice Summary",
    ].join("\n");
    return new Blob([slideOutline], { type: "text/plain" });
  }

  if (resource.fileType === "video") {
    // Video binary is not bundled in local static demo; return transcript text if downloaded
    const transcript = `Transcript / Notes for ${resource.title}\n\nVideo playback is unavailable in this local static prototype.\n${resource.description || ""}\n`;
    return new Blob([transcript], { type: "text/plain" });
  }

  return createSamplePdfBlob([
    [
      `CS201 — ${resource.title}`,
      `Filename: ${resource.originalFilename}`,
      `Importance: ${resource.required ? "Required" : "Optional"} | Version ${resource.version}`,
      "",
      resource.description || "Course learning material.",
      "",
      resource.whyItMatters
        ? `Why it matters: ${resource.whyItMatters}`
        : "Prepared for Semester IV students.",
    ],
  ]);
}

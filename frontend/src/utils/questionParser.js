/**
 * Deterministic parser for Smart Copy & Paste and document question importing.
 * Supports numbered questions (1., Q1), lettered options (A), (A), a.),
 * inline/bottom answer keys, explanations, and True/False questions.
 */

export function parseRawQuestionsText(rawText, defaultCourseId = "cs201", defaultConceptId = "") {
  if (!rawText || typeof rawText !== "string") {
    return { questions: [], stats: { total: 0, valid: 0, needsReview: 0 } };
  }

  const text = rawText.replace(/\r\n/g, "\n").trim();
  if (!text) {
    return { questions: [], stats: { total: 0, valid: 0, needsReview: 0 } };
  }

  // Check if there is a separate answer key block at the bottom
  // e.g. "Answers:\n1. B\n2. C" or "Answer Key:\n1 - A"
  const answerKeyMap = new Map();
  const answerKeyRegex = /(?:^|\n)(?:Answers?|Answer Key|Solutions?):\s*\n([\s\S]+)$/i;
  const keyMatch = text.match(answerKeyRegex);
  let mainBody = text;

  if (keyMatch) {
    mainBody = text.slice(0, keyMatch.index).trim();
    const keyLines = keyMatch[1].split("\n");
    for (const line of keyLines) {
      const itemMatch = line.match(/(?:Q\s*)?(\d+)[:.)\s]+([A-Za-z0-9\s\-_]+)/i);
      if (itemMatch) {
        const qNum = parseInt(itemMatch[1], 10);
        const ansVal = itemMatch[2].trim();
        answerKeyMap.set(qNum, ansVal);
      }
    }
  }

  // Split into question candidate blocks
  // Matches "1. ", "Q1.", "Question 1:", "1) ", etc.
  const questionSplitRegex = /(?:^|\n\n+)(?=(?:Q(?:uestion)?\s*\d+[:.)\-\s]|\d+[:.)\s]))/i;
  const rawBlocks = mainBody.split(questionSplitRegex).map((b) => b.trim()).filter(Boolean);

  const parsedQuestions = [];

  rawBlocks.forEach((block, index) => {
    const qNumMatch = block.match(/^(?:Q(?:uestion)?\s*)?(\d+)[:.)\-\s]*/i);
    const qNumber = qNumMatch ? parseInt(qNumMatch[1], 10) : index + 1;

    // Remove the leading question number marker
    let remaining = block.replace(/^(?:Q(?:uestion)?\s*)?(\d+)[:.)\-\s]*/i, "").trim();

    // Look for Answer: or Correct Answer: in the block
    let detectedAnswer = null;
    let explanation = "";

    // Extract Explanation if present
    const expMatch = remaining.match(/(?:^|\n)(?:Explanation|Reasoning|Note):\s*([\s\S]+)$/i);
    if (expMatch) {
      explanation = expMatch[1].trim();
      remaining = remaining.slice(0, expMatch.index).trim();
    }

    // Extract inline Answer if present
    const ansMatch = remaining.match(/(?:^|\n)(?:(?:Correct\s*)?Answer|Ans|Key):\s*([^\n]+)/i);
    if (ansMatch) {
      detectedAnswer = ansMatch[1].trim();
      remaining = remaining.slice(0, ansMatch.index).trim();
    } else if (answerKeyMap.has(qNumber)) {
      detectedAnswer = answerKeyMap.get(qNumber);
    }

    // Now extract Question Prompt and Options
    // Regex for options: A) ..., B. ..., (A) ..., (a) ..., a) ...
    const optionLineRegex = /(?:^|\n)\s*(?:[([]?([A-Da-d\d])[)\]:.-]\s*|([A-Da-d])\s*[).:-]\s*)([^\n]+)/g;

    const options = [];
    let promptEndIndex = remaining.length;
    let match;

    const matches = [];
    while ((match = optionLineRegex.exec(remaining)) !== null) {
      matches.push({
        index: match.index,
        label: (match[1] || match[2]).toUpperCase(),
        text: match[3].trim(),
      });
    }

    let questionType = "single_choice";

    if (matches.length >= 2) {
      promptEndIndex = matches[0].index;
      matches.forEach((m, optIdx) => {
        options.push({
          id: `opt-${optIdx + 1}`,
          label: m.label,
          text: m.text,
        });
      });
    } else {
      // Check for True / False question format
      const tfMatch = remaining.match(/\b(True|False)\s*[/|\\]\s*(True|False)\b/i);
      const isTF = tfMatch || /\b(True or False)\b/i.test(remaining);
      if (isTF) {
        questionType = "true_false";
        options.push(
          { id: "opt-1", label: "A", text: "True" },
          { id: "opt-2", label: "B", text: "False" }
        );
      }
    }

    const promptText = remaining.slice(0, promptEndIndex).trim();

    // Map detectedAnswer to correct option
    let correctOptionIds = [];
    let reviewReasons = [];

    if (detectedAnswer) {
      const cleanAns = detectedAnswer.replace(/^(Option\s*|Ans\s*[:.]?\s*)/i, "").trim();
      // Match letter (e.g. "B", "(b)", "B)")
      const letterMatch = cleanAns.match(/^[A-Da-d]\b/);
      if (letterMatch) {
        const letter = letterMatch[0].toUpperCase();
        const found = options.find((o) => o.label === letter);
        if (found) {
          correctOptionIds = [found.id];
        }
      } else {
        // Match by option text (e.g. "Stack", "True")
        const lower = cleanAns.toLowerCase();
        const found = options.find((o) => o.text.toLowerCase() === lower || o.text.toLowerCase().includes(lower));
        if (found) {
          correctOptionIds = [found.id];
        }
      }
    }

    if (!promptText) {
      reviewReasons.push("Missing question prompt text");
    }
    if (options.length < 2) {
      reviewReasons.push("Fewer than 2 answer options detected");
    }
    if (correctOptionIds.length === 0) {
      reviewReasons.push("Could not determine correct answer");
    }

    // Default 4-stage hints scaffold
    const defaultHints = [
      { stage: 1, label: "Nudge", text: "Carefully re-read the core premise of the question." },
      { stage: 2, label: "Concept hint", text: "Recall the key property or rule governing this topic." },
      { stage: 3, label: "Worked step", text: explanation ? explanation.slice(0, Math.min(100, explanation.length)) : "Analyze each option against the invariant." },
      { stage: 4, label: "Full explanation", text: explanation || "Refer to the course notes for complete step-by-step derivation." },
    ];

    const parsedQuestion = {
      id: `q-imp-${Date.now()}-${index + 1}-${Math.random().toString(36).slice(2, 5)}`,
      courseId: defaultCourseId,
      conceptId: defaultConceptId,
      prompt: promptText || block.slice(0, 100),
      type: questionType,
      difficulty: "medium",
      options: options.length ? options : [
        { id: "opt-1", label: "A", text: "Option A" },
        { id: "opt-2", label: "B", text: "Option B" },
      ],
      correctOptionIds,
      correctIndex: options.findIndex((o) => correctOptionIds.includes(o.id)),
      explanation: explanation || "",
      marks: 1,
      hints: defaultHints,
      status: "draft",
      source: "smart_paste",
      rawSourceText: block,
      needsReview: reviewReasons.length > 0,
      reviewReasons,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    parsedQuestions.push(parsedQuestion);
  });

  const valid = parsedQuestions.filter((q) => !q.needsReview).length;
  const needsReview = parsedQuestions.filter((q) => q.needsReview).length;

  return {
    questions: parsedQuestions,
    stats: {
      total: parsedQuestions.length,
      valid,
      needsReview,
    },
  };
}

/**
 * Parses simple CSV formatted questions:
 * prompt,optionA,optionB,optionC,optionD,correctAnswer,explanation
 */
export function parseCsvQuestions(csvText, courseId = "cs201", conceptId = "") {
  const lines = csvText.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { questions: [], stats: { total: 0, valid: 0, needsReview: 0 } };

  const parsedQuestions = [];

  // Skip header if first line looks like header
  const startIndex = /prompt|question/i.test(lines[0]) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    // Basic CSV split respecting quotes
    const parts = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((p) => p.replace(/^"|"$/g, "").trim());
    if (parts.length < 3) continue;

    const prompt = parts[0];
    const optA = parts[1];
    const optB = parts[2];
    const optC = parts[3] || "";
    const optD = parts[4] || "";
    const answerCol = parts[5] || "";
    const explanation = parts[6] || "";

    const rawOptions = [optA, optB, optC, optD].filter(Boolean);
    const options = rawOptions.map((text, idx) => ({
      id: `opt-${idx + 1}`,
      label: String.fromCharCode(65 + idx),
      text,
    }));

    let correctOptionIds = [];
    if (answerCol) {
      const match = answerCol.match(/^[A-Da-d]/);
      if (match) {
        const letter = match[0].toUpperCase();
        const found = options.find((o) => o.label === letter);
        if (found) correctOptionIds = [found.id];
      }
    }

    parsedQuestions.push({
      id: `q-csv-${Date.now()}-${i}`,
      courseId,
      conceptId,
      prompt,
      type: "single_choice",
      difficulty: "medium",
      options,
      correctOptionIds,
      correctIndex: options.findIndex((o) => correctOptionIds.includes(o.id)),
      explanation,
      marks: 1,
      hints: [
        { stage: 1, label: "Nudge", text: "Carefully re-read the core premise of the question." },
        { stage: 2, label: "Concept hint", text: "Recall the key property or rule governing this topic." },
        { stage: 3, label: "Worked step", text: explanation || "Analyze each option." },
        { stage: 4, label: "Full explanation", text: explanation || "See course notes for complete solution." },
      ],
      status: "draft",
      source: "file_import",
      needsReview: correctOptionIds.length === 0,
      reviewReasons: correctOptionIds.length === 0 ? ["Missing correct answer"] : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    });
  }

  const valid = parsedQuestions.filter((q) => !q.needsReview).length;
  const needsReview = parsedQuestions.filter((q) => q.needsReview).length;

  return {
    questions: parsedQuestions,
    stats: { total: parsedQuestions.length, valid, needsReview },
  };
}

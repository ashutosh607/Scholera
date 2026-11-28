import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatFileSize } from "@/utils/format";
import { createSimulatedStudents } from "@/data/seedStudents";

const MODULE_TOPICS = [
  { num: 1, title: "Introduction to DSA", obj: "Analyze time and space complexity using asymptotic notation." },
  { num: 2, title: "Arrays and Strings", obj: "Master contiguous memory indexing, two-pointer, and sliding window patterns." },
  { num: 3, title: "Linked Lists", obj: "Implement singly, doubly, and circular linked structures with pointer safety." },
  { num: 4, title: "Stacks and Queues", obj: "Model LIFO and FIFO abstractions for expression parsing and scheduling." },
  { num: 5, title: "Recursion", obj: "Formulate recurrence relations and trace call-stack execution." },
  { num: 6, title: "Searching Algorithms", obj: "Apply binary search and lower/upper bound invariants on sorted spaces." },
  { num: 7, title: "Sorting Algorithms", obj: "Compare merge sort, quicksort, and linear-time counting sorts." },
  { num: 8, title: "AVL Trees", obj: "Understand how rotations maintain tree balance and guarantee O(log n) lookup." },
  { num: 9, title: "Binary Search Trees", obj: "Perform insertion, deletion, and successor queries on ordered trees." },
  { num: 10, title: "Heaps and Priority Queues", obj: "Build binary heaps for heap sort and streaming top-k selection." },
  { num: 11, title: "Hash Tables", obj: "Design collision-resistant hash functions with chaining and open addressing." },
  { num: 12, title: "Graph Fundamentals", obj: "Represent sparse and dense graphs using adjacency lists and matrices." },
  { num: 13, title: "Graph Traversal", obj: "Traverse graphs with BFS and DFS to detect cycles and components." },
  { num: 14, title: "Graph Algorithms", obj: "Compute shortest paths and minimum spanning trees with Dijkstra and Kruskal." },
  { num: 15, title: "Final Revision", obj: "Synthesize core algorithmic trade-offs across the semester." },
];

const RESOURCE_TEMPLATES = [
  { suffix: "Lecture Notes", fileType: "pdf", ext: "pdf", required: true, est: 15 },
  { suffix: "Lecture Slides", fileType: "slides", ext: "txt", required: true, est: 12 },
  { suffix: "Code Implementation", fileType: "code", ext: "cpp", required: false, est: 10 },
  { suffix: "Practice Problems", fileType: "pdf", ext: "pdf", required: true, est: 20 },
  { suffix: "Guided Walkthrough", fileType: "video", ext: "mp4", required: false, est: 12, mediaUnavailable: true },
  { suffix: "Lab Exercises", fileType: "lab", ext: "pdf", required: true, est: 25 },
  { suffix: "Complexity Cheat Sheet", fileType: "pdf", ext: "pdf", required: false, est: 8 },
  { suffix: "Visualgo Reference", fileType: "reference", ext: "url", required: false, est: 10 },
];

function withActualBlobSize(resource) {
  if (resource.externalUrl) {
    return { ...resource, size: "Web link", sizeBytes: 0 };
  }
  if (resource.mediaUnavailable) {
    const transcriptBlob = createSeededResourceBlob(resource);
    return {
      ...resource,
      size: `Transcript ${formatFileSize(transcriptBlob.size)} (video unavailable locally)`,
      sizeBytes: transcriptBlob.size,
    };
  }
  const blob = createSeededResourceBlob(resource);
  return {
    ...resource,
    size: formatFileSize(blob.size),
    sizeBytes: blob.size,
  };
}

function buildSeededModulesAndResources() {
  const modules = [];
  const resources = [];

  MODULE_TOPICS.forEach((topic) => {
    const modId = `mod-cs201-${String(topic.num).padStart(2, "0")}`;
    modules.push({
      id: modId,
      courseId: "cs201",
      number: topic.num,
      title: topic.title,
      objective: topic.obj,
      description: `Week ${topic.num} core readings, code examples, and lab exercises for ${topic.title}.`,
      status: "published",
      createdAt: `2026-09-${String(Math.min(28, topic.num + 1)).padStart(2, "0")}T09:00:00Z`,
    });

    if (topic.num === 8) {
      const week8Items = [
        {
          id: "res-avl-notes",
          courseId: "cs201",
          moduleId: modId,
          order: 1,
          title: "AVL Tree Lecture Notes",
          originalFilename: "Lecture_17.pdf",
          fileType: "pdf",
          required: true,
          status: "published",
          version: 2,
          versionNote: "Diagram on page 6 updated to clarify LR double rotation.",
          estimatedMinutes: 15,
          whyItMatters: "Understand the four balancing rotations before attempting Lab 7.",
          description: "Comprehensive notes covering balance factors, single/double rotations, and height proofs.",
          tags: ["avl", "rotations", "trees", "lecture 17", "week 8"],
          accessibleFormats: ["HTML reading view", "Large-print PDF"],
          updatedAt: "2026-11-24T10:30:00Z",
          isNew: false,
        },
        {
          id: "res-avl-video",
          courseId: "cs201",
          moduleId: modId,
          order: 2,
          title: "Rotation Demonstration Walkthrough",
          originalFilename: "AVL_Rotations_Walkthrough.mp4",
          fileType: "video",
          required: false,
          status: "published",
          version: 1,
          mediaUnavailable: true,
          estimatedMinutes: 12,
          whyItMatters: "Step-by-step visual trace of LL, RR, LR, and RL rebalancing.",
          description: "Instructor-narrated animation of tree rotations. Video binary is not bundled in this offline demo; text transcript is available.",
          tags: ["avl", "rotations", "video", "walkthrough"],
          accessibleFormats: ["Text transcript"],
          updatedAt: "2026-11-22T11:00:00Z",
          isNew: false,
        },
        {
          id: "res-lab-7",
          courseId: "cs201",
          moduleId: modId,
          order: 3,
          title: "Lab 7 — Tree Traversal Handout",
          originalFilename: "Lab_7_Handout.pdf",
          fileType: "lab",
          required: true,
          status: "published",
          version: 1,
          estimatedMinutes: 20,
          whyItMatters: "Core graded lab implementing AVL insertion, deletion, and traversals.",
          description: "Handout containing problem specification, test cases, and submission rules on page 2.",
          tags: ["lab 7", "avl", "tree traversal", "handout", "week 8"],
          accessibleFormats: ["Tagged PDF"],
          updatedAt: "2026-11-18T10:00:00Z",
          isNew: false,
        },
        {
          id: "res-avl-practice",
          courseId: "cs201",
          moduleId: modId,
          order: 4,
          title: "AVL Rotation Practice Questions",
          originalFilename: "AVL_Practice_Problems.pdf",
          fileType: "pdf",
          required: true,
          status: "published",
          version: 1,
          estimatedMinutes: 10,
          whyItMatters: "Short self-check exercises for AVL rotation tracing.",
          description: "Six balance-factor tracing problems with final answer keys.",
          tags: ["avl", "practice", "questions", "prep"],
          updatedAt: "2026-11-24T08:00:00Z",
          isNew: false,
        },
        {
          id: "res-avl-slides",
          courseId: "cs201",
          moduleId: modId,
          order: 5,
          title: "AVL Trees & Balance Invariants Slides",
          originalFilename: "Week08_AVL_Slides_Outline.txt",
          fileType: "slides",
          required: false,
          status: "published",
          version: 1,
          estimatedMinutes: 15,
          description: "In-class slide outline covering height-balanced trees and amortized cost.",
          tags: ["avl", "slides", "week 8"],
          updatedAt: "2026-11-17T09:00:00Z",
          isNew: false,
        },
        {
          id: "res-avl-code",
          courseId: "cs201",
          moduleId: modId,
          order: 6,
          title: "AVL Insertion & Rotation Starter Code",
          originalFilename: "avl_starter.cpp",
          fileType: "code",
          required: false,
          status: "published",
          version: 1,
          estimatedMinutes: 15,
          description: "C++ starter template with Node struct and unit test harness.",
          tags: ["avl", "code", "c++", "starter"],
          updatedAt: "2026-11-18T10:15:00Z",
          isNew: false,
        },
        {
          id: "res-avl-examples",
          courseId: "cs201",
          moduleId: modId,
          order: 7,
          title: "Extra Tree Balancing Examples",
          originalFilename: "Extra_Tree_Examples.pdf",
          fileType: "pdf",
          required: false,
          status: "published",
          version: 1,
          estimatedMinutes: 20,
          description: "Worked edge cases for deletion-triggered cascading rotations.",
          tags: ["avl", "examples", "optional"],
          updatedAt: "2026-11-21T12:00:00Z",
          isNew: false,
        },
        {
          id: "res-avl-ref",
          courseId: "cs201",
          moduleId: modId,
          order: 8,
          title: "Interactive AVL Tree Visualizer Reference",
          originalFilename: "AVL_Visualizer_Link.url",
          fileType: "reference",
          required: false,
          status: "published",
          version: 1,
          estimatedMinutes: 10,
          externalUrl: "https://visualgo.net/en/bst",
          description: "External interactive visualizer for experimenting with AVL insertions.",
          tags: ["avl", "visualizer", "reference"],
          updatedAt: "2026-11-16T09:00:00Z",
          isNew: false,
        },
        {
          id: "res-avl-draft",
          courseId: "cs201",
          moduleId: modId,
          order: 9,
          title: "Lab 7 Grading Rubric (Draft)",
          originalFilename: "Lab_7_Rubric_Draft.pdf",
          fileType: "pdf",
          required: false,
          status: "draft",
          version: 1,
          estimatedMinutes: 5,
          description: "Internal grading breakdown for TAs — not yet published to students.",
          tags: ["lab 7", "rubric", "draft"],
          updatedAt: "2026-11-26T16:00:00Z",
          isNew: false,
        },
      ];
      week8Items.forEach((item) => resources.push(withActualBlobSize(item)));
      return;
    }

    RESOURCE_TEMPLATES.forEach((tpl, idx) => {
      const slug = topic.title.replace(/[^a-zA-Z0-9]+/g, "_");
      const resId = `res-cs201-m${String(topic.num).padStart(2, "0")}-${idx + 1}`;
      const isGraphNew = topic.num === 14 && (idx === 0 || idx === 3 || idx === 5);

      resources.push(
        withActualBlobSize({
          id: resId,
          courseId: "cs201",
          moduleId: modId,
          order: idx + 1,
          title: `${topic.title} — ${tpl.suffix}`,
          originalFilename: `${slug}_${tpl.suffix.replace(/\s+/g, "_")}.${tpl.ext}`,
          fileType: tpl.fileType,
          required: tpl.required,
          status: "published",
          version: 1,
          mediaUnavailable: Boolean(tpl.mediaUnavailable),
          estimatedMinutes: tpl.est,
          externalUrl: tpl.fileType === "reference" ? "https://visualgo.net/en" : undefined,
          description: tpl.mediaUnavailable
            ? `Video walkthrough for ${topic.title}. Video binary is not bundled in this offline demo; transcript notes are available.`
            : `${tpl.suffix} for ${topic.title} (Week ${topic.num}).`,
          tags: [
            topic.title.toLowerCase(),
            tpl.fileType,
            `week ${topic.num}`,
            topic.num === 13 ? "bfs dfs breadth first search depth first search" : "",
            topic.num === 14 ? "dijkstra kruskal shortest path mst graph" : "",
            topic.num === 15 ? "exam preparation" : "",
          ].filter(Boolean),
          updatedAt: isGraphNew
            ? "2026-11-27T10:00:00Z"
            : `2026-10-${String(Math.min(28, topic.num + 5)).padStart(2, "0")}T10:00:00Z`,
          isNew: isGraphNew,
        })
      );
    });
  });

  resources.push(
    withActualBlobSize({
      id: "res-final-draft",
      courseId: "cs201",
      moduleId: "mod-cs201-15",
      order: 9,
      title: "Mock Final Exam Paper (Draft)",
      originalFilename: "CS201_Mock_Final_2026.pdf",
      fileType: "pdf",
      required: false,
      status: "draft",
      version: 1,
      estimatedMinutes: 60,
      description: "Unpublished mock exam paper undergoing final proofread.",
      tags: ["exam preparation", "final", "draft"],
      updatedAt: "2026-11-27T11:00:00Z",
      isNew: false,
    })
  );

  return { modules, resources };
}

export function createInitialSeedState() {
  const { modules, resources } = buildSeededModulesAndResources();

  const courses = [
    {
      id: "cs201",
      code: "CS201",
      title: "Data Structures & Algorithms",
      instructor: "Prof. Sharma",
      semester: "Semester IV · Week 14 of 15",
      enrolledCount: 200,
    },
    {
      id: "cs305",
      code: "CS305",
      title: "Computer Networks",
      instructor: "Prof. Verma",
      semester: "Semester IV · Week 14 of 15",
      enrolledCount: 200,
    },
  ];

  const prepPacks = [
    {
      id: "pack-cs201-w14",
      courseId: "cs201",
      moduleId: "mod-cs201-14",
      title: "Graph Algorithms — Shortest Paths & MST",
      subtitle: "Prepare for Week 14 lecture · Monday 10:00 AM",
      instructions:
        "Review Dijkstra's relaxation invariant and attempt the two shortest-path practice problems before Monday's Week 14 lecture.",
      resourceIds: ["res-cs201-m14-1", "res-cs201-m14-4", "res-cs201-m14-3"],
      requiredResourceIds: ["res-cs201-m14-1", "res-cs201-m14-4"],
      prepFactId: "fact-prep-week14",
      estimatedMinutes: 35,
      publishedAt: "2026-11-27T10:30:00Z",
    },
    {
      id: "pack-cs201-w8",
      courseId: "cs201",
      moduleId: "mod-cs201-08",
      title: "Understanding AVL Trees",
      subtitle: "Week 8 preparation & Lab 7 reference",
      instructions:
        "Read the updated AVL lecture notes and complete the Lab 7 handout.",
      resourceIds: ["res-avl-notes", "res-avl-practice", "res-lab-7", "res-avl-examples"],
      requiredResourceIds: ["res-avl-notes", "res-avl-practice"],
      prepFactId: "fact-prep-week8",
      submissionFactId: "fact-lab7-deadline",
      estimatedMinutes: 25,
      publishedAt: "2026-11-18T10:30:00Z",
    },
  ];

  const announcements = [
    {
      id: "ann-cs201-w14-prep",
      courseId: "cs201",
      title: "Week 14 preparation: Graph Algorithms (Dijkstra & Kruskal)",
      message:
        "Before Monday's 10:00 AM Week 14 lecture, please read the Graph Algorithms Lecture Notes and review the Practice Problems. Estimated preparation time is 35 minutes.",
      category: "preparation",
      pinned: false,
      priority: "normal",
      requiresAcknowledgement: false,
      status: "published",
      author: "Prof. Sharma",
      publishedAt: "2026-11-27T10:35:00Z",
      linkedResourceIds: ["res-cs201-m14-1", "res-cs201-m14-4"],
      prepPackId: "pack-cs201-w14",
      audienceCount: 200,
    },
    {
      id: "ann-cs201-exam",
      courseId: "cs201",
      title: "Final examination schedule & revision scope",
      message:
        "The CS201 final examination is scheduled for 14 Dec 2026, 9:30 AM – 12:30 PM in Lecture Hall Complex 201. Modules 01 through 15 are included. Please review the Final Revision notes and complexity cheat sheets.",
      category: "exam",
      pinned: true,
      priority: "important",
      requiresAcknowledgement: true,
      status: "published",
      author: "Prof. Sharma",
      publishedAt: "2026-11-25T09:00:00Z",
      linkedResourceIds: ["res-cs201-m15-1", "res-cs201-m15-7"],
      audienceCount: 200,
    },
    {
      id: "ann-cs201-w8-notes",
      courseId: "cs201",
      title: "Updated AVL Tree Lecture Notes (Version 2)",
      message:
        "We replaced Lecture_17.pdf with Version 2 to clarify the LR double rotation diagram on page 6. If you opened Version 1 earlier, please review Version 2.",
      category: "material",
      pinned: false,
      priority: "normal",
      requiresAcknowledgement: false,
      status: "published",
      author: "Prof. Sharma",
      publishedAt: "2026-11-24T10:35:00Z",
      linkedResourceIds: ["res-avl-notes"],
      audienceCount: 200,
    },
    {
      id: "ann-cs201-midsem-reminder",
      courseId: "cs201",
      title: "Reminder: Lab 7 office hours & submission window",
      message:
        "TAs will hold extra lab office hours this Friday from 4:00 PM to 6:00 PM. Remember that Lab 7 submissions close on 30 Nov 2026 as listed on page 2 of the handout.",
      category: "general",
      pinned: false,
      priority: "normal",
      requiresAcknowledgement: false,
      status: "published",
      author: "Prof. Sharma",
      publishedAt: "2026-11-21T15:00:00Z",
      linkedResourceIds: ["res-lab-7"],
      linkedFactIds: ["fact-lab7-deadline"],
      audienceCount: 200,
    },
    {
      id: "ann-cs201-lab7-release",
      courseId: "cs201",
      title: "Lab 7 released: Tree Traversal & AVL Balancing",
      message:
        "Lab 7 is now available in Week 8 (AVL Trees). Please download the handout and submit your implementation by 30 Nov 2026, 11:59 PM IST.",
      category: "material",
      pinned: false,
      priority: "normal",
      requiresAcknowledgement: false,
      status: "published",
      author: "Prof. Sharma",
      publishedAt: "2026-11-18T10:05:00Z",
      linkedResourceIds: ["res-lab-7", "res-avl-code"],
      linkedFactIds: ["fact-lab7-deadline"],
      prepPackId: "pack-cs201-w8",
      audienceCount: 200,
    },
    {
      id: "ann-cs201-draft-1",
      courseId: "cs201",
      title: "Week 15 mock exam release (Draft)",
      message:
        "We will publish the mock final exam paper once the TA team finalizes the answer key.",
      category: "exam",
      pinned: false,
      priority: "normal",
      requiresAcknowledgement: false,
      status: "draft",
      author: "Prof. Sharma",
      publishedAt: "2026-11-27T11:15:00Z",
      linkedResourceIds: [],
      audienceCount: 200,
    },
  ];

  const simulatedStudents = [
    ...createSimulatedStudents({
      courseId: "cs201",
      count: 199,
      resources,
      modules,
      announcements,
      prepPacks,
    }),
    ...createSimulatedStudents({
      courseId: "cs305",
      count: 199,
      resources,
      modules,
      announcements,
      prepPacks,
    }),
  ];

  return {
    version: 3,
    demoDateLabel: "28 Nov 2026 · Week 14 of 15",
    role: "student",
    activeCourseId: "cs201",
    courses,
    modules,
    resources,
    prepPacks,
    announcements,
    facts: [
      {
        id: "fact-lab7-deadline",
        courseId: "cs201",
        kind: "deadline",
        label: "Lab 7 submission deadline",
        value: "2026-11-30",
        timeLabel: "11:59 PM IST",
        timeZone: "IST",
        revision: 1,
        updatedAt: "2026-11-18T10:00:00Z",
      },
      {
        id: "fact-prep-week14",
        courseId: "cs201",
        kind: "deadline",
        label: "Week 14 pre-class preparation",
        value: "2026-11-29",
        timeLabel: "Before 10:00 AM IST",
        timeZone: "IST",
        revision: 1,
        updatedAt: "2026-11-27T10:30:00Z",
      },
      {
        id: "fact-prep-week8",
        courseId: "cs201",
        kind: "deadline",
        label: "Week 8 pre-class preparation",
        value: "2026-11-19",
        timeLabel: "Before 10:00 AM IST",
        timeZone: "IST",
        revision: 1,
        updatedAt: "2026-11-18T10:30:00Z",
      },
    ],
    factLinks: [
      {
        factId: "fact-lab7-deadline",
        entityType: "resource",
        entityId: "res-lab-7",
        page: 2,
      },
      {
        factId: "fact-lab7-deadline",
        entityType: "module",
        entityId: "mod-cs201-08",
      },
      {
        factId: "fact-lab7-deadline",
        entityType: "prepPack",
        entityId: "pack-cs201-w8",
      },
      {
        factId: "fact-lab7-deadline",
        entityType: "announcement",
        entityId: "ann-cs201-lab7-release",
      },
      {
        factId: "fact-lab7-deadline",
        entityType: "announcement",
        entityId: "ann-cs201-midsem-reminder",
      },
      {
        factId: "fact-prep-week14",
        entityType: "prepPack",
        entityId: "pack-cs201-w14",
      },
      {
        factId: "fact-prep-week8",
        entityType: "prepPack",
        entityId: "pack-cs201-w8",
      },
    ],
    factChanges: [],
    accessRecords: [
      {
        id: "acc-seed-1",
        studentId: "demo-student",
        resourceId: "res-lab-7",
        action: "downloadRequested",
        at: "2026-11-20T14:30:00Z",
        fileVersion: 1,
        factRevisions: { "fact-lab7-deadline": 1 },
        illustrative: true,
      },
      {
        id: "acc-seed-2",
        studentId: "demo-student",
        resourceId: "res-avl-notes",
        action: "open",
        at: "2026-11-19T16:10:00Z",
        fileVersion: 1,
        factRevisions: {},
        illustrative: true,
      },
    ],
    bookmarkedResourceIds: ["res-lab-7", "res-cs201-m14-1"],
    completedResourceIds: ["res-cs201-m14-1"],
    completedResourceMeta: {
      "res-cs201-m14-1": { completedAt: "2026-11-27T18:00:00Z", completedVersion: 1 },
    },
    readAnnouncementIds: ["ann-cs201-lab7-release", "ann-cs201-midsem-reminder", "ann-cs201-w8-notes"],
    announcementOpens: ["ann-cs201-lab7-release", "ann-cs201-midsem-reminder", "ann-cs201-w8-notes"],
    acknowledgedAnnouncementIds: [],
    acknowledgedCorrections: {},
    dismissedChangelogIds: [],
    simulatedStudents,
  };
}

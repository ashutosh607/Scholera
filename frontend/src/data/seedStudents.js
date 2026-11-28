// Deterministic fictional student generator for simulated class cohorts (never uses real student records).

const FIRST_NAMES = [
  "Aanya", "Aditi", "Ananya", "Arjun", "Aryan", "Bhavya", "Dev", "Diya",
  "Esha", "Gaurav", "Harsh", "Isha", "Kabir", "Kavya", "Kiran", "Meera",
  "Nikhil", "Nisha", "Pranav", "Priya", "Rahul", "Rhea", "Rohan", "Sana",
  "Siddharth", "Sneha", "Tanvi", "Varun", "Vikram", "Zoya",
];

const LAST_NAMES = [
  "Agarwal", "Bansal", "Bhat", "Chatterjee", "Das", "Desai", "Gupta",
  "Iyer", "Jain", "Joshi", "Kapoor", "Kulkarni", "Malhotra", "Mehta",
  "Menon", "Mishra", "Nair", "Patel", "Rao", "Reddy", "Sen", "Shah",
  "Sharma", "Singh", "Subramanian", "Tiwari", "Verma", "Yadav",
];

/** Fast deterministic 32-bit PRNG (Mulberry32) so seeded peer cohorts stay repeatable across refreshes. */
function createRng(seedValue) {
  let a = seedValue >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic simulated peer students for a course (`count` peers excluding demo-student).
 * For CS201 (`count = 199`), combined with the interactive `demo-student`, total enrollment = 200.
 */
export function createSimulatedStudents({
  courseId,
  count = 199,
  resources = [],
  modules = [],
  announcements = [],
  prepPacks = [],
}) {
  const rng = createRng(courseId === "cs201" ? 2012026 : 3052026);
  const courseResources = resources.filter(
    (r) => r.courseId === courseId && r.status === "published"
  );
  const moduleNumById = new Map(modules.map((m) => [m.id, m.number]));
  const publishedAnnouncements = announcements.filter(
    (a) => a.courseId === courseId && a.status === "published"
  );
  const w14Pack = prepPacks.find((p) => p.id === "pack-cs201-w14");
  const w14ReqIds = w14Pack?.requiredResourceIds || [];

  const peers = [];
  for (let i = 0; i < count; i += 1) {
    const seq = i + 2; // #001 is reserved for demo-student
    const first = FIRST_NAMES[(i * 7 + (courseId === "cs305" ? 5 : 0)) % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 11 + Math.floor(i / FIRST_NAMES.length) * 3) % LAST_NAMES.length];
    const displayId = `${courseId.toUpperCase()}-${String(seq).padStart(3, "0")}`;
    const studentId = `sim-${courseId}-${String(seq).padStart(3, "0")}`;

    if (courseResources.length === 0) {
      peers.push({
        id: studentId,
        displayId,
        name: `${first} ${last}`,
        courseId,
        isDemoUser: false,
        completedIds: [],
        openedIds: [],
        priorDownloadIds: {}, // { [resourceId]: { at, factRevisions, fileVersion } }
        announcementOpenedIds: [],
        announcementAckIds: [],
        acknowledgedCorrections: {}, // { [changeId]: { at, revision } }
      });
      continue;
    }

    // Determine realistic engagement archetype deterministically (~40% thorough, ~35% steady, ~25% light)
    const archetypeRoll = rng();
    const baseRate = archetypeRoll < 0.4 ? 0.84 : archetypeRoll < 0.75 ? 0.56 : 0.24;

    const completedIds = [];
    const openedIds = [];
    const priorDownloadIds = {};

    for (const res of courseResources) {
      const modNum = moduleNumById.get(res.moduleId) || 1;
      // Earlier weeks generally have higher completion than current Week 14–15
      const recencyFactor = modNum <= 10 ? 1.05 : modNum <= 13 ? 0.92 : 0.68;
      const probComplete = Math.min(0.95, baseRate * recencyFactor * (res.required ? 1 : 0.55));
      const roll = rng();

      if (roll < probComplete) {
        completedIds.push(res.id);
        openedIds.push(res.id);
      } else if (roll < probComplete + 0.2) {
        openedIds.push(res.id);
      }

      // Recorded pre-correction downloads for Lab 7 (~16% of class downloaded on Nov 19-21 before corrections)
      if (res.id === "res-lab-7" && rng() < 0.16) {
        priorDownloadIds["res-lab-7"] = {
          at: "2026-11-20T11:15:00Z",
          fileVersion: 1,
          factRevisions: { "fact-lab7-deadline": 1 },
        };
        if (!openedIds.includes("res-lab-7")) openedIds.push("res-lab-7");
      }
    }

    // Ensure Week 14 Prep Pack reflects realistic mutual-exclusive split (~40% both, ~32% one, ~28% zero)
    if (w14ReqIds.length >= 2) {
      for (const reqId of w14ReqIds) {
        const idxCompleted = completedIds.indexOf(reqId);
        if (idxCompleted >= 0) completedIds.splice(idxCompleted, 1);
      }
      const w14Roll = rng();
      if (w14Roll < 0.4) {
        w14ReqIds.forEach((id) => {
          completedIds.push(id);
          if (!openedIds.includes(id)) openedIds.push(id);
        });
      } else if (w14Roll < 0.72) {
        completedIds.push(w14ReqIds[0]);
        if (!openedIds.includes(w14ReqIds[0])) openedIds.push(w14ReqIds[0]);
      } else if (w14Roll < 0.88) {
        if (!openedIds.includes(w14ReqIds[0])) openedIds.push(w14ReqIds[0]);
      }
    }

    const announcementOpenedIds = [];
    const announcementAckIds = [];
    for (const ann of publishedAnnouncements) {
      if (rng() < Math.min(0.94, baseRate + 0.35)) {
        announcementOpenedIds.push(ann.id);
        if (ann.requiresAcknowledgement && rng() < Math.min(0.9, baseRate + 0.25)) {
          announcementAckIds.push(ann.id);
        }
      }
    }

    peers.push({
      id: studentId,
      displayId,
      name: `${first} ${last}`,
      courseId,
      isDemoUser: false,
      completedIds,
      openedIds,
      priorDownloadIds,
      announcementOpenedIds,
      announcementAckIds,
      acknowledgedCorrections: {},
    });
  }

  return peers;
}

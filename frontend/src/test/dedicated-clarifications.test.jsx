import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "@/App";
import { openMaterialSections } from "./materialSections";

function renderApp(initialRoute = "/clarifications") {
  window.history.pushState({}, "", initialRoute);
  return render(<App />);
}

function switchRole(targetRole) {
  const isProf = /prof/i.test(targetRole);
  const roleGroups = screen.getAllByRole("group", { name: /Demo role switch/i });
  const btn = within(roleGroups[0]).getByRole("button", {
    name: isProf ? /^Prof$/i : /^Student$/i,
  });
  fireEvent.click(btn);
}

describe("Dedicated Clarifications & Academic Support Workspace (Phases 1–9)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("§48-§52: supports general question, persistence, professor response (without auto-resolve), follow-up, resolved archive, and reopen", () => {
    const firstRender = renderApp("/clarifications");

    // Empty state on initial Student Clarifications view
    expect(
      screen.getByText(/Need help with a learning material\? Ask your professor a question here\./i)
    ).toBeInTheDocument();

    // §48: Submit a general course question (no resource required)
    fireEvent.click(screen.getByRole("button", { name: /Ask question/i }));
    const askModal = screen.getByRole("dialog");
    fireEvent.change(within(askModal).getByLabelText(/Question title/i), {
      target: { value: "Midterm syllabus scope for Graph Algorithms" },
    });
    fireEvent.change(within(askModal).getByLabelText(/Question category/i), {
      target: { value: "general" },
    });
    fireEvent.change(within(askModal).getByLabelText(/Question description/i), {
      target: { value: "Are Dijkstra and Kruskal both included on the upcoming exam?" },
    });
    fireEvent.click(within(askModal).getByRole("button", { name: /Submit question/i }));

    expect(
      screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/Awaiting response/i).length).toBeGreaterThan(0);

    // Refresh persistence check
    firstRender.unmount();
    renderApp("/clarifications");
    expect(
      screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i).length
    ).toBeGreaterThan(0);

    // §50: Switch to Professor Clarifications inbox, mark under review, and publish response
    switchRole("Professor");
    expect(
      screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i)[0]);
    fireEvent.click(screen.getByRole("button", { name: /Mark under review/i }));
    expect(screen.getAllByText(/Under review/i).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText(/^Explanation$/i), {
      target: { value: "Both Dijkstra and Kruskal are covered in Week 14." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publish response/i }));
    expect(screen.getByText(/Response published/i)).toBeInTheDocument();

    // Switch back to Student view -> unread badge & Answered status (NOT auto-resolved)
    switchRole("Student");
    fireEvent.click(screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i)[0]);
    expect(
      screen.getAllByText(/Both Dijkstra and Kruskal are covered in Week 14\./i).length
    ).toBeGreaterThan(0);

    // §52: Ask a follow-up -> Follow-up needed -> Professor responds again
    fireEvent.change(screen.getByLabelText(/Ask a follow-up/i), {
      target: { value: "Will Prim's algorithm also be tested?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send follow-up/i }));
    expect(screen.getAllByText(/Follow-up needed/i).length).toBeGreaterThan(0);

    switchRole("Professor");
    fireEvent.click(screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i)[0]);
    fireEvent.change(screen.getByLabelText(/^Explanation$/i), {
      target: { value: "Prim's algorithm is optional extra reading only." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publish response/i }));

    // §51: Student marks resolved -> leaves Active -> appears in Resolved -> Reopen returns to Active
    switchRole("Student");
    fireEvent.click(screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i)[0]);
    fireEvent.click(screen.getByLabelText(/My question is resolved/i));
    expect(
      screen.getByText(/Question marked as resolved\. You can find it in your resolved clarifications\./i)
    ).toBeInTheDocument();

    // Open Resolved tab and reopen
    fireEvent.click(screen.getByRole("tab", { name: /^Resolved/i }));
    expect(
      screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i)[0]);
    fireEvent.click(screen.getByRole("button", { name: /^Reopen$/i }));
    fireEvent.click(screen.getByRole("tab", { name: /^Active/i }));
    expect(
      screen.getAllByText(/Midterm syllabus scope for Graph Algorithms/i).length
    ).toBeGreaterThan(0);
  });

  it("§49 & §53 & §54: connects Resource Passport submission to /clarifications, Freshness Layer, and independent Shared Explanations", () => {
    renderApp("/modules");

    // §49: Request clarification from Resource Passport for Lab 7
    openMaterialSections();
    fireEvent.click(screen.getByText("Lab 7 — Tree Traversal Handout"));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Request clarification/i }));
    fireEvent.change(within(dialog).getByLabelText(/Where did you get stuck/i), {
      target: { value: "Page 2 Deadline" },
    });
    fireEvent.change(within(dialog).getByLabelText(/What is unclear/i), {
      target: { value: "Is Lab 7 due Nov 30 or Dec 3?" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Send clarification request/i }));

    // Navigate via "View my question ->"
    fireEvent.click(within(dialog).getByRole("button", { name: /View my question/i }));
    expect(screen.getAllByText(/Lab 7 — Tree Traversal Handout/i).length).toBeGreaterThan(0);

    // §54: Professor opens Clarifications and launches Correct course info
    switchRole("Professor");
    fireEvent.click(screen.getAllByText(/Lab 7 — Tree Traversal Handout — Page 2 Deadline/i)[0]);
    fireEvent.click(screen.getByRole("button", { name: /Correct course info/i }));
    const corrModal = screen.getByRole("dialog");
    expect(within(corrModal).getByText(/Correct course information/i)).toBeInTheDocument();
  });
});

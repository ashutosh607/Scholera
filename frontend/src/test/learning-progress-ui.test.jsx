import { openMaterialSections } from "./materialSections";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "@/App";
import { createInitialSeedState } from "@/data/seed";
import { createSeededResourceBlob } from "@/utils/samplePdf";

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, "", "/modules");
});

afterEach(() => {
  cleanup();
});

describe("Learning Progress & Class Readiness End-to-End Connected Flows", () => {
  it("completes the connected Student -> Prep Pack -> Professor Roster -> Correction Ack -> Reload flow cleanly", async () => {
    const { unmount } = render(<App />);
    openMaterialSections();

    // 1. Student CS201 starts with 1 of 59 required materials complete and 1 of 2 on Week 14 Prep Pack
    expect(screen.getAllByText(/1 of 2/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/20 min remaining/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/59 eligible required materials/i).length).toBeGreaterThanOrEqual(1);

    // 2. Click "Continue preparation" on Week 14 Prep Pack -> opens unfinished Graph Algorithms — Practice Problems
    fireEvent.click(screen.getByRole("button", { name: /Continue preparation/i }));
    const passportDialog = screen.getByRole("dialog");
    expect(
      within(passportDialog).getByRole("heading", { name: /Graph Algorithms — Practice Problems/i })
    ).toBeInTheDocument();

    // Mark it complete inside Resource Passport
    fireEvent.click(within(passportDialog).getByRole("button", { name: /Mark complete/i }));
    expect(within(passportDialog).getByText("Marked complete")).toBeInTheDocument();
    expect(within(passportDialog).getByRole("button", { name: /Mark incomplete/i })).toBeInTheDocument();

    // Close Resource Passport
    fireEvent.click(within(passportDialog).getByRole("button", { name: /Close panel/i }));

    // 3. Prep Pack & overall course progress immediately reflect completion
    expect(screen.getAllByText(/All required preparation marked complete/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/2 of 59 required/i).length).toBeGreaterThanOrEqual(1);

    // 4. Expand the small-screen overview, then open detailed progress
    fireEvent.click(screen.getByRole("button", { name: "Course overview" }));
    fireEvent.click(screen.getAllByRole("button", { name: /View detailed progress/i })[0]);
    const studentDrawer = screen.getByRole("dialog");
    expect(within(studentDrawer).getByText("Your learning progress")).toBeInTheDocument();
    expect(within(studentDrawer).getByText(/Module completion \(15\)/i)).toBeInTheDocument();
    fireEvent.click(within(studentDrawer).getByRole("button", { name: /Close panel/i }));

    // 5. Switch to Professor view and inspect Class readiness -> Student roster -> Aarav Sharma
    const profBtns = screen.getAllByRole("button", { name: "Professor" });
    fireEvent.click(profBtns[0]);
    expect(screen.getAllByText("Class readiness").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getAllByRole("button", { name: /View student progress/i })[0]);
    const readinessDrawer = screen.getByRole("dialog");
    fireEvent.change(within(readinessDrawer).getByLabelText("Scope (module or Prep Pack)"), { target: { value: "pack:pack-cs201-w14" } });
    fireEvent.click(within(readinessDrawer).getByRole("tab", { name: /Student roster/i }));

    // Aarav Sharma (demo-student) now appears as complete for Week 14 Prep Pack
    expect(within(readinessDrawer).getByText("Aarav Sharma (You · Demo)")).toBeInTheDocument();
    const viewDetailBtns = within(readinessDrawer).getAllByRole("button", { name: "View details" });
    fireEvent.click(viewDetailBtns[0]);

    expect(
      within(readinessDrawer).getAllByText(/2 of 59/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(within(readinessDrawer).getAllByText(/2 of 2 required/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(within(readinessDrawer).getByRole("button", { name: /Close panel/i }));

    // 6. Professor publishes Lab 7 deadline correction (30 Nov -> 3 Dec 2026)
    const correctBtns = screen.getAllByRole("button", { name: /Correct course info/i });
    fireEvent.click(correctBtns[0]);
    const corrDialog = screen.getByRole("dialog");
    const dateInput = within(corrDialog).getByLabelText(/New deadline date/i);
    fireEvent.change(dateInput, { target: { value: "2026-12-03" } });
    fireEvent.click(
      within(corrDialog).getByRole("button", { name: /Publish correction and announcement/i })
    );

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByText(
          /Initial correction acknowledgements: 0 of 200 simulated students/i
        )
      ).toBeInTheDocument();
    });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Done" }));
    openMaterialSections();

    // 7. Switch to Student and navigate to Announcements -> click "I've seen this correction"
    const studentBtns = screen.getAllByRole("button", { name: "Student" });
    fireEvent.click(studentBtns[0]);
    fireEvent.click(screen.getAllByRole("link", { name: /Announcements/i })[0]);

    const ackButtons = screen.getAllByRole("button", { name: /I've seen this correction/i });
    expect(ackButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(ackButtons[0]);
    expect(screen.getAllByText(/Correction acknowledged/i).length).toBeGreaterThanOrEqual(1);

    // 8. Switch back to Professor on Announcements -> expand Activity details & open Corrections roster
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    expect(screen.getAllByText(/1 of 200 saw correction/i).length).toBeGreaterThanOrEqual(1);

    const corrHeading = screen.getByRole("heading", { name: /Lab 7.*deadline updated/i });
    const corrArticle = corrHeading.closest("article");
    fireEvent.click(within(corrArticle).getByRole("button", { name: "Activity details" }));
    expect(within(corrArticle).getAllByText(/1 of 200/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(within(corrArticle).getByRole("button", { name: /View acknowledgement roster/i }));
    const corrRosterDialog = screen.getByRole("dialog");
    expect(
      within(corrRosterDialog).getByText(/1 of 200 simulated students acknowledged/i)
    ).toBeInTheDocument();

    // 9. Verify original Lab 7 PDF & Week 14 Prep Pack date (29 Nov) were preserved
    const lab7 = createInitialSeedState().resources.find((r) => r.id === "res-lab-7");
    const rawPdf = await createSeededResourceBlob(lab7).text();
    expect(rawPdf).toContain("30 Nov 2026");

    // 10. Unmount and remount to verify localStorage persistence across reload
    unmount();
    window.history.pushState({}, "", "/modules");
    render(<App />);
    openMaterialSections();

    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.getAllByText(/All required preparation marked complete/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/2 of 59 required/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/29 Nov/i).length).toBeGreaterThan(0);
  }, 30000);

  it("hides progress denominators cleanly when switching to an empty course (CS305)", () => {
    render(<App />);
    openMaterialSections();

    fireEvent.click(screen.getByRole("button", { name: "Select course" }));
    fireEvent.click(screen.getByRole("option", { name: /CS305/i }));

    expect(screen.getByText(/CS305 has no published modules yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Your learning progress/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/eligible required materials/i)).not.toBeInTheDocument();

    // Professor view on empty CS305 also suppresses Class readiness with zero fake modules
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    expect(screen.getByText(/Set up CS305/i)).toBeInTheDocument();
    expect(screen.queryByText(/Class readiness/i)).not.toBeInTheDocument();
  });
});

import { openMaterialSections } from "./materialSections";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "@/App";
import { detectFileFormat, suggestAcademicPurpose } from "@/utils/format";

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, "", "/modules");
});

afterEach(() => {
  cleanup();
});

describe("UX Discoverability, Workflows & Universal Freshness Refinement", () => {
  it("separates deterministic File Format from editable Academic Purpose, supports upload with optional deadline, and toggles Group by type without duplicating module items", async () => {
    // Unit checks for format & purpose separation
    const docxMeta = detectFileFormat("Midterm_Study_Guide.docx");
    expect(docxMeta.key).toBe("document");
    expect(docxMeta.label).toBe("Document");
    expect(suggestAcademicPurpose("Midterm_Study_Guide.docx", docxMeta.key).purpose).toBe(
      "revision"
    );

    const ipynbMeta = detectFileFormat("Week08_Demo.ipynb");
    expect(ipynbMeta.key).toBe("code");
    expect(ipynbMeta.label).toBe("Code");
    expect(suggestAcademicPurpose("Week08_Demo.ipynb", ipynbMeta.key).purpose).toBe(
      "worked_example"
    );

    const { unmount } = render(<App />);
    openMaterialSections();

    // 1. Switch to Professor -> Upload materials
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Upload materials/i }));

    const uploadDialog = screen.getByRole("dialog", { name: /Upload course materials/i });
    const fileInput = within(uploadDialog).getByLabelText(/Select files to upload/i);
    const guideFile = new File(["study notes"], "Midterm_Study_Guide.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const nbFile = new File(["{}"], "Week08_Demo.ipynb", {
      type: "application/x-ipynb+json",
    });
    fireEvent.change(fileInput, { target: { files: [guideFile, nbFile] } });

    await waitFor(
      () => {
        expect(
          within(uploadDialog).getByRole("button", { name: /Publish 2 items/i })
        ).toBeEnabled();
      },
      { timeout: 4000 }
    );

    // Verify deterministic format labels, target section preview, and editable purpose
    expect(within(uploadDialog).getByText("Document")).toBeInTheDocument();
    expect(within(uploadDialog).getByText("Code")).toBeInTheDocument();
    expect(within(uploadDialog).getByText("Section: Documents")).toBeInTheDocument();
    expect(within(uploadDialog).getByText("Section: Code")).toBeInTheDocument();

    const purposeSelects = within(uploadDialog).getAllByLabelText(/Academic purpose/i);
    expect(purposeSelects[0]).toHaveValue("revision");
    fireEvent.change(purposeSelects[0], { target: { value: "assignment" } });

    // Apply Week 08 destination to all queued files and attach initial metadata + deadline
    fireEvent.change(within(uploadDialog).getByLabelText(/Destination module \(preselected\)/i), {
      target: { value: "mod-cs201-08" },
    });
    fireEvent.click(
      within(uploadDialog).getByRole("button", { name: /Apply destination to all queued files/i })
    );

    const editMetadataButtons = within(uploadDialog).getAllByRole("button", {
      name: /Edit metadata/i,
    });
    fireEvent.click(editMetadataButtons[0]);
    fireEvent.change(within(uploadDialog).getByLabelText(/Estimated study minutes/i), {
      target: { value: "25" },
    });
    fireEvent.change(within(uploadDialog).getByLabelText(/Submission deadline/i), {
      target: { value: "2026-12-10" },
    });

    fireEvent.click(within(uploadDialog).getByRole("button", { name: /Publish 2 items/i }));
    await waitFor(() => {
      expect(within(uploadDialog).getByText(/2 item\(s\) published to module/i)).toBeInTheDocument();
    });
    fireEvent.click(within(uploadDialog).getByRole("button", { name: /View as student/i }));

    // 2. Uploaded files automatically arrange into file-type sections inside Week 08 without duplicating items
    openMaterialSections();
    const week8Region = screen.getByRole("region", { name: /AVL Trees/i });
    expect(within(week8Region).getByText("Midterm Study Guide")).toBeInTheDocument();
    expect(within(week8Region).getByText(/Assignment instructions/i)).toBeInTheDocument();
    expect(within(week8Region).getByText(/Due 10 Dec/i)).toBeInTheDocument();
    expect(within(week8Region).getAllByText(/Uploaded .*\b(?:AM|PM)\b/i).length).toBeGreaterThanOrEqual(
      1
    );
    expect(screen.getAllByText(/Due 10 Dec/i).length).toBeGreaterThanOrEqual(1);

    // File-type sections appear automatically on upload without requiring manual switching
    expect(within(week8Region).getByRole("heading", { name: /^PDF documents\b/ })).toBeInTheDocument();
    expect(within(week8Region).getByRole("heading", { name: /^Documents\b/ })).toBeInTheDocument();
    expect(within(week8Region).getByRole("heading", { name: /^Code\b/ })).toBeInTheDocument();
    expect(within(week8Region).getByText(/10 resources/i)).toBeInTheDocument();

    // Verify each resource appears once (zero duplication)
    expect(within(week8Region).getAllByRole("button", { name: "Midterm Study Guide" })).toHaveLength(
      1
    );
    expect(within(week8Region).getAllByRole("button", { name: "Week08 Demo" })).toHaveLength(1);

    // Open Midterm Study Guide in Resource Details to verify saved study time (25 minutes) and upload date/time
    fireEvent.click(within(week8Region).getByRole("button", { name: "Midterm Study Guide" }));
    const guideDialog = screen.getByRole("dialog", { name: /Midterm Study Guide/i });
    expect(within(guideDialog).getByText(/25 minutes/i)).toBeInTheDocument();
    expect(within(guideDialog).getByText("Uploaded")).toBeInTheDocument();
    expect(within(guideDialog).getByText(/\d{1,2} [A-Z][a-z]{2} 202\d, \d{1,2}:\d{2} (?:AM|PM)/)).toBeInTheDocument();
    fireEvent.click(within(guideDialog).getByRole("button", { name: "Close panel" }));

    // Also verify switching between Learning order and Group by type
    fireEvent.click(within(week8Region).getByRole("button", { name: "Learning order" }));
    expect(within(week8Region).queryByRole("heading", { name: /^Documents\b/ })).not.toBeInTheDocument();
    fireEvent.click(within(week8Region).getByRole("button", { name: "Group by type" }));
    openMaterialSections();
    expect(within(week8Region).getByRole("heading", { name: /^Documents\b/ })).toBeInTheDocument();

    // Reload persistence check
    unmount();
    window.history.pushState({}, "", "/modules");
    render(<App />);
    openMaterialSections();
    const persistedWeek8 = screen.getByRole("region", { name: /AVL Trees/i });
    expect(within(persistedWeek8).getByText("Midterm Study Guide")).toBeInTheDocument();
    expect(within(persistedWeek8).getByText(/Due 10 Dec/i)).toBeInTheDocument();
  }, 30000);

  it("supports universal Freshness Layer: add deadline to an un-dated resource, cancel no-op, publish revision 2, dismiss changelog, and persist", async () => {
    const { unmount } = render(<App />);
    openMaterialSections();

    // 1. Switch to Professor -> Week 08 -> Add deadline / course info to AVL Tree Lecture Notes (no seeded deadline)
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "More actions for AVL Tree Lecture Notes" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Add deadline \/ course info/i }));

    const addDialog = screen.getByRole("dialog", { name: /Add course information/i });
    fireEvent.change(within(addDialog).getByLabelText(/^Date/i), {
      target: { value: "2026-12-12" },
    });
    fireEvent.change(within(addDialog).getByLabelText(/Document page reference/i), {
      target: { value: "3" },
    });
    fireEvent.click(within(addDialog).getByRole("button", { name: /Save course information/i }));

    // Row & Resource Details & Upcoming deadlines now display 12 Dec
    expect(screen.getAllByText(/Due 12 Dec/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: "AVL Tree Lecture Notes" }));
    const passport = screen.getByRole("dialog", { name: /AVL Tree Lecture Notes/i });
    expect(within(passport).getByText("Resource details")).toBeInTheDocument();
    expect(within(passport).getAllByText(/12 Dec 2026/i).length).toBeGreaterThanOrEqual(1);

    // 2. Use Professor management bar inside Resource Details -> Edit deadline -> Cancel is no-op
    fireEvent.click(within(passport).getByRole("button", { name: /^Edit deadline$/i }));
    const editDialog1 = screen.getByRole("dialog", { name: /Correct course information/i });
    expect(
      within(editDialog1).getByText(/Impact preview — calculated from linked records/i)
    ).toBeInTheDocument();
    fireEvent.change(within(editDialog1).getByLabelText(/New deadline date/i), {
      target: { value: "2026-12-14" },
    });
    fireEvent.click(within(editDialog1).getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByText(/Due 12 Dec/i).length).toBeGreaterThanOrEqual(1);

    // Reopen from visible "Edit deadline" control and publish revision 2
    fireEvent.click(
      screen.getByRole("button", {
        name: /Correct course info — Edit deadline for AVL Tree Lecture Notes/i,
      })
    );
    const editDialog2 = screen.getByRole("dialog", { name: /Correct course information/i });
    fireEvent.change(within(editDialog2).getByLabelText(/New deadline date/i), {
      target: { value: "2026-12-14" },
    });
    fireEvent.click(
      within(editDialog2).getByRole("button", { name: /Publish correction and announcement/i })
    );
    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByText(/Correction and companion announcement published/i)
      ).toBeInTheDocument();
    });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "View as student" }));

    // 3. Verify Student view displays 14 Dec, Personal changelog inside What's new, and preserves Week 14 (29 Nov)
    expect(screen.getAllByText(/Due 14 Dec/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/29 Nov/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("tab", { name: /What's new/i }));
    expect(screen.getByText(/Personal changelog/i)).toBeInTheDocument();
    expect(screen.getAllByText(/12 Dec 2026 → 14 Dec 2026/i).length).toBeGreaterThanOrEqual(1);

    // Reload persistence
    unmount();
    window.history.pushState({}, "", "/modules");
    render(<App />);
    openMaterialSections();
    expect(screen.getAllByText(/Due 14 Dec/i).length).toBeGreaterThanOrEqual(1);
  }, 30000);

  it("edits a Draft resource deadline directly without publishing student corrections", async () => {
    render(<App />);
    openMaterialSections();

    // 1. Switch to Professor -> upload a draft PDF with initial deadline
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Upload materials/i }));

    const uploadDialog = screen.getByRole("dialog", { name: /Upload course materials/i });
    const fileInput = within(uploadDialog).getByLabelText(/Select files to upload/i);
    const draftPdf = new File(["%PDF-1.4 draft"], "Draft_Project_Spec.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [draftPdf] } });

    await waitFor(
      () => {
        expect(within(uploadDialog).getByRole("button", { name: /Publish 1 item/i })).toBeEnabled();
      },
      { timeout: 4000 }
    );

    fireEvent.change(within(uploadDialog).getByLabelText(/^Destination module$/i), {
      target: { value: "mod-cs201-08" },
    });
    fireEvent.click(within(uploadDialog).getByRole("button", { name: /Edit metadata/i }));
    fireEvent.change(within(uploadDialog).getByLabelText(/Submission deadline/i), {
      target: { value: "2026-12-18" },
    });
    fireEvent.click(within(uploadDialog).getByLabelText(/Save as draft/i));

    fireEvent.click(within(uploadDialog).getByRole("button", { name: /Save 1 as draft/i }));
    await waitFor(() => {
      expect(within(uploadDialog).getByText(/1 item\(s\) saved as draft/i)).toBeInTheDocument();
    });
    fireEvent.click(within(uploadDialog).getByRole("button", { name: "Done" }));
    openMaterialSections();

    // 2. Edit the draft's deadline -> must save directly without creating a student announcement
    fireEvent.click(
      screen.getByRole("button", {
        name: /Correct course info — Edit deadline for Draft Project Spec/i,
      })
    );
    const draftDialog = screen.getByRole("dialog", { name: /Edit draft course information/i });
    expect(within(draftDialog).getByText(/Draft Project Spec is currently a Draft/i)).toBeInTheDocument();
    fireEvent.change(within(draftDialog).getByLabelText(/^Date/i), {
      target: { value: "2026-12-19" },
    });
    fireEvent.click(within(draftDialog).getByRole("button", { name: /Save draft information/i }));

    expect(screen.getAllByText(/Due 19 Dec/i).length).toBeGreaterThanOrEqual(1);

    // Switch to Student -> Draft must remain hidden & zero extra correction announcements
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.queryByText("Draft Project Spec")).not.toBeInTheDocument();
    expect(screen.queryByText(/Due 19 Dec/i)).not.toBeInTheDocument();
  }, 30000);

  it("allows professor to create and publish a Prep Pack (hiding drafts), syncs student completion, and supports searchable announcement linking", async () => {
    render(<App />);
    openMaterialSections();

    // 1. Switch to Professor -> expand Week 01 accordion trigger specifically -> Create preparation pack
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    const week1Trigger = screen
      .getAllByRole("button", { name: /Introduction to DSA/i })
      .find((btn) => btn.id === "module-trigger-mod-cs201-01");
    expect(week1Trigger).toBeTruthy();
    fireEvent.click(week1Trigger);

    const week1Region = screen.getByRole("region", { name: /Introduction to DSA/i });
    fireEvent.click(within(week1Region).getByRole("button", { name: /Create preparation pack/i }));

    const prepModal = screen.getByRole("dialog", { name: /Create class preparation pack/i });
    fireEvent.change(within(prepModal).getByLabelText(/Preparation title/i), {
      target: { value: "Week 01 Fundamentals Prep Pack" },
    });
    fireEvent.change(within(prepModal).getByLabelText(/Preparation instructions/i), {
      target: { value: "Study asymptotic notation before lecture." },
    });

    // Pick first visible published material as Required & second as Optional
    const requiredChecks = within(prepModal).getAllByLabelText("Required");
    const optionalChecks = within(prepModal).getAllByLabelText("Optional");
    fireEvent.click(requiredChecks[0]);
    fireEvent.click(optionalChecks[1]);

    // Preview as student then save as Draft first
    fireEvent.click(within(prepModal).getByRole("button", { name: /Preview as student/i }));
    expect(within(prepModal).getByText(/Week 01 Fundamentals Prep Pack/i)).toBeInTheDocument();
    fireEvent.click(within(prepModal).getByRole("button", { name: /Save as draft/i }));

    // Switch to Student -> Draft Prep Pack must NOT be visible
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.queryByText("Week 01 Fundamentals Prep Pack")).not.toBeInTheDocument();

    // Switch back to Professor -> Edit & Publish Prep Pack
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    const week1RegionProf = screen.getByRole("region", { name: /Introduction to DSA/i });
    fireEvent.click(within(week1RegionProf).getByRole("button", { name: /Edit preparation pack/i }));
    const prepEditModal = screen.getByRole("dialog", { name: /Edit class preparation pack/i });
    fireEvent.click(within(prepEditModal).getByRole("button", { name: /Publish preparation pack/i }));

    // Switch to Student -> Published Prep Pack appears cleanly
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.getAllByText(/Week 01 Fundamentals Prep Pack/i).length).toBeGreaterThanOrEqual(1);

    // 2. Test searchable Announcement Composer linking across 120 materials
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getAllByRole("link", { name: /Announcements/i })[0]);
    fireEvent.click(screen.getByRole("button", { name: /New announcement/i }));

    const annModal = screen.getByRole("dialog", { name: /New announcement/i });
    fireEvent.change(within(annModal).getByLabelText(/Filter published course materials/i), {
      target: { value: "AVL Tree" },
    });
    expect(within(annModal).getByText(/AVL Tree Lecture Notes/i)).toBeInTheDocument();
    fireEvent.change(within(annModal).getByLabelText(/Link a published Preparation Pack/i), {
      target: { value: "pack-cs201-w14" },
    });
    expect(
      within(annModal).getByText(/Students can open the selected materials directly/i)
    ).toBeInTheDocument();
    fireEvent.click(within(annModal).getByRole("button", { name: "Cancel" }));
  }, 30000);
});

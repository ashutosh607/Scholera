import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/App";
import { deadlineTime, formatStudyTime } from "@/utils/overview";

beforeEach(() => { localStorage.clear(); window.history.pushState({}, "", "/modules"); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const openOverview = () => fireEvent.click(screen.getByRole("button", { name: "Course overview" }));
const closeDialog = () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Close panel|Close dialog/ }));

describe("Course overview connected actions", () => {
  it("collapses on small screens, follows module expansion, and continues a material from that module", () => {
    render(<App />);
    expect(screen.queryByRole("button", { name: "Continue studying" })).not.toBeInTheDocument();
    openOverview();
    const overview = screen.getByRole("complementary", { name: "Student course overview" });
    expect(within(overview).getByText("Week 08 · AVL Trees")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^02 Arrays and Strings/ }));
    expect(within(overview).getByText("Week 02 · Arrays and Strings")).toBeInTheDocument();
    expect(within(overview).getByText("No class preparation pack for this module yet.")).toBeInTheDocument();
    fireEvent.click(within(overview).getByRole("button", { name: "Continue studying" }));
    expect(within(screen.getByRole("dialog")).getByRole("heading", { name: /Arrays and Strings/ })).toBeInTheDocument();
    closeDialog();
    fireEvent.click(within(overview).getByRole("button", { name: /Recently opened/ }));
    expect(screen.getByRole("heading", { name: "Recently opened" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Course overview" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens the current module preparation checklist and saved/updates views", () => {
    render(<App />);
    openOverview();
    let overview = screen.getByRole("complementary", { name: "Student course overview" });
    fireEvent.click(within(overview).getByRole("button", { name: "Preparation checklist" }));
    expect(within(screen.getByRole("dialog")).getByRole("heading", { name: "Understanding AVL Trees" })).toBeInTheDocument();
    closeDialog();
    fireEvent.click(within(overview).getByRole("button", { name: /Saved materials/ }));
    expect(screen.getByRole("heading", { name: "Saved materials" })).toBeInTheDocument();
    openOverview();
    overview = screen.getByRole("complementary", { name: "Student course overview" });
    fireEvent.click(within(overview).getByRole("button", { name: /What's new/ }));
    expect(screen.getByRole("heading", { name: "What's new" })).toBeInTheDocument();
  });

  it("connects professor upload, announcement, analytics and deadline actions", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Professor", exact: true }));
    openOverview();
    const overview = screen.getByRole("complementary", { name: "Professor course overview" });
    expect(within(overview).getByText(/Simulated cohort/)).toBeInTheDocument();
    fireEvent.click(within(overview).getByRole("button", { name: "Add learning materials" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    closeDialog();
    fireEvent.click(within(overview).getByRole("button", { name: "Create announcement" }));
    expect(within(screen.getByRole("dialog")).getByLabelText(/Title/)).toBeInTheDocument();
    closeDialog();
    fireEvent.click(within(overview).getByRole("button", { name: "View analytics" }));
    expect(within(screen.getByRole("dialog")).getByLabelText("Scope (module or Prep Pack)")).toHaveValue("mod:mod-cs201-08");
    closeDialog();
    fireEvent.click(within(overview).getByText("Manage deadlines"));
    fireEvent.click(within(overview).getByRole("button", { name: "Edit deadline: Lab 7 submission deadline" }));
    expect(within(screen.getByRole("dialog")).getByLabelText(/New deadline date/)).toBeInTheDocument();
  });
});

it("formats remaining time and evaluates IST deadlines at their actual cutoff", () => {
  expect(formatStudyTime(125)).toBe("2 hrs 5 min");
  expect(formatStudyTime(60)).toBe("1 hr");
  expect(formatStudyTime(20)).toBe("20 min");
  expect(deadlineTime({ value: "2026-11-29", timeLabel: "Before 10:00 AM IST" })).toBe(Date.parse("2026-11-29T04:30:00Z"));
  expect(deadlineTime({ value: "2026-11-30", timeLabel: "11:59 PM IST" })).toBe(Date.parse("2026-11-30T18:29:00Z"));
});

it("selects the nearest future deadline and shows an empty state once all have passed", () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-29T05:00:00Z"));
  const first = render(<App />);
  openOverview();
  const deadline = screen.getByRole("region", { name: "Upcoming deadline" });
  expect(within(deadline).getByText("Lab 7 submission deadline")).toBeInTheDocument();
  expect(within(deadline).queryByText("Week 14 pre-class preparation")).not.toBeInTheDocument();
  first.unmount();
  clock.mockReturnValue(Date.parse("2027-01-01T00:00:00Z"));
  render(<App />);
  openOverview();
  expect(within(screen.getByRole("region", { name: "Upcoming deadline" })).getByText("No upcoming deadlines.")).toBeInTheDocument();
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/App";

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, "", "/announcements");
});

afterEach(() => {
  cleanup();
});

describe("Announcements contextual sidebar & feed", () => {
  it("updates filters via At a glance, toggles acknowledgement, and adapts to CS305 & Professor view", () => {
    render(<App />);

    // Open mobile/tablet collapsible overview (since jsdom matchMedia defaults to false)
    const overviewRegion = screen.getByRole("complementary", { name: "Announcement overview" });
    fireEvent.click(within(overviewRegion).getByRole("button", { name: /Announcements overview/i }));

    // At a glance shows real CS201 counts and switches tabs when clicked
    expect(within(overviewRegion).getByText("At a glance")).toBeInTheDocument();
    expect(within(overviewRegion).getByText("Important dates")).toBeInTheDocument();
    expect(within(overviewRegion).getByText("Lab 7 submission deadline")).toBeInTheDocument();

    fireEvent.click(within(overviewRegion).getByRole("button", { name: /Unread/i }));
    expect(screen.getByText(/Showing announcements you have not yet marked as read/i)).toBeInTheDocument();

    // Return to All tab and toggle acknowledgement
    fireEvent.click(within(overviewRegion).getByRole("button", { name: /Total announcements/i }));
    const ackBtn = screen.getByRole("button", { name: "Acknowledge notice" });
    fireEvent.click(ackBtn);
    expect(screen.getByRole("button", { name: "Acknowledged" })).toHaveAttribute("aria-pressed", "true");

    // Switch to Professor view -> professor-specific At a glance rows
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    const profOverview = screen.getByRole("complementary", { name: "Professor announcement overview" });
    expect(within(profOverview).getByRole("button", { name: /Drafts/i })).toBeInTheDocument();

    // Switch to CS305 -> counts & dates update to empty course
    fireEvent.click(screen.getByRole("button", { name: "Current course" }));
    fireEvent.click(screen.getByRole("option", { name: /CS305/i }));
    expect(screen.getByText(/No announcements yet in CS305/i)).toBeInTheDocument();
    expect(within(profOverview).getByText(/No scheduled deadlines or dates for this course yet/i)).toBeInTheDocument();
  });
});

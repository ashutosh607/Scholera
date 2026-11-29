import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/App";
import { CourseSwitcher } from "@/components/layout/CourseSwitcher";

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, "", "/modules");
});

afterEach(() => {
  cleanup();
});

describe("CourseSwitcher", () => {
  it("supports click toggle, outside click close, and keyboard navigation (ArrowDown, Enter, Escape)", () => {
    let selected = "c1";
    const courses = [
      { id: "c1", code: "CS201", title: "Data Structures & Algorithms", semester: "Semester IV" },
      { id: "c2", code: "CS305", title: "Computer Networks & Distributed Systems Architecture", semester: "Semester V" },
    ];

    render(
      <div>
        <CourseSwitcher
          courses={courses}
          activeCourse={courses[0]}
          onSelectCourse={(id) => {
            selected = id;
          }}
        />
        <button type="button">Outside target</button>
      </div>
    );

    const trigger = screen.getByRole("button", { name: "Current course" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    // Open on click
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(screen.getByText("Switch course")).toBeInTheDocument();
    expect(within(listbox).getByRole("option", { name: /CS201/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    // Close on Escape
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).toBeNull();

    // Open via ArrowDown, move down to CS305, press Enter
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(selected).toBe("c2");
    expect(screen.queryByRole("listbox")).toBeNull();

    // Open again and close via outside click
    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside target" }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("switches between CS201 and CS305 in both Student and Professor views", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Data Structures & Algorithms" })).toBeInTheDocument();

    // Switch to CS305 in Student view
    fireEvent.click(screen.getByRole("button", { name: "Current course" }));
    fireEvent.click(screen.getByRole("option", { name: /CS305/i }));
    expect(screen.getByText(/CS305 has no published modules yet/i)).toBeInTheDocument();

    // Switch to Professor view on CS305
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    expect(screen.getByText(/Set up CS305/i)).toBeInTheDocument();

    // Switch back to CS201 in Professor view
    fireEvent.click(screen.getByRole("button", { name: "Current course" }));
    fireEvent.click(screen.getByRole("option", { name: /CS201/i }));
    expect(screen.getByRole("heading", { name: "Data Structures & Algorithms" })).toBeInTheDocument();
  });
});

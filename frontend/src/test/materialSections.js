import { fireEvent, screen } from "@testing-library/react";

// Existing file-action workflows now enter the collapsed material section first.
export function openMaterialSections() {
  screen.queryAllByRole("button", { expanded: false }).filter((button) =>
    button.classList.contains("material-section-trigger")
  ).forEach((button) => fireEvent.click(button));
}

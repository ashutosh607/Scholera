import { afterEach, beforeEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/App";

beforeEach(() => { localStorage.clear(); window.history.pushState({}, "", "/modules"); });
afterEach(cleanup);

it.each(["Student", "Professor"])("keeps file sections closed until selected in %s view", (role) => {
  render(<App />);
  if (role === "Professor") fireEvent.click(screen.getByRole("button", { name: "Professor", exact: true }));
  const module = screen.getByRole("region", { name: /^08 AVL Trees/ });
  const pdf = within(module).getByRole("button", { name: /^PDF documents/ });
  const video = within(module).getByRole("button", { name: /^Videos/ });
  expect(pdf).toHaveAttribute("aria-expanded", "false");
  expect(within(module).queryByRole("button", { name: "AVL Tree Lecture Notes" })).not.toBeInTheDocument();
  fireEvent.click(pdf);
  expect(pdf).toHaveAttribute("aria-expanded", "true");
  const files = within(module).getByRole("region", { name: /^PDF documents/ });
  fireEvent.click(within(files).getByRole("button", { name: "AVL Tree Lecture Notes" }));
  expect(screen.getByRole("dialog", { name: /AVL Tree Lecture Notes/ })).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close panel" }));
  expect(video).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(pdf);
  expect(pdf).toHaveAttribute("aria-expanded", "false");
  expect(within(module).queryByRole("button", { name: "AVL Tree Lecture Notes" })).not.toBeInTheDocument();
  fireEvent.click(within(module).getByRole("button", { name: "Learning order" }));
  expect(within(module).getByRole("button", { name: "AVL Tree Lecture Notes" })).toBeInTheDocument();
});

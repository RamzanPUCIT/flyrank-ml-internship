import { describe, expect, it } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Modal from "@/playground/Modal";
import Tabs from "@/playground/Tabs";
import Disclosure from "@/playground/Disclosure";

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <button type="button">Outside</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Delete item?" description="Cannot be undone.">
        <button type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="button">Delete</button>
      </Modal>
    </div>
  );
}

describe("Modal", () => {
  it("is a named, described modal dialog and moves focus inside on open", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    const dialog = screen.getByRole("dialog", { name: "Delete item?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Cannot be undone.");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("traps Tab and Shift+Tab inside the dialog", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.tab();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  });

  it("closes on Escape, returns focus to the opener and un-inerts the page", async () => {
    const user = userEvent.setup();
    const { container } = render(<ModalHarness />);
    const opener = screen.getByRole("button", { name: "Open" });
    await user.click(opener);
    expect(container).toHaveAttribute("inert");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(container).not.toHaveAttribute("inert");
  });
});

const items = [
  { id: "a", label: "Stock", content: <p>stock panel</p> },
  { id: "b", label: "Sales", content: <p>sales panel</p> },
  { id: "c", label: "Udhaar", content: <p>udhaar panel</p> },
];

describe("Tabs", () => {
  it("uses tablist/tab/tabpanel roles with a roving tabindex", () => {
    render(<Tabs label="Summary" items={items} />);
    expect(screen.getByRole("tablist", { name: "Summary" })).toBeInTheDocument();
    const [stock, sales] = screen.getAllByRole("tab");
    expect(stock).toHaveAttribute("aria-selected", "true");
    expect(stock).toHaveAttribute("tabindex", "0");
    expect(sales).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel", { name: "Stock" })).toHaveTextContent("stock panel");
  });

  it("moves with arrows (wrapping), Home and End, and Tab enters the panel", async () => {
    const user = userEvent.setup();
    render(<Tabs label="Summary" items={items} />);
    await user.tab();
    expect(screen.getByRole("tab", { name: "Stock" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Sales" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Sales" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Udhaar" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Stock" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tabpanel", { name: "Udhaar" })).toBeVisible();
    await user.tab();
    expect(screen.getByRole("tabpanel", { name: "Udhaar" })).toHaveFocus();
  });
});

describe("Disclosure", () => {
  it("toggles with Enter and Space and keeps aria-expanded in sync", async () => {
    const user = userEvent.setup();
    render(<Disclosure summary="How does udhaar work?">Running balance per customer.</Disclosure>);
    const button = screen.getByRole("button", { name: "How does udhaar work?" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Running balance per customer.")).not.toBeVisible();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Running balance per customer.")).toBeVisible();
    await user.keyboard(" ");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

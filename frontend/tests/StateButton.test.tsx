import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StateButton from "@/components/StateButton";

function setup(action: () => Promise<void>) {
  render(
    <StateButton label="Save bill" loadingLabel="Saving…" successLabel="Saved" errorLabel="Try again" action={action} successHoldMs={50} />,
  );
  return userEvent.setup();
}

describe("StateButton", () => {
  it("goes idle → loading → success → idle and announces each step", async () => {
    let resolve!: () => void;
    const user = setup(() => new Promise<void>((r) => (resolve = r)));
    const button = screen.getByRole("button", { name: "Save bill" });
    await user.click(button);
    expect(button).toHaveAttribute("data-state", "loading");
    expect(button).toHaveAccessibleName("Saving…");
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
    await act(async () => resolve());
    expect(button).toHaveAttribute("data-state", "success");
    expect(button).toHaveAccessibleName("Saved");
    await act(() => new Promise((r) => setTimeout(r, 80)));
    expect(button).toHaveAttribute("data-state", "idle");
  });

  it("shows a retry label on failure and keeps focus on the button", async () => {
    const user = setup(() => Promise.reject(new Error("x")));
    await user.tab();
    await user.keyboard("{Enter}");
    const button = screen.getByRole("button", { name: "Try again" });
    expect(button).toHaveAttribute("data-state", "error");
    expect(button).toHaveFocus();
  });

  it("ignores repeated clicks while loading", async () => {
    const action = vi.fn(() => new Promise<void>(() => {}));
    const user = setup(action);
    const button = screen.getByRole("button", { name: "Save bill" });
    await user.click(button);
    await user.click(button);
    await user.click(button);
    expect(action).toHaveBeenCalledTimes(1);
  });
});

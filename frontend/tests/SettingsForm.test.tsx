import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SettingsForm from "@/components/SettingsForm";

function setup() {
  render(<SettingsForm />);
  return userEvent.setup();
}

describe("SettingsForm", () => {
  it("links each error to its field and focuses the first invalid one", async () => {
    const user = setup();
    const phone = screen.getByLabelText("Contact number");
    await user.type(phone, "12345");
    const threshold = screen.getByLabelText("Low-stock threshold");
    await user.clear(threshold);
    await user.type(threshold, "2.5");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(phone).toHaveFocus();
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(phone).toHaveAccessibleDescription(/Use a mobile number like/);
    expect(threshold).toHaveAccessibleDescription(/Use a whole number/);
    expect(screen.getByRole("status")).toHaveTextContent("Please fix the highlighted fields.");
  });

  it("saves valid settings, normalises the phone and announces success", async () => {
    const user = setup();
    await user.type(screen.getByLabelText("Contact number"), "0300-1234567");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(screen.getByRole("status")).toHaveTextContent("Settings saved.");
    expect(screen.getByLabelText("Contact number")).toHaveValue("+923001234567");
    expect(JSON.parse(localStorage.getItem("kiryana.settings.v1") ?? "{}").phone).toBe("+923001234567");
  });

  it("is fully keyboard operable", async () => {
    const user = setup();
    await user.tab();
    expect(screen.getByLabelText("Store name")).toHaveFocus();
    await user.tab();
    await user.keyboard("03001234567");
    await user.tab();
    await user.tab();
    expect(screen.getByRole("radio", { name: "Both / دونوں" })).toHaveFocus();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Settings saved.");
  });
});

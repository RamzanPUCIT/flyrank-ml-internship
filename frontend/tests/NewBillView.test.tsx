import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/components/StoreProvider";
import NewBillView from "@/components/NewBillView";
import UdhaarView from "@/components/UdhaarView";

const ui = () => render(<StoreProvider><NewBillView /><UdhaarView /></StoreProvider>);

describe("New bill flow (offline parser)", () => {
  it("shows an error and focuses the box when the order is empty", async () => {
    const user = userEvent.setup();
    ui();
    await user.click(await screen.findByRole("button", { name: "Draft the bill" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Paste or type the order first.");
    expect(screen.getByLabelText("Customer's order")).toHaveFocus();
  });

  it("drafts a bill from a Roman Urdu order, lists unknown items, and saves it to udhaar", async () => {
    const user = userEvent.setup();
    ui();
    await user.type(await screen.findByLabelText("Customer's order"), "2 kilo cheeni, do anday, ek pampers");
    await user.click(screen.getByRole("button", { name: "Draft the bill" }));
    const table = await screen.findByRole("table", { name: "Draft bill lines" });
    expect(within(table).getByRole("rowheader", { name: /Sugar 1kg/ })).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: /Eggs/ })).toBeInTheDocument();
    expect(screen.getByText("Not understood (1)")).toBeInTheDocument();
    expect(screen.getByText(/offline parser/)).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /Add to udhaar/ }));
    await user.click(screen.getByRole("button", { name: /Save bill/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Udhaar needs the customer's name.");
    await user.type(screen.getByLabelText("Customer name"), "Ali");
    await user.click(screen.getByRole("button", { name: /Save bill/ }));
    expect(screen.getByText(/Bill saved: Rs 1,040 added to Ali's udhaar/)).toBeInTheDocument();
    expect(screen.getByText("Rs 1,040 owed")).toBeInTheDocument();
  });

  it("can remove a line before saving", async () => {
    const user = userEvent.setup();
    ui();
    await user.type(await screen.findByLabelText("Customer's order"), "namak, sabun");
    await user.click(screen.getByRole("button", { name: "Draft the bill" }));
    await user.click(await screen.findByRole("button", { name: "Remove Salt 800g" }));
    expect(screen.queryByRole("button", { name: "Remove Salt 800g" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save bill · Rs 120/ })).toBeInTheDocument();
  });
});

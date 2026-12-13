"use client";

import { useRef, useState } from "react";
import Modal from "@/playground/Modal";
import Tabs from "@/playground/Tabs";
import Disclosure from "@/playground/Disclosure";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs as ShadTabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const buttonClass = "rounded bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900";
const secondaryClass = "rounded border border-line bg-white px-4 py-2 font-medium";

const tabItems = [
  { id: "stock", label: "Stock", content: <p>Atta 10kg: 14 bags. Cooking oil 5L: 3 (low).</p> },
  { id: "sales", label: "Sales", content: <p>Today: Rs 18,450 from 37 bills.</p> },
  { id: "udhaar", label: "Udhaar", content: <p>Owed by 6 customers: Rs 9,200 in total.</p> },
];

export default function PlaygroundDemo() {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState("");
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <h2 className="text-lg font-semibold">Built by hand</h2>

        <div className="space-y-2">
          <h3 className="font-medium">Modal dialog</h3>
          <button type="button" className={buttonClass} onClick={() => setOpen(true)}>
            Delete product…
          </button>
          <p role="status" className="text-sm text-muted">
            {deleted}
          </p>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Delete “Cooking oil 5L”?"
            description="Its stock history stays in reports. This cannot be undone."
            initialFocusRef={cancelRef}
          >
            <div className="flex justify-end gap-2">
              <button ref={cancelRef} type="button" className={secondaryClass} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="rounded bg-danger px-4 py-2 font-medium text-white"
                onClick={() => {
                  setDeleted("Cooking oil 5L deleted.");
                  setOpen(false);
                }}
              >
                Delete
              </button>
            </div>
          </Modal>
        </div>

        <div className="space-y-2">
          <h3 className="font-medium">Tabs</h3>
          <Tabs label="Store summary" items={tabItems} />
        </div>

        <div className="space-y-2">
          <h3 className="font-medium">Disclosure</h3>
          <Disclosure summary="How does udhaar (credit) work?">
            Each customer has a running balance. A sale on credit adds to it, a payment reduces it.
          </Disclosure>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-lg font-semibold">shadcn/ui (Radix)</h2>

        <div className="space-y-2">
          <h3 className="font-medium">Dialog</h3>
          <Dialog>
            <DialogTrigger className={buttonClass}>Delete product…</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete “Cooking oil 5L”?</DialogTitle>
                <DialogDescription>Its stock history stays in reports. This cannot be undone.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose className={secondaryClass}>Cancel</DialogClose>
                <DialogClose className="rounded bg-danger px-4 py-2 font-medium text-white">Delete</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-2">
          <h3 className="font-medium">Tabs</h3>
          <ShadTabs defaultValue="stock">
            <TabsList aria-label="Store summary (shadcn)" className="bg-secondary">
              {tabItems.map((t) => (
                <TabsTrigger key={t.id} value={t.id}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabItems.map((t) => (
              <TabsContent key={t.id} value={t.id}>
                {t.content}
              </TabsContent>
            ))}
          </ShadTabs>
        </div>
      </div>
    </div>
  );
}

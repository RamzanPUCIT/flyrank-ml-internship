import InventoryView from "@/components/InventoryView";
import { PageTitle } from "@/components/Ui";

export default function Page() {
  return (
    <section aria-labelledby="page-title">
      <PageTitle title="Inventory">Search in English, Roman Urdu or Urdu. Change a stock number and leave the box to save.</PageTitle>
      <InventoryView />
    </section>
  );
}

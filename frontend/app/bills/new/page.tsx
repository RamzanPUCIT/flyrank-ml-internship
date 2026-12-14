import NewBillView from "@/components/NewBillView";
import { PageTitle } from "@/components/Ui";

export default function Page() {
  return (
    <section aria-labelledby="page-title">
      <PageTitle title="New bill">Paste the customer&apos;s WhatsApp order. The dashboard drafts the bill; you check it and save.</PageTitle>
      <NewBillView />
    </section>
  );
}

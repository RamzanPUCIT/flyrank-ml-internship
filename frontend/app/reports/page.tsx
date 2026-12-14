import ReportsView from "@/components/ReportsView";
import { PageTitle } from "@/components/Ui";

export default function Page() {
  return (
    <section aria-labelledby="page-title">
      <PageTitle title="Reports">Every bill, newest first. Download as CSV (opens in Excel) or print.</PageTitle>
      <ReportsView />
    </section>
  );
}

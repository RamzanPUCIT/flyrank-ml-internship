import TodayView from "@/components/TodayView";
import { PageTitle } from "@/components/Ui";

export default function Page() {
  return (
    <section aria-labelledby="page-title">
      <PageTitle title="Today">Sales, low stock and udhaar at a glance.</PageTitle>
      <TodayView />
    </section>
  );
}

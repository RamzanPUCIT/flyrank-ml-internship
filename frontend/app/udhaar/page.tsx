import UdhaarView from "@/components/UdhaarView";
import { PageTitle } from "@/components/Ui";

export default function Page() {
  return (
    <section aria-labelledby="page-title">
      <PageTitle title="Udhaar khata">Who owes the store, and payments received.</PageTitle>
      <UdhaarView />
    </section>
  );
}

import HealthCheck from "@/components/HealthCheck";

export const metadata = { title: "Health · Kiryana Store Dashboard" };

export default function HealthPage() {
  return (
    <section aria-labelledby="health-title" className="space-y-4">
      <h1 id="health-title" className="text-2xl font-semibold">
        Health check
      </h1>
      <HealthCheck />
    </section>
  );
}

import SettingsForm from "@/components/SettingsForm";
import AiKeyForm from "@/components/AiKeyForm";

export default function SettingsPage() {
  return (
    <section aria-labelledby="settings-title" className="space-y-4">
      <h1 id="settings-title" className="text-2xl font-semibold">
        Settings
      </h1>
      <p className="text-muted">Used on receipts and for low-stock alerts.</p>
      <SettingsForm />
      <AiKeyForm />
    </section>
  );
}

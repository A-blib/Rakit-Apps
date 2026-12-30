import type { Metadata } from "next";
import { PageHeader } from "../PageHeader";
import { Panel } from "../Panel";
import { ThemePicker } from "./ThemePicker";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Pengaturan" description="Atur tampilan dashboard di browser ini." />
      <Panel title="Tema" description="Tiga tema yang sama dengan aplikasi OrgSpace di HP.">
        <ThemePicker />
      </Panel>
    </div>
  );
}

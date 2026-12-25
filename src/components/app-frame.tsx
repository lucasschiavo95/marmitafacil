import { AppShell } from "@/components/app-shell";
import { getBusinessName } from "@/lib/queries";

export async function AppFrame({ children }: { children: React.ReactNode }) {
  const businessName = await getBusinessName();
  return <AppShell businessName={businessName}>{children}</AppShell>;
}

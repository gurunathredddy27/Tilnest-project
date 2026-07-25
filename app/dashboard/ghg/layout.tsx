import GHGAppShell from "@/components/ghg/layout/GHGAppShell";

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GHGAppShell>
      {children}
    </GHGAppShell>
  );
}
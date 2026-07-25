import TopNavbar from "@/components/auth/dashboard/TopNavbar";
import AuditAlerts from "@/components/auth/dashboard/AuditAlerts";
import SmartflowPanel from "@/components/auth/dashboard/SmartflowPanel";
import GHGSummary from "@/components/auth/dashboard/GHGSummary";
import QuickActions from "@/components/auth/dashboard/QuickActions";

export default function ClientOperationsPage() {
  return (
    <main className="bg-white min-h-screen">
      <TopNavbar role="CLIENT" />

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <AuditAlerts />
          <SmartflowPanel />
        </div>

        <div className="space-y-6">
          <GHGSummary />
          <QuickActions />
        </div>
      </div>
    </main>
  );
}
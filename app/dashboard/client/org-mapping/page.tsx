import TopNavbar from "@/components/auth/dashboard/TopNavbar";
import GlobalBoundaryBuilder from "@/components/boundary/GlobalBoundaryBuilder";

export default function ClientOrgMappingPage() {
  return (
    <main className="bg-white min-h-screen">
      <TopNavbar role="CLIENT" />
      <GlobalBoundaryBuilder />
    </main>
  );
}
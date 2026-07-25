import TopNavbar from "@/components/auth/dashboard/TopNavbar";
import TaskDelegationScreen from "@/components/delegation/TaskDelegationScreen";

export default function ClientTaskDelegationPage() {
  return (
    <main className="bg-white min-h-screen">
      <TopNavbar role="CLIENT" />
      <TaskDelegationScreen />
    </main>
  );
}
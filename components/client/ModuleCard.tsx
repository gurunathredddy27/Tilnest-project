import { useRouter } from "next/navigation";


type ModuleCardProps = {
  title: string;
  status: string;
  progress: number;
  tooltip: string;
};

export default function ModuleCard({
  title,
  status,
  progress,
  tooltip,
}: ModuleCardProps) {
  const isCompleted = status === "completed";
  const isInProgress = status === "in-progress";
  const isNotStarted = status === "not-started";
  const isLocked = status === "locked";
  const router = useRouter();

  const moduleRoutes: Record<string, string> = {
    "Full GHG Inventory Builder": "/dashboard/ghg",
    "Materiality Assessment": "/dashboard/materiality",
    "Transition Planning": "/dashboard/transition-planning",
    "Scenario Analysis": "/dashboard/scenario",
    "Report Generator": "/dashboard/report",
  };

  return (
    <div
      title={tooltip}
      onClick={() => {
        if (isLocked) return;

        const route = moduleRoutes[title];

        if (route) {
          router.push(route);
        }
      }}
    className={`border rounded-lg p-4 bg-white transition hover:shadow-md ${
      isLocked
        ? "opacity-50 bg-gray-50 cursor-not-allowed"
        : "cursor-pointer"
    }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-sm text-[#0f2f4a]">
          {title}
        </h3>

        {isLocked && <span className="text-gray-500 text-sm">🔒</span>}
      </div>

      <div className="mt-3">
        {isCompleted && (
          <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
            Completed
          </span>
        )}

        {isInProgress && (
          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
            In Progress
          </span>
        )}

        {isNotStarted && (
          <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
            Not Started
          </span>
        )}

        {isLocked && (
          <span className="text-xs px-2 py-1 rounded-full bg-gray-200 text-gray-600">
            Locked
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>

        <div className="w-full bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full ${
              isCompleted
                ? "bg-green-600"
                : isInProgress
                ? "bg-blue-600"
                : "bg-gray-300"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
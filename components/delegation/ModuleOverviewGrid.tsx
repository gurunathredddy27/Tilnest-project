"use client";

import { ModuleItem } from "./delegationData";

type Props = {
  modules: ModuleItem[];
  onSelect: (module: ModuleItem) => void;
};

export default function ModuleOverviewGrid({ modules, onSelect }: Props) {
  return (
    <section className="grid grid-cols-4 gap-4 mb-4">
      {modules.map((module) => (
        <button
          key={module.id}
          onClick={() => onSelect(module)}
          className="bg-white border rounded-md p-4 text-left hover:border-[#00b36b] hover:ring-1 hover:ring-[#00b36b] transition"
        >
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="text-[13px] font-semibold text-[#0f2f4a]">
                {module.title}
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">
                {module.subtitle}
              </p>
            </div>

            <span className="text-[11px] font-semibold text-gray-500">
              {module.progress}%
            </span>
          </div>

          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
            <div
              className="h-full rounded-full"
              style={{
                width: `${module.progress}%`,
                backgroundColor: module.color,
              }}
            />
          </div>

          <div className="flex items-center gap-2">
  {module.assignedUsers.length > 0 ? (
    <div className="flex -space-x-2">
      {module.assignedUsers.map((user) => (
        <div
          key={user}
          className="w-6 h-6 rounded-full bg-[#e9fff4] border border-white text-[#00b36b] text-[9px] font-semibold flex items-center justify-center"
        >
          {user}
        </div>
      ))}
    </div>
  ) : (
    <span className="text-[10px] text-gray-400">
      No assignees yet
    </span>
  )}
</div>
        </button>
      ))}
    </section>
  );
}
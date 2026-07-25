"use client";

import { TeamMember } from "./delegationData";

type Props = {
  members: TeamMember[];
  onSelect: (member: TeamMember) => void;
};

const pillColor = (access: string) => {
  if (access.includes("GHG")) return "bg-blue-100 text-blue-600";
  if (access.includes("Materiality")) return "bg-green-100 text-green-600";
  if (access.includes("Transition")) return "bg-purple-100 text-purple-600";
  return "bg-orange-100 text-orange-600";
};

export default function TeamRosterMatrix({ members, onSelect }: Props) {
  return (
    <section className="bg-white border rounded-md">
      <div className="px-4 py-3 border-b">
        <h3 className="text-[14px] font-semibold text-[#0f2f4a]">
          Team Roster & Progress Matrix
        </h3>
        <p className="text-[11px] text-gray-400 mt-1">
          Track employee access, active tasks, and module completion
        </p>
      </div>

      <div className="grid grid-cols-[1.5fr_2fr_0.8fr_1.2fr] px-4 py-2 text-[11px] font-semibold text-gray-500 border-b">
        <span>Employee</span>
        <span>Access Level</span>
        <span>Active Tasks</span>
        <span>Progress</span>
      </div>
      
      {members.length === 0 && (
        <div className="px-4 py-8 text-center">
          <p className="text-[13px] font-semibold text-[#0f2f4a]">
            No team members assigned yet
          </p>

          <p className="text-[11px] text-gray-400 mt-1">
            Click a module card above to invite users and assign granular tasks.
          </p>
        </div>
      )}

      {members.map((member) => (
        <button
          key={member.id}
          onClick={() => onSelect(member)}
          className="w-full grid grid-cols-[1.5fr_2fr_0.8fr_1.2fr] items-center px-4 py-3 border-b last:border-b-0 text-left hover:bg-[#f8fffb] hover:ring-1 hover:ring-[#00b36b] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#0f2f4a] text-white text-[11px] font-semibold flex items-center justify-center">
              {member.avatar}
            </div>

            <div>
              <p className="text-[12px] font-semibold text-[#0f2f4a]">
                {member.name}
              </p>
              <p className="text-[10px] text-gray-400">{member.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {member.access.map((item) => (
              <span
                key={item}
                className={`${pillColor(item)} px-2 py-1 rounded-full text-[10px] font-medium`}
              >
                {item}
              </span>
            ))}
          </div>

          <span className="text-[12px] text-gray-600">
            {member.activeTasks}
          </span>

          <div className="flex items-center gap-2">
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden flex-1">
              <div
                className="h-full bg-[#00b36b]"
                style={{ width: `${member.progress}%` }}
              />
            </div>
            <span className="text-[10px] text-gray-500">
              {member.progress}%
            </span>
          </div>
        </button>
      ))}
    </section>
  );
}
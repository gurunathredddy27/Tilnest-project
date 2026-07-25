"use client";

import { X, Mail, ChevronDown } from "lucide-react";
import { ModuleItem, TeamMember, taskTree } from "./delegationData";
import { useState } from "react";
import { useCompany } from "@/context/CompanyContext";

type Props = {
  open: boolean;
  selected: ModuleItem | TeamMember | null;
  onClose: () => void;
  onSaved: () => void;
};

export default function DelegationDrawer({
  open,
  selected,
  onClose,
  onSaved,
}: Props) {
  const { company, financialYear } = useCompany();

  const [inviteEmail, setInviteEmail] = useState("");
  const [role, setRole] = useState<"Editor" | "Reviewer">("Editor");
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [deepLink, setDeepLink] = useState("/dashboard/consultant/ghg/scope-2");
  const [saving, setSaving] = useState(false);
  const [inviting, setInviting] = useState(false);

  if (!open || !selected) return null;

  const selectedName = "title" in selected ? selected.title : selected.name;
  const selectedType = "title" in selected ? "module" : "user";

  const toggleTask = (task: string) => {
    setSelectedTasks((prev) =>
      prev.includes(task)
        ? prev.filter((item) => item !== task)
        : [...prev, task]
    );
  };

  const handleSendInvite = async () => {
    if (!inviteEmail) return;
    setInviting(true);

    const res = await fetch("/api/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: inviteEmail,
        moduleName: selectedName,
        role,
        tasks: selectedTasks,
        deepLink,
        company,
        fy: financialYear,
      }),
    });

    const data = await res.json();
    setInviting(false);

    if (data.success) {
      alert("Invitation sent successfully");
    } else {
      alert("Failed to send invitation");
    }
  };

  const handleSaveDelegation = async () => {
    setSaving(true);

    const res = await fetch("/api/delegation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        company,
        fy: financialYear,
        selectedId: selected.id,
        selectedName,
        selectedType,
        inviteEmail,
        role,
        selectedTasks,
        deepLink,
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (data.success) {
      alert("Delegation saved successfully");
      onSaved();
      onClose();
    } else {
      alert("Failed to save delegation");
    }
  };

  return (
    <aside className="fixed top-0 right-0 h-screen w-[420px] bg-white border-l shadow-2xl z-50">
      <div className="h-[52px] px-4 border-b flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-[#0f2f4a]">
          Delegation Panel
        </h3>

        <button onClick={onClose} 
        className="text-[#0f2f4a] hover:text-[#007a5a]">
          <X size={18} />
        </button>
      </div>

      <div className="p-4 space-y-5 overflow-y-auto h-[calc(100vh-52px)]">
        <div>
          <p className="text-[11px] text-gray-400">Selected</p>
          <h4 className="text-[15px] font-semibold text-[#0f2f4a]">
            {selectedName}
          </h4>
        </div>

        <div>
          <label className="text-[12px] font-semibold block mb-2 text-[#0f2f4a]">
            Invite New User
          </label>

          <div className="flex gap-2">
            <input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="border rounded-md h-[34px] px-3 text-[12px] text-[#0f2f4a] flex-1"
              placeholder="employee@company.com"
            />

            <button
              type="button"
              onClick={handleSendInvite}
              disabled={inviting || !inviteEmail}
              className="bg-[#00b36b] text-white px-3 rounded-md text-[12px] flex items-center gap-1 disabled:opacity-50"
            >
              <Mail size={13} />
              {inviting ? "Sending..." : "Invite"}
            </button>
          </div>
        </div>

        <div>
          <label className="text-[12px] font-semibold block mb-2 text-[#0f2f4a]">
            Role Designation
          </label>

          <div className="grid grid-cols-2 border rounded-md overflow-hidden h-[38px]">
            <button
              onClick={() => setRole("Editor")}
              className={`text-[12px] font-semibold ${
                role === "Editor"
                  ? "bg-[#00b36b] text-white"
                  : "bg-white text-gray-600"
              }`}
            >
              Editor
            </button>

            <button
              onClick={() => setRole("Reviewer")}
              className={`text-[12px] font-semibold ${
                role === "Reviewer"
                  ? "bg-[#00b36b] text-white"
                  : "bg-white text-gray-600"
              }`}
            >
              Reviewer
            </button>
          </div>

          <p className="text-[10px] text-gray-400 mt-2">
            Editor can input data. Reviewer approves the data before completion.
          </p>
        </div>

        <div>
          <label className="text-[12px] font-semibold block mb-2 text-[#0f2f4a]">
            Granular Task Assignment
          </label>

          <div className="border rounded-md divide-y">
            {taskTree.map((group) => (
              <details key={group.title} open className="p-3">
                <summary className="cursor-pointer text-[12px] font-semibold text-[#0f2f4a] flex items-center gap-2">
                  <ChevronDown size={13} />
                  {group.title}
                </summary>

                <div className="mt-3 space-y-2 pl-4">
                  {group.children.map((task) => (
                    <label
                      key={task}
                      className="flex items-center gap-2 text-[12px] text-gray-600"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTasks.includes(task)}
                        onChange={() => toggleTask(task)}
                      />
                      {task}
                    </label>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[12px] font-semibold block mb-2 text-[#0f2f4a]">
            Deep Link Target
          </label>

          <select
            value={deepLink}
            onChange={(e) => setDeepLink(e.target.value)}
            className="border rounded-md text-[#0f2f4a] h-[34px] px-3 text-[12px] w-full "
          >
            <option value="/dashboard/consultant/ghg/scope-2">
              /dashboard/consultant/ghg/scope-2
            </option>
            <option value="/dashboard/consultant/materiality/iro">
              /dashboard/consultant/materiality/iro
            </option>
            <option value="/dashboard/consultant/scenario-analysis">
              /dashboard/consultant/scenario-analysis
            </option>
          </select>
        </div>

        <div className="bg-[#f8fffb] border border-green-100 rounded-md p-3">
          <p className="text-[12px] font-semibold text-[#0f2f4a]">
            Audit Preview
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Assignment, role change, deep link, and notification event will be
            logged for compliance tracking.
          </p>
        </div>

        <button
          onClick={handleSaveDelegation}
          disabled={saving}
          className="w-full h-[38px] bg-[#00b36b] text-white rounded-md text-[13px] font-semibold disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Delegation"}
        </button>
      </div>
    </aside>
  );
}
"use client";

type Props = {
  open: boolean;
  moduleName: string;
  onClose: () => void;
};

export default function AssignTaskModal({
  open,
  moduleName,
  onClose,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[420px] p-5">

        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg text-[#0f2f4a]">
            Assign Task
          </h2>

          <button onClick={onClose}>✕</button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Module: {moduleName}
        </p>

        <label className="text-xs text-gray-500">
          Assign To
        </label>

        <select className="w-full border rounded-md px-3 py-2 mt-1 mb-4 text-sm">
          <option>Sustainability Manager</option>
          <option>Finance Team</option>
          <option>Consultant</option>
        </select>

        <label className="text-xs text-gray-500">
          Due Date
        </label>

        <input
          type="date"
          className="w-full border rounded-md px-3 py-2 mt-1 mb-4 text-sm"
        />

        <textarea
          placeholder="Task notes..."
          className="w-full border rounded-md px-3 py-2 text-sm h-24"
        />

        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onClose}
            className="border rounded-md px-4 py-2 text-xs"
          >
            Cancel
          </button>

          <button
            onClick={onClose}
            className="bg-[#007a5a] text-white rounded-md px-4 py-2 text-xs"
          >
            Assign
          </button>
        </div>

      </div>
    </div>
  );
}
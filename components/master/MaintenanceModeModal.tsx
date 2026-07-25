"use client";

import { useState } from "react";

export default function MaintenanceModeModal({
  active,
  onClose,
  onConfirm,
}: {
  active: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [confirmText, setConfirmText] = useState("");

  const canConfirm = active || confirmText === "MAINTENANCE";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
      <div className="w-[480px] bg-white rounded-lg border border-[#D9E5E1] shadow-xl">
        <div className="p-5 border-b border-[#D9E5E1]">
          <h2 className="text-lg font-semibold text-[#0F2F4A]">
            Global Maintenance Mode
          </h2>

          <p className="text-sm text-gray-500">
            This affects all tenants across the platform.
          </p>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#0F2F4A]">
            {active
              ? "Maintenance mode is currently active. Confirm to disable it."
              : "Type MAINTENANCE to activate maintenance mode."}
          </p>

          {!active && (
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type MAINTENANCE"
              className="w-full border border-[#D9E5E1] rounded-md px-3 py-2 text-sm text-[#0F2F4A]"
            />
          )}

          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-[#D9E5E1] rounded-md text-[#0F2F4A]"
            >
              Cancel
            </button>

            <button
              disabled={!canConfirm}
              onClick={onConfirm}
              className={`px-4 py-2 rounded-md text-white ${
                canConfirm
                  ? "bg-red-600"
                  : "bg-gray-300 cursor-not-allowed"
              }`}
            >
              {active ? "Disable" : "Activate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
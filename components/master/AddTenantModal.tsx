"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Tenant } from "./masterTypes";

export default function AddTenantModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (tenant: Tenant) => void;
}) {
  const [organization, setOrganization] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [consultant, setConsultant] = useState("");
  const [licenses, setLicenses] = useState("");

  const createTenant = () => {
    if (!organization || !tenantId || !consultant || !licenses) {
      alert("Please fill all fields");
      return;
    }

    onCreate({
      id: tenantId,
      organization,
      licenses: {
        current: 0,
        allowed: parseInt(licenses) || 0,
      },
      consultant,
      status: "Onboarding",
      frameworks: [],
      integrations: [],
      aiAgent: "Idle",
      progress: {
        onboarding: 0,
        ghg: 0,
        reporting: 0,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
      <div className="w-[520px] bg-white rounded-lg border border-[#D9E5E1] shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-[#D9E5E1]">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2F4A]">
              Add New Tenant
            </h2>
            <p className="text-sm text-gray-500">
              Create a new client organization.
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-[#0F2F4A] hover:bg-[#F5FAF8] p-1 rounded"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <input
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Organization Name"
            className="w-full border border-[#D9E5E1] rounded-md px-3 py-2 text-sm text-[#0F2F4A]"
          />

          <input
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            placeholder="Tenant ID"
            className="w-full border border-[#D9E5E1] rounded-md px-3 py-2 text-sm text-[#0F2F4A]"
          />

          <input
            value={consultant}
            onChange={(e) => setConsultant(e.target.value)}
            placeholder="Assigned Consultant"
            className="w-full border border-[#D9E5E1] rounded-md px-3 py-2 text-sm text-[#0F2F4A]"
          />

          <input
            value={licenses}
            onChange={(e) => setLicenses(e.target.value)}
            placeholder="Allowed Licenses"
            type="number"
            className="w-full border border-[#D9E5E1] rounded-md px-3 py-2 text-sm text-[#0F2F4A]"
          />

          <button
            onClick={createTenant}
            className="w-full bg-[#007A5A] text-white rounded-md py-2 text-sm font-medium"
          >
            Create Tenant
          </button>
        </div>
      </div>
    </div>
  );
}
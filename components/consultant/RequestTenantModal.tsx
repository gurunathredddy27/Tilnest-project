"use client";

import { useState } from "react";
import { ConsultantTenant } from "./consultantTypes";

type Props = {
  onClose: () => void;
  onCreate: (tenant: ConsultantTenant) => void;
  editingTenant?: ConsultantTenant | null;
};

const frameworks = ["GRI", "TCFD", "ASRS", "ISSB", "ESRS"];

export default function RequestTenantModal({
  onClose,
  onCreate,
  editingTenant,
}: Props) {
  const [organization, setOrganization] =
    useState(editingTenant?.organization || "");

  const [licenses, setLicenses] =
    useState(editingTenant?.licenses || 1);

  const [selectedFrameworks, setSelectedFrameworks] =
    useState(editingTenant?.frameworks || []);
  const [notes, setNotes] = useState("");

  const toggleFramework = (framework: string) => {
  setSelectedFrameworks((prev) =>
    prev.includes(framework)
      ? prev.filter((item) => item !== framework)
      : [...prev, framework]
  );
};

const saveOrSubmit = async (targetStatus: string) => {
  const isEdit = editingTenant && (editingTenant.status === "DRAFT" || editingTenant.status === "REJECTED");

  if (isEdit) {
    const res = await fetch("/api/consultant/tenant-requests", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: editingTenant.id,
        status: targetStatus,
        organizationName: organization,
        requestedLicenses: licenses,
        requestedFrameworks: selectedFrameworks,
        notes,
      }),
    });

    const data = await res.json();

    if (!data.success) {
      alert("Failed to update request");
      return;
    }

    const tenant: ConsultantTenant = {
      id: editingTenant.id,
      organization,
      licenses,
      frameworks: selectedFrameworks,
      status: targetStatus as ConsultantTenant["status"],
      onboardingProgress: 0,
      emissionsTracked: 0,
      rejectionReason: targetStatus === "PENDING_APPROVAL" ? undefined : editingTenant.rejectionReason,
    };

    onCreate(tenant);
    return;
  }

  const res = await fetch(
    "/api/consultant/tenant-requests",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        organizationName: organization,
        requestedLicenses: licenses,
        requestedFrameworks: selectedFrameworks,
        notes,
        status: targetStatus,
      }),
    }
  );

const data = await res.json();

if (!data.success) {
  alert("Failed to submit request");
  return;
}

if (data.success) {
    const tenant: ConsultantTenant = {
      id: data.request.requestId,
      organization,
      licenses,
      frameworks: selectedFrameworks,
      status: targetStatus as ConsultantTenant["status"],
      onboardingProgress: 0,
      emissionsTracked: 0,
    };

    onCreate(tenant);
  }
};

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center text-[#0F2F4A] justify-center z-50">
      <div className="bg-white rounded-lg border border-[#007A5A] w-full max-w-lg p-5">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F2F4A]">
              {editingTenant?.status === "DRAFT" ? "Edit Draft" : editingTenant?.status === "REJECTED" ? "Resubmit Request" : "Request New Tenant"}
            </h2>
            <p className="text-xs text-gray-500">
              {editingTenant?.status === "DRAFT"
                ? "Complete your draft and submit for approval."
                : editingTenant?.status === "REJECTED"
                ? "Update and resubmit your tenant request."
                : "This request will go to Master Admin for approval."}
            </p>
          </div>

          <button onClick={onClose} className="text-gray-500">
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <input
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Organization Name"
            className="w-full border rounded-md px-3 py-2 text-sm"
          />

          <input
            type="number"
            min={1}
            value={licenses}
            onChange={(e) => setLicenses(Number(e.target.value))}
            placeholder="Requested User Licenses"
            className="w-full border rounded-md px-3 py-2 text-sm"
          />

          <div>
            <p className="text-sm font-medium text-[#0F2F4A] mb-2">
              Required Frameworks
            </p>

            <div className="flex flex-wrap gap-2">
              {frameworks.map((fw) => (
                <button
                  key={fw}
                  onClick={() => toggleFramework(fw)}
                  className={`px-3 py-1 rounded-md text-xs border ${
                    selectedFrameworks.includes(fw)
                      ? "bg-[#007A5A] text-white border-[#007A5A]"
                      : "bg-white text-[#0F2F4A]"
                  }`}
                >
                  {fw}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes / Justification"
            rows={4}
            className="w-full border rounded-md px-3 py-2 text-sm"
          />
        </div>

        <div className="flex gap-3 mt-5">
          {editingTenant?.status !== "REJECTED" && (
            <button
              onClick={() => saveOrSubmit("DRAFT")}
              disabled={!organization}
              className="flex-1 border border-[#007A5A] text-[#007A5A] py-2 rounded-md text-sm font-medium disabled:opacity-40"
            >
              Save as Draft
            </button>
          )}

          <button
            onClick={() => saveOrSubmit("PENDING_APPROVAL")}
            disabled={!organization || selectedFrameworks.length === 0}
            className="flex-1 bg-[#007A5A] text-white py-2 rounded-md text-sm font-medium disabled:opacity-40"
          >
            {editingTenant?.status === "DRAFT" ? "Submit for Approval" : editingTenant?.status === "REJECTED" ? "Resubmit for Approval" : "Submit for Approval"}
          </button>

          <button
            onClick={onClose}
            className="flex-1 border py-2 rounded-md text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

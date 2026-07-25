"use client";

import { ConsultantTenant } from "./consultantTypes";

type Props = {
  tenant: ConsultantTenant | null;
  onClose: () => void;
};

export default function TenantDetailsDrawer({ tenant, onClose }: Props) {
  if (!tenant) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/20 flex justify-end">
      <div className="w-[450px] h-full bg-white border-l border-[#007A5A] p-6 overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-[#0F2F4A]">
            Tenant Details
          </h2>

          <button onClick={onClose} className="text-gray-500">
            ✕
          </button>
        </div>

        <div className="space-y-4 text-sm text-[#0F2F4A]">
          <div>
            <p className="text-xs text-gray-500">Tenant ID</p>
            <p>{tenant.id}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Organization</p>
            <p>{tenant.organization}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Licenses</p>
            <p>{tenant.licenses}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Status</p>
            <p>{tenant.status.replaceAll("_", " ")}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Frameworks</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {tenant.frameworks.map((fw) => (
                <span key={fw} className="px-2 py-1 border rounded-md text-xs">
                  {fw}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-500">Onboarding Progress</p>
            <p>{tenant.onboardingProgress}%</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Portfolio Emissions</p>
            <p>{tenant.emissionsTracked} kgCO₂e</p>
          </div>

          {tenant.status === "REJECTED" && (
            <div>
              <p className="text-xs text-gray-500">Rejection Reason</p>
              <p className="text-red-600">
                {tenant.rejectionReason || "No reason provided"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
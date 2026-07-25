"use client";

import { ConsultantTenant } from "./consultantTypes";
import { useRouter } from "next/navigation";
// import { useEffect, useState } from "react";

type Props = {
  tenants: ConsultantTenant[];
  onResubmit: (tenant: ConsultantTenant) => void;
  onViewDetails: (tenant: ConsultantTenant) => void;
};

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-700",
    ACTIVE: "bg-green-100 text-green-700",
    SUSPENDED: "bg-gray-200 text-gray-700",
    PENDING_APPROVAL: "bg-yellow-100 text-yellow-700",
    REJECTED: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
export default function ConsultantTenantTable({
  tenants,
  onResubmit,
  onViewDetails,
}: Props) {
  const router = useRouter();


  return (
    <div className="bg-white border border-[#007A5A]  text-[#0F2F4A] rounded-lg overflow-hidden">
      <table className="w-full text-[#0F2F4A] text-sm">
        <thead className="bg-gray-50 border-b">
          <tr className="text-[#0F2F4A]">
            <th className="p-3 text-left">Tenant ID</th>
            <th className="p-3 text-left">Organization</th>
            <th className="p-3 text-left">Licenses</th>
            <th className="p-3 text-left">Frameworks</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Progress</th>
            <th className="p-3 text-left">Actions</th>
          </tr>
        </thead>

        <tbody>
          {tenants.length === 0 && (
            <tr>
              <td
                colSpan={7}
                className="p-6 text-center text-sm text-gray-500"
              >
                No tenants found for the selected search or status filter.
              </td>
            </tr>
          )}
          {tenants.map((tenant) => (
            <tr
              key={tenant.id}
              className="border-b hover:bg-gray-50"
            >
              <td className="p-3 font-medium">{tenant.id}</td>

              <td className="p-3">
                <div>
                  <p className="font-medium">
                    {tenant.organization}
                  </p>

                  {tenant.status === "REJECTED" && (
                    <p className="text-xs text-red-600 mt-1">
                      {tenant.rejectionReason || "Rejected by Master Admin"}
                    </p>
                  )}
                </div>
              </td>

              <td className="p-3">{tenant.licenses}</td>

              <td className="p-3">
                <div className="flex flex-wrap gap-1">
                  {tenant.frameworks.map((fw) => (
                    <span
                      key={fw}
                      className="px-2 py-1 text-xs border rounded-md"
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              </td>

            <td className="p-3">
              <StatusPill status={tenant.status} />
            </td>
              <td className="p-3 w-[180px]">
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-[#007A5A] h-2 rounded-full"
                    style={{
                      width: `${tenant.onboardingProgress}%`,
                    }}
                  />
                </div>

                <p className="text-xs text-gray-500 mt-1">
                  {tenant.onboardingProgress}%
                </p>
              </td>

              <td className="p-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => onViewDetails(tenant)}
                    className="px-3 py-1 rounded-md text-xs border border-gray-300 text-[#0F2F4A] hover:bg-gray-50"
                  >
                    View
                  </button>
                  <button
                    disabled={tenant.status !== "ACTIVE"}
                    onClick={() => {
                      localStorage.setItem(
                        "impersonatedTenant",
                        tenant.organization
                      );

                      localStorage.setItem(
                        "impersonationMode",
                        "EDITOR"
                      );

                      router.push("/dashboard/client");
                    }}
                    className={`px-3 py-1 rounded-md text-xs border ${
                      tenant.status === "ACTIVE"
                        ? "border-[#007A5A] text-[#007A5A] hover:bg-green-50"
                        : "border-gray-300 text-gray-400 cursor-not-allowed bg-gray-50"
                    }`}
                  >
                    {tenant.status === "DRAFT"
                      ? "Draft"
                      : tenant.status === "SUSPENDED"
                      ? "Suspended"
                      : tenant.status === "PENDING_APPROVAL"
                      ? "Pending"
                      : tenant.status === "REJECTED"
                      ? "Rejected"
                      : "Impersonate"}
                  </button>

                  {(tenant.status === "REJECTED" || tenant.status === "DRAFT") && (
                    <button
                      onClick={() => onResubmit(tenant)}
                      className="px-3 py-1 rounded-md text-xs border border-[#007A5A] text-[#007A5A]"
                    >
                      {tenant.status === "DRAFT" ? "Edit Draft" : "Resubmit"}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
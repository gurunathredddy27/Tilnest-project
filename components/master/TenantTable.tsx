"use client";

import { useState } from "react";
import { MoreVertical } from "lucide-react";
import { Tenant } from "./masterTypes";
import ProgressItem from "./ProgressItem";

export default function TenantTable({
  tenants,
  onConfigure,
  onSuspend,
  onImpersonate,
}: {
  tenants: Tenant[];
  onConfigure: (tenant: Tenant) => void;
  onSuspend: (tenant: Tenant) => void;
  onImpersonate: (tenant: Tenant) => void;
}) {

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [consultantFilter, setConsultantFilter] = useState("All Consultants");
  const [sortKey, setSortKey] = useState<keyof Tenant>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (key: keyof Tenant) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };


  const consultants = Array.from(
  new Set(tenants.map((tenant) => tenant.consultant))
);

  const filteredTenants = tenants
    .filter((tenant) => {
      const matchesSearch =
        (tenant.id || "").toLowerCase().includes(search.toLowerCase()) ||
        (tenant.organization || "")
  .toLowerCase().includes(search.toLowerCase()) ||
        (tenant.consultant || "")
  .toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All Status" || tenant.status === statusFilter;

      const matchesConsultant =
        consultantFilter === "All Consultants" ||
        tenant.consultant === consultantFilter;

      return matchesSearch && matchesStatus && matchesConsultant;
    })
    .sort((a, b) => {
      const aValue = String(a[sortKey] || "").toLowerCase();
      const bValue = String(b[sortKey] || "").toLowerCase();

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  
  return (
    <div className="border border-[#007A5A]/20 rounded-lg bg-white shadow-sm">
      <div className="flex items-center justify-between p-4 border-b border-[#D9E5E1]">
        <div className="flex gap-3 text-[#0F2F4A]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tenant..."
            className="border border-[#D9E5E1] rounded-md px-3 py-2 text-sm w-64 text-[#0F2F4A]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#D9E5E1] text-[#0F2F4A] rounded-md px-3 py-2 text-sm"
          >
            <option>All Status</option>
            <option>Active</option>
            <option>Onboarding</option>
            <option>Suspended</option>
          </select>

          <select
            value={consultantFilter}
            onChange={(e) => setConsultantFilter(e.target.value)}
            className="border border-[#D9E5E1] text-[#0F2F4A] rounded-md px-3 py-2 text-sm"
          >
            <option>All Consultants</option>
            {consultants.map((consultant) => (
              <option key={consultant}>{consultant}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5FAF8] text-[#0F2F4A]">
            <tr>
              <th onClick={() => handleSort("id")} className="text-left p-3     cursor-pointer">
                Tenant ID
              </th>

              <th onClick={() => handleSort("organization")}          className="text-left p-3 cursor-pointer">
                  Organization
                </th>

              <th className="text-left p-3">Licenses</th>
              <th onClick={() => handleSort("consultant")} className="text-left p-3 cursor-pointer">
                Consultant
              </th>

              <th onClick={() => handleSort("status")} className="text-left p-3 cursor-pointer">
                Status
              </th>
              <th className="text-left p-3">Frameworks</th>
              <th className="text-left p-3">Integrations</th>
              <th className="text-left p-3">Module Progress</th>
              <th className="text-left p-3">AI Agent</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredTenants.map((tenant) => (
              <tr
                key={tenant.id}
                className="border-t border-[#D9E5E1] text-[#0F2F4A] hover:bg-[#F8FCFA]"
              >
                <td className="p-3 font-medium text-[#007A5A]">{tenant.id}</td>
                <td className="p-3 font-medium">{tenant.organization}</td>
                <td className="p-3">{tenant.licenses.current} / {tenant.licenses.allowed}</td>
                <td className="p-3">{tenant.consultant}</td>

                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      tenant.status === "Active"
                        ? "bg-green-100 text-green-700"
                        : tenant.status === "Onboarding"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {tenant.status}
                  </span>
                </td>

                <td className="p-3">{tenant.frameworks?.join(", ") || "-"}</td>
                <td className="p-3">{tenant.integrations?.join(", ") || "-"}</td>

                <td className="p-3 min-w-[220px]">
                  <ProgressItem label="Onboarding" value={tenant.progress?.onboarding || 0} />
                  <ProgressItem label="GHG" value={tenant.progress?.ghg || 0} />
                  <ProgressItem label="Reporting" value={tenant.progress?.reporting || 0} />
                </td>

                <td className="p-3">
                  <span className="text-[#007A5A]">●</span> {tenant.aiAgent}
                </td>

                <td className="p-3 relative">
                  <button
                    onClick={() =>
                      setOpenMenu(openMenu === tenant.id ? null : tenant.id)
                    }
                    className="p-1 hover:bg-[#F5FAF8] rounded text-[#0F2F4A]"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {openMenu === tenant.id && (
                    <div className="absolute right-4 top-9 w-44 bg-white border border-[#D9E5E1] rounded-md shadow-lg z-20">
                      <button
                        onClick={() => {
                          onConfigure(tenant);
                          setOpenMenu(null);
                        }}
                        className="block w-full text-left px-3 py-2 text-sm text-[#0F2F4A] hover:bg-[#F5FAF8]"
                      >
                        Configure Tenant
                      </button>

                      <button
                        onClick={() => {
                          onImpersonate(tenant);
                          setOpenMenu(null);
                        }}
                        className="block w-full text-left px-3 py-2 text-sm text-[#0F2F4A] hover:bg-[#F5FAF8]"
                      >
                        Impersonate Tenant
                      </button>

                      <button
                        onClick={() => {
                          onSuspend(tenant);
                          setOpenMenu(null);
                        }}
                        className={`block w-full text-left px-3 py-2 text-sm ${
                          tenant.status === "Suspended"
                            ? "text-[#007A5A] hover:bg-[#F5FAF8]"
                            : "text-red-600 hover:bg-red-50"
                        }`}
                      >
                        {tenant.status === "Suspended"
                          ? "Activate Account"
                          : "Suspend Account"}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
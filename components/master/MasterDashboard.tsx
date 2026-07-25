"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import TelemetryRibbon from "./TelemetryRibbon";
import TenantTable from "./TenantTable";
import AddTenantModal from "./AddTenantModal";
import MaintenanceModeModal from "./MaintenanceModeModal";
import AuditTrailPanel from "./AuditTrailPanel";
import TenantConfigDrawer from "./TenantConfigDrawer";
import { Tenant } from "./masterTypes";
import PendingRequestsPanel from "./PendingRequestsPanel";

export default function MasterDashboard() {
  const [tenantList, setTenantList] = useState<Tenant[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [showAddTenant, setShowAddTenant] = useState(false);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const [impersonatedTenant, setImpersonatedTenant] = useState<Tenant | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    loadTenants();
    loadPendingCount();
  }, []);

  const loadTenants = async () => {
    const res = await fetch("/api/master/tenants");
    const data = await res.json();

    if (data.success) {
      setTenantList(data.tenants);
    }
  };

  const loadPendingCount = async () => {
    const res = await fetch("/api/master/pending-requests");
    const data = await res.json();

    if (data.success) {
      setPendingCount(data.requests.length);
    }
  };

  const handleStatusChange = async (tenant: Tenant) => {
  const nextStatus =
    tenant.status === "Suspended" ? "Active" : "Suspended";

  const res = await fetch("/api/master/suspend-tenant", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantId: tenant.id,
      organization: tenant.organization,
      status: nextStatus,
    }),
  });

  const data = await res.json();

  if (data.success) {
    await fetch("/api/master/audit-logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: nextStatus === "Suspended"
          ? "Suspended Tenant"
          : "Activated Tenant",
        type: "Tenant",
        tenantId: tenant.id,
        tenantName: tenant.organization,
      }),
    });

    await loadTenants();
  }
};

  const handleCreateTenant = async (tenant: Tenant) => {
    const res = await fetch("/api/master/tenants", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(tenant),
    });

    const data = await res.json();

    if (data.success) {
      await fetch("/api/master/audit-logs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "Created New Tenant",
          type: "Tenant",
          tenantId: tenant.id,
          tenantName: tenant.organization,
        }),
      });

      await loadTenants();
      setShowAddTenant(false);
    }
  };

  return (
    <main className="min-h-screen bg-white p-6">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">
            Master Admin Portal
          </h1>
          <p className="text-sm text-gray-500">
            Manage tenants, platform telemetry, modules and system operations.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => document.getElementById("pending-requests-panel")?.scrollIntoView({ behavior: "smooth" })}
            className="relative p-2 rounded-md border border-[#D9E5E1] text-[#0F2F4A]"
          >
            <Bell size={18} />
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowAuditTrail(true)}
            className="px-4 py-2 rounded-md text-sm border border-[#D9E5E1] text-[#0F2F4A]"
          >
            Audit Trail
          </button>

          <button
            onClick={() => setShowMaintenance(true)}
            className="px-4 py-2 rounded-md text-sm border border-[#D9E5E1] text-[#0F2F4A]"
          >
            Maintenance Mode: {maintenanceMode ? "ON" : "OFF"}
          </button>

          <button
            onClick={() => setShowAddTenant(true)}
            className="bg-[#007A5A] text-white px-4 py-2 rounded-md text-sm"
          >
            + Add New Tenant
          </button>
        </div>
      </div>
        {impersonatedTenant && (
          <div className="mb-5 border border-amber-200 bg-amber-50 rounded-lg px-4 py-3 flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold text-amber-700">
                Support Impersonation Active
              </p>
              <p className="text-xs text-amber-600">
                Viewing as {impersonatedTenant.organization}
              </p>
            </div>

            <button
              onClick={() => setImpersonatedTenant(null)}
              className="text-sm px-3 py-1 bg-white border border-amber-200 rounded-md text-amber-700"
            >
              Exit
            </button>
          </div>
        )}

      <TelemetryRibbon />

      <PendingRequestsPanel />

      <TenantTable
        tenants={tenantList}
        onConfigure={setSelectedTenant}
        onSuspend={handleStatusChange}
        onImpersonate={async (tenant) => {
  const tokenRes = await fetch("/api/master/impersonate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantId: tenant.id,
      organization: tenant.organization,
      email: tenant.email || "",
    }),
  });

  const tokenData = await tokenRes.json();

  if (tokenData.success) {
    localStorage.setItem("impersonationToken", tokenData.token);
  }

  localStorage.setItem("impersonationMode", "true");
  localStorage.setItem("impersonatedTenant", tenant.organization);
  localStorage.setItem("impersonatedUserEmail", tenant.email || "");

  setImpersonatedTenant(tenant);

  await fetch("/api/master/audit-logs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "Tenant Impersonation Started",
      type: "Support",
      tenantId: tenant.id,
      tenantName: tenant.organization,
    }),
  });

  window.location.href = "/dashboard/client";
}}
      />

      {selectedTenant && (
        <TenantConfigDrawer
          tenant={selectedTenant}
          onClose={() => setSelectedTenant(null)}
        />
      )}

      {showAddTenant && (
        <AddTenantModal
          onClose={() => setShowAddTenant(false)}
          onCreate={handleCreateTenant}
        />
      )}

      {showMaintenance && (
        <MaintenanceModeModal
          active={maintenanceMode}
          onClose={() => setShowMaintenance(false)}
          onConfirm={async () => {
            const nextMode = !maintenanceMode;

            await fetch("/api/master/audit-logs", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                action: nextMode
                  ? "Activated Maintenance Mode"
                  : "Disabled Maintenance Mode",
                type: "System",
                tenantName: "Global Platform",
              }),
            });

            setMaintenanceMode(nextMode);
            setShowMaintenance(false);
          }}
        />
      )}

      {showAuditTrail && (
        <AuditTrailPanel onClose={() => setShowAuditTrail(false)} />
      )}
    </main>
  );
}
"use client";

import { useEffect, useState } from "react";
import ConsultantTelemetry from "./ConsultantTelemetry";
import ConsultantTenantTable from "./ConsultantTenantTable";
import RequestTenantModal from "./RequestTenantModal";
import { ConsultantTenant } from "./consultantTypes";
import ConsultantNotifications from "./ConsultantNotifications";
import TenantDetailsDrawer from "./TenantDetailsDrawer";
import { useRouter } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";

export default function ConsultantDashboard() {
  const [tenants, setTenants] = useState<ConsultantTenant[]>([]);
  const [openRequestModal, setOpenRequestModal] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editingTenant, setEditingTenant] =
    useState<ConsultantTenant | null>(null);
  const [selectedTenant, setSelectedTenant] =
    useState<ConsultantTenant | null>(null);

  const [metrics, setMetrics] = useState({
    activeClients: 0,
    pendingApproval: 0,
    rejected: 0,
    suspended: 0,
    onboardingProgress: 0,
  });

  const router = useRouter();
  const { company } = useCompany();

  useEffect(() => {
    const role = localStorage.getItem("role");

    if (role === "CLIENT") {
      router.replace("/dashboard/client");
    }
  }, [router]);

  const loadDashboardData = async () => {
    const [tenantRes, requestRes, metricsRes] = await Promise.all([
      fetch("/api/consultant/tenants"),
      fetch("/api/consultant/tenant-requests"),
      fetch("/api/consultant/metrics"),
    ]);

    const tenantData = await tenantRes.json();
    const requestData = await requestRes.json();
    const metricsData = await metricsRes.json();

    if (metricsData.success) {
      setMetrics(metricsData.metrics);
    }

    const activeTenants: ConsultantTenant[] = tenantData.success
      ? tenantData.tenants.map((tenant: any) => ({
          id: tenant.tenantId,
          organization: tenant.organization,
          licenses: tenant.licenses?.allowed || 0,
          frameworks: tenant.frameworks || [],
          status: tenant.status?.toUpperCase() || "ACTIVE",
          onboardingProgress: tenant.onboardingProgress || 0,
          emissionsTracked: tenant.emissionsTracked || 0,
        }))
      : [];

    const requestTenants: ConsultantTenant[] = requestData.success
      ? requestData.requests
          .filter((request: any) => request.status !== "ACTIVE")
          .map((request: any) => ({
            id: request.requestId,
            organization: request.organizationName,
            licenses: request.requestedLicenses,
            frameworks: request.requestedFrameworks || [],
            status: request.status,
            onboardingProgress: 0,
            emissionsTracked: 0,
            rejectionReason: request.rejectionReason || "",
          }))
      : [];

    setTenants([...activeTenants, ...requestTenants]);
  };

  useEffect(() => {
    loadDashboardData();
  }, [company]);

  const filteredTenants = tenants.filter((tenant) => {
    const matchesSearch =
      tenant.organization.toLowerCase().includes(search.toLowerCase()) ||
      tenant.id.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || tenant.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalEmissions = tenants.reduce(
    (sum, tenant) => sum + tenant.emissionsTracked,
    0
  );

  return (
    <main className="min-h-screen bg-white p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">
            Consultant Dashboard
          </h1>
          <p className="text-xs underline text-gray-500">Client Portfolio</p>
          
          <p className="text-sm text-gray-600 mt-1">
            Manage assigned clients, tenant requests, approvals, and onboarding progress.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <ConsultantNotifications tenants={tenants} />

          <button
            onClick={() => {
              setEditingTenant(null);
              setOpenRequestModal(true);
            }}
            className="bg-[#007A5A] text-white px-4 py-2 rounded-md text-sm font-medium hover:opacity-90"
          >
            + Add New Tenant
          </button>
        </div>
      </div>

      <ConsultantTelemetry
        activeClients={metrics.activeClients}
        pendingRequests={metrics.pendingApproval}
        rejectedRequests={metrics.rejected}
        suspendedClients={metrics.suspended}
        totalEmissions={totalEmissions}
        avgProgress={metrics.onboardingProgress}
      />

      

      <section className="bg-white border border-[#007A5A] rounded-lg p-4 mb-5">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-[#0F2F4A]">Assigned Clients</h2>
            <p className="text-xs text-gray-500">
              Showing {filteredTenants.length} of {tenants.length} assigned clients.
            </p>
          </div>

          <div className="flex gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenant or organization..."
              className="border border-[#007A5A] rounded-md px-3 py-2 text-sm text-[#0F2F4A] placeholder:text-gray-400 outline-none w-[260px]"
            />

            <select
            
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[#007A5A] rounded-md px-3 py-2 text-sm text-[#0F2F4A] bg-white outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
              }}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
            >
              Clear
            </button>
          </div>
        </div>
      </section>

      <ConsultantTenantTable
        tenants={filteredTenants}
        onViewDetails={(tenant) => setSelectedTenant(tenant)}
        onResubmit={(tenant) => {
          setEditingTenant(tenant);
          setOpenRequestModal(true);
        }}
      />

      {openRequestModal && (
        <RequestTenantModal
          editingTenant={editingTenant}
          onClose={() => {
            setEditingTenant(null);
            setOpenRequestModal(false);
          }}
          onCreate={() => {
            loadDashboardData();
            setEditingTenant(null);
            setOpenRequestModal(false);
          }}
        />
      )}
      <TenantDetailsDrawer
        tenant={selectedTenant}
        onClose={() => setSelectedTenant(null)}
      />
    </main>
  );
}
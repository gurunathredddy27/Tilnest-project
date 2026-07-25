"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCompany } from "@/context/CompanyContext";
import NotificationBell from "@/components/employee/NotificationBell";

type AccessItem = {
  moduleKey: string;
  role: string;
  deepLink: string;
};

const modules = [
  {
    key: "materiality",
    title: "Materiality Assessment",
    description: "Stakeholder mapping and IRO assessment",
  },
  {
    key: "ghg",
    title: "GHG Inventory",
    description: "Scope 1, Scope 2, and Scope 3 emissions",
  },
  {
    key: "transition",
    title: "Transition Risk",
    description: "Climate transition planning",
  },
  {
    key: "scenario",
    title: "Scenario Analysis",
    description: "Physical climate scenario modelling",
  },
];

export default function EmployeeDashboard() {
  const { company, financialYear } = useCompany();

  const [access, setAccess] = useState<AccessItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [employeeEmail, setEmployeeEmail] = useState("");

  useEffect(() => {
    const email = localStorage.getItem("userEmail") || "";
    setEmployeeEmail(email);
  }, []);

  useEffect(() => {
    if (!employeeEmail) return;

    const loadAccess = async () => {
      try {
        setLoading(true);

        const res = await fetch(
          `/api/module-access?email=${employeeEmail}&company=${encodeURIComponent(
            company
          )}&fy=${financialYear}`
        );

        const data = await res.json();

        if (data.success) {
          setAccess(data.access);
        }
      } catch (error) {
        console.error("Failed to load module access", error);
      } finally {
        setLoading(false);
      }
    };

    loadAccess();
  }, [company, financialYear, employeeEmail]);

  const hasAccess = (moduleKey: string) =>
    access.find((item) => item.moduleKey === moduleKey);

  return (
    <main className="min-h-screen bg-white p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-[#0f2f4a]">
            Employee Launchpad
          </h1>
          <p className="text-sm text-gray-500">
            Access assigned modules and open delegated tasks.
          </p>
          {loading && (
            <p className="text-xs text-gray-400 mt-1">
              Checking module access...
            </p>
          )}
        </div>
        {employeeEmail && <NotificationBell email={employeeEmail} />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {modules.map((module) => {
          const permission = hasAccess(module.key);
          const locked = !permission;

          return (
            <div
              key={module.key}
              className={`border rounded-lg p-4 ${
                locked
                  ? "bg-gray-50 opacity-50"
                  : "bg-white border-[#007a5a] shadow-sm"
              }`}
            >
              <div className="flex justify-between items-start">
                <h3 className="font-semibold text-[#0f2f4a] text-sm">
                  {module.title}
                </h3>

                {locked ? (
                  <span className="text-xs">🔒</span>
                ) : (
                  <span className="text-xs px-2 py-1 rounded-full bg-[#e9fff4] text-[#007a5a]">
                    {permission.role}
                  </span>
                )}
              </div>

              <p className="text-xs text-gray-500 mt-2">
                {module.description}
              </p>

              {locked ? (
                <button
                  disabled
                  className="mt-4 w-full border rounded-md py-2 text-xs text-gray-400 cursor-not-allowed"
                >
                  Locked
                </button>
              ) : (
                <Link
                  href={permission.deepLink}
                  className="mt-4 block text-center bg-[#007a5a] text-white rounded-md py-2 text-xs"
                >
                  Open Module
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5">
        <Link
          href="/dashboard/employee/tasks"
          className="text-sm text-[#007a5a] font-medium"
        >
          View My Assigned Tasks →
        </Link>
      </div>
    </main>
  );
}
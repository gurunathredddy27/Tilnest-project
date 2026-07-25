"use client";

import {
  BarChart3,
  Building2,
  Car,
  ChevronDown,
  ChevronRight,
  Database,
  Droplets,
  FileSpreadsheet,
  FileText,
  Grid3X3,
  Link,
  MapPin,
  MoreHorizontal,
  Package,
  Trash2,
  Truck,
  Users,
  Zap,
  TrendingUp,
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import { useState, useEffect } from "react";

export default function GHGAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { company, financialYear } = useCompany();

  const [emissionsOpen, setEmissionsOpen] = useState(false);
  const [totalEmissions, setTotalEmissions] = useState(0);

  useEffect(() => {
    if (!company) return;
    const fetchTotal = async () => {
      try {
        const params = new URLSearchParams({ company, financialYear });
        const res = await fetch(`/api/ghg/entries?${params}`);
        const data = await res.json();
        if (data.success && data.summary) {
          setTotalEmissions(data.summary.total ?? 0);
        }
      } catch {}
    };
    fetchTotal();
  }, [company, financialYear]);

  const navItems = [
    { label: "Dashboard", icon: Grid3X3, route: "/dashboard/ghg" },
    { label: "Locations", icon: MapPin, route: "/dashboard/ghg/locations" },
    { label: "Vehicle Registry", icon: Car, route: "/dashboard/ghg/vehicle-registry" },
    { label: "Equipment Registry", icon: Zap, route: "/dashboard/ghg/equipment-registry" },
  ];

  const emissionItems = [
    { label: "Energy", icon: Zap, route: "/dashboard/ghg/emissions/energy" },
    { label: "Business Travel", icon: Car, route: "/dashboard/ghg/emissions/business-travel" },
    { label: "Goods & Services", icon: Package, route: "/dashboard/ghg/emissions/goods-services" },
    { label: "Waste & Reuse", icon: Trash2, route: "/dashboard/ghg/emissions/waste-reuse" },
    { label: "Employee Commuting", icon: Users, route: "/dashboard/ghg/emissions/employee-commuting" },
    { label: "Fugitive Emissions & AC", icon: MoreHorizontal, route: "/dashboard/ghg/emissions/fugitive-emissions-ac" },
    { label: "Agricultural Emissions", icon: MoreHorizontal, route: "/dashboard/ghg/emissions/agricultural-emissions" },
    { label: "Process Emissions", icon: MoreHorizontal, route: "/dashboard/ghg/emissions/process-emissions" },
    { label: "Water", icon: Droplets, route: "/dashboard/ghg/emissions/water" },
    { label: "Transportation & Distribution", icon: Truck, route: "/dashboard/ghg/emissions/transportation-distribution" },
    { label: "Leased Assets", icon: Building2, route: "/dashboard/ghg/emissions/leased-assets" },
    { label: "Mobile Combustion", icon: Car, route: "/dashboard/ghg/emissions/mobile-combustion" },
    { label: "Sold Products", icon: Package, route: "/dashboard/ghg/emissions/sold-products" },
    { label: "Franchises", icon: Link, route: "/dashboard/ghg/emissions/franchises" },
    { label: "Investments", icon: BarChart3, route: "/dashboard/ghg/emissions/investments" },
    { label: "Other", icon: MoreHorizontal, route: "/dashboard/ghg/emissions/other" },
  ];

  const belowEmissionItems = [
    { label: "Scenario Analysis", icon: TrendingUp, route: "/dashboard/scenario" },
    { label: "Reporting", icon: FileSpreadsheet, route: "/dashboard/report" },
    { label: "Reports", icon: FileText, route: "/dashboard/ghg/reports" },
    { label: "Supply Chain", icon: Package, route: "/dashboard/ghg/supplier-emissions" },
  ];

  const bottomItems = [
    { label: "Company settings", icon: Building2, route: "/dashboard/company-settings" },
    { label: "Data", icon: Database, route: "/dashboard/ghg/data" },
  ];

  const isActive = (route: string) => pathname === route;

  return (
    <main className="h-screen w-full flex overflow-hidden">
      <aside className="w-[220px] bg-white flex flex-col h-screen overflow-hidden">
        <div className="flex-shrink-0">
          <div className="h-[60px] flex items-center gap-3 px-5">
            <div className="w-8 h-8 rounded-lg bg-[#009879] text-white flex items-center justify-center">
              <Truck size={17} />
            </div>
            <span className="font-bold text-lg text-[#111827]">tilnest</span>
          </div>

          <div className="px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#009879] text-white flex items-center justify-center text-xs font-bold">
                TC
              </div>
              <div>
                <p className="text-sm font-bold text-[#111827]">
                  {company || "My Company"}
                </p>
                <p className="text-xs text-slate-500">All locations</p>
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                onClick={() => router.push(item.route)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left ${
                  isActive(item.route)
                    ? "bg-slate-100 text-[#111827] font-semibold"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}

          <button
            onClick={() => setEmissionsOpen(!emissionsOpen)}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm text-left ${
              pathname.startsWith("/dashboard/ghg/emissions")
                ? "bg-slate-100 text-[#111827] font-semibold"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="flex items-center gap-3">
              <BarChart3 size={17} />
              Emissions
            </span>

            {emissionsOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>

          {emissionsOpen && (
            <div className="ml-6 mt-1 pl-3 space-y-1">
              {emissionItems.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.label}
                    onClick={() => router.push(item.route)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left ${
                      isActive(item.route)
                        ? "bg-slate-100 text-[#111827] font-semibold"
                        : "text-slate-500 hover:bg-slate-50 hover:text-[#111827]"
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {belowEmissionItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                onClick={() => router.push(item.route)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left ${
                  isActive(item.route)
                    ? "bg-slate-100 text-[#111827] font-semibold"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex-shrink-0 px-3 py-4 space-y-1 border-t border-gray-100">
          {bottomItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                onClick={() => router.push(item.route)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left ${
                  isActive(item.route)
                    ? "bg-slate-100 text-[#111827] font-semibold"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </div>
      </aside>

      <section className="flex-1 min-w-0 bg-[#f7fafc] overflow-y-auto h-screen">
        <header className="sticky top-0 z-30 h-[58px] bg-white flex items-center justify-end px-6 gap-4 border-b border-gray-100">
          <span className="text-sm font-semibold text-slate-500">
            {financialYear}
          </span>

          <span className="text-xs px-3 py-1 rounded-full bg-green-50 text-[#009879] border border-green-100">
            • {totalEmissions.toFixed(2)} tCO₂e
          </span>

          <div className="w-8 h-8 rounded-full bg-[#009879] text-white flex items-center justify-center text-sm font-bold">
            T
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}
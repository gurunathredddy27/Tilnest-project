"use client";

import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";

export default function CompanySwitcher() {
  const {
    company,
    setCompany,
    financialYear,
    setFinancialYear,
  } = useCompany();

  const [loading, setLoading] = useState(false);
  const [tenantList, setTenantList] = useState<string[]>([]);

  const [isImpersonating, setIsImpersonating] =
    useState(false);

  const [impersonatedTenant, setImpersonatedTenant] =
    useState("");

  useEffect(() => {
    const tenant =
      localStorage.getItem("impersonatedTenant");

    if (tenant) {
      setIsImpersonating(true);
      setImpersonatedTenant(tenant);
    }
  }, []);

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await fetch("/api/master/tenants");
        const data = await res.json();
        if (data.success) {
          const orgs = data.tenants.map((t: any) => t.organization).filter(Boolean);
          setTenantList(orgs.length ? orgs : ["Demo Company"]);
        }
      } catch {
        setTenantList(["Demo Company"]);
      }
    };
    fetchTenants();
  }, []);

  const companies = Array.from(
    new Set(tenantList.includes(company) ? tenantList : [company, ...tenantList])
  );

  const handleChange = (value: string) => {
    setLoading(true);
    setCompany(value);

    setTimeout(() => {
      setLoading(false);
    }, 500);
  };

  if (isImpersonating) {
    impersonatedTenant
    return (
      <div className="flex items-center gap-2">
        <div className="border border-[#007A5A] rounded-md px-3 py-1 text-[12px] bg-[#e9fff4] text-[#0F2F4A]">
          {impersonatedTenant}
        </div>
        <select
          value={financialYear}
          onChange={(e) => setFinancialYear(e.target.value)}
          className="border rounded-md px-3 py-1 text-[12px] bg-white text-[#0F2F4A]"
        >
          <option value="FY2026">FY2026</option>
          <option value="FY2025">FY2025</option>
          <option value="FY2024">FY2024</option>
        </select>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={company}
        onChange={(e) => handleChange(e.target.value)}
        className="border rounded-md px-3 py-1 text-[12px] bg-[#e9fff4] text-[#0F2F4A]"
      >
        {companies.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      <select
        value={financialYear}
        onChange={(e) => setFinancialYear(e.target.value)}
        className="border rounded-md px-3 py-1 text-[12px] bg-white text-[#0F2F4A]"
      >
        <option value="FY2026">FY2026</option>
        <option value="FY2025">FY2025</option>
        <option value="FY2024">FY2024</option>
      </select>
    </div>
  );
}
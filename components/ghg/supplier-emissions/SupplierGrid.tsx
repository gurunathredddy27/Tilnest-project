"use client";

import { MoreVertical, Send, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { ArrowUpDown } from "lucide-react";

type Supplier = {
  supplierName: string;
  category: string;
  scope3Category: string;
  spend: number;
  carbonImpact: number;
  intensity: number;
  dataTier: string;
  status: string;
  riskLevel: string;
  riskReason?: string;
};

type Props = {
  suppliers: Supplier[];
  company: string;
  financialYear: string;
  onRefresh: () => void;
};

function formatMoney(value: number) {
  return (
    "$" + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  );
}

export default function SupplierGrid({
  suppliers,
  company,
  financialYear,
  onRefresh,
}: Props) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [triggeredSupplier, setTriggeredSupplier] = useState<string | null>(
    null
  );
    const [sortField, setSortField] = useState("carbonImpact");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const badgeClass = (value: string) => {
    if (value === "High" || value === "Non-Compliant") {
      return "bg-red-50 text-red-600 border-red-200";
    }

    if (
      value === "Medium" ||
      value === "Pending" ||
      value === "Tier 4"
    ) {
      return "bg-yellow-50 text-yellow-700 border-yellow-200";
    }

    return "bg-green-50 text-[#007a5a] border-green-200";
  };

  const handleExport = async () => {
    try {
        const res = await fetch(
        `/api/ghg/supplier-emissions/export?company=${encodeURIComponent(
            company
        )}&fy=${financialYear}`
        );

        const data = await res.json();

        if (!data.success) {
        alert("Export failed");
        return;
        }

        const rows = data.rows || [];

        const mapped = rows.map((r: any) => ({
        "Supplier Name": r.supplierName || "",
        "Company": r.company || "",
        "Financial Year": r.financialYear || "",
        "Item Category": r.itemCategory || "",
        "Item Type": r.itemType || "",
        "Tier": r.tier || "",
        "Quantity Purchased": r.quantityPurchased || 0,
        "Quantity Unit": r.quantityUnit || "",
        "Spend Amount": r.totalSpendAmount || 0,
        "Currency": r.currency || "",
        "Emissions kgCO2e": r.emissionsKgCO2e || 0,
        "Transport Emissions kgCO2e": r.transportEmissionsKgCO2e || 0,
        "Scope": r.scope || "",
        "Scope 3 Category": r.category || "",
        "Created At": r.createdAt || "",
        }));

        const XLSX = await import("xlsx");
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(mapped);
        XLSX.utils.book_append_sheet(wb, ws, "Supplier Emissions");
        const excelBytes = XLSX.write(wb, { bookType: "xlsx", type: "array" });
        const blob = new Blob([excelBytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `supplier-emissions-raw-${financialYear}.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error(error);
        alert("Export failed");
    }
    };

  const handleTriggerSmartflow = async (supplierName: string) => {
    try {
      const params = new URLSearchParams({
        company,
        fy: financialYear,
      });

      const res = await fetch(`/api/smartflow/supplier-request?${params}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          supplierName,
          company,
          financialYear,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        alert("Failed to trigger Smartflow request");
        return;
      }

      setTriggeredSupplier(supplierName);
      setOpenMenu(null);
      onRefresh();

      setTimeout(() => {
        setTriggeredSupplier(null);
      }, 2500);
    } catch (error) {
      console.error(error);
      alert("Failed to trigger Smartflow request");
    }
  };

  const sortedSuppliers = [...suppliers].sort((a: any, b: any) => {
  const aValue = a[sortField];
  const bValue = b[sortField];

  if (sortDirection === "asc") {
    return aValue > bValue ? 1 : -1;
  }

  return aValue < bValue ? 1 : -1;
});

const handleSort = (field: string) => {
  if (sortField === field) {
    setSortDirection(sortDirection === "asc" ? "desc" : "asc");
  } else {
    setSortField(field);
    setSortDirection("desc");
  }
};

  return (
    <section className="bg-white rounded-xl border border-[#007a5a]/30 shadow-sm overflow-visible">
      <div className="flex items-center justify-between p-4 border-b">
        <div>
            <h2 className="font-semibold text-[#0f2f4a]">
                Master Supplier Grid ({suppliers.length})
            </h2>
          <p className="text-xs text-gray-500">
            Supplier emissions, risk, data quality and engagement status
          </p>
        </div>

        <button
          onClick={handleExport}
          className="border border-[#007a5a] text-[#007a5a] rounded-lg px-3 py-2 text-sm hover:bg-[#007a5a] hover:text-white flex items-center gap-2"
        >
          <FileSpreadsheet size={16} />
          Export to Excel / Power BI
        </button>
      </div>

      {triggeredSupplier && (
        <div className="mx-4 mt-3 rounded-lg border border-[#007a5a]/30 bg-green-50 px-3 py-2 text-sm text-[#007a5a]">
          Smartflow request triggered for {triggeredSupplier}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#f7f9fb] text-gray-600">
            <tr>
              <th className="text-left p-3">Supplier</th>
              <th className="text-left p-3">Category</th>
              <th className="text-left p-3">Scope 3 Mapping</th>
              <th
                onClick={() => handleSort("spend")}
                className="text-right p-3 cursor-pointer"
                >
                <div className="flex items-center justify-end gap-1">
                    Spend
                    <ArrowUpDown size={14} />
                </div>
            </th>
            <th
                onClick={() => handleSort("carbonImpact")}
                className="text-right p-3 cursor-pointer"
                >
                <div className="flex items-center justify-end gap-1">
                    Carbon Impact
                    <ArrowUpDown size={14} />
                </div>
            </th>
            <th
                onClick={() => handleSort("intensity")}
                className="text-right p-3 cursor-pointer"
                >
                <div className="flex items-center justify-end gap-1">
                    Intensity (kgCO₂e/$)
                    <ArrowUpDown size={14} />
                </div>
            </th>
              <th className="text-left p-3">Data Tier</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Risk</th>
              <th className="text-center p-3">Action</th>
            </tr>
          </thead>

          <tbody className="text-[#0f2f4a]">
            {sortedSuppliers.map((s) => {
              const canTrigger =
                s.status === "Pending" || s.status === "Non-Compliant";

              return (
                <tr key={s.supplierName} className="border-t hover:bg-gray-50">
                  <td className="p-3 font-medium">{s.supplierName}</td>
                  <td className="p-3">{s.category}</td>

                  <td className="p-3">
                    <span className="border border-gray-300 rounded-full px-2 py-1 text-xs text-[#0f2f4a]">
                      {s.scope3Category}
                    </span>
                  </td>

                  <td className="p-3 text-right">{formatMoney(s.spend)}</td>
                  <td className="p-3 text-right">{s.carbonImpact} tCO₂e</td>
                  <td className="p-3 text-right">{s.intensity}</td>

                  <td className="p-3">
                    <span
                      className={`border rounded-full px-2 py-1 text-xs ${badgeClass(
                        s.dataTier
                      )}`}
                    >
                      {s.dataTier}
                    </span>
                  </td>

                  <td className="p-3">
                    <span
                      className={`border rounded-full px-2 py-1 text-xs ${badgeClass(
                        s.status
                      )}`}
                    >
                      {s.status}
                    </span>
                  </td>

                <td className="p-3">
                    <span
                        title={s.riskReason}
                        className={`border rounded-full px-2 py-1 text-xs cursor-help ${badgeClass(
                        s.riskLevel
                        )}`}
                    >
                        {s.riskLevel}
                    </span>
                </td>

                  <td className="p-3 text-center relative">
                    <button
                      onClick={() =>
                        setOpenMenu(
                          openMenu === s.supplierName ? null : s.supplierName
                        )
                      }
                      className="p-1 rounded hover:bg-gray-100"
                    >
                      <MoreVertical size={16} />
                    </button>

                    {openMenu === s.supplierName && (
                      <div className="absolute right-6 top-9 z-50 w-56 rounded-lg border bg-white shadow-lg text-left">
                        <button
                          disabled={!canTrigger}
                          onClick={() =>
                            handleTriggerSmartflow(s.supplierName)
                          }
                          className={`flex w-full items-center gap-2 px-3 py-2 text-sm ${
                            canTrigger
                              ? "text-[#0f2f4a] hover:bg-gray-50"
                              : "text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          <Send size={14} />
                          Trigger Smartflow Request
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
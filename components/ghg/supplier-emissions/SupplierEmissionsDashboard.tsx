"use client";

import { useEffect, useMemo, useState } from "react";
import SupplierKpiRibbon from "./SupplierKpiRibbon";
import SupplierFilters from "./SupplierFilters";
import SupplierGrid from "./SupplierGrid";
import PurchasedGoodsFormModal from "../purchased-goods/PurchasedGoodsFormModal";
import { useCompany } from "@/context/CompanyContext";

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
};

export default function SupplierEmissionsDashboard() {
  const { company } = useCompany();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [risk, setRisk] = useState("All");
  const [dataTier, setDataTier] = useState("All");
  const [fy, setFy] = useState("FY2026");

  const [showPurchasedModal, setShowPurchasedModal] = useState(false);

  const loadSuppliers = async () => {
    setLoading(true);

    const userEmail = localStorage.getItem("userEmail") || "client@gmail.com";

    const res = await fetch(
      `/api/ghg/supplier-emissions?userEmail=${userEmail}&company=${encodeURIComponent(
        company
      )}&fy=${fy}`
    );

    const data = await res.json();

    if (data.success) {
      setSuppliers(data.suppliers || []);
      setLastUpdated(new Date().toLocaleString());
    } else {
      setSuppliers([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadSuppliers();
  }, [fy, company]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      return (
        s.supplierName.toLowerCase().includes(search.toLowerCase()) &&
        (category === "All" || s.category === category) &&
        (status === "All" || s.status === status) &&
        (risk === "All" || s.riskLevel === risk) &&
        (dataTier === "All" || s.dataTier === dataTier)
      );
    });
  }, [suppliers, search, category, status, risk, dataTier]);

  const totalSpend = suppliers.reduce((sum, s) => sum + s.spend, 0);
  const totalCarbon = suppliers.reduce((sum, s) => sum + s.carbonImpact, 0);
  const avgIntensity = totalSpend > 0 ? totalCarbon / totalSpend : 0;

  const categoryOptions = Array.from(
    new Set(suppliers.map((s) => s.category).filter(Boolean))
  );

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#0f2f4a] p-5">
      <div className="mb-5">
        <h1 className="text-2xl font-bold">Supply Chain Emissions</h1>

        <p className="text-sm text-gray-500">
          GHG Assessment • Supplier Emissions • Scope 3 Intelligence
        </p>

        {lastUpdated && (
          <p className="text-xs text-gray-500 mt-1">
            Last Updated: {lastUpdated}
          </p>
        )}
      </div>

      <SupplierKpiRibbon
        totalSuppliers={suppliers.length}
        totalSpend={totalSpend}
        totalCarbon={totalCarbon}
        avgIntensity={avgIntensity}
        fy={fy}
      />

      <SupplierFilters
        search={search}
        setSearch={setSearch}
        category={category}
        setCategory={setCategory}
        categoryOptions={categoryOptions}
        status={status}
        setStatus={setStatus}
        risk={risk}
        setRisk={setRisk}
        dataTier={dataTier}
        setDataTier={setDataTier}
        fy={fy}
        setFy={setFy}
      />

      {loading ? (
        <div className="bg-white border border-[#007a5a]/30 rounded-xl p-5 text-sm text-gray-500">
          Loading supplier emissions...
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="bg-white border border-[#007a5a]/30 rounded-xl p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-[#0f2f4a]">
            No supplier emissions found
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            Supplier rows will appear here after Purchased Goods entries are
            added for the selected company and financial year.
          </p>

          <button
            onClick={() => setShowPurchasedModal(true)}
            className="inline-block mt-4 rounded-lg bg-[#007a5a] px-4 py-2 text-sm text-white"
          >
            Add Purchased Goods Entry
          </button>
        </div>
      ) : (
        <>
          <div className="flex justify-end mb-3">
            <button
              onClick={() => setShowPurchasedModal(true)}
              className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm text-white"
            >
              Add Purchased Goods Entry
            </button>
          </div>
          <SupplierGrid
            suppliers={filteredSuppliers}
            company={company}
            financialYear={fy}
            onRefresh={loadSuppliers}
          />
        </>
      )}

      <PurchasedGoodsFormModal
        open={showPurchasedModal}
        defaultFinancialYear={fy}
        onClose={() => {
          setShowPurchasedModal(false);
          loadSuppliers();
        }}
        onSaved={() => {
          setShowPurchasedModal(false);
          loadSuppliers();
        }}
      />
    </main>
  );
}
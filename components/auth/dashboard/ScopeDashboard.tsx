"use client";

import { Search, Upload, Grid3X3, Plus, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { EnergyType } from "@/types/energy";
import { useCompany } from "@/context/CompanyContext";
import EnergyFormModal from "@/components/ghg/energy/EnergyFormModal";
import ScopeImportModal from "./ScopeImportModal";
import AddVehicleModal from "@/components/ghg/mobile/vehicle/AddVehicleModal";
import RefrigerantFormModal from "@/components/ghg/refrigerants/RefrigerantFormModal";
import WasteGateway from "@/components/ghg/waste/WasteGateway";
import BusinessTravelGateway from "@/components/ghg/business-travel/BusinessTravelGateway";
import EmployeeCommutingGateway from "@/components/ghg/employee-commuting/EmployeeCommutingGateway";
import LeasedAssetsGateway from "@/components/ghg/leased-assets/LeasedAssetsGateway";
import TransportGateway from "@/components/ghg/transportation-distribution/TransportGateway";
import SoldProductsGateway from "@/components/ghg/sold-products/SoldProductsGateway";
import FranchisesGateway from "@/components/ghg/franchises/FranchisesGateway";
import InvestmentsGateway from "@/components/ghg/investments/InvestmentsGateway";
import ProcessEmissionsGateway from "@/components/ghg/process-emissions/ProcessEmissionsGateway";
import PurchasedGoodsFormModal from "@/components/ghg/purchased-goods/PurchasedGoodsFormModal";

type ScopeType = "scope1" | "scope2" | "scope3";

const scopeData = {
  scope1: {
    title: "Scope 1",
    desc: "Direct emissions from owned or controlled sources",
    totalLabel: "Total Scope 1",
    measuredLabel: "Sources measured",
    measuredValue: "0 / 7",
    upstreamLabel: "Direct sources",
    upstreamValue: "0 / 7",
    groups: [
      {
        label: "DIRECT EMISSIONS",
        color: "bg-green-500",
        items: [
  [
    "1",
    "Stationary Combustion",
    "Fuel use in boilers, furnaces and generators",
    ["+ Add Fuel"],
  ],
  [
    "2",
    "Mobile Combustion",
    "Company-owned fleet vehicles and transport fuel",
    ["+ Add Vehicle"],
  ],
  [
    "3",
    "Fugitive Emissions",
    "Refrigerant leaks and gas releases",
    ["+ Add Refrigerant"],
  ],
  [
    "4",
    "Metered Real Estate",
    "Tenant versus building-wide meter allocation",
    ["+ Add Real Estate"],
  ],
  [
    "5",
    "Operational Control Assets",
    "Leased assets under operational control",
    ["+ Add Asset"],
  ],
  [
    "6",
    "Process Emissions",
    "Industrial process emissions and chemical reactions",
    ["+ Add Process"],
  ],
  [
    "7",
    "Franchises",
    "Franchise operations and fuel use by franchisees",
    ["+ Add Franchise"],
  ],
]
      },
    ],
  },

  scope2: {
    title: "Scope 2",
    desc: "Indirect emissions from purchased energy",
    totalLabel: "Total Scope 2",
    measuredLabel: "Sources measured",
    measuredValue: "0 / 4",
    upstreamLabel: "Energy sources",
    upstreamValue: "0 / 4",
    groups: [
      {
        label: "PURCHASED ENERGY",
        color: "bg-orange-500",
        items: [
              [
                "1",
                "Purchased Electricity",
                "Billing periods, prorated days and shared building allocation",
                ["+ Add Electricity"],
              ],
              [
                "2",
                "Purchased Steam",
                "Steam purchased from third-party generators",
                ["+ Add HVAC"],
              ],
              [
                "3",
                "Purchased Heating",
                "District heating and purchased thermal energy",
                ["+ Add HVAC"],
              ],
              [
                "4",
                "Purchased Cooling",
                "District cooling and purchased chilled water",
                ["+ Add HVAC"],
              ],
            ]
      },
    ],
  },

  scope3: {
    title: "Scope 3",
    desc: "Value chain emissions across 15 upstream and downstream categories",
    totalLabel: "Total Scope 3",
    measuredLabel: "Categories measured",
    measuredValue: "0 / 15",
    upstreamLabel: "Upstream measured",
    upstreamValue: "0 / 8",
    groups: [
      {
        label: "UPSTREAM EMISSIONS",
        color: "bg-blue-500",
        items: [
          ["1", "Purchased Goods and Services", "Production of purchased goods and services", ["+ Capital", "+ Operational"]],
          ["2", "Capital Goods", "Production of capital goods", ["+ Add Capital"]],
          ["3", "Fuel and Energy-Related Activities", "Fuel and energy not included in Scope 1 or 2", ["+ Add Energy"]],
          ["4", "Upstream Transportation & Distribution", "Transportation of purchased products", ["+ Add Upstream T&D"]],
          ["5", "Waste Generated in Operations", "Waste treatment and disposal", ["+ Add Waste"]],
          ["6", "Business Travel", "Flights, hotels and business transport", ["+ Add Travel"]],
          ["7", "Employee Commuting", "Employee travel between home and work", ["+ Add Commuting"]],
          ["8", "Upstream Leased Assets", "Leased assets not included in Scope 1 or 2", ["+ Add Leased Asset"]],
        ],
      },
      {
        label: "DOWNSTREAM EMISSIONS",
        color: "bg-slate-400",
        items: [
          ["9", "Downstream Transportation & Distribution", "Distribution of sold products", ["+ Add Downstream T&D"]],
          ["10", "Processing of Sold Products", "Processing of intermediate sold products", ["+ Add Processing"]],
          ["11", "Use of Sold Products", "Customer use of sold products", ["+ Add Product Use"]],
          ["12", "End-of-Life Treatment of Sold Products", "Disposal of sold products", ["+ Add End-of-Life"]],
          ["13", "Downstream Leased Assets", "Assets leased to other entities", ["+ Add Asset"]],
          ["14", "Franchises", "Franchise operations", ["+ Add Franchise"]],
          ["15", "Investments", "Investment-related emissions", ["+ Add Investment"]],
        ],
      },
    ],
  },
};

function ModalOverlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 pt-6 pb-12"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full max-w-4xl mx-4">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 text-sm shadow-sm"
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

export default function ScopeDashboard({ scope }: { scope: ScopeType }) {
  const router = useRouter();
  const data = scopeData[scope];
  const { company, financialYear, setFinancialYear } = useCompany();

  const [summary, setSummary] = useState({
      scope1: 0,
      scope2: 0,
      scope3: 0,
      measuredScope1: 0,
      measuredScope2: 0,
      measuredScope3: 0,
      upstreamMeasured: 0,
      downstreamMeasured: 0,
      entryCount: 0,
        categoryTable: [] as any[],
    });

  type ModalType = "energy" | "vehicle" | "refrigerant" | "waste" | "travel" | "commuting" | "leased-asset" | "transport" | "sold-products" | "franchises" | "investments" | "process-emissions" | "purchased-goods" | "upload-review";

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ModalType | null>(null);
  const [defaultEnergyType, setDefaultEnergyType] = useState<EnergyType>("PURCHASED_ELECTRICITY");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "upstream" | "downstream" | "withData"
  >("all");

  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const loadSummary = async () => {
    const userEmail = localStorage.getItem("userEmail") || "";

    const res = await fetch(
      `/api/ghg/entries?userEmail=${userEmail}&company=${encodeURIComponent(
        company
      )}&financialYear=${financialYear}`
    );

    const data = await res.json();

    if (data.success) {
      setSummary(data.summary);
    }
  };

  const closeAllModals = () => {
    setModalOpen(false);
    setModalType(null);
    setDefaultEnergyType("PURCHASED_ELECTRICITY");
  };

  const handleOpenModal = (btnText: string) => {
    const btn = btnText.toLowerCase();

    if (btn.includes("fuel")) {
      setDefaultEnergyType("STATIONARY_FUEL");
      setModalType("energy");
      setModalOpen(true);
    } else if (btn.includes("electricity")) {
      setDefaultEnergyType("PURCHASED_ELECTRICITY");
      setModalType("energy");
      setModalOpen(true);
    } else if (btn.includes("hvac")) {
      setDefaultEnergyType("PURCHASED_HEAT_STEAM_COOLING");
      setModalType("energy");
      setModalOpen(true);
    } else if (btn.includes("energy")) {
      setDefaultEnergyType("PURCHASED_ELECTRICITY");
      setModalType("energy");
      setModalOpen(true);
    } else if (btn.includes("vehicle")) {
      setModalType("vehicle");
      setModalOpen(true);
    } else if (btn.includes("refrigerant")) {
      setModalType("refrigerant");
      setModalOpen(true);
    } else if (btn.includes("real estate") || btn.includes("warehouse")) {
      setModalType("leased-asset");
      setModalOpen(true);
    } else if (btn.includes("waste")) {
      setModalType("waste");
      setModalOpen(true);
    } else if (btn.includes("travel")) {
      setModalType("travel");
      setModalOpen(true);
    } else if (btn.includes("commuting")) {
      setModalType("commuting");
      setModalOpen(true);
    } else if (btn.includes("leased asset")) {
      setModalType("leased-asset");
      setModalOpen(true);
    } else if (btn.includes("upstream t&d") || btn.includes("downstream t&d")) {
      setModalType("transport");
      setModalOpen(true);
    } else if (btn.includes("processing") || btn.includes("product use") || btn.includes("end-of-life")) {
      setModalType("sold-products");
      setModalOpen(true);
    } else if (btn.includes("process")) {
      setModalType("process-emissions");
      setModalOpen(true);
    } else if (btn.includes("capital") || btn.includes("operational")) {
      setModalType("purchased-goods");
      setModalOpen(true);
    } else if (btn.includes("franchise")) {
      setModalType("franchises");
      setModalOpen(true);
    } else if (btn.includes("investment")) {
      setModalType("investments");
      setModalOpen(true);
    } else if (btn.includes("asset")) {
      setModalType("leased-asset");
      setModalOpen(true);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [company, financialYear]);

const scopeTotal =
  scope === "scope1"
    ? summary.scope1
    : scope === "scope2"
    ? summary.scope2
    : summary.scope3;

const measuredCount =
  scope === "scope1"
    ? summary.measuredScope1
    : scope === "scope2"
    ? summary.measuredScope2
    : summary.measuredScope3;

const totalCategories =
  scope === "scope1" ? 7 : scope === "scope2" ? 4 : 15;

const upstreamOrSourceValue =
  scope === "scope3"
    ? `${summary.upstreamMeasured} / 8`
    : `${measuredCount} / ${totalCategories}`;

const measuredCategories = new Set(
  (summary as any).categoryTable
    ?.flatMap((row: any) => row.children || [])
    ?.map((child: any) => child.category) || []
);

const filteredGroups = data.groups
  .map((group) => {
    const filteredItems = group.items.filter((item) => {
      const categoryNumber = Number(item[0]);
      const categoryTitle = item[1] as string;
     
      const matchesSearch = categoryTitle
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "upstream" &&
          scope === "scope3" &&
          categoryNumber >= 1 &&
          categoryNumber <= 8) ||
        (activeFilter === "downstream" &&
          scope === "scope3" &&
          categoryNumber >= 9 &&
          categoryNumber <= 15) ||
        (activeFilter === "withData" &&
          measuredCategories.has(categoryTitle));

      return matchesSearch && matchesFilter;
    });

    return {
      ...group,
      items: filteredItems,
    };
  })
  .filter((group) => group.items.length > 0);
   const hasFilteredCategories = filteredGroups.length > 0;



  return (
    <main className="min-h-screen bg-[#f7fafc] px-8 py-5 text-[#0f2f4a]">
      <div className="max-w-[1200px] mx-auto">

        <button
          onClick={() => router.push("/dashboard/ghg")}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-[#009879] mb-3"
        >
          <ArrowLeft size={14} /> Back to GHG Dashboard
        </button>

        <p className="text-[11px] text-slate-400 mb-1">
          Dashboard / GHG Inventory / {data.title}
        </p>

        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-[22px] font-bold">{data.title}</h1>
            <p className="text-xs text-slate-500">{data.desc}</p>
          </div>

          <div className="flex gap-2">
            <select
              value={financialYear}
              onChange={(e) => {
                setFinancialYear(e.target.value);
              }}
              className="border bg-white rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="FY2024">FY 2024</option>
              <option value="FY2025">FY 2025</option>
              <option value="FY2026">FY 2026</option>
            </select>

            <button
              onClick={() => { setModalType("upload-review"); setModalOpen(true); }}
              className="border bg-white rounded-lg px-3 py-1.5 text-xs flex items-center gap-1"
            >
              <Upload size={13} /> Upload & Review
            </button>

            <button
              onClick={() => setViewMode(viewMode === "list" ? "kanban" : "list")}
              className={
                viewMode === "kanban"
                  ? "rounded-lg px-3 py-1.5 text-xs flex items-center gap-1 bg-[#009879] text-white border border-[#009879]"
                  : "rounded-lg px-3 py-1.5 text-xs flex items-center gap-1 bg-white text-[#0f2f4a] border border-slate-300"
              }
            >
              <Grid3X3 size={13} /> {viewMode === "list" ? "Kanban" : "List"}
            </button>
          </div>
        </div>

        <section className="grid grid-cols-4 gap-3 mb-4">
          <KpiCard
  active
  title={data.totalLabel}
  value={`${scopeTotal.toFixed(2)} tCO₂e`}
/>

<KpiCard
  title={data.measuredLabel}
  value={`${measuredCount} / ${totalCategories}`}
/>

<KpiCard
  title={data.upstreamLabel}
  value={upstreamOrSourceValue}
/>

<KpiCard
  title="Entries recorded"
  value={String(summary.entryCount)}
/>
        </section>

        <div className="bg-white border rounded-xl p-4 mb-4 text-center">
          <p className="text-sm font-semibold">No emissions data recorded for this financial year.</p>
          <p className="text-xs text-slate-400 mt-1">Click an Add button below to begin.</p>
        </div>

        <div className="flex gap-2 mb-4 items-center">
          {[
            { key: "all", label: "All categories" },
            { key: "upstream", label: "Upstream (1–8)" },
            { key: "downstream", label: "Downstream (9–15)" },
            { key: "withData", label: "With data" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() =>
                setActiveFilter(tab.key as "all" | "upstream" | "downstream" | "withData")
              }
              className={`px-3 py-1.5 rounded-lg text-xs ${
                activeFilter === tab.key
                  ? "bg-white border font-semibold"
                  : "text-slate-500"
              }`}
            >
              {tab.label}
            </button>
          ))}

          <div className="ml-2 bg-white border rounded-lg px-3 py-1.5 flex items-center gap-2 w-[220px]">
            <Search size={13} className="text-slate-400" />
            <input
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="outline-none text-xs w-full bg-transparent"
            />
          </div>
        </div>

        {viewMode === "kanban" ? (
          filteredGroups.map((group) => (
            <div key={group.label}>
              <CategoryLabel title={group.label} color={group.color} />
              <section className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                {group.items.map((item) => (
                  <KanbanCard
                    key={item[0] as string}
                    item={item as any}
                    onAdd={(btnText: string) => handleOpenModal(btnText)}
                  />
                ))}
              </section>
            </div>
          ))
        ) : hasFilteredCategories ? (
  filteredGroups.map((group) => (
    <div key={group.label}>
      <CategoryLabel title={group.label} color={group.color} />

      <section className="bg-white border rounded-xl overflow-hidden mb-4">
        {group.items.map((item) => (
          <CategoryRow
            key={item[0] as string}
            item={item as any}
            onAdd={(btnText: string) => {
              handleOpenModal(btnText);
            }}
          />
        ))}
      </section>
    </div>
  ))
) : (
  <div className="bg-white border rounded-xl p-6 text-center text-sm text-slate-500">
    No categories with data yet. Click any category above to add data.
  </div>
)}
        
      </div>

      {modalOpen && modalType === "energy" && (
        <EnergyFormModal
          open={modalOpen}
          onClose={closeAllModals}
          onSaved={loadSummary}
          defaultEnergyType={defaultEnergyType}
        />
      )}

      {modalOpen && modalType === "vehicle" && (
        <AddVehicleModal
          open={modalOpen}
          onClose={closeAllModals}
          onSaved={loadSummary}
        />
      )}

      {modalOpen && modalType === "refrigerant" && (
        <RefrigerantFormModal
          open={modalOpen}
          onClose={closeAllModals}
          onSaved={loadSummary}
        />
      )}

      {modalOpen && modalType === "waste" && (
        <ModalOverlay onClose={closeAllModals}>
          <WasteGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "travel" && (
        <ModalOverlay onClose={closeAllModals}>
          <BusinessTravelGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "commuting" && (
        <ModalOverlay onClose={closeAllModals}>
          <EmployeeCommutingGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "leased-asset" && (
        <ModalOverlay onClose={closeAllModals}>
          <LeasedAssetsGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "transport" && (
        <ModalOverlay onClose={closeAllModals}>
          <TransportGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "sold-products" && (
        <ModalOverlay onClose={closeAllModals}>
          <SoldProductsGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "franchises" && (
        <ModalOverlay onClose={closeAllModals}>
          <FranchisesGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "process-emissions" && (
        <ModalOverlay onClose={closeAllModals}>
          <ProcessEmissionsGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "purchased-goods" && (
        <PurchasedGoodsFormModal
          open={modalOpen}
          defaultFinancialYear={financialYear}
          onClose={closeAllModals}
          onSaved={() => { closeAllModals(); loadSummary(); }}
        />
      )}

      {modalOpen && modalType === "investments" && (
        <ModalOverlay onClose={closeAllModals}>
          <InvestmentsGateway defaultFinancialYear={financialYear} onComplete={() => { closeAllModals(); loadSummary(); }} onCancel={closeAllModals} />
        </ModalOverlay>
      )}

      {modalOpen && modalType === "upload-review" && (
        <ScopeImportModal
          open={modalOpen}
          onClose={closeAllModals}
          onImportComplete={() => { closeAllModals(); loadSummary(); }}
        />
      )}
    </main>
  );
}

function KpiCard({ title, value, active }: { title: string; value: string; active?: boolean }) {
  return (
    <div className={`bg-white border rounded-xl p-4 ${active ? "border-blue-300 bg-blue-50" : ""}`}>
      <p className="text-xs text-slate-500">{title}</p>
      <h3 className="text-lg font-bold text-blue-700">{value}</h3>
    </div>
  );
}

function CategoryLabel({ title, color }: { title: string; color: string }) {
  return (
    <div className="flex items-center gap-2 mb-2 text-[11px] font-semibold text-slate-600">
      <span className={`w-2 h-2 rounded-full ${color}`}></span>
      {title}
    </div>
  );
}

function CategoryRow({
  item,
  onAdd,
}: {
  item: any;
  onAdd: (btnText: string) => void;
}) {
  const num = item[0];
  const title = item[1];
  const desc = item[2];
  const buttons = item[3] || [];

  return (
    <div className="flex items-center justify-between px-5 py-4 border-b last:border-b-0 hover:bg-slate-50">
      <div className="flex items-center gap-4">
        <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-500">
          {num}
        </span>

        <div>
          <h4 className="text-[13px] font-semibold">{title}</h4>
          <p className="text-[11px] text-slate-400">{desc}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {(buttons as string[]).map((btn) => (
          <button
           onClick={() => onAdd(btn)}
            key={btn}
            className="border border-blue-300 text-blue-600 rounded-lg px-3 py-1 text-xs flex items-center gap-1 hover:bg-blue-50"
          >
            {btn.startsWith("+") && <Plus size={12} />}
            {btn.replace("+ ", "")}
          </button>
        ))}

        <span className="text-slate-300">›</span>
      </div>
    </div>
  );
}

function KanbanCard({
  item,
  onAdd,
}: {
  item: any;
  onAdd: (btnText: string) => void;
}) {
  const num = item[0];
  const title = item[1];
  const desc = item[2];
  const buttons = item[3] || [];

  return (
    <div className="bg-white border rounded-xl p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-center gap-3 mb-3">
        <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-500">
          {num}
        </span>
        <div>
          <h4 className="text-[13px] font-semibold">{title}</h4>
          <p className="text-[10px] text-slate-400 leading-tight">{desc}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(buttons as string[]).map((btn) => (
          <button
            onClick={() => onAdd(btn)}
            key={btn}
            className="border border-blue-300 text-blue-600 rounded-lg px-2.5 py-1 text-xs flex items-center gap-1 hover:bg-blue-50"
          >
            {btn.startsWith("+") && <Plus size={11} />}
            {btn.replace("+ ", "")}
          </button>
        ))}
      </div>
    </div>
  );
}

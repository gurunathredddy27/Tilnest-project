"use client";

import { useEffect, useState, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Upload, Plus } from "lucide-react";

import EquipmentSummaryCards from "./EquipmentSummaryCards";
import EquipmentFilters from "./EquipmentFilters";
import EquipmentTable from "./EquipmentTable";
import EquipmentEmptyState from "./EquipmentEmptyState";
import AddEquipmentModal from "./AddEquipmentModal";
import ImportEquipmentModal from "./ImportEquipmentModal";

import {
  getEquipment,
  deleteEquipment,
} from "@/lib/api/equipment";

export default function EquipmentRegistry() {
  const { company } = useCompany();
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterSearch, setFilterSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterFuel, setFilterFuel] = useState("");

  const filteredEquipment = useMemo(() => {
    return equipment.filter((e) => {
      const matchSearch =
        !filterSearch ||
        (e.name || "").toLowerCase().includes(filterSearch.toLowerCase()) ||
        (e.manufacturer || "")
          .toLowerCase()
          .includes(filterSearch.toLowerCase()) ||
        (e.model || "").toLowerCase().includes(filterSearch.toLowerCase());
      const matchClass =
        !filterClass ||
        (e.equipmentClass || "").toLowerCase() === filterClass.toLowerCase();
      const matchFuel =
        !filterFuel ||
        (e.fuelType || "").toLowerCase() === filterFuel.toLowerCase();
      return matchSearch && matchClass && matchFuel;
    });
  }, [equipment, filterSearch, filterClass, filterFuel]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedEquipment, setSelectedEquipment] =
    useState<any>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  useEffect(() => {
    loadEquipment();
  }, [company, showDrafts]);

  
const loadEquipment = async () => {
  try {
    const data = await getEquipment(company, showDrafts);
    setEquipment(data);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};

const handleDelete = async (id: string) => {
  if (!confirm("Delete this equipment?")) return;

  try {
    await deleteEquipment(id);
    loadEquipment();
  } catch (err) {
    console.error(err);
    alert("Failed to delete equipment.");
  }
};

  return (
    <>
      <div className="p-6">

        {/* Header */}

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">

          <div>

            <h1 className="text-xl font-semibold text-[#0F2F4A]">
              Equipment Registry
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Track emissions from owned machinery and heavy equipment · Scope 1
            </p>

          </div>

          <div className="flex items-center gap-2">

            <button onClick={() => setShowImportModal(true)} className="h-10 px-4 rounded-lg bg-[#0B8F72] text-white text-sm flex items-center gap-2">
              <Upload size={16} />
              Import
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="h-10 px-4 rounded-lg bg-[#0B8F72] text-sm text-white flex items-center gap-2"
            >
              <Plus size={16} />
              Add Entry
            </button>

            <button
              onClick={() => setShowDrafts(!showDrafts)}
              className={`h-10 px-4 rounded-lg border text-sm transition-colors ${
                showDrafts
                  ? "bg-yellow-50 border-yellow-300 text-yellow-700"
                  : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
              }`}
            >
              {showDrafts ? "Viewing Drafts" : "Drafts"}
            </button>

          </div>

        </div>

        <div className="mt-6">
          <EquipmentSummaryCards equipment={equipment} />
        </div>

        <div className="mt-6">
          <EquipmentFilters
            search={filterSearch}
            equipmentClass={filterClass}
            fuelType={filterFuel}
            onSearchChange={setFilterSearch}
            onClassChange={setFilterClass}
            onFuelChange={setFilterFuel}
            onClear={() => {
              setFilterSearch("");
              setFilterClass("");
              setFilterFuel("");
            }}
          />
        </div>

        <div className="mt-6">

          {loading ? (

            <div className="bg-white border rounded-xl p-10 text-center text-sm text-gray-500">
              Loading equipment...
            </div>

          ) : filteredEquipment.length === 0 ? (
            showDrafts ? (
              <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
                <h3 className="text-lg font-semibold text-black">No saved drafts</h3>
                <p className="text-sm text-gray-500 mt-1">You don't have any saved drafts yet.</p>
              </div>
            ) : (
              <EquipmentEmptyState
                onAddEquipment={() =>
                  setShowAddModal(true)
                }
              />
            )

          ) : (

        <EquipmentTable
            equipment={filteredEquipment}
            onEdit={(item: any) => {
                setSelectedEquipment(item);
                setShowAddModal(true);
            }}
            onDelete={handleDelete}
        />

          )}

        </div>

      </div>

      <AddEquipmentModal
        open={showAddModal}
        equipment={selectedEquipment}
        onClose={() => {
          setSelectedEquipment(null);
          setShowAddModal(false);
          loadEquipment();
        }}
      />

      <ImportEquipmentModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={() => { setShowImportModal(false); loadEquipment(); }}
      />

    </>
  );
}
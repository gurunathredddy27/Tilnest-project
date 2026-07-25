"use client";

import { useEffect, useState, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import {
  Upload,
  Plus,
} from "lucide-react";

import VehicleSummaryCards from "./VehicleSummaryCards";
import VehicleFilters from "./VehicleFilters";
import VehicleTable from "./VehicleTable";
import VehicleEmptyState from "./VehicleEmptyState";
import AddVehicleModal from "./AddVehicleModal";
import ImportVehicleModal from "./ImportVehicleModal";

import {
  getVehicles,
  deleteVehicle,
} from "@/lib/api/vehicle";

export default function VehicleRegistry() {
  const { company } = useCompany();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);

  const [filterSearch, setFilterSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterFuel, setFilterFuel] = useState("");
  const [showDrafts, setShowDrafts] = useState(false);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchSearch =
        !filterSearch ||
        (v.name || "").toLowerCase().includes(filterSearch.toLowerCase()) ||
        (v.registrationNumber || "")
          .toLowerCase()
          .includes(filterSearch.toLowerCase()) ||
        (v.manufacturer || "")
          .toLowerCase()
          .includes(filterSearch.toLowerCase());
      const matchClass =
        !filterClass ||
        (v.vehicleClass || "").toLowerCase() === filterClass.toLowerCase();
      const matchFuel =
        !filterFuel ||
        (v.fuelType || "").toLowerCase() === filterFuel.toLowerCase();
      return matchSearch && matchClass && matchFuel;
    });
  }, [vehicles, filterSearch, filterClass, filterFuel]);

  useEffect(() => {
    if (!showAddModal) {
      setSelectedVehicle(null);
    }
  }, [showAddModal]);

  useEffect(() => {
    loadVehicles();
  }, [company, showDrafts]);

const loadVehicles = async () => {
  try {
    setLoading(true);

    const data = await getVehicles(company, showDrafts);

    setVehicles(data || []);
  } catch (err) {
    console.error(err);
    setVehicles([]);
  } finally {
    setLoading(false);
  }
};

  const handleDelete = async (id: string) => {
  if (!confirm("Delete this vehicle?")) return;

  try {
    await deleteVehicle(id);
    loadVehicles();
  } catch (err) {
    console.error(err);
    alert("Failed to delete vehicle.");
  }
};

  return (
    <>
      <div className="p-4 space-y-4">

        {/* Header */}

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">

          <div>

            <h1 className="text-xl font-semibold text-slate-900">
              Company Vehicles
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Track emissions from owned and controlled vehicles · Scope 1
            </p>

          </div>

          <div className="flex items-center gap-2">

            <button
              onClick={() => setShowImportModal(true)}
              className="h-10 px-4 rounded-lg bg-[#0B8F72] text-white text-sm flex items-center gap-2"
            >
              <Upload size={16} />
              Import
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="h-10 px-4 rounded-lg bg-[#0B8F72] text-white text-sm flex items-center gap-2"
            >
              <Plus size={16} />
              Add Entry
            </button>

            <button
              onClick={() => setShowDrafts(!showDrafts)}
              className={`h-10 px-4 rounded-lg border text-sm transition-colors ${
                showDrafts
                  ? "bg-yellow-50 border-yellow-300 text-yellow-700"
                  : "bg-white border-slate-300 text-gray-500 hover:bg-gray-50"
              }`}
            >
              {showDrafts ? "Viewing Drafts" : "Drafts"}
            </button>

          </div>

        </div>

        {/* Summary */}

        <div className="mt-6">
          <VehicleSummaryCards vehicles={vehicles} />
        </div>

        {/* Filters */}

        <div className="mt-6">
          <VehicleFilters
            search={filterSearch}
            vehicleClass={filterClass}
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

        {/* Table */}

        <div className="mt-6">

            {loading ? (

                <div className="bg-white rounded-lg p-10 text-center">
                Loading vehicles...
                </div>

            ) : filteredVehicles.length === 0 ? (
              showDrafts ? (
                <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
                  <h3 className="text-lg font-semibold text-black">No saved drafts</h3>
                  <p className="text-sm text-gray-500 mt-1">You don't have any saved drafts yet.</p>
                </div>
              ) : (
                <VehicleEmptyState
                onAddVehicle={() => setShowAddModal(true)}
                />
              )

            ) : (

                <VehicleTable
                  vehicles={filteredVehicles}
                  onEdit={(vehicle) => {
                      setSelectedVehicle(vehicle);
                      setShowAddModal(true);
                  }}
                  onDelete={handleDelete}
              />

            )}

            </div>
      </div>

      {/* Add Vehicle Modal */}

      <AddVehicleModal
        open={showAddModal}
        vehicle={selectedVehicle}
        onClose={() => {
          setShowAddModal(false);
          setSelectedVehicle(null);
        }}
        onSaved={loadVehicles}
      />

      <ImportVehicleModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={() => { setShowImportModal(false); loadVehicles(); }}
      />
    </>
  );
}

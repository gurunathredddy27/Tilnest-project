"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Car, Zap } from "lucide-react";
import { getVehicles, deleteVehicle } from "@/lib/api/vehicle";
import { getEquipment, deleteEquipment } from "@/lib/api/equipment";
import VehicleSummaryCards from "./vehicle/VehicleSummaryCards";
import VehicleFilters from "./vehicle/VehicleFilters";
import VehicleTable from "./vehicle/VehicleTable";
import VehicleEmptyState from "./vehicle/VehicleEmptyState";
import AddVehicleModal from "./vehicle/AddVehicleModal";
import ImportVehicleModal from "./vehicle/ImportVehicleModal";
import EquipmentSummaryCards from "./equipment/EquipmentSummaryCards";
import EquipmentFilters from "./equipment/EquipmentFilters";
import EquipmentTable from "./equipment/EquipmentTable";
import EquipmentEmptyState from "./equipment/EquipmentEmptyState";
import AddEquipmentModal from "./equipment/AddEquipmentModal";
import ImportEquipmentModal from "./equipment/ImportEquipmentModal";

type Tab = "VEHICLE" | "EQUIPMENT";

export default function MobileCombustionDashboard() {
  const { company } = useCompany();
  const [activeTab, setActiveTab] = useState<Tab>("VEHICLE");

  // Vehicle state
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vSearch, setVSearch] = useState("");
  const [vClass, setVClass] = useState("");
  const [vFuel, setVFuel] = useState("");
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showImportVehicle, setShowImportVehicle] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);

  // Equipment state
  const [equipment, setEquipment] = useState<any[]>([]);
  const [equipmentLoading, setEquipmentLoading] = useState(true);
  const [eSearch, setESearch] = useState("");
  const [eClass, setEClass] = useState("");
  const [eFuel, setEFuel] = useState("");
  const [showAddEquipment, setShowAddEquipment] = useState(false);
  const [showImportEquipment, setShowImportEquipment] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<any>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const loadVehicles = useCallback(async () => {
    setVehiclesLoading(true);
    try {
      const data = await getVehicles(company, showDrafts);
      setVehicles(data || []);
    } catch {
      setVehicles([]);
    } finally {
      setVehiclesLoading(false);
    }
  }, [company, showDrafts]);

  const loadEquipment = useCallback(async () => {
    setEquipmentLoading(true);
    try {
      const data = await getEquipment(company, showDrafts);
      setEquipment(data || []);
    } catch {
      setEquipment([]);
    } finally {
      setEquipmentLoading(false);
    }
  }, [company, showDrafts]);

  useEffect(() => { if (company) { loadVehicles(); loadEquipment(); } }, [company, loadVehicles, loadEquipment]);

  const handleDeleteVehicle = async (id: string) => {
    if (!confirm("Delete this vehicle?")) return;
    try {
      await deleteVehicle(id);
      loadVehicles();
    } catch { alert("Failed to delete vehicle."); }
  };

  const handleDeleteEquipment = async (id: string) => {
    if (!confirm("Delete this equipment?")) return;
    try {
      await deleteEquipment(id);
      loadEquipment();
    } catch { alert("Failed to delete equipment."); }
  };

  const filteredVehicles = vehicles.filter((v) => {
    const s = vSearch.toLowerCase();
    const matchSearch = !s ||
      (v.name || "").toLowerCase().includes(s) ||
      (v.registrationNumber || "").toLowerCase().includes(s) ||
      (v.manufacturer || "").toLowerCase().includes(s);
    const matchClass = !vClass || (v.vehicleClass || "").toLowerCase() === vClass.toLowerCase();
    const matchFuel = !vFuel || (v.fuelType || "").toLowerCase() === vFuel.toLowerCase();
    return matchSearch && matchClass && matchFuel;
  });

  const filteredEquipment = equipment.filter((e) => {
    const s = eSearch.toLowerCase();
    const matchSearch = !s ||
      (e.name || "").toLowerCase().includes(s) ||
      (e.manufacturer || "").toLowerCase().includes(s) ||
      (e.model || "").toLowerCase().includes(s);
    const matchClass = !eClass || (e.equipmentClass || "").toLowerCase() === eClass.toLowerCase();
    const matchFuel = !eFuel || (e.fuelType || "").toLowerCase() === eFuel.toLowerCase();
    return matchSearch && matchClass && matchFuel;
  });

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Mobile Combustion</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 1 — Vehicle &amp; Equipment emissions with biogenic integration</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => activeTab === "VEHICLE" ? setShowImportVehicle(true) : setShowImportEquipment(true)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white"
          >
            <Upload size={16} />
            Import
          </button>
          <button
            onClick={() => activeTab === "VEHICLE" ? setShowAddVehicle(true) : setShowAddEquipment(true)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white"
          >
            <Plus size={16} />
            {activeTab === "VEHICLE" ? "Add Vehicle" : "Add Equipment"}
          </button>
          <button
            onClick={() => setShowDrafts(!showDrafts)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm border ${showDrafts ? "bg-yellow-50 border-yellow-300 text-yellow-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
          >
            {showDrafts ? "Viewing Drafts" : "Drafts"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("VEHICLE")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "VEHICLE"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Car size={16} />
          Vehicle Registry
        </button>
        <button
          onClick={() => setActiveTab("EQUIPMENT")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "EQUIPMENT"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Zap size={16} />
          Equipment Registry
        </button>
      </div>

      {/* Vehicle Tab */}
      {activeTab === "VEHICLE" && (
        <>
          <VehicleSummaryCards vehicles={vehicles} />
          <VehicleFilters
            search={vSearch} onSearchChange={setVSearch}
            vehicleClass={vClass} onClassChange={setVClass}
            fuelType={vFuel} onFuelChange={setVFuel}
            onClear={() => { setVSearch(""); setVClass(""); setVFuel(""); }}
          />
          {vehiclesLoading ? (
            <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
          ) : filteredVehicles.length === 0 ? (
            showDrafts ? (
              <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
                <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
              </div>
            ) : (
              <VehicleEmptyState onAddVehicle={() => setShowAddVehicle(true)} />
            )
          ) : (
            <VehicleTable
              vehicles={filteredVehicles}
              onEdit={(v) => { setSelectedVehicle(v); setShowAddVehicle(true); }}
              onDelete={handleDeleteVehicle}
            />
          )}
          <AddVehicleModal
            open={showAddVehicle}
            vehicle={selectedVehicle}
            onClose={() => { setShowAddVehicle(false); setSelectedVehicle(null); }}
            onComplete={() => { setShowAddVehicle(false); setSelectedVehicle(null); loadVehicles(); }}
            onCancel={() => { setShowAddVehicle(false); setSelectedVehicle(null); }}
            onSaved={loadVehicles}
          />
          <ImportVehicleModal
            open={showImportVehicle}
            onClose={() => setShowImportVehicle(false)}
            onImportComplete={() => { setShowImportVehicle(false); loadVehicles(); }}
          />
        </>
      )}

      {/* Equipment Tab */}
      {activeTab === "EQUIPMENT" && (
        <>
          <EquipmentSummaryCards equipment={equipment} />
          <EquipmentFilters
            search={eSearch} onSearchChange={setESearch}
            equipmentClass={eClass} onClassChange={setEClass}
            fuelType={eFuel} onFuelChange={setEFuel}
            onClear={() => { setESearch(""); setEClass(""); setEFuel(""); }}
          />
          {equipmentLoading ? (
            <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
          ) : filteredEquipment.length === 0 ? (
            showDrafts ? (
              <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
                <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
              </div>
            ) : (
              <EquipmentEmptyState onAddEquipment={() => setShowAddEquipment(true)} />
            )
          ) : (
            <EquipmentTable
              equipment={filteredEquipment}
              onEdit={(e: any) => { setSelectedEquipment(e); setShowAddEquipment(true); }}
              onDelete={handleDeleteEquipment}
            />
          )}
          <AddEquipmentModal
            open={showAddEquipment}
            equipment={selectedEquipment}
            onClose={() => { setShowAddEquipment(false); setSelectedEquipment(null); }}
            onComplete={() => { setShowAddEquipment(false); setSelectedEquipment(null); loadEquipment(); }}
            onCancel={() => { setShowAddEquipment(false); setSelectedEquipment(null); }}
            onSaved={loadEquipment}
          />
          <ImportEquipmentModal
            open={showImportEquipment}
            onClose={() => setShowImportEquipment(false)}
            onImportComplete={() => { setShowImportEquipment(false); loadEquipment(); }}
          />
        </>
      )}
    </div>
  );
}

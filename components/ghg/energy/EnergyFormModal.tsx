"use client";

import EnergyGateway from "./EnergyGateway";
import type { EnergyType, Tier } from "@/types/energy";
import { useEnergySubmit } from "@/hooks/ghg/useEnergySubmit";

type EnergyRecord = {
  _id?: string;
  energyType?: EnergyType;
  tier?: Tier;
  billingStartDate?: string;
  billingEndDate?: string;
  quantity?: number;
  unit?: string;
  supplierEmissionFactor?: number;
  gridAverageFactor?: number;
  emissionFactor?: number;
  facilityPostcode?: string;
  buildingType?: string;
  floorArea?: number;
  gasFloorArea?: number;
  financialSpend?: number;
  regionalAveragePricePerUnit?: number;
  efMetadata?: Record<string, any> | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
  defaultEnergyType?: EnergyType;
  editRecord?: EnergyRecord | null;
};

export default function EnergyFormModal({
  open,
  onClose,
  onSaved,
  defaultEnergyType,
  editRecord,
}: Props) {
  const { submitEnergy, loading } = useEnergySubmit();

  if (!open) return null;

  const handleSubmit = async (formData: any) => {
    try {
      const res = await submitEnergy(formData);
      if (res?.success) {
        await onSaved?.();
      }
      return res;
    } catch (err) {
      console.error("Energy submit failed", err);
      throw err;
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-black">
            {editRecord ? "Edit Energy Data" : "Add Energy Data"}
          </h2>
          <button
            onClick={onClose}
            className="text-xl text-gray-500 hover:text-black"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
          <EnergyGateway
            defaultEnergyType={editRecord?.energyType ?? defaultEnergyType}
            onClose={onClose}
            onSubmit={handleSubmit}
            loading={loading}
            editRecord={editRecord ?? null}
          />
        </div>
      </div>
    </div>
  );
}

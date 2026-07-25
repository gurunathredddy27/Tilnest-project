"use client";

import { createContext, useContext, useState } from "react";

export interface EnergyRecord {
  id: string;

  energyType: string;
  location: string;

  quantity: number;
  unit: string;

  billingStartDate: string;
  billingEndDate: string;

  emissions: number;

  // ADD THESE
  emissionsKgCO2e: number;
}

type EnergyContextType = {
  records: EnergyRecord[];
  addRecord: (record: EnergyRecord) => void;
};

const EnergyContext = createContext<EnergyContextType>({
  records: [],
  addRecord: () => {},
});

export function EnergyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [records, setRecords] = useState<EnergyRecord[]>([]);

  const addRecord = (record: EnergyRecord) => {
    setRecords((prev) => [...prev, record]);
  };

  return (
    <EnergyContext.Provider
      value={{
        records,
        addRecord,
      }}
    >
      {children}
    </EnergyContext.Provider>
  );
}

export const useEnergy = () => useContext(EnergyContext);
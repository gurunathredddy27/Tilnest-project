"use client";

import { useState } from "react";

export function useEnergySubmit() {
  const [loading, setLoading] = useState(false);

  const submitEnergy = async (payload: any) => {
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (payload.company) params.set("company", payload.company);
      if (payload.financialYear) params.set("fy", payload.financialYear);

      const res = await fetch(`/api/ghg/energy?${params.toString()}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      return data;
    } finally {
      setLoading(false);
    }
  };

  return { submitEnergy, loading };
}
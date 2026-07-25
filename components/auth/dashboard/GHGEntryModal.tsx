"use client";
import { useState } from "react";
import { useCompany } from "@/context/CompanyContext";


type Props = {
  open: boolean;
  onClose: () => void;
  category: string;
  scope: string;
  onSaved?: () => void;
};

export default function GHGEntryModal({
  open,
  onClose,
  category,
  scope,
  onSaved,
}: Props) {
  const { company, financialYear } = useCompany();

  const [activity, setActivity] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [emissionFactor, setEmissionFactor] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

    const handleSave = async () => {
        const userEmail =
            localStorage.getItem("userEmail") || "";
            // Validate inputs
            if (
                !activity.trim() ||
                !quantity ||
                !unit.trim() ||
                !emissionFactor
                ) {
                setError("All fields are required");
                return;
                }

  const res = await fetch("/api/ghg/entries", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userEmail,
      company,
      scope,
      category,
      activity,
      quantity,
      unit,
      emissionFactor,
      financialYear,
    }),
  });

  const data = await res.json();

  if (data.success) {
    setError("");
    alert("Emission entry saved");

    setActivity("");
    setQuantity("");
    setUnit("");
    setEmissionFactor("");

    onSaved?.();
    onClose();
  }
};

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white w-[500px] rounded-xl p-5">
        <h2 className="text-[18px] font-semibold mb-4">
          Add Emission Entry
        </h2>

        <div className="space-y-3">
          <input
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            placeholder="Activity Name"
            className="w-full border rounded px-3 py-2 text-sm"
            />

          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Quantity"
            className="w-full border rounded px-3 py-2 text-sm"
            />

          <input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit"
            className="w-full border rounded px-3 py-2 text-sm"
            />

          <input
            type="number"
            value={emissionFactor}
            onChange={(e) => setEmissionFactor(e.target.value)}
            placeholder="Emission Factor"
            className="w-full border rounded px-3 py-2 text-sm"
            />

          <input
            value={category}
            readOnly
            className="w-full border rounded px-3 py-2 text-sm bg-gray-50"
          />

          <input
            value={scope}
            readOnly
            className="w-full border rounded px-3 py-2 text-sm bg-gray-50"
          />
        </div>
        {error && (
            <p className="text-red-500 text-xs mt-2">
             {error}
            </p>
        )}
        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onClose}
            className="border px-4 py-2 rounded text-sm"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="bg-[#009879] text-white px-4 py-2 rounded text-sm"
            >
            Save Entry
            </button>
        </div>
      </div>
    </div>
  );
}
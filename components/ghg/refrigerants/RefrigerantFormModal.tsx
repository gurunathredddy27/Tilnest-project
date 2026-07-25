"use client";

import RefrigerantsGateway from "./RefrigerantsGateway";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
};

export default function RefrigerantFormModal({ open, onClose, onSaved }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-4xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-lg font-semibold">Add Fugitive Emissions</h2>
          <button onClick={onClose} className="text-xl text-gray-500 hover:text-black">✕</button>
        </div>
        <div className="p-6">
          <RefrigerantsGateway onSaved={onSaved} onClose={onClose} />
        </div>
      </div>
    </div>
  );
}

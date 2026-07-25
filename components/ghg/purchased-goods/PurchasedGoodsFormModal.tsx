"use client";

import PurchasedGoodsGateway from "./PurchasedGoodsGateway";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
  onComplete?: () => void;
  defaultFinancialYear?: string;
  editRecord?: any | null;
};

export default function PurchasedGoodsFormModal({ open, onClose, onSaved, onComplete, defaultFinancialYear, editRecord }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-[#0F2F4A]">{editRecord ? "Edit Purchased Goods Entry" : "Add Purchased Goods Entry"}</h2>
          <button onClick={onClose} className="text-xl text-gray-500 hover:text-black">✕</button>
        </div>
        <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
          <PurchasedGoodsGateway defaultFinancialYear={defaultFinancialYear} onSaved={onSaved} onComplete={onComplete} onCancel={onClose} onClose={onClose} editRecord={editRecord} />
        </div>
      </div>
    </div>
  );
}

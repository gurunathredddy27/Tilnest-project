"use client";

type ItemType = "PHYSICAL_GOOD" | "SERVICE_DIGITAL";

type Props = {
  itemType: ItemType;
  selectItemType: (value: ItemType) => void;
};

export default function ItemTypeSelector({
  itemType,
  selectItemType,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Item Type
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => selectItemType("PHYSICAL_GOOD")}
          className={`rounded-xl border p-4 text-left transition ${
            itemType === "PHYSICAL_GOOD"
              ? "border-[#007a5a] bg-[#eef6f4] ring-1 ring-[#007a5a]/20"
              : "border-gray-200 bg-white hover:border-gray-300"
          }`}
        >
          <p className="text-sm font-medium text-[#0f2f4a]">
            Physical Good
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Products, equipment, materials, goods
          </p>
        </button>

        <button
          type="button"
          onClick={() => selectItemType("SERVICE_DIGITAL")}
          className={`rounded-xl border p-4 text-left transition ${
            itemType === "SERVICE_DIGITAL"
              ? "border-[#007a5a] bg-[#eef6f4] ring-1 ring-[#007a5a]/20"
              : "border-gray-200 bg-white hover:border-gray-300"
          }`}
        >
          <p className="text-sm font-medium text-[#0f2f4a]">
            Service / Digital Product
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Services, software, cloud, digital products
          </p>
        </button>
      </div>
    </div>
  );
}

"use client";

type Props = {
  value: string;
  label: string;
  desc: string;
  selected: string;
  onSelect: (v: any) => void;
};

export default function TierButton({ value, label, desc, selected, onSelect }: Props) {
  return (
    <button onClick={() => onSelect(value)}
      className={`w-full rounded-xl border-2 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${selected === value ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
      <span className="block font-medium text-[#0f2f4a]">{label}</span>
      <span className="text-sm text-gray-500">{desc}</span>
    </button>
  );
}

export default function ProgressItem({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="flex justify-between text-xs text-[#0F2F4A] mb-1">
        <span>{label}</span>
        <span>{value}%</span>
      </div>

      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className="h-full bg-[#007A5A]" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
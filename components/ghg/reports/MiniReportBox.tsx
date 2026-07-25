export default function MiniReportBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white border rounded-lg p-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <h4 className="font-bold text-[#0f2f4a] mt-1">{value}</h4>
    </div>
  );
}
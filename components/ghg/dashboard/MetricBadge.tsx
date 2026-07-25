
export default function MetricBadge({
  value,
  label,
  sub,
}: {
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="bg-white/15 rounded-lg px-5 py-3 min-w-[130px] text-center">
      <h3 className="text-xl font-bold">{value}</h3>
      <p className="text-[11px]">{label}</p>
      <p className="text-[11px] text-green-100">{sub}</p>
    </div>
  );
}
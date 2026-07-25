type Supplier = {
  supplierName: string;
  category: string;
  scope3Category: string;
  spend: number;
  carbonImpact: number;
  intensity: number;
  dataTier: string;
  status: string;
  riskLevel: string;
};

export default function SupplierInsights({
  suppliers,
}: {
  suppliers: Supplier[];
}) {
  const highRisk = suppliers.filter(
    (s) => s.riskLevel === "High"
  ).length;

  const pendingResponse = suppliers.filter(
    (s) => s.status === "Pending Response"
  ).length;

  const tier4 = suppliers.filter(
    (s) => s.dataTier === "Tier 4"
  ).length;

  const engaged = suppliers.filter(
    (s) => s.status === "Engaged"
  ).length;

  const cards = [
    {
      title: "High Risk Suppliers",
      value: highRisk,
    },
    {
      title: "Pending Response",
      value: pendingResponse,
    },
    {
      title: "Tier 4 Suppliers",
      value: tier4,
    },
    {
      title: "Engaged Suppliers",
      value: engaged,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-xl border border-[#007a5a]/30 p-4 shadow-sm"
        >
          <p className="text-sm text-gray-500">
            {card.title}
          </p>

          <h3 className="text-3xl font-bold text-[#0f2f4a] mt-2">
            {card.value}
          </h3>
        </div>
      ))}
    </div>
  );
}
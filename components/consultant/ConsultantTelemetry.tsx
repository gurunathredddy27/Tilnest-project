type Props = {
  activeClients: number;
  pendingRequests: number;
  rejectedRequests: number;
  suspendedClients: number;
  totalEmissions: number;
  avgProgress: number;
};

export default function ConsultantTelemetry({
  activeClients,
  pendingRequests,
  rejectedRequests,
  suspendedClients,
  totalEmissions,
  avgProgress,
}: Props) {
  const cards = [
    {
      label: "Active Clients",
      value: activeClients,
      helper: "Approved client workspaces",
    },
    {
      label: "Pending Requests",
      value: pendingRequests,
      helper: "Waiting for Master approval",
    },
    {
      label: "Rejected Requests",
      value: rejectedRequests,
      helper: "Needs consultant resubmission",
    },
    {
      label: "Suspended Clients",
      value: suspendedClients,
      helper: "Temporarily disabled workspaces",
    },
    {
      label: "Portfolio Emissions",
      value: `${totalEmissions.toLocaleString()} kgCO₂e`,
      helper: "Tracked across assigned clients",
    },
    {
      label: "Avg Onboarding",
      value: `${avgProgress}%`,
      helper: "Aggregated client setup progress",
    },
  ];

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white border border-[#007A5A] rounded-lg p-4 min-h-[110px]"
        >
          <p className="text-xs font-medium text-gray-500">
            {card.label}
          </p>

          <h3 className="text-2xl font-bold text-[#0F2F4A] mt-2">
            {card.value}
          </h3>

          <p className="text-xs text-gray-500 mt-2">
            {card.helper}
          </p>
        </div>
      ))}
    </section>
  );
}
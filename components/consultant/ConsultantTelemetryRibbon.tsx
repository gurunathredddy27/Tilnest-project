// components/consultant/ConsultantTelemetryRibbon.tsx
type Props = {
  metrics: {
    activeClients: number;
    pendingApproval: number;
    rejected: number;
    suspended: number;
    onboardingProgress: number;
  };
};

export default function ConsultantTelemetryRibbon({ metrics }: Props) {
  const cards = [
    { label: "Active Clients", value: metrics.activeClients },
    { label: "Pending Approval", value: metrics.pendingApproval },
    { label: "Rejected", value: metrics.rejected },
    { label: "Suspended", value: metrics.suspended },
    { label: "Onboarding Progress", value: `${metrics.onboardingProgress}%` },
  ];

  return (
    <div className="grid grid-cols-5 gap-3 mb-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white border border-[#007a5a] rounded-lg p-4">
          <p className="text-xs text-gray-500">{card.label}</p>
          <h3 className="text-xl font-semibold text-[#0f2f4a]">{card.value}</h3>
        </div>
      ))}
    </div>
  );
}
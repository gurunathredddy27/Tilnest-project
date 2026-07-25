"use client";

import { Save } from "lucide-react";

type Props = {
  data: {
    resourceFlexibility: string;
    diversificationOptions: string;
    capitalReallocation: string;
    overallReadiness: string;
  };
  onChange: (data: Props["data"]) => void;
  onSave: () => void;
  saving: boolean;
};

const FIELDS = [
  {
    key: "resourceFlexibility" as const,
    label: "Resource Flexibility",
    placeholder:
      "Describe available financial reserves, insurance coverage, access to emergency credit lines, and the organisation's ability to mobilise capital quickly in response to physical climate events.",
  },
  {
    key: "diversificationOptions" as const,
    label: "Diversification Options",
    placeholder:
      "Detail opportunities to diversify revenue streams, geographies, suppliers, or product lines to reduce concentration risk from physical hazards in any single region or asset class.",
  },
  {
    key: "capitalReallocation" as const,
    label: "Capital Reallocation Strategy",
    placeholder:
      "Explain how capital expenditure plans can be redirected toward adaptation measures — e.g. flood defenses, building retrofits, relocation of assets — without jeopardising operational continuity.",
  },
  {
    key: "overallReadiness" as const,
    label: "Overall Adaptive Capacity",
    placeholder:
      "Provide a holistic assessment of the organisation's readiness to absorb and respond to physical climate impacts — including governance, decision-making speed, stakeholder alignment, and Lessons learned from past disruption events.",
  },
];

export default function ResilienceEvaluation({ data, onChange, onSave, saving }: Props) {
  const update = (key: keyof typeof data, value: string) => {
    onChange({ ...data, [key]: value });
  };

  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Resilience Evaluation</h3>
          <p className="text-[10px] text-gray-400 mt-0.5">
            Document adaptive capacity, resource flexibility, and capital reallocation strategies
          </p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-2 bg-[#007a5a] text-white rounded-lg px-4 py-2 text-xs font-medium hover:bg-[#00694d] disabled:opacity-50"
        >
          <Save size={14} />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>

      <div className="space-y-5">
        {FIELDS.map((field) => (
          <div key={field.key}>
            <label className="block text-xs font-medium text-[#0f2f4a] mb-1.5">
              {field.label}
            </label>
            <textarea
              value={data[field.key]}
              onChange={(e) => update(field.key, e.target.value)}
              rows={4}
              placeholder={field.placeholder}
              className="w-full border rounded-xl px-4 py-3 text-sm text-black placeholder:text-gray-400 resize-none leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#007a5a]/20 focus:border-[#007a5a] transition-all"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Building2, Globe } from "lucide-react";
 

type Props = {
  legalEntityName: string;
  setLegalEntityName: (value: string) => void;

  abn: string;
  setAbn: (value: string) => void;

  acn: string;
  setAcn: (value: string) => void;

  hqLocation: string;
  setHqLocation: (value: string) => void;

  employeeHeadcount: string;
  setEmployeeHeadcount: (value: string) => void;

  selectedIndustry: any;
  setSelectedIndustry: (value: any) => void;

  // ✅ ADD THIS
  businessDescription: string;
  setBusinessDescription: (value: string) => void;

  suggestions: {
    nace: any;
    gics: any;
  } | null;

  setSuggestions: (
    value: {
      nace: any;
      gics: any;
    } | null
  ) => void;
};
export default function CompanyBaselineSection({
  legalEntityName,
  setLegalEntityName,
  abn,
  setAbn,
  acn,
  setAcn,
  hqLocation,
  setHqLocation,
  employeeHeadcount,
  setEmployeeHeadcount,
  selectedIndustry,
  setSelectedIndustry,
}: Props) {
  const [businessDescription, setBusinessDescription] = useState("");
  const [naceOptions, setNaceOptions] = useState<any[]>([]);
  const [naceLoading, setNaceLoading] = useState(false);
  // const [codeType, setCodeType] = useState("NACE");
  const [codeType, setCodeType] = useState<"NACE" | "GICS">("NACE");
  const [industryOptions, setIndustryOptions] = useState<any[]>([]);
  const [industryLoading, setIndustryLoading] = useState(false);
  const [industryError, setIndustryError] = useState("");
  const [autoMappedResults, setAutoMappedResults] = useState<any>(null);

const [suggestions, setSuggestions] = useState<{
  nace: any;
  gics: any;
} | null>(null);

const handleSelectIndustry = (option: any) => {
  setSelectedIndustry(option);
};

  const searchNaceCodes = async (query: string) => {
  if (!query || query.length < 2) return;

  setNaceLoading(true);

  try {
    const res = await fetch(`/api/nace/search?q=${encodeURIComponent(query)}`);
    const result = await res.json();

    const options = result.data.map((item: any) => ({
      value: item.code,
      label: `${item.code} - ${item.title}`,
      code: item.code,
      title: item.title,
      section: item.section,
    }));

    setNaceOptions(options);
  } catch (error) {
    console.error("NACE search failed:", error);
  } finally {
    setNaceLoading(false);
  }
};
// Similar function can be created for GICS search if needed
const searchIndustryCodes = async (query: string, type = codeType) => {
  if (!query || query.length < 2) return;

  setIndustryLoading(true);

  const url =
    type === "NACE"
      ? `/api/nace/search?q=${encodeURIComponent(query)}`
      : `/api/gics/search?q=${encodeURIComponent(query)}`;

  try {
    const res = await fetch(url);
    const result = await res.json();

    const options = result.data.map((item: any) => {
      if (type === "NACE") {
        return {
          value: item.code,
          label: `${item.code} - ${item.title}`,
          type: "NACE",
        };
      }

      return {
        value: item.subIndustryCode,
        label: `${item.subIndustryCode} - ${item.subIndustryName}`,
        type: "GICS",
      };
    });

    setIndustryOptions(options);
  } catch (error) {
    console.error(error);
  } finally {
    setIndustryLoading(false);
  }
};

// Auto-map function that uses the business description to find potential industry codes
  
  const autoMapIndustry = async () => {
  if (!businessDescription.trim()) return;

  setIndustryLoading(true);
  setIndustryError("");

  try {
    const res = await fetch("/api/industry/classify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: businessDescription,
      }),
    });

const text = await res.text();

let result;
try {
  result = JSON.parse(text);
} catch (e) {
  console.error("API returned non-JSON:", text);
  throw new Error("Invalid API response");
}

setSuggestions({
  nace: result?.nace ?? null,
  gics: result?.gics ?? null,
});

    setAutoMappedResults(result);

  } catch (error) {
    console.error("Auto-map failed:", error);
  } finally {
    setIndustryLoading(false);
  }
};

  return (
  <>
    {/* COMPANY DETAILS CARD */}
    <section className="bg-white border rounded-xl p-6 min-h-[300px] shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <Building2 size={17} className="text-[#16b985]" />
        <h3 className="text-[16px] font-semibold">Company Details</h3>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-[13px] font-semibold mb-1 block">
            Company Name *
          </label>
          <input
            className="input"
            placeholder="Acme Corporation"
            value={legalEntityName}
            onChange={(e) => setLegalEntityName(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[13px] font-semibold mb-1 block">ABN *</label>
            <input
              className="input"
              placeholder="12 345 678 901"
              value={abn}
              onChange={(e) => setAbn(e.target.value)}
            />
          </div>

          <div>
            <label className="text-[13px] font-semibold mb-1 block">ACN</label>
            <input
              className="input"
              placeholder="123 456 789"
              value={acn}
              onChange={(e) => setAcn(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[13px] font-semibold mb-1 block">
              Employee Headcount *
            </label>
            <input
              className="input"
              placeholder="42"
              value={employeeHeadcount}
              onChange={(e) => setEmployeeHeadcount(e.target.value)}
            />
          </div>

          <div>
            <label className="text-[13px] font-semibold mb-1 block">
              HQ location
            </label>
            <input
              className="input"
              placeholder="e.g. Europe, Global"
              value={hqLocation}
              onChange={(e) => setHqLocation(e.target.value)}
            />
          </div>
        </div>
      </div>
    </section>

    {/* INDUSTRY CLASSIFICATION CARD */}
    <section className="bg-white border rounded-xl p-6 min-h-[300px] shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <Globe size={17} className="text-[#16b985]" />
        <h3 className="text-[16px] font-semibold">Industry Classification</h3>
      </div>

      <p className="text-[12px] text-gray-500 mb-5">
        Enter a code or describe your business for AI mapping
      </p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="text-[13px] font-semibold mb-1 block">
            Code Type
          </label>
          <select
            className="input"
            value={codeType}
            onChange={(e) =>
              setCodeType(e.target.value as "NACE" | "GICS")
            }
          >
            <option value="NACE">NACE</option>
            <option value="GICS">GICS</option>
          </select>
        </div>

        <div>
          <label className="text-[13px] font-semibold mb-1 block">
            Industry Code
          </label>
          <input
            className="input"
          //   value={
          //   codeType === "NACE"
          //     ? selectedIndustry?.label || ""
          //     : selectedIndustry?.label || ""
          // }
          value={selectedIndustry?.label || ""}
          onChange={(e) =>
  setSelectedIndustry({
    value: e.target.value,
    label: e.target.value,
  })
}
            placeholder="e.g. 15104050"
          />
        </div>
      </div>

      <div className="relative mb-3">
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-3 text-[11px] text-gray-500">
          or describe your business
        </span>

        <textarea
          className="input min-h-[95px]"
          placeholder="We manufacture electric vehicle batteries and operate mining operations..."
          value={businessDescription}
          onChange={(e) => {
            setBusinessDescription(e.target.value);
            setSuggestions(null);
            setAutoMappedResults(null);
          }}
        />
      </div>

      <button
        type="button"
        onClick={autoMapIndustry}
        className="bg-[#eef7f2] text-[#4A7C59] px-4 py-2 rounded-md text-[12px] font-semibold"
      >
        ✨ Auto-Map Industry
      </button>
      {suggestions && (
  <div className="mt-4 space-y-2">
    <p className="text-[12px] font-semibold text-gray-600">
      {/* Suggested matches (copy into Industry Code) */}
    </p>

    {suggestions.nace && (
      <div className="border p-2 rounded-md text-[12px]">
        <div className="font-semibold">NACE</div>
        <div>{suggestions.nace.label}</div>
      </div>
    )}

    {suggestions.gics && (
      <div className="border p-2 rounded-md text-[12px]">
        <div className="font-semibold">GICS</div>
        <div>{suggestions.gics.label}</div>
      </div>
    )}
  </div>
)}
    </section>
  </>
);
}
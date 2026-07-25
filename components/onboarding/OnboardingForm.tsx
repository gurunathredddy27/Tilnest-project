"use client";

import Image from "next/image";
import { Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

import CompanyBaselineSection from "./CompanyBaselineSection";
import ReportingParametersSection from "./ReportingParametersSection";
import { useRouter } from "next/navigation";

export default function OnboardingForm() {
  const [legalEntityName, setLegalEntityName] = useState("");
  const [abn, setAbn] = useState("");
  const [acn, setAcn] = useState("");
  const [hqLocation, setHqLocation] = useState("");
  const [employeeHeadcount, setEmployeeHeadcount] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState<any>(null);

  const { data: session } = useSession();

  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("");

  const [materialityApproach, setMaterialityApproach] =
    useState("Double Materiality");

  const router = useRouter();

  const [industrySuggestions, setIndustrySuggestions] = useState<{
    nace: any;
    gics: any;
  } | null>(null);

  const [reportingYearStart, setReportingYearStart] = useState("");
  const [currency, setCurrency] = useState("AUD");
  const [frameworks, setFrameworks] = useState<string[]>([]);

  type Facility = {
    name: string;
    location: string;
    type: string;
  };

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [businessDescription, setBusinessDescription] = useState("");

  useEffect(() => {
    setUserEmail(localStorage.getItem("userEmail") || "");
    setUserRole(localStorage.getItem("userRole") || "");
  }, []);

  const handleSubmit = async (): Promise<boolean> => {
    setMessage("");

    const missingFields: string[] = [];

    if (!legalEntityName.trim()) missingFields.push("Legal Entity Name");
    if (!abn.trim()) missingFields.push("ABN");
    if (!hqLocation.trim()) missingFields.push("HQ Location");
    if (!employeeHeadcount.trim())
      missingFields.push("Employee Headcount");

    if (
      !selectedIndustry ||
      !selectedIndustry.value ||
      !selectedIndustry.label
    ) {
      missingFields.push("Primary Industry Sector");
    }

    if (missingFields.length > 0) {
      setMessage(`Missing required fields: ${missingFields.join(", ")}`);
      return false;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          legalEntityName,
          abn,
          acn,
          hqLocation,
          employeeHeadcount,
          selectedIndustry,
          reportingYearStart,
          currency,
          frameworks,
          facilities,
          userEmail,
          userRole,
          materialityApproach,
          businessDescription,
          industrySuggestions,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setMessage("Organization saved successfully");

        const companyId = crypto.randomUUID();

        localStorage.setItem("companyId", companyId);
        localStorage.setItem("reportingYear", reportingYearStart || "2026");
        document.cookie = "onboardingCompleted=true; path=/";

        return true;
      }else {
        setMessage(data.message || "Failed to save organization");
        return false;
      }
    } catch (error) {
      setMessage("Server error. Check API/MongoDB connection");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f7f4] py-8 px-4 text-[#1B3A52]">
      <div className="text-center mb-6">
        <div className="w-12 h-12 mx-auto mb-3 rounded-xl overflow-hidden shadow-md">
          <Image
            src="/logo.jpeg"
            alt="Tilnest Logo"
            width={48}
            height={48}
            className="w-full h-full object-cover"
          />
        </div>

        <h1 className="text-[37px] font-bold">
          Tilnest Sustainability Platform
        </h1>

        <p className="text-[18px] text-gray-600 mt-2 leading-5">
          Configure your organization&apos;s sustainability workspace to begin
          tracking, reporting,
          <br />
          and managing your environmental impact
        </p>
      </div>

      <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#1B3A52] to-[#4A7C59] text-white px-9 py-7 flex justify-between items-center">
          <div>
            <h2 className="text-[25px] font-semibold">
              Organization Setup
            </h2>
            <p className="text-[15px] text-white/80 mt-1">
              Establish your baseline configuration and reporting parameters
            </p>
          </div>

          <Shield size={45} className="text-white/60" />
        </div>

        <div className="p-8">
          <div className="mb-6">
            <h2 className="text-[28px] font-bold text-[#0f2f4a]">
              Company Profiling
            </h2>
            <p className="text-gray-500 text-[15px]">
              Set up your assessment details and materiality approach
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <CompanyBaselineSection
              legalEntityName={legalEntityName}
              setLegalEntityName={setLegalEntityName}
              abn={abn}
              setAbn={setAbn}
              acn={acn}
              setAcn={setAcn}
              hqLocation={hqLocation}
              setHqLocation={setHqLocation}
              employeeHeadcount={employeeHeadcount}
              setEmployeeHeadcount={setEmployeeHeadcount}
              selectedIndustry={selectedIndustry}
              setSelectedIndustry={setSelectedIndustry}
              businessDescription={businessDescription}
              setBusinessDescription={setBusinessDescription}
              suggestions={industrySuggestions}
              setSuggestions={setIndustrySuggestions}
            />

            <ReportingParametersSection
              reportingYearStart={reportingYearStart}
              setReportingYearStart={setReportingYearStart}
              currency={currency}
              setCurrency={setCurrency}
              frameworks={frameworks}
              setFrameworks={setFrameworks}
              materialityApproach={materialityApproach}
              setMaterialityApproach={setMaterialityApproach}
            />
          </div>

          {message && (
            <p className="text-center text-[14px] font-semibold mt-5">
              {message}
            </p>
          )}

          <div className="flex justify-end mt-6">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                const success = await handleSubmit();
                if (success) {
                  router.push("/org-mapping");
                }
              }}
              className={`bg-[#16b985] text-white px-6 py-3 rounded-lg text-sm font-semibold ${
                loading ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              Continue to Organizational Mapping
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
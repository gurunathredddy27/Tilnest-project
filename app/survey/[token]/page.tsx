"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import SurveyShell from "@/components/materiality/survey/SurveyShell";

export default function SurveyRoute() {
  const params = useParams();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (params?.token && typeof params.token === "string") {
      setToken(params.token);
    }
  }, [params]);

  if (!token) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#0B8F72] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return <SurveyShell token={token} />;
}

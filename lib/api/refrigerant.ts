export async function getRefrigerants() {
  const company =
    localStorage.getItem("impersonatedTenant") ||
    localStorage.getItem("companyId") ||
    localStorage.getItem("company") ||
    "default";

  const res = await fetch(
    `/api/ghg/refrigerants?company=${encodeURIComponent(company)}&financialYear=FY2026`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch refrigerants");
  }

  return res.json();
}

export async function createRefrigerant(data: any) {
  const company =
    localStorage.getItem("impersonatedTenant") ||
    localStorage.getItem("companyId") ||
    localStorage.getItem("company") ||
    "default";
  const financialYear = localStorage.getItem("reportingYear") || "FY2026";
  const res = await fetch(
    `/api/ghg/refrigerants?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to create refrigerant entry");
  }

  return res.json();
}

export async function updateRefrigerant(id: string, data: any) {
  const company =
    localStorage.getItem("impersonatedTenant") ||
    localStorage.getItem("companyId") ||
    localStorage.getItem("company") ||
    "default";
  const financialYear = localStorage.getItem("reportingYear") || "FY2026";

  const res = await fetch(
    `/api/ghg/refrigerants/${id}?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to update refrigerant entry");
  }

  return res.json();
}

export async function deleteRefrigerant(id: string) {
  const company =
    localStorage.getItem("impersonatedTenant") ||
    localStorage.getItem("companyId") ||
    localStorage.getItem("company") ||
    "default";
  const financialYear = localStorage.getItem("reportingYear") || "FY2026";

  const res = await fetch(
    `/api/ghg/refrigerants/${id}?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}`,
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    throw new Error("Failed to delete refrigerant entry");
  }

  return res.json();
}

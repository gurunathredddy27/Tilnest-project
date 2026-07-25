"use client";

import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";


type CompanyContextType = {
  company: string;
  setCompany: (company: string) => void;
  financialYear: string;
  setFinancialYear: (year: string) => void;
};

const CompanyContext = createContext<CompanyContextType | null>(null);

export function CompanyProvider({ children }: { children: ReactNode }) {
  
  const [company, setCompany] = useState("Demo Company");
    useEffect(() => {
      const impersonatedTenant =
        localStorage.getItem("impersonatedTenant");

      if (impersonatedTenant) {
        setCompany(impersonatedTenant);
      }
    }, []);

  const [financialYear, setFinancialYear] = useState("FY2026");

  useEffect(() => {
  const impersonatedTenant =
    localStorage.getItem("impersonatedTenant");

  console.log(
    "IMPERSONATED TENANT:",
    impersonatedTenant
  );

  if (impersonatedTenant) {
    setCompany(impersonatedTenant);
  }
}, []);

  return (
    <CompanyContext.Provider
      value={{
        company,
        setCompany,
        financialYear,
        setFinancialYear,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);

  if (!context) {
    throw new Error("useCompany must be used inside CompanyProvider");
  }

  return context;
}
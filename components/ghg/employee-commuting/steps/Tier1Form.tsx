"use client";

import EmployeeRow from "../EmployeeRow";
import type { CommuteMode, WFHHeatingSource } from "@/lib/ghg/employee-commuting";

type EmployeeData = {
  id: number;
  commutingDaysPerYear: number;
  transportMode: CommuteMode;
  oneWayDistanceKm: number;
  carpoolOccupants: number;
  wfhDaysPerYear: number;
  homePostcode: string;
  wfhHeatingSource: WFHHeatingSource;
};

type Props = {
  employees: EmployeeData[];
  isFullyRemote: boolean;
  totalCompanyHeadcount: number;
  onAddEmployee: () => void;
  onRemoveEmployee: (id: number) => void;
  onUpdateEmployee: (id: number, field: string, value: any) => void;
};

export default function Tier1Form({
  employees, isFullyRemote, totalCompanyHeadcount,
  onAddEmployee, onRemoveEmployee, onUpdateEmployee,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600">Employee Survey Responses ({employees.length})</span>
        {!isFullyRemote && (
          <button onClick={onAddEmployee} className="rounded-lg bg-[#007a5a] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#00694e]">
            + Add Employee
          </button>
        )}
      </div>

      {isFullyRemote && (
        <div className="rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Fully remote — a single representative entry is used to calculate WFH emissions for the whole workforce. Add employee(s) with their home postcodes and heating sources.</p>
          <button onClick={onAddEmployee} className="mt-3 rounded-lg bg-[#007a5a] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#00694e]">
            + Add Homeworker Entry
          </button>
        </div>
      )}

      {employees.length === 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <p className="text-sm text-yellow-700">No survey entries yet. Click "Add Employee" to begin adding responses. At least one employee entry is required. The extrapolation engine will scale results to the total headcount.</p>
        </div>
      )}

      {employees.map((emp) => (
        <EmployeeRow
          key={emp.id}
          employee={emp}
          isFullyRemote={isFullyRemote}
          onUpdate={onUpdateEmployee}
          onRemove={onRemoveEmployee}
        />
      ))}

      {employees.length > 0 && totalCompanyHeadcount > employees.length && !isFullyRemote && (
        <div className={`rounded-lg border p-3 ${employees.length / totalCompanyHeadcount < 0.15 ? "border-red-200 bg-red-50" : "border-blue-200 bg-blue-50"}`}>
          <p className="text-xs text-gray-700">
            Response rate: {((employees.length / totalCompanyHeadcount) * 100).toFixed(1)}% ({employees.length} of {totalCompanyHeadcount} employees).
          </p>
          {employees.length / totalCompanyHeadcount < 0.15 && (
            <p className="mt-1 text-xs font-medium text-red-700">
              Low sample size. Your response rate is below the 15% threshold. An auditor may require you to use Tier 2 Regional Averages instead.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

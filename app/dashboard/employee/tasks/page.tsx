"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCompany } from "@/context/CompanyContext";

type EmployeeTask = {
  _id: string;
  selectedName: string;
  selectedTasks: string[];
  role: string;
  status: string;
  deepLink: string;
};

export default function EmployeeTasksPage() {
  const { company, financialYear } = useCompany();

  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [employeeEmail, setEmployeeEmail] = useState("");

  useEffect(() => {
    const email = localStorage.getItem("userEmail") || "";
    setEmployeeEmail(email);
  }, []);

  useEffect(() => {
    if (!employeeEmail) return;

    const loadTasks = async () => {
      try {
        setLoading(true);

        const res = await fetch(
          `/api/employee-tasks?email=${employeeEmail}&company=${encodeURIComponent(
            company
          )}&fy=${financialYear}`
        );

        const data = await res.json();

        if (data.success) {
          setTasks(data.tasks);
        }
      } catch (error) {
        console.error("Failed to load employee tasks", error);
      } finally {
        setLoading(false);
      }
    };

    loadTasks();
  }, [company, financialYear, employeeEmail]);

  return (
    <main className="min-h-screen bg-white p-6">
      <h1 className="text-xl font-semibold text-[#0f2f4a]">
        My Assigned Tasks
      </h1>

      <p className="text-sm text-gray-500 mt-1">
        View assigned module tasks and open the exact form required.
      </p>

      {loading && (
        <p className="text-xs text-gray-400 mt-4">Loading tasks...</p>
      )}

      <div className="mt-5 space-y-3">
        {tasks.map((task) => (
          <div
            key={task._id}
            className="border border-[#007a5a] rounded-lg p-4 bg-white"
          >
            <div className="flex justify-between">
              <div>
                <h3 className="font-semibold text-[#0f2f4a]">
                  {task.selectedName}
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                  Role: {task.role} • Status: {task.status}
                </p>
              </div>

              <Link
                href={task.deepLink}
                className="bg-[#007a5a] text-white rounded-md px-3 py-2 text-xs h-fit"
              >
                Open Task
              </Link>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {task.selectedTasks?.map((item) => (
                <span
                  key={item}
                  className="bg-[#e9fff4] text-[#007a5a] text-xs px-2 py-1 rounded-full"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}

        {!loading && tasks.length === 0 && (
          <div className="border rounded-lg p-6 text-center text-sm text-gray-500">
            No tasks assigned yet.
          </div>
        )}
      </div>
    </main>
  );
}
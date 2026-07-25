"use client";

import { Bell, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { ConsultantTenant } from "./consultantTypes";

type Props = {
  tenants: ConsultantTenant[];
};

export default function ConsultantNotifications({ tenants }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const alerts = tenants.filter(
    (tenant) =>
      tenant.status === "REJECTED" ||
      tenant.status === "ACTIVE" ||
      tenant.status === "PENDING_APPROVAL"
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-full hover:bg-gray-100 transition"
      >
        <Bell className="w-6 h-6 text-[#0F2F4A]" />

        {alerts.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
            {alerts.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-[360px] bg-white rounded-xl shadow-2xl border border-gray-200 z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <h2 className="font-semibold text-[#0F2F4A]">
              Notifications
            </h2>

            <button onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="text-sm text-gray-500 p-4">
                No notifications
              </p>
            ) : (
              alerts.map((tenant) => (
                <div
                  key={tenant.id}
                  className="border-b last:border-none px-4 py-3 hover:bg-gray-50"
                >
                  {tenant.status === "REJECTED" && (
                    <>
                      <p className="font-medium text-red-600">
                        Request Rejected
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {tenant.organization}
                      </p>
                      <p className="text-xs text-gray-500">
                        {tenant.rejectionReason || "No reason provided"}
                      </p>
                    </>
                  )}

                  {tenant.status === "ACTIVE" && (
                    <>
                      <p className="font-medium text-green-600">
                        Tenant Approved
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {tenant.organization}
                      </p>
                    </>
                  )}

                  {tenant.status === "PENDING_APPROVAL" && (
                    <>
                      <p className="font-medium text-amber-600">
                        Pending Approval
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {tenant.organization}
                      </p>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
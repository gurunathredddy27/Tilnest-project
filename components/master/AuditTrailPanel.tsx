"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function AuditTrailPanel({ onClose }: { onClose: () => void }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLogs = async () => {
      const res = await fetch("/api/master/audit-logs");
      const data = await res.json();

      if (data.success) setLogs(data.logs);
      setLoading(false);
    };

    loadLogs();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="h-full w-[540px] bg-white border-l border-[#D9E5E1] shadow-xl overflow-y-auto"
      >
        <div className="flex items-center justify-between p-5 border-b border-[#D9E5E1]">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2F4A]">
              Audit Trail
            </h2>
            <p className="text-sm text-gray-500">
              Master Admin activity and security events.
            </p>
          </div>

          <button onClick={onClose} className="p-1 rounded hover:bg-[#F5FAF8] text-[#0F2F4A]">
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {loading ? (
            <p className="text-sm text-gray-500">Loading audit logs...</p>
          ) : logs.length === 0 ? (
            <p className="text-sm text-gray-500">No audit logs found.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div
                  key={log._id}
                  className="border border-[#D9E5E1] rounded-lg p-4 bg-white hover:bg-[#F8FCFA]"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2 py-1 rounded-full bg-[#F5FAF8] text-[#007A5A]">
                      {log.type}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-[#0F2F4A]">
                    {log.action}
                  </h3>

                  <p className="text-xs text-gray-500 mt-1">
                    Admin: {log.performedBy}
                  </p>

                  <p className="text-xs text-gray-500">
                    Target: {log.tenantName}
                  </p>

                  {log.tenantId && (
                    <p className="text-xs text-gray-400 mt-1">
                      Tenant ID: {log.tenantId}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
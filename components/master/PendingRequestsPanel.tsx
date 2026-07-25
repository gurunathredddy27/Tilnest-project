"use client";

import { useEffect, useState } from "react";

type TenantRequest = {
  _id: string;
  requestId: string;
  consultantName: string;
  organizationName: string;
  requestedLicenses: number;
  requestedFrameworks: string[];
  notes?: string;
  createdAt: string;
};

export default function PendingRequestsPanel() {
  const [requests, setRequests] = useState<TenantRequest[]>([]);
  const [rejectingRequest, setRejectingRequest] = useState<TenantRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  const rejectionReasons = [
    "Exceeds consultant tier license limit",
    "Incomplete billing details",
    "Duplicate tenant request",
    "Missing justification",
    "Other",
    ];

  const loadRequests = async () => {
    const res = await fetch("/api/master/pending-requests");
    const data = await res.json();

    if (data.success) {
      setRequests(data.requests);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  if (requests.length === 0) {
    return null;
  }
const approveRequest = async (requestId: string) => {
  const res = await fetch("/api/master/approve-request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ requestId }),
  });

  const data = await res.json();

  if (data.success) {
    loadRequests();
  }
};

// 
const rejectRequest = async (requestId: string, reason: string) => {
  const res = await fetch("/api/master/reject-request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requestId,
      rejectionReason: reason,
    }),
  });

  const data = await res.json();

  if (data.success) {
    setRejectingRequest(null);
    loadRequests();
  }
};

  return (
    <section id="pending-requests-panel" className="bg-white border border-[#007A5A] rounded-lg p-4 mb-6">
      <h2 className="text-[#0F2F4A] font-semibold mb-3">
        Pending Tenant Requests
      </h2>

      <div className="space-y-3">
        {requests.map((request) => (
          <div
            key={request._id}
            className="border rounded-lg p-3 flex items-center justify-between"
          >
            <div>
              <p className="font-semibold text-[#0F2F4A]">
                {request.organizationName}
              </p>
              <p className="text-xs text-gray-500">
                {request.requestId} · Requested by {request.consultantName}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Licenses: {request.requestedLicenses} · Frameworks:{" "}
                {request.requestedFrameworks.join(", ")}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => approveRequest(request.requestId)}
                className="bg-[#007A5A] text-white px-3 py-1 rounded text-xs"
                >
                Approve
                </button>
              

              <button
                onClick={() => {
                    setRejectingRequest(request);
                    setRejectionReason("");
                    setCustomReason("");
                }}
                className="border px-3 py-1 rounded text-xs text-red-600"
                >
                Reject
                </button>
            </div>
          </div>
        ))}
      </div>
      {rejectingRequest && (
  <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
    <div className="bg-white border border-[#007A5A] rounded-lg p-5 w-full max-w-md">
      <h2 className="text-lg font-bold text-[#0F2F4A]">
        Reject Tenant Request
      </h2>

      <p className="text-sm text-gray-600 mt-1">
        {rejectingRequest.organizationName}
      </p>

      <select
        value={rejectionReason}
        onChange={(e) => setRejectionReason(e.target.value)}
        className="w-full border border-[#007A5A] rounded-md px-3 py-2 mt-4 text-sm text-[#0F2F4A]"
      >
        <option value="">Select rejection reason</option>
        {rejectionReasons.map((reason) => (
          <option key={reason} value={reason}>
            {reason}
          </option>
        ))}
      </select>

      {rejectionReason === "Other" && (
        <textarea
          value={customReason}
          onChange={(e) => setCustomReason(e.target.value)}
          placeholder="Type custom reason"
          rows={3}
          className="w-full border border-[#007A5A] rounded-md px-3 py-2 mt-3 text-sm text-[#0F2F4A]"
        />
      )}

      <div className="flex gap-3 mt-5">
        <button
          onClick={() => {
            const finalReason =
              rejectionReason === "Other" ? customReason : rejectionReason;

            if (!finalReason) return;

            rejectRequest(rejectingRequest.requestId, finalReason);
          }}
          className="flex-1 bg-red-600 text-white py-2 rounded-md text-sm"
        >
          Confirm Reject
        </button>

        <button
          onClick={() => setRejectingRequest(null)}
          className="flex-1 border py-2 rounded-md text-sm text-[#0F2F4A]"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
)}
    </section>
  );
}
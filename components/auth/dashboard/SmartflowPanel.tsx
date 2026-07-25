"use client";

import { useEffect, useState } from "react";
import WidgetSkeleton from "@/components/client/WidgetSkeleton";
import { useCompany } from "@/context/CompanyContext";

type UploadItem = {
  _id: string;
  filename: string;
  fileType: string;
  status: string;
  uploadedAt: string;
};

export default function SmartflowPanel() {
  const { company, financialYear } = useCompany();
  const [files, setFiles] = useState<File[]>([]);
  const [autopilotEnabled, setAutopilotEnabled] = useState(true);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [selectedUploadId, setSelectedUploadId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUploads = async () => {
    const userEmail = localStorage.getItem("userEmail") || "";
    const activeCompany = company || localStorage.getItem("company") || "Acme Corporation";

    const res = await fetch(
      `/api/smartflow/uploads?userEmail=${encodeURIComponent(userEmail)}&company=${encodeURIComponent(activeCompany)}&fy=${financialYear}`,
      { headers: { "x-company": activeCompany, "x-fy": financialYear } }
    );

    const data = await res.json();

    if (data.success) {
      setUploads(data.uploads);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUploads();
  }, [company, financialYear]);

  if (loading) return <WidgetSkeleton />;

  const saveFiles = async (uploadedFiles: File[]) => {
    const userEmail = localStorage.getItem("userEmail") || "";
    const activeCompany = company || localStorage.getItem("company") || "Acme Corporation";

    setFiles(uploadedFiles);

    for (const file of uploadedFiles) {
      await fetch("/api/smartflow/uploads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userEmail,
          company: activeCompany,
          filename: file.name,
          fileType: file.type || "Uploaded file",
        }),
      });
    }

    loadUploads();
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      const droppedFiles = Array.from(e.dataTransfer.files);
      saveFiles(droppedFiles);
    };

    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
      };
// Delete upload function
  const deleteUpload = async (id: string) => {
    const confirmDelete = window.confirm("Remove this uploaded file?");

    if (!confirmDelete) return;

    await fetch(`/api/smartflow/uploads?id=${id}`, {
      method: "DELETE",
    });

    setSelectedUploadId(null);
    loadUploads();
    };

  return (
    <section className="bg-white border rounded-md p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-[14px] text-[#0f2f4a]">
          Smartflow Data Ingestion
        </h3>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-gray-400">
            Autopilot Mode {autopilotEnabled ? "(ON)" : "(OFF)"}
          </span>

          <div
            onClick={() => setAutopilotEnabled(!autopilotEnabled)}
            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors duration-300 ${
              autopilotEnabled ? "bg-[#00b36b]" : "bg-gray-300"
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all duration-300 ${
                autopilotEnabled ? "right-0.5" : "left-0.5"
              }`}
            />
          </div>
        </div>
      </div>

      <label
        className="border border-dashed border-gray-300 rounded-md h-[100px] flex flex-col items-center justify-center text-[12px] text-[#0f2f4a] cursor-pointer transition-all duration-200 hover:border-[#00b36b] hover:bg-[#f8fffb] hover:ring-1 hover:ring-[#00b36b]"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <input
          type="file"
          multiple
          accept=".pdf,.xlsx,.csv"
          className="hidden"
          onChange={(e) => {
            const selectedFiles = Array.from(e.target.files || []);
            saveFiles(selectedFiles);
          }}
        />

        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8 text-gray-400 mb-2"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0l-4 4m4-4l4 4"
          />
        </svg>
        <span>Drop files here or click to upload</span>
        <span className="text-[11px] text-gray-400 mt-1">
          Utility bills, spreadsheets, fuel receipts (PDF, XLSX, CSV)
        </span>

        {files.length > 0 && (
          <div className="mt-2 space-y-1">
            {files.map((file, index) => (
              <p key={index} className="text-[11px] text-[#0f2f4a]">
                {file.name}
              </p>
            ))}
          </div>
        )}
      </label>

      <p className="text-[12px] text-[#0f2f4a] font-bold mt-3 mb-2">
        Recent Smartflow Uploads
      </p>

      <div className="space-y-3">
        {uploads.length === 0 ? (
          <p className="text-[11px] text-gray-400">
            No Smartflow uploads yet.
          </p>
        ) : (
          uploads.map((item) => (
            <div
  key={item._id}
  onClick={() =>
    setSelectedUploadId(
      selectedUploadId === item._id ? null : item._id
    )
  }
  className="border border-gray-200 rounded-md p-1.5 cursor-pointer hover:border-[#00b36b] hover:bg-[#f8fffb]"
>
  <div className="flex justify-between items-center">
    <div>
      <h4 className="text-[12px] text-[#0f2f4a] font-medium">
        {item.filename}
      </h4>
      <p className="text-[11px] text-gray-400">
        {item.fileType || "Uploaded file"}
      </p>
    </div>

    <div className="flex items-center space-x-2">
      <span className="text-[10px] text-gray-400">
        {new Date(item.uploadedAt).toLocaleString()}
      </span>

      <span className="bg-[#fffbe9] text-[#d4a300] px-2 py-1 rounded text-[10px]">
        {item.status}
      </span>
    </div>
  </div>

  {selectedUploadId === item._id && (
    <div className="flex justify-end mt-2">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          deleteUpload(item._id);
        }}
        className="text-[10px] text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50"
      >
        Remove uploaded file
      </button>
       </div>
    )}
    </div>
           ))
          )}
      </div>
    </section>
  );
}
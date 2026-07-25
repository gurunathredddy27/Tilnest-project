"use client";

import { useRouter } from "next/navigation";

export default function RedirectButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push("/dashboard/consultant")}
      className="bg-[#00b36b] text-white px-4 py-2 rounded-md text-sm"
    >
      Go to Consultant Dashboard
    </button>
  );
}
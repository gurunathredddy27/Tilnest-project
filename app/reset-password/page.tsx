"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function ResetPasswordPage() {
  const params = useSearchParams();
  const token = params.get("token");

  const [password, setPassword] = useState("");

  const handleReset = async () => {
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        newPassword: password,
      }),
    });

    const data = await res.json();
    alert(data.message);
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <input
        type="password"
        placeholder="New password"
        className="border p-2"
        onChange={(e) => setPassword(e.target.value)}
      />

      <button
        onClick={handleReset}
        className="mt-4 bg-black text-white px-4 py-2"
      >
        Reset Password
      </button>
    </div>
  );
}
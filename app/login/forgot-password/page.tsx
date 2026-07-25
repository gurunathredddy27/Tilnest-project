"use client";

import { useState } from "react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");

  const handleSubmit = async () => {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    alert(data.message);
  };

  return (
    <div className="flex flex-col text-black items-center justify-center h-screen">
      <input
        type="email"
        placeholder="Enter email"
        className="border p-2"
        onChange={(e) => setEmail(e.target.value)}
      />

      <button
        onClick={handleSubmit}
        className="mt-4 bg-black text-white px-4 py-2"
      >
        Send Reset Link
      </button>
    </div>
  );
}
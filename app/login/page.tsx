"use client";

import LoginForm from "@/components/auth/LoginForm";
import MarketingPanel from "@/components/marketing/MarketingPanel";

export default function LoginPage() {
  return (
    <main className="w-full min-h-screen flex overflow-hidden">

      {/* LEFT */}
      <section className="w-1/2 flex items-center justify-center px-8 py-6 bg-white">
        <LoginForm />
      </section>

      {/* RIGHT */}
      <section
        className="w-1/2 flex items-center justify-center px-8 py-6"
        style={{
          background: "linear-gradient(180deg, #dce8d6, #bfd2b8)",
        }}
      >
        <MarketingPanel />
      </section>

    </main>
  );
}


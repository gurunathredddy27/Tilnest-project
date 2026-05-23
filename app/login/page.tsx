"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import MarketingPanel from "@/components/marketing/MarketingPanel";

export default function LoginPage() {
  
  return (
    <main className="w-full h-screen flex overflow-hidden">

      {/* LEFT SIDE */}
      <section className="w-1/2 h-screen bg-white flex items-center justify-center px-16">
        <LoginForm />
      </section>

      {/* RIGHT SIDE */}
      <section
        className="w-1/2 h-screen flex items-center justify-center"
        style={{
          background:
            "linear-gradient(180deg, #dce8d6, #bfd2b8)",
        }}
      >
        <MarketingPanel />
      </section>

    </main>
  );
}


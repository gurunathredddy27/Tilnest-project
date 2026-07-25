"use client";

import Link from "next/link";
import Image from "next/image";
import SSOButtons from "./SSOButtons";
import { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginForm() {

  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();

  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
  alert(data.message || "Login failed");
  return;
}
  const role = data.role;
  const onboardingCompleted = data.onboardingCompleted;
  const orgMappingCompleted = data.orgMappingCompleted;

  // Store only non-sensitive info in localStorage
  localStorage.setItem("userEmail", email);
  localStorage.setItem("userRole", role);

  // Cookies are now set server-side via httpOnly Set-Cookie headers
  // Store onboarding status in localStorage for client-side checks
  localStorage.setItem("onboardingCompleted", String(!!onboardingCompleted));
  localStorage.setItem("orgMappingCompleted", String(!!orgMappingCompleted));

  if (role === "MASTER") router.push("/dashboard/master");
  else if (role === "CONSULTANT") router.push("/dashboard/consultant");
  else if (role === "CLIENT") {
    if (onboardingCompleted && orgMappingCompleted) {
      router.push("/dashboard/client");
    } else if (onboardingCompleted) {
      router.push("/org-mapping");
    } else {
      router.push("/onboarding");
    }
  } else router.push("/dashboard/employee");
};
  return (
    <div className="w-full max-w-[320px]">

      {/* LOGO */}
      <div className="mb-2">
        <Image
          src="/logo.jpeg"
          alt="Tilnest Logo"
          width={70}
          height={70}
          className="rounded-md"
        />
      </div>

      {/* HEADING */}
      <div className="mb-2">
        <h2 className="text-[21px] font-semibold text-[#0f2f4a]">
          Welcome to Tilnest
        </h2>

        <p className="text-[12px] text-[#0f2f4a]/70 mt-3 leading-5">
          Sign in to access your compliance and scenario analysis platform
        </p>
      </div>

      <form className="space-y-1" onSubmit={handleLogin}>
        {/* EMAIL */}
        <div>
          <label className="block text-[13px] font-medium text-[#0f2f4a] mb-2">
            Email or Username
          </label>

          <div className="flex items-center border border-black rounded-sm px-3 py-1 focus-within:border-[#0f2f4a]">
            <Mail size={18} className="text-gray-400" />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full outline-none ml-3 text-[13px] text-[#0f2f4a] placeholder:text-[#0f2f4a]/40"
            />
          </div>
        </div>

        {/* PASSWORD */}
        <div>
          <label className="block text-[13px] font-medium text-[#0f2f4a] mb-2">
            Password
          </label>

          <div className="flex items-center border border-black rounded-sm px-3 py-1 focus-within:border-[#0f2f4a]">
            <Lock size={18} className="text-gray-400" />

            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full outline-none ml-3 text-[13px] text-[#0f2f4a] placeholder:text-[#0f2f4a]/40"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-500 hover:text-[#0f2f4a]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* FORGOT */}
        <div className="flex justify-end">
          <Link
            href="/login/forgot-password"
            className="text-xs leading-5 text-[#0f2f4a] hover:underline"
          >
            <span className="text-[#2563eb]">
              Forgot Password?
            </span>
          </Link>
        </div>

        {/* LOGIN */}
        <button
  type="submit"
  className="w-full bg-[#0f2f4a] hover:bg-[#123a5b] text-white py-1.5
  rounded-sm font-medium transition"
>
  LOG IN
</button>

      </form>


      {/* DIVIDER */}
      <div className="flex items-center my-3">
        <div className="flex-1 h-px bg-gray-300"></div>

        <span className="px-2 text-xs text-[#0f2f4a]/60">
          or continue with
        </span>

        <div className="flex-1 h-px bg-gray-300"></div>
      </div>

      <SSOButtons />
{/*support  */}
      <p className="text-[12px] text-[#0f2f4a]/60 text-center mt-2">
        Need help? contact{" "}
        <span className="text-blue-600">
          support@tilnest.com
        </span>
      </p>

    </div>

  );
}

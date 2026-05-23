import { signIn } from "next-auth/react";
import Image from "next/image";

export default function SSOButtons() {
  return (
    <div className="grid grid-cols-2 gap-4">

      {/* MICROSOFT */}
      <button
        className="border border-gray-300 rounded-lg py-3 flex items-center justify-center gap-3 text-[#2563eb] font-medium hover:bg-gray-50 transition"
        onClick={() => signIn("microsoft")}
      >

        <Image
          src="/microsoft_logo.png"
          alt="Microsoft"
          width={20}
          height={20}
        />

        Microsoft
      </button>

      {/* GOOGLE */}
      <button
  onClick={() => signIn("google")}
  className="border border-gray-300 rounded-lg py-3 flex items-center justify-center gap-3 text-[#2563eb] font-medium hover:bg-gray-50 transition"
>
  <Image
    src="/Google_logo.png"
    alt="Google"
    width={20}
    height={20}
  />

  Google
</button>

    </div>
  );
}
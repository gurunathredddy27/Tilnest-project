import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// Validate env vars at module init so failures are loud, not silent
const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
if (!googleClientId || !googleClientSecret) {
  console.error(
    "[next-auth] Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET. " +
    "Google SSO will not work, but session and other endpoints will return valid JSON."
  );
}

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async signIn({ user }) {
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.role = "CLIENT";
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
      }
      return session;
    },
  },

  pages: {
    error: "/login",
  },
});

// Wrapped handlers ensure ALL responses are JSON, never HTML.
// Without this wrapper, any unhandled exception inside NextAuth's internal
// AuthHandler (e.g. during cookies()/headers() calls in Next.js v16) would
// propagate to Next.js's error boundary, which returns an HTML error page.
// The client-side SessionProvider expects JSON, so it crashes with
// "Unexpected token '<' ... is not valid JSON".
export async function GET(request: Request, context: any) {
  try {
    return await handler(request, context);
  } catch (error) {
    return Response.json(
      { success: false, error: "Authentication service unavailable" },
      { status: 500 }
    );
  }
}

export const POST = GET;

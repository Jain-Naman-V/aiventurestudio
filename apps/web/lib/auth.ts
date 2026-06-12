import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function apiLogin(email: string, name?: string | null) {
  const response = await fetch(`${apiUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name })
  });

  if (!response.ok) throw new Error("Unable to authenticate with API");
  return response.json() as Promise<{ accessToken: string; user: { id: string; email: string; name: string } }>;
}

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      name: { label: "Name", type: "text" }
    },
    async authorize(credentials) {
      if (!credentials?.email) return null;
      const result = await apiLogin(credentials.email, credentials.name);
      return {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        accessToken: result.accessToken
      };
    }
  })
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    })
  );
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers,
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile?.email) {
        const result = await apiLogin(profile.email, profile.name);
        token.accessToken = result.accessToken;
        token.id = result.user.id;
      }

      if (user) {
        token.accessToken = (user as { accessToken?: string }).accessToken;
        token.id = user.id;
      }

      return token;
    },
    session({ session, token }) {
      session.accessToken = token.accessToken as string;
      if (session.user) session.user.id = token.id as string;
      return session;
    }
  },
  pages: {
    signIn: "/login"
  }
};

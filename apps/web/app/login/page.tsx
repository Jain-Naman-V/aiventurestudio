"use client";

import { signIn } from "next-auth/react";
import { Rocket, Mail } from "lucide-react";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const googleLoginEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED === "true";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginShell() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-green-100 text-primary">
            <Rocket size={22} />
          </div>
          <h1 className="text-2xl font-semibold">AI Venture Studio</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to build and track startup opportunities.</p>
        </CardHeader>
      </Card>
    </main>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(params.get("error") ? "Sign in failed. Check that the API and database are reachable." : "");

  async function handleEmailLogin() {
    setError("");
    const result = await signIn("credentials", {
      email,
      name,
      redirect: false
    });

    if (result?.error) {
      setError("Sign in failed. The backend or database is not reachable.");
      return;
    }

    router.push("/onboarding");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-green-100 text-primary">
            <Rocket size={22} />
          </div>
          <h1 className="text-2xl font-semibold">AI Venture Studio</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to build and track startup opportunities.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
          <Input placeholder="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          {error && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button
            className="w-full"
            onClick={handleEmailLogin}
            disabled={!email}
          >
            <Mail size={16} />
            Continue with email
          </Button>
          {googleLoginEnabled ? (
            <Button className="w-full" variant="secondary" onClick={() => signIn("google", { callbackUrl: "/onboarding" })}>
              Continue with Google
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}

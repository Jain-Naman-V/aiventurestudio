"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { LogOut, Rocket } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: ReactNode }) {
  const { data: session } = useSession();

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link href="/dashboard" className="flex items-center gap-3 font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-green-100 text-primary">
              <Rocket size={18} />
            </span>
            AI Venture Studio
          </Link>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="hidden sm:inline">{session?.user?.email}</span>
            <Button variant="ghost" onClick={() => signOut({ callbackUrl: "/login" })} aria-label="Sign out">
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6">{children}</div>
    </main>
  );
}

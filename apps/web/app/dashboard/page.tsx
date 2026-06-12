"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { BarChart3, BrainCircuit, Plus, UserRound } from "lucide-react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/services/api";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();

  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => api.profile(token),
    enabled: Boolean(token)
  });

  const opportunities = useQuery({
    queryKey: ["opportunities"],
    queryFn: () => api.opportunities(token),
    enabled: Boolean(token)
  });

  const generate = useMutation({
    mutationFn: () => api.generateOpportunities(token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["opportunities"] })
  });
  const savedReports = opportunities.data?.flatMap((opportunity) =>
    opportunity.reports?.map((report) => ({ ...report, opportunity })) ?? []
  ) ?? [];

  if (status === "unauthenticated") {
    return (
      <main className="grid min-h-screen place-items-center">
        <Link href="/login" className="text-primary underline">Sign in</Link>
      </main>
    );
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold">Founder Dashboard</h1>
          <p className="mt-2 text-slate-600">Generate opportunities, compare scores, and turn the strongest ideas into reports.</p>
        </div>
        <Button onClick={() => generate.mutate()} disabled={generate.isPending || !token}>
          <Plus size={16} />
          {generate.isPending ? "Generating..." : "Generate Top 5"}
        </Button>
      </div>

      {generate.error instanceof Error && (
        <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {generate.error.message}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <UserRound size={18} />
            <h2 className="font-semibold">User Profile</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="font-medium">Name:</span> {profile.data?.name ?? "Not set"}</p>
            <p><span className="font-medium">Email:</span> {profile.data?.email ?? session?.user?.email}</p>
            <p><span className="font-medium">Skills:</span> {profile.data?.skills?.join(", ") || "Not set"}</p>
            <p><span className="font-medium">Budget:</span> {profile.data?.budget !== undefined ? `₹${profile.data.budget}` : "Not set"}</p>
            <p><span className="font-medium">Time:</span> {profile.data?.availableTime ?? "Not set"}</p>
            <p><span className="font-medium">Goal:</span> {profile.data?.goal ?? "Not set"}</p>
            <Button variant="secondary" className="mt-2 w-full" onClick={() => location.assign("/onboarding")}>
              Edit profile
            </Button>
          </CardContent>
        </Card>

        <section className="grid gap-4">
          {opportunities.data?.length ? (
            opportunities.data.map((opportunity) => (
              <Card key={opportunity.id}>
                <CardContent className="grid gap-4 md:grid-cols-[1fr_160px] md:items-center">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-sm text-accent">
                      <BrainCircuit size={16} />
                      Opportunity Radar
                    </div>
                    <h2 className="text-xl font-semibold">{opportunity.idea}</h2>
                    <p className="mt-2 text-sm text-slate-600">{opportunity.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded bg-slate-100 px-2 py-1">Demand {opportunity.demandScore}</span>
                      <span className="rounded bg-slate-100 px-2 py-1">Competition {opportunity.competitionScore}</span>
                      <span className="rounded bg-slate-100 px-2 py-1">Revenue {opportunity.revenueScore}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 md:items-end">
                    <div className="flex items-center gap-2 text-2xl font-semibold">
                      <BarChart3 size={22} className="text-primary" />
                      {opportunity.score}/100
                    </div>
                    <Link href={`/opportunities/${opportunity.id}`} className="w-full md:w-auto">
                      <Button className="w-full">Open details</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <h2 className="text-xl font-semibold">No opportunities yet</h2>
                <p className="mt-2 text-sm text-slate-600">Complete onboarding, then generate your first set of startup ideas.</p>
              </CardContent>
            </Card>
          )}

          {savedReports.length > 0 && (
            <Card>
              <CardHeader>
                <h2 className="font-semibold">Saved Opportunities</h2>
              </CardHeader>
              <CardContent className="grid gap-3">
                {savedReports.map((report) => (
                  <Link
                    key={report.id}
                    href={`/reports/${report.id}`}
                    className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    <span>{report.opportunity.idea}</span>
                    <span className="text-slate-500">{new Date(report.createdAt).toLocaleDateString()}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </AppShell>
  );
}

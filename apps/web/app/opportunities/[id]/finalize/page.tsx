"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApprovalSection, BlueprintSummary } from "@aivs/shared";
import { ArrowLeft, CheckCircle2, Hammer, Lock, Save } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";

const approvalLabels: Record<ApprovalSection, string> = {
  problem: "Problem Statement",
  targetAudience: "Target Audience",
  valueProposition: "Value Proposition",
  revenueModel: "Revenue Model",
  pricingStrategy: "Pricing Strategy",
  mvpScope: "MVP Scope",
  launchGoal: "Launch Goal"
};

const fields: Array<{ key: keyof BlueprintSummary; label: string; multiline?: boolean }> = [
  { key: "startupName", label: "Startup Name" },
  { key: "oneLinePitch", label: "One Line Pitch", multiline: true },
  { key: "problem", label: "Problem", multiline: true },
  { key: "targetAudience", label: "Target Audience" },
  { key: "valueProposition", label: "Value Proposition", multiline: true },
  { key: "revenueModel", label: "Revenue Model" },
  { key: "pricingModel", label: "Pricing Model" },
  { key: "businessType", label: "Business Type" },
  { key: "marketPositioning", label: "Market Positioning", multiline: true },
  { key: "uniqueAdvantage", label: "Unique Advantage", multiline: true },
  { key: "mvpGoal", label: "MVP Goal", multiline: true },
  { key: "launchGoal", label: "Launch Goal", multiline: true }
];

export default function FinalizeStartupPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();
  const [summary, setSummary] = useState<BlueprintSummary | null>(null);
  const [competitors, setCompetitors] = useState("");

  const workspace = useQuery({
    queryKey: ["blueprint", params.id],
    queryFn: () => api.finalizeBlueprint(token, params.id),
    enabled: Boolean(token && params.id)
  });

  useEffect(() => {
    if (!workspace.data?.blueprint.summaryJson) return;
    setSummary(workspace.data.blueprint.summaryJson);
    setCompetitors(workspace.data.blueprint.summaryJson.competitors.join(", "));
  }, [workspace.data?.blueprint.summaryJson]);

  const save = useMutation({
    mutationFn: () => {
      if (!summary) throw new Error("Blueprint summary is not ready.");
      return api.updateBlueprint(token, params.id, {
        ...summary,
        competitors: competitors.split(",").map((item) => item.trim()).filter(Boolean)
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["blueprint", params.id] })
  });

  const approve = useMutation({
    mutationFn: ({ section, approved }: { section: ApprovalSection; approved: boolean }) =>
      api.approveBlueprintSection(token, params.id, section, approved),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["blueprint", params.id] })
  });

  const locked = workspace.data?.blueprint.locked;
  const approvals = workspace.data?.approvals ?? [];
  const approvedCount = approvals.filter((item) => item.approved).length;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <Link href={`/opportunities/${params.id}`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
            <ArrowLeft size={16} />
            Opportunity
          </Link>
          <h1 className="text-3xl font-semibold">Finalize Startup</h1>
          <p className="mt-2 max-w-3xl text-slate-600">Lock the founder-approved startup direction before PRD, stories, screens, architecture, and sprint planning.</p>
        </div>
        {locked ? (
          <div className="flex flex-wrap gap-2">
            <Link href={`/blueprint/${params.id}/prd`}>
              <Button variant="secondary">
                <Lock size={16} />
                Blueprint Workspace
              </Button>
            </Link>
            <Link href={`/build/${params.id}/overview`}>
              <Button>
                <Hammer size={16} />
                Build Workspace
              </Button>
            </Link>
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Startup Blueprint Summary</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {!summary ? <p className="text-sm text-slate-600">Generating startup blueprint...</p> : null}
            {summary ? (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {fields.map((field) => (
                    <label key={field.key} className={field.multiline ? "md:col-span-2" : ""}>
                      <span className="mb-1 block text-sm font-medium">{field.label}</span>
                      {field.multiline ? (
                        <Textarea
                          value={String(summary[field.key])}
                          disabled={locked}
                          onChange={(event) => setSummary({ ...summary, [field.key]: event.target.value })}
                        />
                      ) : (
                        <Input
                          value={String(summary[field.key])}
                          disabled={locked}
                          onChange={(event) => setSummary({ ...summary, [field.key]: event.target.value })}
                        />
                      )}
                    </label>
                  ))}
                </div>
                <label>
                  <span className="mb-1 block text-sm font-medium">Competitors</span>
                  <Input value={competitors} disabled={locked} onChange={(event) => setCompetitors(event.target.value)} />
                </label>
                <Button onClick={() => save.mutate()} disabled={Boolean(locked || save.isPending)}>
                  <Save size={16} />
                  {save.isPending ? "Saving..." : "Save Edits"}
                </Button>
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold">Founder Approval</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md bg-slate-50 p-3 text-sm">
              <p className="font-medium">{approvedCount}/7 approved</p>
              <p className="mt-1 text-slate-600">{locked ? "Blueprint locked. Future generation uses this approved snapshot." : "Approve every section to unlock blueprint generation."}</p>
            </div>
            {approvals.map((item) => (
              <div key={item.section} className="flex items-center justify-between gap-3 rounded-md border border-line p-3">
                <div>
                  <p className="font-medium">{approvalLabels[item.section]}</p>
                  <p className="text-xs text-slate-500">{item.approved ? "Approved" : "Needs approval"}</p>
                </div>
                <Button
                  variant={item.approved ? "primary" : "secondary"}
                  onClick={() => approve.mutate({ section: item.section, approved: !item.approved })}
                  disabled={approve.isPending}
                >
                  <CheckCircle2 size={16} />
                  {item.approved ? "Approved" : "Approve"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

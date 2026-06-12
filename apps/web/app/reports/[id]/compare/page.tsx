"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/services/api";

type Comparison = {
  score?: { before?: unknown; after?: unknown };
  competitors?: { before?: unknown; after?: unknown };
  roadmap?: { before?: unknown; after?: unknown };
  market?: { before?: unknown; after?: unknown };
  founderFit?: { before?: unknown; after?: unknown };
  affectedSections?: unknown[];
};

export default function ReportComparePage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  const report = useQuery({
    queryKey: ["report", params.id],
    queryFn: () => api.report(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const opportunityId = report.data?.opportunityId ?? report.data?.opportunity?.id ?? "";
  const compare = useQuery({
    queryKey: ["compare", opportunityId, a, b],
    queryFn: () => api.compareVersions(token, opportunityId, a || undefined, b || undefined),
    enabled: Boolean(token && opportunityId)
  });

  const comparison = compare.data?.comparison as Comparison | null | undefined;
  const versions = compare.data?.versions ?? [];

  const versionOptions = useMemo(
    () => versions.map((version) => ({ id: version.id, label: `Version ${version.versionNumber}` })),
    [versions]
  );

  return (
    <AppShell>
      <div className="mb-6">
        <Link href={`/reports/${params.id}`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
          <ArrowLeft size={16} />
          Report
        </Link>
        <h1 className="text-3xl font-semibold">Version Comparison</h1>
        <p className="mt-2 text-slate-600">Compare applied changes across report versions.</p>
      </div>

      <Card className="mb-5">
        <CardContent className="grid gap-4 md:grid-cols-2">
          <select className="h-10 rounded-md border border-line bg-white px-3 text-sm" value={a} onChange={(event) => setA(event.target.value)}>
            <option value="">Previous version</option>
            {versionOptions.map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}
          </select>
          <select className="h-10 rounded-md border border-line bg-white px-3 text-sm" value={b} onChange={(event) => setB(event.target.value)}>
            <option value="">Latest version</option>
            {versionOptions.map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}
          </select>
        </CardContent>
      </Card>

      {versions.length < 2 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold">No comparison yet</h2>
            <p className="mt-2 text-sm text-slate-600">Apply at least two suggested changes from the Founder Copilot to compare versions.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5">
          <DiffCard title="Score Changes" before={comparison?.score?.before} after={comparison?.score?.after} />
          <DiffCard title="Competitor Changes" before={comparison?.competitors?.before} after={comparison?.competitors?.after} />
          <DiffCard title="Roadmap Changes" before={comparison?.roadmap?.before} after={comparison?.roadmap?.after} />
          <DiffCard title="Market Changes" before={comparison?.market?.before} after={comparison?.market?.after} />
          <DiffCard title="Founder Fit Changes" before={comparison?.founderFit?.before} after={comparison?.founderFit?.after} />
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Affected Sections</h2>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {comparison?.affectedSections?.map((section) => (
                <span key={String(section)} className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-primary">{String(section)}</span>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function DiffCard({ title, before, after }: { title: string; before: unknown; after: unknown }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <pre className="max-h-72 overflow-auto rounded-md bg-slate-100 p-3 text-xs">{format(before)}</pre>
        <pre className="max-h-72 overflow-auto rounded-md bg-green-50 p-3 text-xs">{format(after)}</pre>
      </CardContent>
    </Card>
  );
}

function format(value: unknown) {
  if (value === undefined || value === null) return "No data";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return JSON.stringify(value, null, 2);
}


"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/services/api";

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";

  const report = useQuery({
    queryKey: ["report", params.id],
    queryFn: () => api.report(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const data = report.data;

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-sm font-medium text-accent">Startup Report</p>
        <h1 className="mt-2 text-3xl font-semibold">{data?.opportunity?.idea ?? "Loading report..."}</h1>
        <p className="mt-2 text-slate-600">Opportunity score: {data?.opportunity?.score ?? "--"}/100</p>
        <Link href={`/reports/${params.id}/compare`} className="mt-3 inline-flex text-sm text-primary underline">
          Compare report versions
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <AnalysisCard title="CEO Analysis" lines={[data?.ceoReport.marketPotential, data?.ceoReport.recommendation]} />
        <AnalysisCard title="CTO Analysis" lines={[data?.ctoReport.complexity, data?.ctoReport.timeline, data?.ctoReport.stack?.join(", ")]} />
        <AnalysisCard title="Marketing Analysis" lines={[data?.marketingReport.channels?.join(", "), data?.marketingReport.strategy]} />
        <AnalysisCard title="Finance Analysis" lines={[data?.financeReport.revenueModel, data?.financeReport.pricing, data?.financeReport.startupCost]} />
      </div>

      <section className="mt-6 grid gap-5 lg:grid-cols-2">
        <AnalysisCard
          title="Market Research"
          lines={[
            data?.opportunity?.research?.marketSummary,
            data?.opportunity?.research?.painPoints?.join(" | "),
            data?.opportunity?.research?.trends?.join(" | ")
          ]}
        />
        <AnalysisCard
          title="Market Validation"
          lines={[
            data?.opportunity?.validation
              ? `Market ${data.opportunity.validation.marketScore}/100, Growth ${data.opportunity.validation.growthScore}/100, Competition ${data.opportunity.validation.competitionScore}/100`
              : undefined,
            data?.opportunity?.validation?.validationSummary,
            data?.opportunity?.validation?.evidence?.join(" | ")
          ]}
        />
        <AnalysisCard
          title="Founder Fit"
          lines={[
            data?.opportunity?.founderFit ? `Fit score ${data.opportunity.founderFit.fitScore}/100` : undefined,
            data?.opportunity?.founderFit?.strengths?.join(" | "),
            data?.opportunity?.founderFit?.risks?.join(" | "),
            data?.opportunity?.founderFit?.recommendation
          ]}
        />
        <AnalysisCard
          title="Market Gaps"
          lines={data?.opportunity?.gaps?.map((gap) => `${gap.title} (${gap.opportunityLevel}): ${gap.description}`) ?? []}
        />
      </section>

      {data?.opportunity?.competitors?.length ? (
        <section className="mt-6">
          <h2 className="mb-4 text-xl font-semibold">Competitors</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {data.opportunity.competitors.map((competitor) => (
              <Card key={competitor.name}>
                <CardContent className="space-y-2 text-sm">
                  <a className="font-semibold text-primary hover:underline" href={competitor.website} target="_blank">{competitor.name}</a>
                  <p className="text-slate-600">{competitor.description}</p>
                  <p><span className="font-medium">Pricing:</span> {competitor.pricingModel}</p>
                  <p><span className="font-medium">Audience:</span> {competitor.targetAudience}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="mb-4 text-xl font-semibold">Four Week Roadmap</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {data?.roadmap.weeks.map((week) => (
            <Card key={week.week}>
              <CardHeader>
                <h3 className="font-semibold">Week {week.week}</h3>
                <p className="text-sm text-slate-600">{week.estimatedTime}</p>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-medium">Tasks</p>
                  <ul className="list-disc space-y-1 pl-5 text-slate-600">
                    {week.tasks.map((task) => <li key={task}>{task}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="mb-2 font-medium">Deliverables</p>
                  <ul className="list-disc space-y-1 pl-5 text-slate-600">
                    {week.deliverables.map((deliverable) => <li key={deliverable}>{deliverable}</li>)}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function AnalysisCard({ title, lines }: { title: string; lines: Array<string | undefined> }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-600">
        {lines.filter(Boolean).map((line) => <p key={line}>{line}</p>)}
      </CardContent>
    </Card>
  );
}

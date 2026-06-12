"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Code2, Eye, GitMerge, MessageSquare, PackageOpen, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api, GeneratedModuleRecord } from "@/services/api";

export default function ProductBuilderPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [selectedGeneratedId, setSelectedGeneratedId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState("");

  const dashboard = useQuery({
    queryKey: ["product-builder", params.id],
    queryFn: () => api.productBuilder(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const selectedModule = dashboard.data?.modules.find((module) => module.id === (selectedModuleId || dashboard.data?.modules[0]?.id));
  const selectedGenerated = selectedGeneratedId
    ? dashboard.data?.generatedModules.find((module) => module.id === selectedGeneratedId)
    : selectedModule?.generatedModules[0] ?? dashboard.data?.generatedModules[0];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["product-builder", params.id] });

  const generate = useMutation({
    mutationFn: (moduleId: string) => api.generateProductModule(token, params.id, moduleId),
    onSuccess: (response) => {
      setSelectedGeneratedId(response.generatedModule.id);
      setNotice("Module package generated with QA and preview metadata.");
      refresh();
    }
  });

  const qa = useMutation({
    mutationFn: (generatedId: string) => api.runProductQa(token, params.id, generatedId),
    onSuccess: () => {
      setNotice("QA report created.");
      refresh();
    }
  });

  const preview = useMutation({
    mutationFn: (generatedId: string) => api.createProductPreview(token, params.id, generatedId),
    onSuccess: () => {
      setNotice("Preview package refreshed.");
      refresh();
    }
  });

  const sendFeedback = useMutation({
    mutationFn: ({ generatedId, message }: { generatedId: string; message: string }) => api.submitProductFeedback(token, params.id, generatedId, message),
    onSuccess: () => {
      setFeedback("");
      setNotice("Feedback analyzed. Only affected components will be regenerated.");
      refresh();
    }
  });

  const regenerate = useMutation({
    mutationFn: (feedbackId: string) => api.regenerateProductComponent(token, params.id, feedbackId),
    onSuccess: () => {
      setNotice("Affected component regenerated. Other modules were untouched.");
      refresh();
    }
  });

  const uiReview = useMutation({
    mutationFn: (generatedId: string) => api.productUiReview(token, params.id, generatedId),
    onSuccess: () => setNotice("AI UI review completed. See response in network logs for full details.")
  });

  const approve = useMutation({
    mutationFn: (generatedId: string) => api.approveProductModule(token, params.id, generatedId),
    onSuccess: () => {
      setNotice("Module approved. Merge is now allowed.");
      refresh();
    }
  });

  const merge = useMutation({
    mutationFn: (generatedId: string) => api.mergeProductModule(token, params.id, generatedId),
    onSuccess: () => {
      setNotice("Module merged into repository state.");
      refresh();
    }
  });

  const error = [generate.error, qa.error, preview.error, sendFeedback.error, regenerate.error, approve.error, merge.error].find(Boolean);

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <Link href={`/build/${params.id}/overview`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
            <ArrowLeft size={16} />
            Build Workspace
          </Link>
          <h1 className="text-3xl font-semibold">AI Product Builder</h1>
          <p className="mt-2 max-w-3xl text-slate-600">Generate working software one approved module at a time. Each module moves through package, QA, preview, feedback, regeneration, approval, and merge.</p>
        </div>
        <Button variant="secondary" onClick={() => refresh()}>
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      {notice ? <div className="mb-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</div> : null}
      {error instanceof Error ? <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</div> : null}

      <div className="mb-5 grid gap-4 md:grid-cols-5">
        {Object.entries(dashboard.data?.progress ?? { modulesTotal: 0, generated: 0, previewReady: 0, approved: 0, merged: 0, overallCompletion: 0 }).map(([key, value]) => (
          <Card key={key}>
            <CardContent>
              <p className="text-sm capitalize text-slate-600">{key.replace(/([A-Z])/g, " $1")}</p>
              <p className="mt-2 text-2xl font-semibold">{String(value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Modules</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.isLoading ? <p className="text-sm text-slate-600">Loading modules...</p> : null}
            {dashboard.data?.modules.length === 0 ? (
              <p className="text-sm text-slate-600">Generate Phase 5 modules first.</p>
            ) : null}
            {dashboard.data?.modules.map((module) => {
              const generated = module.generatedModules[0];
              const active = module.id === selectedModule?.id;
              return (
                <button
                  key={module.id}
                  onClick={() => {
                    setSelectedModuleId(module.id);
                    setSelectedGeneratedId(generated?.id ?? "");
                  }}
                  className={`w-full rounded-md border p-3 text-left text-sm ${active ? "border-primary bg-green-50" : "border-line bg-white hover:bg-slate-50"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{module.name}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs">{module.moduleState?.status ?? generated?.status ?? "not_started"}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{module.moduleState?.progressJson?.note ?? "Ready for one-module generation."}</p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <h2 className="font-semibold">{selectedModule?.name ?? "Select a module"}</h2>
                  <p className="mt-1 text-sm text-slate-600">Only this module will be generated or changed.</p>
                </div>
                <Button onClick={() => selectedModule && generate.mutate(selectedModule.id)} disabled={!selectedModule || generate.isPending}>
                  <PackageOpen size={16} />
                  {generate.isPending ? "Generating..." : "Generate Module"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <pre className="max-h-72 overflow-auto rounded-md bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                {JSON.stringify(selectedModule?.contentJson ?? { status: "No module selected" }, null, 2)}
              </pre>
            </CardContent>
          </Card>

          {selectedGenerated ? (
            <GeneratedModulePanel
              generated={selectedGenerated}
              feedback={feedback}
              setFeedback={setFeedback}
              actions={{
                qa: () => qa.mutate(selectedGenerated.id),
                preview: () => preview.mutate(selectedGenerated.id),
                feedback: () => sendFeedback.mutate({ generatedId: selectedGenerated.id, message: feedback }),
                regenerate: (feedbackId: string) => regenerate.mutate(feedbackId),
                uiReview: () => uiReview.mutate(selectedGenerated.id),
                approve: () => approve.mutate(selectedGenerated.id),
                merge: () => merge.mutate(selectedGenerated.id)
              }}
            />
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

function GeneratedModulePanel({
  generated,
  feedback,
  setFeedback,
  actions
}: {
  generated: GeneratedModuleRecord;
  feedback: string;
  setFeedback: (value: string) => void;
  actions: {
    qa: () => void;
    preview: () => void;
    feedback: () => void;
    regenerate: (feedbackId: string) => void;
    uiReview: () => void;
    approve: () => void;
    merge: () => void;
  };
}) {
  const latestQa = generated.qaReports?.[0]?.contentJson;
  const latestPreview = generated.previews?.[0];

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="font-semibold">Generated Package</h2>
              <p className="mt-1 text-sm text-slate-600">Status: {generated.status}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={actions.qa}><ShieldCheck size={16} />QA</Button>
              <Button variant="secondary" onClick={actions.preview}><Eye size={16} />Preview</Button>
              <Button variant="secondary" onClick={actions.uiReview}><Sparkles size={16} />UI Review</Button>
              <Button variant="secondary" onClick={actions.approve}><CheckCircle2 size={16} />Approve</Button>
              <Button onClick={actions.merge}><GitMerge size={16} />Merge</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Metric label="Frontend files" value={generated.packageJson.frontendCode.length} />
          <Metric label="Backend files" value={generated.packageJson.backendCode.length} />
          <Metric label="Tests" value={generated.packageJson.tests.length} />
          <div className="md:col-span-3">
            <p className="mb-2 text-sm font-medium">Preview</p>
            <div className="rounded-md bg-slate-50 p-3 text-sm">
              {latestPreview ? `${latestPreview.previewUrl} (${latestPreview.buildStatus})` : "No preview yet"}
            </div>
          </div>
          <div className="md:col-span-3">
            <p className="mb-2 text-sm font-medium">Latest QA</p>
            <pre className="max-h-52 overflow-auto rounded-md bg-slate-950 p-4 text-xs leading-6 text-slate-100">
              {JSON.stringify(latestQa ?? { status: "No QA report yet" }, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Founder Feedback</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea placeholder="Example: Move analytics card above activity list and make the CTA stronger." value={feedback} onChange={(event) => setFeedback(event.target.value)} />
          <Button onClick={actions.feedback} disabled={!feedback.trim()}>
            <MessageSquare size={16} />
            Analyze Feedback
          </Button>
          <div className="space-y-3">
            {generated.feedback?.map((item) => (
              <div key={item.id} className="rounded-md border border-line p-3">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                  <div>
                    <p className="font-medium">{item.message}</p>
                    <p className="mt-1 text-sm text-slate-600">Affected components: {item.impactJson.affectedComponents.join(", ") || "None"}</p>
                  </div>
                  <Button variant="secondary" onClick={() => actions.regenerate(item.id)}>
                    <Code2 size={16} />
                    Regenerate Component
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

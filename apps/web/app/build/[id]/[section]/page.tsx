"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BuildArtifactType } from "@aivs/shared";
import { ArrowLeft, Boxes, Braces, CheckCircle2, Database, FileCode2, GitBranch, Hammer, LayoutDashboard, ListChecks, Network, PackageOpen, RefreshCw, Sparkles } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/services/api";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, type: "progress" },
  { id: "frontend", label: "Frontend", icon: LayoutDashboard, type: "frontend" },
  { id: "backend", label: "Backend", icon: Braces, type: "backend" },
  { id: "database", label: "Database", icon: Database, type: "databaseMigration" },
  { id: "devops", label: "DevOps", icon: Network, type: "dependencyGraph" },
  { id: "modules", label: "Modules", icon: Boxes, type: "modules" },
  { id: "progress", label: "Progress", icon: ListChecks, type: "progress" },
  { id: "prompts", label: "Prompts", icon: Sparkles, type: "prompts" },
  { id: "repository", label: "Repository", icon: GitBranch, type: "repository" }
] as const;

const artifactKey: Record<string, string> = {
  overview: "progress",
  frontend: "frontend",
  backend: "backend",
  database: "databaseMigration",
  devops: "dependencyGraph",
  modules: "modules",
  progress: "progress",
  prompts: "prompts",
  repository: "repository"
};

export default function BuildWorkspacePage() {
  const params = useParams<{ id: string; section: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();
  const current = sections.find((item) => item.id === params.section) ?? sections[0];

  const workspace = useQuery({
    queryKey: ["build-workspace", params.id],
    queryFn: () => api.buildWorkspace(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const generate = useMutation({
    mutationFn: (type: BuildArtifactType) => api.generateBuildArtifact(token, params.id, type),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["build-workspace", params.id] })
  });

  const generateAll = useMutation({
    mutationFn: () => api.generateAllBuildArtifacts(token, params.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["build-workspace", params.id] })
  });

  if (!sections.some((item) => item.id === params.section)) {
    router.replace(`/build/${params.id}/overview`);
  }

  const artifact = useMemo(() => {
    const artifacts = workspace.data?.artifacts as Record<string, unknown> | undefined;
    return artifacts?.[artifactKey[current.id]];
  }, [current.id, workspace.data?.artifacts]);

  const display = current.id === "overview"
    ? {
        readiness: workspace.data?.readiness,
        progress: workspace.data?.artifacts.progress?.contentJson,
        knowledgeBase: workspace.data?.workspace.knowledgeBase
      }
    : artifact;

  const notReady = workspace.data?.readiness && !workspace.data.readiness.ready;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <Link href={`/opportunities/${params.id}/finalize`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
            <ArrowLeft size={16} />
            Startup Finalization
          </Link>
          <h1 className="text-3xl font-semibold">AI Build Workspace</h1>
          <p className="mt-2 max-w-3xl text-slate-600">Transform the approved blueprint into repository plans, architecture, modules, tasks, prompts, dependency maps, and progress signals. This workspace does not generate application code.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/product-builder/${params.id}`}>
            <Button variant="secondary">
              <PackageOpen size={16} />
              Product Builder
            </Button>
          </Link>
          <Button variant="secondary" onClick={() => generate.mutate(current.type as BuildArtifactType)} disabled={Boolean(generate.isPending || notReady)}>
            <RefreshCw size={16} />
            {generate.isPending ? "Generating..." : `Generate ${current.label}`}
          </Button>
          <Button onClick={() => generateAll.mutate()} disabled={Boolean(generateAll.isPending || notReady)}>
            <Hammer size={16} />
            {generateAll.isPending ? "Building..." : "Generate All"}
          </Button>
        </div>
      </div>

      {notReady ? (
        <Card className="mb-5 border-red-200 bg-red-50">
          <CardContent>
            <p className="font-semibold text-red-800">Build Not Ready</p>
            <p className="mt-1 text-sm text-red-700">Missing: {workspace.data?.readiness.missingSections.join(", ")}</p>
          </CardContent>
        </Card>
      ) : null}

      {generate.error instanceof Error || generateAll.error instanceof Error ? (
        <Card className="mb-5 border-red-200 bg-red-50">
          <CardContent className="text-sm text-red-700">{(generate.error as Error | null)?.message ?? (generateAll.error as Error | null)?.message}</CardContent>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Build Navigation</h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <Link
                  key={section.id}
                  href={`/build/${params.id}/${section.id}`}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${section.id === current.id ? "bg-green-100 text-primary" : "hover:bg-slate-50"}`}
                >
                  <Icon size={15} />
                  {section.label}
                </Link>
              );
            })}
            <div className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
              {workspace.data?.readiness.ready ? "Ready for build planning." : "Complete Phase 4 artifacts first."}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCode2 size={18} />
                <h2 className="font-semibold">{current.label}</h2>
              </div>
            </CardHeader>
            <CardContent>
              {workspace.isLoading ? <p className="text-sm text-slate-600">Loading build workspace...</p> : null}
              {!workspace.isLoading ? (
                <pre className="max-h-[620px] overflow-auto rounded-md bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                  {JSON.stringify(display ?? { status: "Not generated yet" }, null, 2)}
                </pre>
              ) : null}
            </CardContent>
          </Card>

          {current.id === "progress" || current.id === "overview" ? (
            <div className="grid gap-4 md:grid-cols-3">
              {Object.entries(workspace.data?.artifacts.progress?.contentJson ?? {}).map(([key, value]) => (
                <Card key={key}>
                  <CardContent>
                    <div className="flex items-center justify-between gap-3">
                      <p className="capitalize text-sm font-medium">{key}</p>
                      <CheckCircle2 size={16} className="text-primary" />
                    </div>
                    <p className="mt-3 text-3xl font-semibold">{String(value)}%</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BlueprintArtifactType } from "@aivs/shared";
import { ArrowLeft, FileText, RefreshCw, Save } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";

const sections: Array<{ id: BlueprintArtifactType; label: string }> = [
  { id: "prd", label: "PRD" },
  { id: "stories", label: "User Stories" },
  { id: "screens", label: "Screens" },
  { id: "database", label: "Database" },
  { id: "apis", label: "APIs" },
  { id: "architecture", label: "Architecture" },
  { id: "sprints", label: "Sprints" }
];

export default function BlueprintSectionPage() {
  const params = useParams<{ id: string; section: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();
  const current = sections.find((item) => item.id === params.section)?.id ?? "prd";
  const [editor, setEditor] = useState("");
  const [notice, setNotice] = useState("");

  const workspace = useQuery({
    queryKey: ["blueprint", params.id],
    queryFn: () => api.blueprint(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const versions = useQuery({
    queryKey: ["blueprint-versions", params.id, current],
    queryFn: () => api.blueprintVersions(token, params.id, current),
    enabled: Boolean(token && params.id && current)
  });

  const artifact = workspace.data?.artifacts[current];
  const content = useMemo(() => artifact?.contentJson ?? null, [artifact]);

  useEffect(() => {
    setEditor(content ? JSON.stringify(content, null, 2) : "");
  }, [content]);

  const generate = useMutation({
    mutationFn: () => api.generateBlueprintArtifact(token, params.id, current),
    onSuccess: (response) => {
      setNotice(response.consistency.warnings.length ? response.consistency.warnings.join(" ") : "Generated from approved blueprint.");
      queryClient.invalidateQueries({ queryKey: ["blueprint", params.id] });
      queryClient.invalidateQueries({ queryKey: ["blueprint-versions", params.id, current] });
    }
  });

  const save = useMutation({
    mutationFn: () => {
      const parsed = JSON.parse(editor) as Record<string, unknown>;
      return api.updateBlueprintArtifact(token, params.id, current, parsed, "Edited in blueprint workspace");
    },
    onSuccess: () => {
      setNotice("Saved edit and created a new blueprint version.");
      queryClient.invalidateQueries({ queryKey: ["blueprint", params.id] });
      queryClient.invalidateQueries({ queryKey: ["blueprint-versions", params.id, current] });
    }
  });

  if (!sections.some((item) => item.id === params.section)) {
    router.replace(`/blueprint/${params.id}/prd`);
  }

  const locked = workspace.data?.blueprint.locked;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <Link href={`/opportunities/${params.id}/finalize`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
            <ArrowLeft size={16} />
            Startup Finalization
          </Link>
          <h1 className="text-3xl font-semibold">Blueprint Workspace</h1>
          <p className="mt-2 max-w-3xl text-slate-600">Generate and edit planning artifacts from the locked founder-approved blueprint. No code generation happens here.</p>
        </div>
        <Button onClick={() => generate.mutate()} disabled={!locked || generate.isPending}>
          <RefreshCw size={16} />
          {generate.isPending ? "Generating..." : `Generate ${sections.find((item) => item.id === current)?.label}`}
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Navigation</h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {sections.map((section) => (
              <Link
                key={section.id}
                href={`/blueprint/${params.id}/${section.id}`}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${section.id === current ? "bg-green-100 text-primary" : "hover:bg-slate-50"}`}
              >
                <FileText size={15} />
                {section.label}
              </Link>
            ))}
            <div className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
              {locked ? "Blueprint locked and ready for planning." : "Approve all sections before generating artifacts."}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <h2 className="font-semibold">{sections.find((item) => item.id === current)?.label}</h2>
                <p className="mt-1 text-sm text-slate-600">{versions.data?.length ?? 0} saved versions</p>
              </div>
              <Button variant="secondary" onClick={() => save.mutate()} disabled={!editor || save.isPending}>
                <Save size={16} />
                Save Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {notice ? <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</div> : null}
            {generate.error instanceof Error || save.error instanceof Error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {(generate.error as Error | null)?.message ?? (save.error as Error | null)?.message}
              </div>
            ) : null}
            <Textarea
              className="min-h-[560px] font-mono text-xs"
              value={editor || "{\n  \"status\": \"Not generated yet\"\n}"}
              onChange={(event) => setEditor(event.target.value)}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

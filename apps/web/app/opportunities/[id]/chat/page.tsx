"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ChangeRequest } from "@aivs/shared";
import { ArrowLeft, Check, Send, X } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";

export default function OpportunityChatPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [latestChange, setLatestChange] = useState<ChangeRequest | null>(null);
  const [notice, setNotice] = useState("");

  const opportunity = useQuery({
    queryKey: ["opportunity", params.id],
    queryFn: () => api.opportunity(token, params.id),
    enabled: Boolean(token && params.id)
  });
  const reportId = opportunity.data?.reports?.[0]?.id;

  const history = useQuery({
    queryKey: ["chat", params.id],
    queryFn: () => api.chatHistory(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const changes = useQuery({
    queryKey: ["changes", params.id],
    queryFn: () => api.pendingChanges(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const versions = useQuery({
    queryKey: ["versions", params.id],
    queryFn: () => api.versions(token, params.id),
    enabled: Boolean(token && params.id)
  });

  const send = useMutation({
    mutationFn: () => api.sendChat(token, params.id, message),
    onSuccess: (response) => {
      setMessage("");
      setNotice(response.changeRequest ? "Suggested change created. Review it and click Apply to update this opportunity." : "");
      setLatestChange(response.changeRequest ?? null);
      queryClient.invalidateQueries({ queryKey: ["chat", params.id] });
      queryClient.invalidateQueries({ queryKey: ["changes", params.id] });
    }
  });

  const apply = useMutation({
    mutationFn: (id: string) => api.applyChange(token, id),
    onSuccess: (response) => {
      setNotice(response.notification);
      setLatestChange((current) => (current?.id === response.changeRequest.id ? null : current));
      queryClient.invalidateQueries({ queryKey: ["changes", params.id] });
      queryClient.invalidateQueries({ queryKey: ["versions", params.id] });
      queryClient.invalidateQueries({ queryKey: ["opportunity", params.id] });
    }
  });

  const reject = useMutation({
    mutationFn: (id: string) => api.rejectChange(token, id),
    onSuccess: (response) => {
      setNotice("Suggested change rejected. No opportunity context was updated.");
      setLatestChange((current) => (current?.id === response.id ? null : current));
      queryClient.invalidateQueries({ queryKey: ["changes", params.id] });
    }
  });
  const pendingChanges = useMemo(
    () => mergeChanges(latestChange, changes.data),
    [latestChange, changes.data]
  );

  return (
    <AppShell>
      <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <Link href={`/opportunities/${params.id}`} className="mb-2 inline-flex items-center gap-2 text-sm text-primary">
            <ArrowLeft size={16} />
            Opportunity
          </Link>
          <h1 className="text-2xl font-semibold">{opportunity.data?.idea ?? "Founder Copilot"}</h1>
          <p className="mt-1 text-sm text-slate-600">Chat does not modify your report until you approve suggested changes.</p>
        </div>
        {reportId ? (
          <Link href={`/reports/${reportId}/compare`} className="text-sm text-primary underline">
            Compare versions
          </Link>
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[260px_1fr_320px]">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Chat History</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>{history.data?.length ?? 0} messages</p>
            <p>{versions.data?.length ?? 0} report versions</p>
            <p>Latest category: {latestCategory(history.data) ?? "None yet"}</p>
            <p>Ask questions, propose pivots, or request changes. The system will separate advice from modifications.</p>
          </CardContent>
        </Card>

        <Card className="min-h-[620px]">
          <CardHeader>
            <h2 className="font-semibold">AI Conversation</h2>
          </CardHeader>
          <CardContent className="flex min-h-[540px] flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto pb-4">
              {history.data?.length ? (
                history.data.map((item) => (
                  <div
                    key={item.id}
                    className={`max-w-[85%] rounded-md px-3 py-2 text-sm ${
                      item.role === "user" ? "ml-auto bg-primary text-white" : "bg-slate-100 text-foreground"
                    }`}
                  >
                    {item.role === "assistant" ? <MessageMetadata metadata={item.metadata} /> : null}
                    <div className="whitespace-pre-wrap">{item.content}</div>
                  </div>
                ))
              ) : (
                <div className="rounded-md bg-slate-100 p-4 text-sm text-slate-600">
                  Try: "Can this work in India?" or "Target freelancers instead of solopreneurs."
                </div>
              )}
              {send.error instanceof Error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{send.error.message}</div>
              )}
            </div>
            <div className="flex gap-3">
              <Textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Ask the founder copilot..."
                className="min-h-20"
              />
              <Button onClick={() => send.mutate()} disabled={!message.trim() || send.isPending || !token} aria-label="Send">
                <Send size={16} />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold">Suggested Changes</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {notice ? <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</div> : null}
            {apply.error instanceof Error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{apply.error.message}</div>
            ) : null}
            {pendingChanges.length ? (
              pendingChanges.map((change) => (
                <div key={change.id} className="rounded-md border border-line p-3">
                  <div className="mb-3 text-xs font-medium uppercase tracking-wide text-primary">Pending approval</div>
                  <div className="space-y-2 text-sm">
                    {Object.entries(change.changesJson).map(([key, value]) => (
                      <div key={key} className="flex justify-between gap-3">
                        <span className="font-medium">{labelize(key)}</span>
                        <span className="text-right text-slate-600">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button className="flex-1" onClick={() => apply.mutate(change.id)} disabled={apply.isPending}>
                      <Check size={16} />
                      Apply Changes
                    </Button>
                    <Button className="flex-1" variant="secondary" onClick={() => reject.mutate(change.id)} disabled={reject.isPending}>
                      <X size={16} />
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-600">No pending changes. Suggestions appear here when chat detects an update or pivot.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function labelize(value: string) {
  return value.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
}

function MessageMetadata({ metadata }: { metadata?: Record<string, unknown> | null }) {
  const category = typeof metadata?.category === "string" ? metadata.category : null;
  const confidence = typeof metadata?.confidence === "number" ? metadata.confidence : null;
  if (!category && confidence === null) return null;

  return (
    <div className="mb-2 flex flex-wrap gap-2 text-[11px] font-medium uppercase tracking-wide text-slate-500">
      {category ? <span>{labelize(category)}</span> : null}
      {confidence !== null ? <span>{Math.round(confidence * 100)}% confidence</span> : null}
    </div>
  );
}

function latestCategory(messages?: Array<{ role: string; metadata?: Record<string, unknown> | null }>) {
  const assistantMessages = messages?.filter((item) => item.role === "assistant").reverse() ?? [];
  const category = assistantMessages.find((item) => typeof item.metadata?.category === "string")?.metadata?.category;
  return typeof category === "string" ? labelize(category) : null;
}

function mergeChanges(latest: ChangeRequest | null, changes?: ChangeRequest[]) {
  const byId = new Map<string, ChangeRequest>();
  for (const change of changes ?? []) byId.set(change.id, change);
  if (latest?.status === "pending") byId.set(latest.id, latest);
  return Array.from(byId.values());
}

type LocalMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
};

export type LocalChangeRequest = {
  id: string;
  opportunityId: string;
  changesJson: Record<string, unknown>;
  status: "pending" | "applied" | "rejected";
  createdAt: Date;
};

export type LocalVersion = {
  id: string;
  opportunityId: string;
  versionNumber: number;
  snapshotJson: Record<string, unknown>;
  createdAt: Date;
};

export const localMessages = new Map<string, LocalMessage[]>();
export const localChangeRequests = new Map<string, LocalChangeRequest[]>();
export const localVersions = new Map<string, LocalVersion[]>();


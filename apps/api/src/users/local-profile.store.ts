import { UpsertProfileDto } from "./users.dto";

export type LocalProfile = UpsertProfileDto & {
  id: string;
  email: string;
  createdAt: Date;
};

export const localProfiles = new Map<string, LocalProfile>();

export function emailFromLocalUserId(userId: string) {
  if (!userId.startsWith("local-")) return undefined;

  try {
    return Buffer.from(userId.replace("local-", ""), "base64url").toString("utf8");
  } catch {
    return undefined;
  }
}

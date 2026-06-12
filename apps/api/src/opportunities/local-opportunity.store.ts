export type LocalOpportunity = {
  id: string;
  userId: string;
  idea: string;
  description: string;
  demandScore: number;
  competitionScore: number;
  revenueScore: number;
  score: number;
  createdAt: Date;
  reports: unknown[];
};

export const localOpportunities = new Map<string, LocalOpportunity[]>();


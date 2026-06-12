import { create } from "zustand";

type VentureState = {
  selectedOpportunityId?: string;
  setSelectedOpportunityId: (id: string) => void;
};

export const useVentureStore = create<VentureState>((set) => ({
  selectedOpportunityId: undefined,
  setSelectedOpportunityId: (id) => set({ selectedOpportunityId: id })
}));


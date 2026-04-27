import { create } from "zustand";
import { INITIAL_DRAFT, type BookingDraft } from "../types";
import type { ProfessionType } from "@shared/types/database";

interface BookingStore {
  draft: BookingDraft;
  setDraftField: <K extends keyof BookingDraft>(key: K, value: BookingDraft[K]) => void;
  initDraft: (params: {
    professionalId: string;
    professionalName: string;
    professionType: ProfessionType;
    hourlyRate: number;
    availableServices: string[];
  }) => void;
  resetDraft: () => void;
}

export const useBookingStore = create<BookingStore>((set) => ({
  draft: { ...INITIAL_DRAFT },

  setDraftField: (key, value) =>
    set((state) => ({ draft: { ...state.draft, [key]: value } })),

  initDraft: ({ professionalId, professionalName, professionType, hourlyRate, availableServices }) =>
    set({
      draft: {
        ...INITIAL_DRAFT,
        professionalId,
        professionalName,
        professionType,
        hourlyRate,
        availableServices,
      },
    }),

  resetDraft: () => set({ draft: { ...INITIAL_DRAFT } }),
}));

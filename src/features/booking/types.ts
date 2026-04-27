import type { BookingStatus, ProfessionType } from "@shared/types/database";

export interface BookingDraft {
  professionalId: string | null;
  professionalName: string;
  professionType: ProfessionType | null;
  hourlyRate: number;
  availableServices: string[];
  petId: string | null;
  serviceType: string;
  scheduledDate: string | null; // YYYY-MM-DD
  scheduledTime: string | null; // HH:mm
  durationMinutes: number;
  notes: string;
}

export const INITIAL_DRAFT: BookingDraft = {
  professionalId: null,
  professionalName: "",
  professionType: null,
  hourlyRate: 0,
  availableServices: [],
  petId: null,
  serviceType: "",
  scheduledDate: null,
  scheduledTime: null,
  durationMinutes: 60,
  notes: "",
};

export interface BookingWithDetails {
  id: string;
  owner_id: string;
  professional_id: string;
  pet_id: string;
  service_type: string;
  status: BookingStatus;
  scheduled_at: string;
  duration_minutes: number;
  total_price: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  professional: {
    id: string;
    user_id: string;
    profession_type: ProfessionType;
    hourly_rate: number;
    users: {
      full_name: string;
      avatar_url: string | null;
    };
  } | null;
  pets: {
    id: string;
    name: string;
    species: string;
    photo_url: string | null;
  } | null;
  users: {
    full_name: string;
    avatar_url: string | null;
  } | null;
}

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmé",
  in_progress: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

export const STATUS_COLORS: Record<BookingStatus, string> = {
  pending: "#F59E0B",
  confirmed: "#22C55E",
  in_progress: "#3B82F6",
  completed: "#6B7280",
  cancelled: "#EF4444",
};

export const DURATION_OPTIONS = [
  { label: "30 min", value: 30 },
  { label: "1 heure", value: 60 },
  { label: "1h30", value: 90 },
  { label: "2 heures", value: 120 },
];

export function calcPrice(hourlyRate: number, durationMinutes: number): number {
  return Math.round((hourlyRate * durationMinutes) / 60 * 100) / 100;
}

export function formatMAD(amount: number): string {
  return `${amount.toFixed(2)} د.م.`;
}

export function formatScheduled(scheduledAt: string): string {
  const d = new Date(scheduledAt);
  return d.toLocaleString("fr-MA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

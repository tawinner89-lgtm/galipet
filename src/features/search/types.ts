import type { ProfessionType } from "@shared/types/database";

export interface SearchFilters {
  profession_type?: ProfessionType | null;
  min_rating?: number;
  max_price?: number;
  max_distance?: number;
  services?: string[];
}

export interface NearbyProfessional {
  id: string;
  user_id: string;
  profession_type: ProfessionType;
  bio: string | null;
  experience_years: number;
  hourly_rate: number;
  rating: number;
  rating_count: number;
  is_verified: boolean;
  services: string[];
  distance_km: number;
  full_name: string;
  avatar_url: string | null;
  // coordinates for map markers (from professionals table)
  latitude?: number | null;
  longitude?: number | null;
}

export interface ProfessionalDetail extends NearbyProfessional {
  reviews: ReviewItem[];
}

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer: {
    full_name: string;
    avatar_url: string | null;
  };
}

export const PROFESSION_LABELS: Record<ProfessionType, string> = {
  veterinarian: "Vétérinaire",
  trainer: "Éducateur",
  groomer: "Toiletteur",
  sitter: "Pet Sitter",
  walker: "Promeneur",
  insurance: "Assurance",
};

export const PROFESSION_EMOJIS: Record<ProfessionType, string> = {
  veterinarian: "🏥",
  trainer: "🎓",
  groomer: "✂️",
  sitter: "🏡",
  walker: "🦮",
  insurance: "🛡️",
};

export const PROFESSION_COLORS: Record<ProfessionType, string> = {
  veterinarian: "#3B82F6",
  trainer: "#F59E0B",
  groomer: "#EC4899",
  sitter: "#22C55E",
  walker: "#6C63FF",
  insurance: "#8B5CF6",
};

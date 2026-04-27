export type UserRole = "owner" | "professional";
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";
export type ProfessionType =
  | "veterinarian"
  | "trainer"
  | "groomer"
  | "sitter"
  | "walker"
  | "insurance";

// --------------- Row types ---------------
export interface UserRow {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface PetRow {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  breed: string | null;
  age: number | null;
  weight: number | null;
  photo_url: string | null;
  medical_notes: string | null;
  created_at: string;
}

export interface ProfessionalRow {
  id: string;
  user_id: string;
  profession_type: ProfessionType;
  bio: string | null;
  experience_years: number;
  hourly_rate: number;
  rating: number;
  rating_count: number;
  is_verified: boolean;
  location?: unknown; // PostGIS geography(Point, 4326)
  services: string[];
  created_at: string;
}

export interface BookingRow {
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
}

export interface ReviewRow {
  id: string;
  booking_id: string;
  reviewer_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface MessageRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  booking_id: string | null;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}

// --------------- Insert types ---------------
export type UserInsert = {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  avatar_url?: string | null;
  phone?: string | null;
};

export type PetInsert = {
  owner_id: string;
  name: string;
  species: string;
  breed?: string | null;
  age?: number | null;
  weight?: number | null;
  photo_url?: string | null;
  medical_notes?: string | null;
};

export type ProfessionalInsert = {
  user_id: string;
  profession_type: ProfessionType;
  bio?: string | null;
  experience_years: number;
  hourly_rate: number;
  services: string[];
};

export type BookingInsert = {
  owner_id: string;
  professional_id: string;
  pet_id: string;
  service_type: string;
  status?: BookingStatus;
  scheduled_at: string;
  duration_minutes: number;
  total_price: number;
  notes?: string | null;
};

type Relationships = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
}[];

// --------------- Database type for Supabase client ---------------
export interface Database {
  public: {
    Tables: {
      users: {
        Row: UserRow;
        Insert: UserInsert;
        Update: Partial<UserInsert>;
        Relationships: Relationships;
      };
      pets: {
        Row: PetRow;
        Insert: PetInsert;
        Update: Partial<PetInsert>;
        Relationships: Relationships;
      };
      professionals: {
        Row: ProfessionalRow;
        Insert: ProfessionalInsert;
        Update: Partial<ProfessionalInsert>;
        Relationships: Relationships;
      };
      bookings: {
        Row: BookingRow;
        Insert: BookingInsert;
        Update: Partial<BookingInsert>;
        Relationships: Relationships;
      };
      reviews: {
        Row: ReviewRow;
        Insert: {
          booking_id: string;
          reviewer_id: string;
          rating: number;
          comment?: string | null;
        };
        Update: Partial<ReviewRow>;
        Relationships: Relationships;
      };
      messages: {
        Row: MessageRow;
        Insert: {
          sender_id: string;
          receiver_id: string;
          booking_id?: string | null;
          content: string;
        };
        Update: Partial<MessageRow>;
        Relationships: Relationships;
      };
      notifications: {
        Row: NotificationRow;
        Insert: {
          user_id: string;
          type: string;
          title: string;
          body: string;
          data?: Record<string, unknown> | null;
        };
        Update: Partial<NotificationRow>;
        Relationships: Relationships;
      };
    };
    Views: Record<string, never>;
    Functions: {
      find_nearby_professionals: {
        Args: {
          lat: number;
          lng: number;
          radius_km?: number;
          prof_type?: ProfessionType | null;
        };
        Returns: Array<{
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
          latitude: number | null;
          longitude: number | null;
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      booking_status: BookingStatus;
      profession_type: ProfessionType;
    };
    CompositeTypes: Record<string, never>;
  };
}

// Extended types with joined data
export interface ProfessionalWithUser extends ProfessionalRow {
  user: UserRow;
}

export interface BookingWithDetails extends BookingRow {
  owner: UserRow;
  professional: ProfessionalWithUser;
  pet: PetRow;
}

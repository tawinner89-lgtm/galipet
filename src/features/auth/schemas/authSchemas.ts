import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Adresse email invalide"),
  password: z.string().min(6, "Mot de passe trop court (6 caractères min.)"),
});

export const registerSchema = z
  .object({
    full_name: z.string().min(2, "Nom complet requis (2 caractères min.)"),
    email: z.string().email("Adresse email invalide"),
    password: z.string().min(8, "Mot de passe trop court (8 caractères min.)"),
    confirm_password: z.string(),
    role: z.enum(["owner", "professional"]),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirm_password"],
  });

export const ownerOnboardingSchema = z.object({
  pet_name: z.string().min(1, "Nom requis"),
  species: z.string().min(1, "Espèce requise"),
  breed: z.string().optional(),
  age: z.number().min(0).max(30).optional(),
  weight: z.number().min(0).max(200).optional(),
  medical_notes: z.string().optional(),
});

export const professionalOnboardingSchema = z.object({
  profession_type: z.enum([
    "veterinarian",
    "trainer",
    "groomer",
    "sitter",
    "walker",
    "insurance",
  ]),
  bio: z.string().min(20, "Bio trop courte (20 caractères min.)"),
  experience_years: z.number().min(0).max(50),
  hourly_rate: z.number().min(1),
  services: z.array(z.string()).min(1, "Sélectionnez au moins un service"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type OwnerOnboardingInput = z.infer<typeof ownerOnboardingSchema>;
export type ProfessionalOnboardingInput = z.infer<typeof professionalOnboardingSchema>;

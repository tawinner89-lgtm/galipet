import { z } from "zod";

export const bookingFormSchema = z.object({
  pet_id: z.string().uuid("Veuillez sélectionner un animal"),
  service_type: z.string().min(1, "Veuillez sélectionner un service"),
  scheduled_at: z
    .string()
    .min(1, "Veuillez choisir une date et heure")
    .refine((v) => new Date(v) > new Date(), {
      message: "La date doit être dans le futur",
    }),
  duration_minutes: z
    .number()
    .int()
    .min(30)
    .max(240),
  notes: z.string().max(500).optional(),
});

export type BookingFormData = z.infer<typeof bookingFormSchema>;

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, "Note requise").max(5),
  comment: z.string().max(1000).optional(),
});

export type ReviewFormData = z.infer<typeof reviewFormSchema>;

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";

export function useCreateReview() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      booking_id,
      rating,
      comment,
    }: {
      booking_id: string;
      rating: number;
      comment?: string;
    }) => {
      if (!user?.id) throw new Error("Non authentifié");
      const { error } = await (supabase as any).from("reviews").insert({
        booking_id,
        reviewer_id: user.id,
        rating,
        comment: comment?.trim() || null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-bookings"] });
      qc.invalidateQueries({ queryKey: ["booking-detail"] });
      // Rating is updated by DB trigger, invalidate professional queries
      qc.invalidateQueries({ queryKey: ["nearby-professionals"] });
      qc.invalidateQueries({ queryKey: ["professional-detail"] });
    },
  });
}

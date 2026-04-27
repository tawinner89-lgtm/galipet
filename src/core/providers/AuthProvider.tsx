import React, { useEffect } from "react";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { setSession, setProfile, setInitialized } = useAuthStore();

  useEffect(() => {
    if (!supabase) {
      setInitialized(true);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        const { data: profile } = await (supabase as any)
          .from("users")
          .select("*")
          .eq("id", session.user.id)
          .single();
        setProfile(profile);
      }
      setInitialized(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      if (session?.user && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED")) {
        const { data: profile } = await (supabase as any)
          .from("users")
          .select("*")
          .eq("id", session.user.id)
          .single();
        setProfile(profile);
      }
      if (event === "SIGNED_OUT") setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, [setSession, setProfile, setInitialized]);

  return <>{children}</>;
}

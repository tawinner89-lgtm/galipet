import { useCallback } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "../store/authStore";
import type { LoginInput, RegisterInput } from "../schemas/authSchemas";
import type { UserRole } from "@shared/types/database";

export function useAuth() {
  const { session, user, profile, isLoading, setLoading, reset } = useAuthStore();

  const signIn = useCallback(
    async (data: LoginInput) => {
      if (!supabase) {
        Alert.alert("Erreur", "Configuration Supabase manquante.");
        return;
      }
      setLoading(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) throw error;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Erreur de connexion";
        Alert.alert("Erreur", message);
      } finally {
        setLoading(false);
      }
    },
    [setLoading]
  );

  const signUp = useCallback(
    async (data: RegisterInput) => {
      if (!supabase) {
        Alert.alert("Erreur", "Configuration Supabase manquante.");
        return;
      }
      setLoading(true);
      try {
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: { data: { full_name: data.full_name, role: data.role } },
        });
        if (signUpError) throw signUpError;
        if (!authData.user) throw new Error("Utilisateur non créé");

        const { error: profileError } = await (supabase as any).from("users").upsert({
          id: authData.user.id,
          email: data.email,
          full_name: data.full_name,
          role: data.role as UserRole,
        });
        if (profileError) throw profileError;

        router.replace(
          data.role === "owner"
            ? "/(auth)/onboarding-owner"
            : "/(auth)/onboarding-professional"
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Erreur d'inscription";
        Alert.alert("Erreur", message);
      } finally {
        setLoading(false);
      }
    },
    [setLoading]
  );

  const signOut = useCallback(async () => {
    setLoading(true);
    if (supabase) await supabase.auth.signOut();
    reset();
    router.replace("/(auth)/welcome");
    setLoading(false);
  }, [setLoading, reset]);

  return {
    session,
    user,
    profile,
    isLoading,
    isAuthenticated: !!session,
    signIn,
    signUp,
    signOut,
  };
}

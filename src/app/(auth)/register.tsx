import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { useAuth } from "@features/auth/hooks/useAuth";
import { registerSchema, type RegisterInput } from "@features/auth/schemas/authSchemas";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";

interface RoleCardProps {
  role: "owner" | "professional";
  selected: boolean;
  onSelect: () => void;
}

function RoleCard({ role, selected, onSelect }: RoleCardProps) {
  const isOwner = role === "owner";
  return (
    <TouchableOpacity
      onPress={onSelect}
      activeOpacity={0.85}
      style={[
        styles.roleCard,
        selected && styles.roleCardSelected,
      ]}
    >
      <View
        style={[
          styles.roleIconContainer,
          { backgroundColor: selected ? COLORS.primary : COLORS.surfaceTertiary },
        ]}
      >
        <Text style={styles.roleEmoji}>{isOwner ? "🏠" : "👨‍⚕️"}</Text>
      </View>
      <View style={styles.roleTextContainer}>
        <Text
          style={[
            styles.roleTitle,
            selected && { color: COLORS.primary },
          ]}
        >
          {isOwner ? "Propriétaire" : "Professionnel"}
        </Text>
        <Text style={styles.roleDesc}>
          {isOwner
            ? "Je cherche des pros pour mon animal"
            : "Je propose des services animaliers"}
        </Text>
      </View>
      <View
        style={[
          styles.roleCheckbox,
          selected && styles.roleCheckboxSelected,
        ]}
      >
        {selected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
      </View>
    </TouchableOpacity>
  );
}

export default function RegisterScreen() {
  const { signUp, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<"owner" | "professional">("owner");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: "owner" },
  });

  const handleRoleSelect = (role: "owner" | "professional") => {
    setSelectedRole(role);
    setValue("role", role, { shouldValidate: true });
  };

  const onSubmit = handleSubmit((data) => signUp(data));

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back button */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>
              Rejoignez la communauté Gali'Pet
            </Text>
          </View>

          {/* Role selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Je suis…</Text>
            <View style={styles.rolesContainer}>
              <RoleCard
                role="owner"
                selected={selectedRole === "owner"}
                onSelect={() => handleRoleSelect("owner")}
              />
              <RoleCard
                role="professional"
                selected={selectedRole === "professional"}
                onSelect={() => handleRoleSelect("professional")}
              />
            </View>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Controller
              control={control}
              name="full_name"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Nom complet"
                  placeholder="Prénom Nom"
                  leftIcon="person-outline"
                  autoCapitalize="words"
                  autoComplete="name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.full_name?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Adresse email"
                  placeholder="vous@exemple.com"
                  leftIcon="mail-outline"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Mot de passe"
                  placeholder="8 caractères minimum"
                  leftIcon="lock-closed-outline"
                  isPassword
                  autoComplete="new-password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  hint="Au moins 8 caractères"
                />
              )}
            />

            <Controller
              control={control}
              name="confirm_password"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Confirmer le mot de passe"
                  placeholder="Répétez votre mot de passe"
                  leftIcon="lock-closed-outline"
                  isPassword
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirm_password?.message}
                />
              )}
            />

            <Text style={styles.termsText}>
              En créant un compte, vous acceptez nos{" "}
              <Text style={styles.termsLink}>Conditions d'utilisation</Text> et notre{" "}
              <Text style={styles.termsLink}>Politique de confidentialité</Text>.
            </Text>

            <Button
              title="Créer mon compte"
              onPress={onSubmit}
              loading={isLoading}
              fullWidth
              size="lg"
              style={styles.submitBtn}
            />
          </View>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            title="Continuer avec Google"
            onPress={() => {}}
            variant="outline"
            fullWidth
            icon={<Text style={{ fontSize: 18, fontWeight: "700" }}>G</Text>}
          />

          <TouchableOpacity
            onPress={() => router.push("/(auth)/login")}
            style={styles.loginLink}
          >
            <Text style={styles.loginText}>
              Déjà un compte ?{" "}
              <Text style={styles.loginLinkText}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  scroll: { flexGrow: 1, padding: SIZES.lg, paddingBottom: SIZES.xxl },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SIZES.md,
  },
  header: { marginBottom: SIZES.lg },
  title: {
    fontSize: FONT_SIZES["2xl"],
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  section: { marginBottom: SIZES.lg },
  sectionLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  rolesContainer: { gap: 10 },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: SIZES.md,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 12,
  },
  roleCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  roleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  roleEmoji: { fontSize: 24 },
  roleTextContainer: { flex: 1 },
  roleTitle: {
    fontSize: FONT_SIZES.base,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  roleDesc: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  roleCheckboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  form: { gap: 4, marginBottom: SIZES.md },
  termsText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    lineHeight: 18,
    textAlign: "center",
    marginVertical: 8,
  },
  termsLink: { color: COLORS.primary, fontWeight: "600" },
  submitBtn: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: SIZES.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontWeight: "500",
  },
  loginLink: { alignItems: "center", paddingVertical: SIZES.md, marginTop: 4 },
  loginText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  loginLinkText: { color: COLORS.primary, fontWeight: "700" },
});

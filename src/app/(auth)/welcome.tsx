import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  ImageBackground,
  TouchableOpacity,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "@shared/components/ui/Button";
import { COLORS, FONT_SIZES, SIZES } from "@core/config/constants";

const { width, height } = Dimensions.get("window");

interface FeaturePillProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  delay?: number;
}

function FeaturePill({ icon, label, delay = 0 }: FeaturePillProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 500,
      delay,
      useNativeDriver: true,
    }).start();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        styles.pill,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Ionicons name={icon} size={16} color={COLORS.primary} />
      <Text style={styles.pillText}>{label}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const logoAnim = useRef(new Animated.Value(0)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(titleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [logoAnim, titleAnim]);

  return (
    <View style={styles.container}>
      {/* Gradient background */}
      <LinearGradient
        colors={["#6C63FF", "#9B93FF", "#F0EFFE"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />

      <SafeAreaView style={styles.safe}>
        {/* Logo + Brand */}
        <Animated.View
          style={[
            styles.logoSection,
            {
              opacity: logoAnim,
              transform: [
                {
                  scale: logoAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.logoContainer}>
            <Text style={styles.logoEmoji}>🐾</Text>
          </View>
          <Animated.View style={{ opacity: titleAnim }}>
            <Text style={styles.appName}>Gali'Pet</Text>
            <Text style={styles.tagline}>
              La plateforme qui connecte{"\n"}vos animaux aux meilleurs pros
            </Text>
          </Animated.View>
        </Animated.View>

        {/* Feature pills */}
        <View style={styles.pillsRow}>
          <FeaturePill icon="location-outline" label="Pros à proximité" delay={600} />
          <FeaturePill icon="star-outline" label="Avis vérifiés" delay={750} />
          <FeaturePill icon="shield-checkmark-outline" label="Assurance" delay={900} />
        </View>

        {/* Bottom CTA */}
        <View style={styles.bottomSection}>
          <View style={styles.illustrationRow}>
            {(["🐕", "🐈", "🐇", "🦜"] as const).map((emoji, i) => (
              <View key={i} style={styles.petBubble}>
                <Text style={styles.petEmoji}>{emoji}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.ctaTitle}>
            Trouvez le professionnel idéal pour votre animal
          </Text>
          <Text style={styles.ctaSubtitle}>
            Vétérinaires • Éducateurs • Toiletteurs • Promeneurs
          </Text>

          <Button
            title="Commencer"
            onPress={() => router.push("/(auth)/register")}
            variant="primary"
            size="lg"
            fullWidth
            style={styles.primaryBtn}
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
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: SIZES.lg },
  circle: {
    position: "absolute",
    borderRadius: 9999,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  circle1: {
    width: 300,
    height: 300,
    top: -80,
    right: -80,
  },
  circle2: {
    width: 200,
    height: 200,
    bottom: 200,
    left: -60,
  },
  logoSection: {
    alignItems: "center",
    paddingTop: SIZES.xxl,
    gap: 16,
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  logoEmoji: {
    fontSize: 48,
  },
  appName: {
    fontSize: FONT_SIZES["3xl"],
    fontWeight: "800",
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: FONT_SIZES.base,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 4,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
    marginTop: SIZES.xl,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  pillText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  bottomSection: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: SIZES.xl,
    gap: 12,
  },
  illustrationRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginBottom: 8,
  },
  petBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  petEmoji: { fontSize: 28 },
  ctaTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    lineHeight: 28,
  },
  ctaSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 4,
  },
  primaryBtn: {
    marginTop: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  loginLink: {
    alignItems: "center",
    paddingVertical: 8,
  },
  loginText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  loginLinkText: {
    color: COLORS.primary,
    fontWeight: "700",
  },
});

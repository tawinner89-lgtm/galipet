import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";

interface State { hasError: boolean; }

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleReset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.emoji}>😿</Text>
          <Text style={styles.title}>Quelque chose s'est mal passé</Text>
          <Text style={styles.desc}>
            L'application a rencontré une erreur inattendue.{"\n"}
            Appuyez sur le bouton ci-dessous pour réessayer.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={this.handleReset} activeOpacity={0.8}>
            <Text style={styles.btnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    padding: SIZES.xl,
    gap: 12,
  },
  emoji: { fontSize: 64 },
  title: { fontSize: FONT_SIZES.lg, fontWeight: "800", color: COLORS.textPrimary, textAlign: "center" },
  desc: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  btn: {
    marginTop: SIZES.sm,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.xl,
    paddingVertical: 14,
    borderRadius: RADIUS.full,
  },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: FONT_SIZES.base },
});

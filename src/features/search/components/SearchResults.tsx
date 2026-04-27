import React from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ProfessionalCard } from "./ProfessionalCard";
import { ProfessionalsMap } from "./ProfessionalsMap";
import { ProfessionalCardSkeleton } from "@shared/components/ui/SkeletonCard";
import { COLORS, FONT_SIZES, RADIUS, SIZES } from "@core/config/constants";
import type { NearbyProfessional, SearchFilters } from "../types";

type ViewMode = "list" | "map";

interface SearchResultsProps {
  professionals: NearbyProfessional[];
  isLoading: boolean;
  isError: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  userLatitude: number | null;
  userLongitude: number | null;
  selectedId: string | null;
  onSelectProfessional: (id: string | null) => void;
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>🔍</Text>
      <Text style={styles.emptyTitle}>
        {hasFilters ? "Aucun résultat" : "Aucun professionnel trouvé"}
      </Text>
      <Text style={styles.emptyDesc}>
        {hasFilters
          ? "Essayez d'ajuster vos filtres ou d'élargir la zone de recherche."
          : "Il n'y a pas encore de professionnels dans votre région."}
      </Text>
    </View>
  );
}

function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>⚠️</Text>
      <Text style={styles.emptyTitle}>Erreur de chargement</Text>
      <Text style={styles.emptyDesc}>
        Vérifiez votre connexion et réessayez.
      </Text>
      {onRetry && (
        <TouchableOpacity onPress={onRetry} style={styles.retryBtn}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function SearchResults({
  professionals,
  isLoading,
  isError,
  onRefresh,
  isRefreshing = false,
  viewMode,
  onViewModeChange,
  userLatitude,
  userLongitude,
  selectedId,
  onSelectProfessional,
}: SearchResultsProps) {
  return (
    <View style={styles.container}>
      {/* View mode toggle + count */}
      <View style={styles.toolbar}>
        <Text style={styles.countText}>
          {isLoading
            ? "Chargement…"
            : `${professionals.length} professionnel${professionals.length !== 1 ? "s" : ""}`}
        </Text>
        <View style={styles.toggleGroup}>
          <TouchableOpacity
            onPress={() => onViewModeChange("list")}
            style={[styles.toggleBtn, viewMode === "list" && styles.toggleBtnActive]}
          >
            <Ionicons
              name="list"
              size={18}
              color={viewMode === "list" ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onViewModeChange("map")}
            style={[styles.toggleBtn, viewMode === "map" && styles.toggleBtnActive]}
          >
            <Ionicons
              name="map-outline"
              size={18}
              color={viewMode === "map" ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      {viewMode === "map" && userLatitude && userLongitude ? (
        <ProfessionalsMap
          professionals={professionals}
          userLatitude={userLatitude}
          userLongitude={userLongitude}
          selectedId={selectedId}
          onSelectProfessional={onSelectProfessional}
        />
      ) : (
        <>
          {isError ? (
            <ErrorState onRetry={onRefresh} />
          ) : isLoading ? (
            <View style={styles.skeletonList}>
              {Array.from({ length: 4 }).map((_, i) => (
                <ProfessionalCardSkeleton key={i} />
              ))}
            </View>
          ) : professionals.length === 0 ? (
            <EmptyState hasFilters={false} />
          ) : (
            <FlatList
              data={professionals}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <ProfessionalCard professional={item} />}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              refreshing={isRefreshing}
              onRefresh={onRefresh}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SIZES.md,
    paddingVertical: 10,
  },
  countText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  toggleGroup: {
    flexDirection: "row",
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.md,
    padding: 2,
    gap: 2,
  },
  toggleBtn: {
    width: 36,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleBtnActive: {
    backgroundColor: COLORS.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  list: { padding: SIZES.md, paddingBottom: SIZES.xxl },
  skeletonList: { padding: SIZES.md },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SIZES.xl,
    gap: 12,
  },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  emptyDesc: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  retryText: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: "#FFF" },
});

import React, { useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { SearchBar } from "@features/search/components/SearchBar";
import { SearchResults } from "@features/search/components/SearchResults";
import { useNearbyProfessionals, useSearchProfessionals } from "@features/search/hooks/useSearch";
import { useLocation } from "@features/search/hooks/useLocation";
import { COLORS, SIZES } from "@core/config/constants";
import type { SearchFilters } from "@features/search/types";
import type { ProfessionType } from "@shared/types/database";

export default function SearchScreen() {
  const params = useLocalSearchParams<{ profession?: string }>();

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>({
    profession_type: (params.profession as ProfessionType | undefined) ?? null,
  });
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { latitude, longitude } = useLocation();

  // Text search has priority when query is non-empty
  const isTextSearch = query.trim().length > 1;

  const nearbyQuery = useNearbyProfessionals(latitude, longitude, 20, filters);
  const textQuery = useSearchProfessionals(query, filters);

  const { data = [], isLoading, isError, refetch } = isTextSearch ? textQuery : nearbyQuery;

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.searchHeader}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery("")}
          filters={filters}
          onFilterChange={setFilters}
        />
      </View>

      <SearchResults
        professionals={data}
        isLoading={isLoading}
        isError={isError}
        onRefresh={handleRefresh}
        isRefreshing={refreshing}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        userLatitude={latitude}
        userLongitude={longitude}
        selectedId={selectedId}
        onSelectProfessional={setSelectedId}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  searchHeader: {
    paddingHorizontal: SIZES.md,
    paddingTop: SIZES.sm,
    paddingBottom: SIZES.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
});

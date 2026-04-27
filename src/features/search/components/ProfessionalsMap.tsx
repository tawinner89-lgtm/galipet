import React, { useRef, useCallback, useMemo } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
import { ProfessionalCard } from "./ProfessionalCard";
import { COLORS, FONT_SIZES, RADIUS } from "@core/config/constants";
import { PROFESSION_COLORS } from "../types";
import type { NearbyProfessional } from "../types";

let MapView: any = null;
let Marker: any = null;
let Circle: any = null;
let PROVIDER_GOOGLE: any = null;
let mapsAvailable = false;

try {
  const maps = require("react-native-maps");
  MapView = maps.default;
  Marker = maps.Marker;
  Circle = maps.Circle;
  PROVIDER_GOOGLE = maps.PROVIDER_GOOGLE;
  mapsAvailable = true;
} catch {
  mapsAvailable = false;
}

interface ProfessionalsMapProps {
  professionals: NearbyProfessional[];
  userLatitude: number;
  userLongitude: number;
  selectedId: string | null;
  onSelectProfessional: (id: string | null) => void;
}

export function ProfessionalsMap({
  professionals,
  userLatitude,
  userLongitude,
  selectedId,
  onSelectProfessional,
}: ProfessionalsMapProps) {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["28%", "55%"], []);

  const selected = professionals.find((p) => p.id === selectedId) ?? null;

  const handleMarkerPress = useCallback(
    (id: string) => {
      onSelectProfessional(id);
      bottomSheetRef.current?.snapToIndex(0);
    },
    [onSelectProfessional]
  );

  const handleSheetClose = useCallback(() => {
    onSelectProfessional(null);
  }, [onSelectProfessional]);

  if (!mapsAvailable) {
    return (
      <View style={styles.unavailable}>
        <Ionicons name="map-outline" size={40} color={COLORS.textMuted} />
        <Text style={styles.unavailableTitle}>Carte indisponible en Expo Go</Text>
        <Text style={styles.unavailableText}>
          Utilisez l'onglet Liste pour voir les professionnels.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: userLatitude,
          longitude: userLongitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        <Circle
          center={{ latitude: userLatitude, longitude: userLongitude }}
          radius={5000}
          fillColor="rgba(108,99,255,0.06)"
          strokeColor="rgba(108,99,255,0.2)"
          strokeWidth={1}
        />

        {professionals
          .filter((p) => p.latitude != null && p.longitude != null)
          .map((p) => (
            <Marker
              key={p.id}
              coordinate={{ latitude: p.latitude!, longitude: p.longitude! }}
              onPress={() => handleMarkerPress(p.id)}
            >
              <View
                style={[
                  styles.marker,
                  {
                    backgroundColor:
                      selectedId === p.id
                        ? PROFESSION_COLORS[p.profession_type]
                        : COLORS.surface,
                    borderColor: PROFESSION_COLORS[p.profession_type],
                    transform: [{ scale: selectedId === p.id ? 1.15 : 1 }],
                  },
                ]}
              >
                <Text
                  style={[
                    styles.markerText,
                    {
                      color:
                        selectedId === p.id
                          ? "#FFF"
                          : PROFESSION_COLORS[p.profession_type],
                    },
                  ]}
                >
                  {p.hourly_rate}
                </Text>
              </View>
            </Marker>
          ))}
      </MapView>

      {professionals.length === 0 && (
        <View style={styles.emptyOverlay}>
          <View style={styles.emptyPill}>
            <Ionicons name="alert-circle-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>Aucun professionnel dans cette zone</Text>
          </View>
        </View>
      )}

      {selected && (
        <BottomSheet
          ref={bottomSheetRef}
          snapPoints={snapPoints}
          enablePanDownToClose
          onClose={handleSheetClose}
          backgroundStyle={styles.sheetBg}
          handleIndicatorStyle={styles.sheetHandle}
          index={0}
        >
          <BottomSheetView style={styles.sheetContent}>
            <ProfessionalCard professional={selected} />
          </BottomSheetView>
        </BottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  unavailable: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
    backgroundColor: COLORS.surfaceSecondary,
  },
  unavailableTitle: {
    fontSize: FONT_SIZES.base,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  unavailableText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  marker: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: { elevation: 4 },
    }),
  },
  markerText: { fontSize: FONT_SIZES.xs, fontWeight: "800" },
  emptyOverlay: {
    position: "absolute",
    top: 16,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  emptyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, fontWeight: "500" },
  sheetBg: { backgroundColor: COLORS.surface, borderRadius: 24 },
  sheetHandle: { backgroundColor: COLORS.border, width: 40 },
  sheetContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16 },
});

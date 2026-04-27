import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONT_SIZES, RADIUS, SIZES } from "@core/config/constants";
import {
  PROFESSION_LABELS,
  PROFESSION_EMOJIS,
  type SearchFilters,
} from "../types";
import type { ProfessionType } from "@shared/types/database";

const PROFESSION_TYPES: ProfessionType[] = [
  "veterinarian",
  "trainer",
  "groomer",
  "sitter",
  "walker",
  "insurance",
];

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChangeText,
  onClear,
  filters,
  onFilterChange,
  placeholder = "Rechercher un professionnel…",
}: SearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleFocus = () => {
    setIsFocused(true);
    Animated.spring(scaleAnim, { toValue: 1.02, useNativeDriver: true }).start();
  };
  const handleBlur = () => {
    setIsFocused(false);
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const toggleProfession = (type: ProfessionType) => {
    onFilterChange({
      ...filters,
      profession_type: filters.profession_type === type ? null : type,
    });
  };

  return (
    <View style={styles.container}>
      {/* Search input */}
      <Animated.View
        style={[
          styles.inputWrapper,
          isFocused && styles.inputWrapperFocused,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Ionicons
          name="search"
          size={20}
          color={isFocused ? COLORS.primary : COLORS.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          returnKeyType="search"
          autoCorrect={false}
        />
        {value.length > 0 && (
          <TouchableOpacity onPress={onClear} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* Profession filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {PROFESSION_TYPES.map((type) => {
          const active = filters.profession_type === type;
          return (
            <TouchableOpacity
              key={type}
              onPress={() => toggleProfession(type)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={styles.chipEmoji}>{PROFESSION_EMOJIS[type]}</Text>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {PROFESSION_LABELS[type]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: SIZES.md,
    height: 50,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  inputWrapperFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  searchIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: { padding: 4 },
  chipsScroll: { paddingHorizontal: 2, gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipEmoji: { fontSize: 14 },
  chipText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  chipTextActive: { color: "#FFFFFF" },
});

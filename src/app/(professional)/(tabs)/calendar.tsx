import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useProfessionalBookings } from "@features/booking/hooks/useBooking";
import { Avatar } from "@shared/components/ui/Avatar";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import {
  STATUS_LABELS, STATUS_COLORS, formatMAD, type BookingWithDetails,
} from "@features/booking/types";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const MONTHS = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function toYMD(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function BookingDayCard({ booking }: { booking: BookingWithDetails }) {
  const statusColor = STATUS_COLORS[booking.status];
  const ownerName = booking.users?.full_name ?? "—";
  const petName = booking.pets?.name ?? "—";
  const petSpecies = booking.pets?.species ?? "Autre";
  const d = new Date(booking.scheduled_at);
  const timeStr = d.toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" });

  return (
    <View style={[bdc.card, { borderLeftColor: statusColor }]}>
      <View style={bdc.timeCol}>
        <Text style={bdc.time}>{timeStr}</Text>
        <Text style={bdc.duration}>{booking.duration_minutes}min</Text>
      </View>
      <View style={bdc.info}>
        <Text style={bdc.service}>{booking.service_type}</Text>
        <Text style={bdc.owner}>
          {PET_EMOJIS[petSpecies] ?? "🐾"} {petName} · {ownerName}
        </Text>
      </View>
      <View style={[bdc.statusDot, { backgroundColor: statusColor }]} />
    </View>
  );
}

const bdc = StyleSheet.create({
  card: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
    borderLeftWidth: 3, padding: 12, marginBottom: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  timeCol: { alignItems: "center", minWidth: 44 },
  time: { fontSize: FONT_SIZES.xs, fontWeight: "800", color: COLORS.textPrimary },
  duration: { fontSize: 10, color: COLORS.textMuted, marginTop: 1 },
  info: { flex: 1 },
  service: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textPrimary },
  owner: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
});

export default function CalendarScreen() {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(toYMD(today));
  const [refreshing, setRefreshing] = useState(false);

  const { data: bookings = [], refetch } = useProfessionalBookings();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Map date string → bookings on that date
  const bookingsByDate = useMemo(() => {
    const map: Record<string, BookingWithDetails[]> = {};
    bookings.forEach((b) => {
      const key = toYMD(new Date(b.scheduled_at));
      if (!map[key]) map[key] = [];
      map[key].push(b);
    });
    return map;
  }, [bookings]);

  const selectedBookings = bookingsByDate[selectedDate] ?? [];

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1);
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const toISO = (day: number) => {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${viewYear}-${m}-${d}`;
  };

  const isToday = (day: number) =>
    viewYear === today.getFullYear() &&
    viewMonth === today.getMonth() &&
    day === today.getDate();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mon agenda</Text>
      </View>

      {/* Month nav */}
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{MONTHS[viewMonth]} {viewYear}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={styles.weekDay}>{d}</Text>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={styles.grid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`e-${idx}`} style={styles.cell} />;
          const iso = toISO(day);
          const dayBookings = bookingsByDate[iso] ?? [];
          const isSelected = iso === selectedDate;
          const today_ = isToday(day);
          return (
            <TouchableOpacity
              key={iso}
              onPress={() => setSelectedDate(iso)}
              style={[
                styles.cell,
                today_ && !isSelected && styles.cellToday,
                isSelected && styles.cellSelected,
              ]}
            >
              <Text style={[
                styles.dayNum,
                today_ && !isSelected && styles.dayNumToday,
                isSelected && styles.dayNumSelected,
              ]}>
                {day}
              </Text>
              {/* Status dots */}
              <View style={styles.dotsRow}>
                {dayBookings.slice(0, 3).map((b) => (
                  <View
                    key={b.id}
                    style={[styles.dot, { backgroundColor: STATUS_COLORS[b.status] }]}
                  />
                ))}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected day bookings */}
      <View style={styles.dayHeader}>
        <Text style={styles.dayTitle}>
          {new Date(selectedDate + "T12:00:00").toLocaleDateString("fr-MA", {
            weekday: "long", day: "numeric", month: "long",
          })}
        </Text>
        <Text style={styles.dayCount}>
          {selectedBookings.length} prestation{selectedBookings.length !== 1 ? "s" : ""}
        </Text>
      </View>

      <FlatList
        data={selectedBookings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <BookingDayCard booking={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyDay}>
            <Text style={styles.emptyDayText}>Aucune prestation ce jour</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, paddingBottom: SIZES.sm,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  title: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  monthNav: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.lg, paddingVertical: SIZES.sm,
  },
  navBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  monthTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  weekRow: {
    flexDirection: "row", paddingHorizontal: SIZES.md,
    paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  weekDay: {
    flex: 1, textAlign: "center",
    fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "600",
  },
  grid: {
    flexDirection: "row", flexWrap: "wrap", paddingHorizontal: SIZES.md,
    paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  cell: {
    width: `${100 / 7}%`, aspectRatio: 0.85,
    alignItems: "center", justifyContent: "center", borderRadius: RADIUS.sm,
    paddingVertical: 2,
  },
  cellToday: { borderWidth: 1.5, borderColor: COLORS.primary },
  cellSelected: { backgroundColor: COLORS.primary },
  dayNum: { fontSize: FONT_SIZES.sm, fontWeight: "500", color: COLORS.textPrimary },
  dayNumToday: { color: COLORS.primary, fontWeight: "800" },
  dayNumSelected: { color: "#FFF", fontWeight: "800" },
  dotsRow: { flexDirection: "row", gap: 2, marginTop: 2, height: 5 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  dayHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.lg, paddingVertical: SIZES.sm,
    backgroundColor: COLORS.surfaceSecondary,
  },
  dayTitle: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary, textTransform: "capitalize" },
  dayCount: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  list: { padding: SIZES.md, paddingBottom: SIZES.xxl },
  emptyDay: { paddingTop: SIZES.lg, alignItems: "center" },
  emptyDayText: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
});

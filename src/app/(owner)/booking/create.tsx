import React, { useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Animated,
  Platform,
  Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
let StripeProvider: React.ComponentType<{ publishableKey: string; children: React.ReactNode }> | null = null;
try {
  StripeProvider = require("@stripe/stripe-react-native").StripeProvider;
} catch {
  StripeProvider = null;
}
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import { useBookingStore } from "@features/booking/store/bookingStore";
import { useCreateBooking } from "@features/booking/hooks/useBooking";
import { usePayment } from "@features/payments/hooks/usePayment";
import { scheduleBookingReminder, sendLocalNotification } from "@features/notifications/hooks/useNotifications";
import { Avatar } from "@shared/components/ui/Avatar";
import { Button } from "@shared/components/ui/Button";
import { Card } from "@shared/components/ui/Card";
import {
  COLORS, FONT_SIZES, SIZES, RADIUS,
  STRIPE_PUBLISHABLE_KEY,
} from "@core/config/constants";
import { DURATION_OPTIONS, calcPrice, formatMAD, type BookingDraft } from "@features/booking/types";
import { PROFESSION_LABELS } from "@features/search/types";
import type { PetRow, ProfessionType } from "@shared/types/database";

const { width: SCREEN_W } = Dimensions.get("window");

// ── Step indicator ─────────────────────────────────────────────────────────────
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={si.row}>
      {Array.from({ length: total }).map((_, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={i}>
            <View style={[si.circle, done && si.circleDone, active && si.circleActive]}>
              {done ? (
                <Ionicons name="checkmark" size={12} color="#FFF" />
              ) : (
                <Text style={[si.num, active && si.numActive]}>{i + 1}</Text>
              )}
            </View>
            {i < total - 1 && (
              <View style={[si.line, (done || active) && si.lineActive]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const si = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 0 },
  circle: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  circleDone: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  circleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  num: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: COLORS.textMuted },
  numActive: { color: "#FFF" },
  line: { flex: 1, height: 2, backgroundColor: COLORS.border, maxWidth: 60 },
  lineActive: { backgroundColor: COLORS.primary },
});

// ── Mini Calendar ──────────────────────────────────────────────────────────────
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

function MiniCalendar({
  selectedDate,
  onSelect,
}: {
  selectedDate: string | null;
  onSelect: (d: string) => void;
}) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Monday=0 offset
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // pad to full week rows
  while (cells.length % 7 !== 0) cells.push(null);

  const toISO = (day: number) => {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${viewYear}-${m}-${d}`;
  };

  const isPast = (day: number) => {
    const d = new Date(viewYear, viewMonth, day, 23, 59);
    return d < today;
  };

  return (
    <View style={cal.container}>
      {/* Nav */}
      <View style={cal.navRow}>
        <TouchableOpacity onPress={prevMonth} style={cal.navBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={cal.monthTitle}>{MONTHS[viewMonth]} {viewYear}</Text>
        <TouchableOpacity onPress={nextMonth} style={cal.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
      {/* Weekday headers */}
      <View style={cal.weekRow}>
        {WEEKDAYS.map(d => (
          <Text key={d} style={cal.weekDay}>{d}</Text>
        ))}
      </View>
      {/* Days grid */}
      <View style={cal.grid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`empty-${idx}`} style={cal.cell} />;
          const iso = toISO(day);
          const isToday = viewYear === today.getFullYear() && viewMonth === today.getMonth() && day === today.getDate();
          const isSelected = iso === selectedDate;
          const past = isPast(day);
          return (
            <TouchableOpacity
              key={iso}
              onPress={() => !past && onSelect(iso)}
              disabled={past}
              style={[
                cal.cell,
                isToday && !isSelected && cal.cellToday,
                isSelected && cal.cellSelected,
                past && cal.cellPast,
              ]}
            >
              <Text style={[
                cal.dayNum,
                isToday && !isSelected && cal.dayToday,
                isSelected && cal.daySelected,
                past && cal.dayPast,
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const cal = StyleSheet.create({
  container: { gap: 8 },
  navRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  monthTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  weekRow: { flexDirection: "row" },
  weekDay: {
    flex: 1, textAlign: "center",
    fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "600",
    paddingBottom: 4,
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.full,
  },
  cellToday: { borderWidth: 1.5, borderColor: COLORS.primary },
  cellSelected: { backgroundColor: COLORS.primary },
  cellPast: {},
  dayNum: { fontSize: FONT_SIZES.sm, fontWeight: "500", color: COLORS.textPrimary },
  dayToday: { color: COLORS.primary, fontWeight: "700" },
  daySelected: { color: "#FFF", fontWeight: "700" },
  dayPast: { color: COLORS.textMuted },
});

// ── Time slots ─────────────────────────────────────────────────────────────────
function generateTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 8; h < 20; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}
const TIME_SLOTS = generateTimeSlots();

// ── Main component ─────────────────────────────────────────────────────────────
export default function BookingCreateScreen() {
  const params = useLocalSearchParams<{
    professionalId: string;
    professionalName: string;
    professionType: string;
    hourlyRate: string;
    services: string;
    avatarUrl: string;
  }>();

  const { user } = useAuthStore();
  const { draft, setDraftField } = useBookingStore();
  const createBooking = useCreateBooking();
  const { pay, isLoading: payLoading } = usePayment();

  const [step, setStep] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const professionalId = params.professionalId;
  const professionalName = params.professionalName ?? "";
  const professionType = (params.professionType ?? "") as ProfessionType;
  const hourlyRate = parseFloat(params.hourlyRate ?? "0");
  const services: string[] = params.services ? JSON.parse(params.services) : [];
  const avatarUrl = params.avatarUrl ?? null;

  // Load owner's pets
  const { data: pets = [] } = useQuery<PetRow[]>({
    queryKey: ["pets", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await (supabase as any)
        .from("pets")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });
      return (data ?? []) as PetRow[];
    },
    enabled: !!user?.id,
  });

  const goToStep = (next: number) => {
    Animated.timing(slideAnim, {
      toValue: -SCREEN_W * (next - step),
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      slideAnim.setValue(0);
      setStep(next);
    });
  };

  const goNext = () => {
    if (step === 0) {
      if (!draft.petId) { Alert.alert("Validation", "Veuillez sélectionner un animal."); return; }
      if (!draft.serviceType) { Alert.alert("Validation", "Veuillez sélectionner un service."); return; }
    }
    if (step === 1) {
      if (!draft.scheduledDate) { Alert.alert("Validation", "Veuillez choisir une date."); return; }
      if (!draft.scheduledTime) { Alert.alert("Validation", "Veuillez choisir un horaire."); return; }
    }
    goToStep(step + 1);
  };

  const goBack = () => {
    if (step === 0) { router.back(); return; }
    goToStep(step - 1);
  };

  const scheduledISO = draft.scheduledDate && draft.scheduledTime
    ? `${draft.scheduledDate}T${draft.scheduledTime}:00`
    : null;

  const totalPrice = calcPrice(hourlyRate, draft.durationMinutes);

  const handleConfirm = async () => {
    if (!scheduledISO || !draft.petId) return;

    const result = await pay(totalPrice, {
      professional_id: professionalId,
      service_type: draft.serviceType,
    });

    if (!result.success) {
      if (result.error !== "Paiement annulé") {
        Alert.alert("Erreur de paiement", result.error ?? "Réessayez.");
      }
      return;
    }

    try {
      const booking = await createBooking.mutateAsync({
        professional_id: professionalId,
        pet_id: draft.petId,
        service_type: draft.serviceType,
        scheduled_at: scheduledISO,
        duration_minutes: draft.durationMinutes,
        total_price: totalPrice,
        notes: draft.notes.trim() || undefined,
      });

      await scheduleBookingReminder(booking);
      await sendLocalNotification(
        "Réservation confirmée !",
        `Votre réservation avec ${professionalName} est enregistrée.`,
        { bookingId: booking.id }
      );

      router.replace(`/(owner)/booking/${booking.id}` as any);
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    }
  };

  const STEP_TITLES = ["Animal & Service", "Date & Horaire", "Confirmation"];

  const content = (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Réserver</Text>
            <Text style={styles.headerSub}>{STEP_TITLES[step]}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Step indicator */}
        <View style={styles.stepBar}>
          <StepIndicator current={step} total={3} />
        </View>

        {/* Professional mini-card */}
        <View style={styles.proCard}>
          <Avatar uri={avatarUrl} name={professionalName} size="sm" />
          <View style={{ flex: 1 }}>
            <Text style={styles.proName}>{professionalName}</Text>
            <Text style={styles.proType}>{PROFESSION_LABELS[professionType]}</Text>
          </View>
          <Text style={styles.proRate}>{hourlyRate} MAD/h</Text>
        </View>

        {/* Step content */}
        <Animated.View style={[styles.stepContent, { transform: [{ translateX: slideAnim }] }]}>
          {step === 0 && (
            <Step1
              pets={pets}
              services={services}
              selectedPetId={draft.petId}
              selectedService={draft.serviceType}
              onPetSelect={(id) => setDraftField("petId", id)}
              onServiceSelect={(s) => setDraftField("serviceType", s)}
            />
          )}
          {step === 1 && (
            <Step2
              selectedDate={draft.scheduledDate}
              selectedTime={draft.scheduledTime}
              duration={draft.durationMinutes}
              onDateSelect={(d) => setDraftField("scheduledDate", d)}
              onTimeSelect={(t) => setDraftField("scheduledTime", t)}
              onDurationChange={(d) => setDraftField("durationMinutes", d)}
            />
          )}
          {step === 2 && (
            <Step3
              professionalName={professionalName}
              avatarUrl={avatarUrl}
              pets={pets}
              draft={draft}
              totalPrice={totalPrice}
              scheduledISO={scheduledISO}
              onNotesChange={(n) => setDraftField("notes", n)}
            />
          )}
        </Animated.View>

        {/* Footer actions */}
        <View style={styles.footer}>
          <SafeAreaView edges={["bottom"]}>
            {step < 2 ? (
              <Button
                title={step === 1 ? "Vérifier la réservation" : "Continuer"}
                onPress={goNext}
                fullWidth
                size="lg"
              />
            ) : (
              <View style={styles.confirmFooter}>
                <View>
                  <Text style={styles.totalLabel}>Total à payer</Text>
                  <Text style={styles.totalPrice}>{formatMAD(totalPrice)}</Text>
                </View>
                <Button
                  title="Confirmer et payer"
                  onPress={handleConfirm}
                  loading={createBooking.isPending || payLoading}
                  style={styles.confirmBtn}
                  size="md"
                />
              </View>
            )}
          </SafeAreaView>
        </View>
      </SafeAreaView>
  );

  if (StripeProvider && STRIPE_PUBLISHABLE_KEY) {
    return <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>{content}</StripeProvider>;
  }
  return content;
}

// ── Step 1: Pet + Service ──────────────────────────────────────────────────────
function Step1({
  pets,
  services,
  selectedPetId,
  selectedService,
  onPetSelect,
  onServiceSelect,
}: {
  pets: PetRow[];
  services: string[];
  selectedPetId: string | null;
  selectedService: string;
  onPetSelect: (id: string) => void;
  onServiceSelect: (s: string) => void;
}) {
  const PET_EMOJIS: Record<string, string> = {
    Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <Text style={styles.sectionTitle}>Choisissez un animal</Text>
      {pets.length === 0 ? (
        <Card padding="lg">
          <Text style={styles.emptyText}>
            Aucun animal enregistré.{"\n"}Ajoutez-en un dans votre profil.
          </Text>
          <Button
            title="Ajouter un animal"
            onPress={() => router.push("/(owner)/pet/add" as any)}
            variant="outline"
            size="sm"
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : (
        pets.map((pet) => (
          <TouchableOpacity
            key={pet.id}
            onPress={() => onPetSelect(pet.id)}
            style={[styles.petCard, selectedPetId === pet.id && styles.petCardSelected]}
            activeOpacity={0.85}
          >
            <View style={styles.petEmojiBg}>
              <Text style={styles.petEmoji}>{PET_EMOJIS[pet.species] ?? "🐾"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.petName}>{pet.name}</Text>
              <Text style={styles.petDetails}>
                {pet.species}{pet.breed ? ` · ${pet.breed}` : ""}{pet.age ? ` · ${pet.age} ans` : ""}
              </Text>
            </View>
            {selectedPetId === pet.id && (
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        ))
      )}

      <Text style={[styles.sectionTitle, { marginTop: SIZES.lg }]}>Type de service</Text>
      <View style={styles.servicesGrid}>
        {services.map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => onServiceSelect(s)}
            style={[styles.serviceChip, selectedService === s && styles.serviceChipActive]}
          >
            <Text style={[styles.serviceChipText, selectedService === s && styles.serviceChipTextActive]}>
              {s}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

// ── Step 2: Date + Time + Duration ─────────────────────────────────────────────
function Step2({
  selectedDate,
  selectedTime,
  duration,
  onDateSelect,
  onTimeSelect,
  onDurationChange,
}: {
  selectedDate: string | null;
  selectedTime: string | null;
  duration: number;
  onDateSelect: (d: string) => void;
  onTimeSelect: (t: string) => void;
  onDurationChange: (d: number) => void;
}) {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <Text style={styles.sectionTitle}>Choisissez une date</Text>
      <Card padding="md">
        <MiniCalendar selectedDate={selectedDate} onSelect={onDateSelect} />
      </Card>

      <Text style={[styles.sectionTitle, { marginTop: SIZES.lg }]}>Horaire</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timeSlotsRow}>
        {TIME_SLOTS.map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => onTimeSelect(t)}
            style={[styles.timeSlot, selectedTime === t && styles.timeSlotActive]}
          >
            <Text style={[styles.timeSlotText, selectedTime === t && styles.timeSlotTextActive]}>
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={[styles.sectionTitle, { marginTop: SIZES.lg }]}>Durée</Text>
      <View style={styles.durationRow}>
        {DURATION_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onDurationChange(opt.value)}
            style={[styles.durationChip, duration === opt.value && styles.durationChipActive]}
          >
            <Text style={[styles.durationText, duration === opt.value && styles.durationTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

// ── Step 3: Review & Confirm ───────────────────────────────────────────────────
function Step3({
  professionalName,
  avatarUrl,
  pets,
  draft,
  totalPrice,
  scheduledISO,
  onNotesChange,
}: {
  professionalName: string;
  avatarUrl: string | null;
  pets: PetRow[];
  draft: BookingDraft;
  totalPrice: number;
  scheduledISO: string | null;
  onNotesChange: (n: string) => void;
}) {
  const pet = pets.find((p) => p.id === draft.petId);
  const date = scheduledISO ? new Date(scheduledISO) : null;

  const dateStr = date
    ? date.toLocaleDateString("fr-MA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "—";
  const timeStr = date
    ? date.toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" })
    : "—";

  const durationLabel = DURATION_OPTIONS.find(d => d.value === draft.durationMinutes)?.label ?? "—";

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <Text style={styles.sectionTitle}>Résumé de la réservation</Text>

      <Card padding="md" style={styles.summaryCard}>
        {/* Professional */}
        <View style={styles.summaryRow}>
          <Ionicons name="person-circle-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Professionnel</Text>
          <View style={styles.summaryRight}>
            <Avatar uri={avatarUrl} name={professionalName} size="xs" />
            <Text style={styles.summaryValue}>{professionalName}</Text>
          </View>
        </View>
        <View style={styles.divider} />

        {/* Pet */}
        <View style={styles.summaryRow}>
          <Ionicons name="paw-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Animal</Text>
          <Text style={styles.summaryValue}>{pet?.name ?? "—"}</Text>
        </View>
        <View style={styles.divider} />

        {/* Service */}
        <View style={styles.summaryRow}>
          <Ionicons name="briefcase-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Service</Text>
          <Text style={styles.summaryValue}>{draft.serviceType || "—"}</Text>
        </View>
        <View style={styles.divider} />

        {/* Date */}
        <View style={styles.summaryRow}>
          <Ionicons name="calendar-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Date</Text>
          <Text style={styles.summaryValue}>{dateStr}</Text>
        </View>
        <View style={styles.divider} />

        {/* Time */}
        <View style={styles.summaryRow}>
          <Ionicons name="time-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Heure</Text>
          <Text style={styles.summaryValue}>{timeStr}</Text>
        </View>
        <View style={styles.divider} />

        {/* Duration */}
        <View style={styles.summaryRow}>
          <Ionicons name="hourglass-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.summaryLabel}>Durée</Text>
          <Text style={styles.summaryValue}>{durationLabel}</Text>
        </View>
        <View style={styles.divider} />

        {/* Price */}
        <View style={styles.summaryRow}>
          <Ionicons name="cash-outline" size={18} color={COLORS.primary} />
          <Text style={[styles.summaryLabel, { color: COLORS.primary }]}>Total</Text>
          <Text style={styles.summaryTotal}>{formatMAD(totalPrice)}</Text>
        </View>
      </Card>

      {/* Notes */}
      <Text style={[styles.sectionTitle, { marginTop: SIZES.lg }]}>Notes pour le professionnel</Text>
      <TextInput
        value={draft.notes}
        onChangeText={onNotesChange}
        style={styles.notesInput}
        placeholder="Allergies, instructions particulières…"
        placeholderTextColor={COLORS.textMuted}
        multiline
        numberOfLines={3}
      />

      <View style={styles.paymentNote}>
        <Ionicons name="lock-closed" size={14} color={COLORS.success} />
        <Text style={styles.paymentNoteText}>
          Paiement sécurisé par Stripe — vos données bancaires sont protégées
        </Text>
      </View>
    </ScrollView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.md, paddingVertical: SIZES.sm,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { alignItems: "center" },
  headerTitle: { fontSize: FONT_SIZES.base, fontWeight: "800", color: COLORS.textPrimary },
  headerSub: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 1 },
  stepBar: {
    backgroundColor: COLORS.surface, paddingVertical: SIZES.sm, paddingHorizontal: SIZES.lg,
  },
  proCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SIZES.lg, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  proName: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  proType: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  proRate: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.primary },
  stepContent: { flex: 1 },
  scrollPad: { padding: SIZES.lg, gap: 12, paddingBottom: SIZES.xl },
  sectionTitle: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  // Pet cards
  petCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    padding: SIZES.md, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 8,
  },
  petCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  petEmojiBg: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: COLORS.surfaceTertiary, alignItems: "center", justifyContent: "center",
  },
  petEmoji: { fontSize: 22 },
  petName: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  petDetails: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 1 },
  emptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 },
  // Services grid
  servicesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  serviceChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full,
    borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  serviceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceChipText: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textSecondary },
  serviceChipTextActive: { color: "#FFF" },
  // Time slots
  timeSlotsRow: { gap: 8, paddingVertical: 4 },
  timeSlot: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  timeSlotActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  timeSlotText: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textSecondary },
  timeSlotTextActive: { color: "#FFF" },
  // Duration
  durationRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  durationChip: {
    flex: 1, minWidth: 80, paddingVertical: 12, borderRadius: RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  durationChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  durationText: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textSecondary },
  durationTextActive: { color: "#FFF" },
  // Summary card
  summaryCard: { gap: 0 },
  summaryRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: 12,
    gap: 10,
  },
  summaryRight: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: "auto" },
  summaryLabel: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, flex: 1 },
  summaryValue: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textPrimary },
  summaryTotal: { fontSize: FONT_SIZES.lg, fontWeight: "900", color: COLORS.primary },
  divider: { height: 1, backgroundColor: "#F3F4F6" },
  // Notes
  notesInput: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: RADIUS.lg,
    paddingHorizontal: SIZES.md, paddingTop: 12, paddingBottom: 12,
    fontSize: FONT_SIZES.sm, color: COLORS.textPrimary,
    backgroundColor: COLORS.surface, height: 90, textAlignVertical: "top",
  },
  paymentNote: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#DCFCE7", borderRadius: RADIUS.md,
    padding: SIZES.sm, marginTop: 4,
  },
  paymentNoteText: { fontSize: FONT_SIZES.xs, color: "#15803D", flex: 1, lineHeight: 16 },
  // Footer
  footer: {
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: "#F3F4F6",
    paddingHorizontal: SIZES.lg, paddingTop: SIZES.md,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 12 },
      android: { elevation: 8 },
    }),
  },
  confirmFooter: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12,
  },
  totalLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  totalPrice: { fontSize: FONT_SIZES.xl, fontWeight: "900", color: COLORS.primary },
  confirmBtn: { flex: 1 },
});

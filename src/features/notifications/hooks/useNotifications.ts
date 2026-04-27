import { useEffect, useRef } from "react";
import * as ExpoNotifications from "expo-notifications";
import { router } from "expo-router";
import type { BookingWithDetails } from "@features/booking/types";

ExpoNotifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status } = await ExpoNotifications.requestPermissionsAsync();
  return status === "granted";
}

export async function scheduleBookingReminder(
  booking: BookingWithDetails
): Promise<string | null> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return null;

  const scheduledAt = new Date(booking.scheduled_at);
  const reminderAt = new Date(scheduledAt.getTime() - 60 * 60 * 1000); // 1h before

  if (reminderAt <= new Date()) return null;

  const id = await ExpoNotifications.scheduleNotificationAsync({
    content: {
      title: "Rappel de réservation",
      body: `Votre rendez-vous dans 1 heure — ${booking.service_type}`,
      data: { bookingId: booking.id },
    },
    trigger: { type: ExpoNotifications.SchedulableTriggerInputTypes.DATE, date: reminderAt },
  });
  return id;
}

export async function sendLocalNotification(title: string, body: string, data?: Record<string, string>) {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;
  await ExpoNotifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: null,
  });
}

export function useNotificationListener() {
  const responseListener = useRef<ExpoNotifications.EventSubscription | null>(null);

  useEffect(() => {
    responseListener.current = ExpoNotifications.addNotificationResponseReceivedListener(
      (response) => {
        const bookingId = response.notification.request.content.data?.bookingId as string | undefined;
        if (bookingId) {
          router.push(`/(owner)/booking/${bookingId}` as any);
        }
      }
    );
    return () => {
      responseListener.current?.remove();
    };
  }, []);
}

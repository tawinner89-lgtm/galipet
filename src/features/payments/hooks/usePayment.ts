import { useState } from "react";
import { Alert } from "react-native";
import { supabase } from "@core/lib/supabase";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@core/config/constants";

let useStripe: (() => { initPaymentSheet: any; presentPaymentSheet: any }) | null = null;
try {
  useStripe = require("@stripe/stripe-react-native").useStripe;
} catch {
  useStripe = null;
}

interface PaymentResult {
  success: boolean;
  error?: string;
}

export function usePayment() {
  const stripe = useStripe ? useStripe() : null;
  const [isLoading, setIsLoading] = useState(false);

  const pay = async (
    amountMAD: number,
    metadata?: Record<string, string>
  ): Promise<PaymentResult> => {
    if (!stripe) {
      Alert.alert(
        "Paiement indisponible",
        "Le paiement Stripe n'est pas disponible en Expo Go. Utilisez un build de développement."
      );
      return { success: false, error: "Stripe indisponible en Expo Go" };
    }

    if (!supabase) {
      return { success: false, error: "Configuration manquante" };
    }

    setIsLoading(true);
    try {
      const {
        data: { session },
      } = await (supabase as any).auth.getSession();
      const token = session?.access_token;

      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/create-payment-intent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            apikey: SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            amount: Math.round(amountMAD * 100),
            currency: "mad",
            metadata,
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error ?? "Échec de la création du paiement");
      }

      const { client_secret } = await response.json();

      const initResult = await stripe.initPaymentSheet({
        paymentIntentClientSecret: client_secret,
        merchantDisplayName: "Gali'Pet",
        defaultBillingDetails: { address: { country: "MA" } },
        style: "alwaysLight",
      });
      if (initResult.error) throw new Error(initResult.error.message);

      const presentResult = await stripe.presentPaymentSheet();
      if (presentResult.error) {
        if (presentResult.error.code === "Canceled") {
          return { success: false, error: "Paiement annulé" };
        }
        throw new Error(presentResult.error.message);
      }

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    } finally {
      setIsLoading(false);
    }
  };

  return { pay, isLoading };
}

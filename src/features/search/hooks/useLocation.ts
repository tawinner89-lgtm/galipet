import { useState, useEffect } from "react";
import * as Location from "expo-location";

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  error: string | null;
  isLoading: boolean;
}

export function useLocation() {
  const [state, setState] = useState<LocationState>({
    latitude: null,
    longitude: null,
    error: null,
    isLoading: true,
  });

  useEffect(() => {
    let mounted = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (mounted) {
          setState((s) => ({
            ...s,
            error: "Permission de localisation refusée",
            isLoading: false,
          }));
        }
        return;
      }

      try {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (mounted) {
          setState({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            error: null,
            isLoading: false,
          });
        }
      } catch {
        if (mounted) {
          setState((s) => ({
            ...s,
            error: "Impossible d'obtenir la position",
            isLoading: false,
          }));
        }
      }
    })();

    return () => { mounted = false; };
  }, []);

  return state;
}

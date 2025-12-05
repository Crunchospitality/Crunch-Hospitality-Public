import { useCallback } from "react";

type HapticStyle = "light" | "medium" | "heavy" | "selection" | "success" | "warning" | "error";

export function useHaptic() {
  const triggerHaptic = useCallback((style: HapticStyle = "light") => {
    if (typeof window === "undefined") return;

    try {
      if ("Capacitor" in window && (window as any).Capacitor?.isNativePlatform?.()) {
        const { Haptics, ImpactStyle, NotificationType } = (window as any).Capacitor.Plugins;
        
        if (Haptics) {
          switch (style) {
            case "light":
              Haptics.impact({ style: ImpactStyle.Light });
              break;
            case "medium":
              Haptics.impact({ style: ImpactStyle.Medium });
              break;
            case "heavy":
              Haptics.impact({ style: ImpactStyle.Heavy });
              break;
            case "selection":
              Haptics.selectionStart();
              Haptics.selectionEnd();
              break;
            case "success":
              Haptics.notification({ type: NotificationType.Success });
              break;
            case "warning":
              Haptics.notification({ type: NotificationType.Warning });
              break;
            case "error":
              Haptics.notification({ type: NotificationType.Error });
              break;
          }
        }
      } else if ("vibrate" in navigator) {
        const durations: Record<HapticStyle, number | number[]> = {
          light: 10,
          medium: 20,
          heavy: 30,
          selection: 5,
          success: [10, 50, 10],
          warning: [20, 50, 20],
          error: [30, 50, 30, 50, 30],
        };
        navigator.vibrate(durations[style]);
      }
    } catch (e) {
      // Haptic feedback not available, fail silently
    }
  }, []);

  const impactLight = useCallback(() => triggerHaptic("light"), [triggerHaptic]);
  const impactMedium = useCallback(() => triggerHaptic("medium"), [triggerHaptic]);
  const impactHeavy = useCallback(() => triggerHaptic("heavy"), [triggerHaptic]);
  const selection = useCallback(() => triggerHaptic("selection"), [triggerHaptic]);
  const success = useCallback(() => triggerHaptic("success"), [triggerHaptic]);
  const warning = useCallback(() => triggerHaptic("warning"), [triggerHaptic]);
  const error = useCallback(() => triggerHaptic("error"), [triggerHaptic]);

  return {
    triggerHaptic,
    impactLight,
    impactMedium,
    impactHeavy,
    selection,
    success,
    warning,
    error,
  };
}

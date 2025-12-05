import { useCallback, useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import type { HapticsPlugin as CapacitorHapticsPlugin } from '@capacitor/haptics';
import { ImpactStyle, NotificationType } from '@capacitor/haptics';

type HapticStyle = 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error';

declare global {
  interface Window {
    webkit?: {
      messageHandlers?: {
        haptics?: {
          postMessage: (message: { style: string }) => void;
        };
      };
    };
  }
}

export function useHapticFeedback() {
  const hapticsRef = useRef<CapacitorHapticsPlugin | null>(null);
  const isNativePlatform = typeof window !== 'undefined' && Capacitor.isNativePlatform();

  useEffect(() => {
    if (isNativePlatform) {
      import('@capacitor/haptics').then(({ Haptics }) => {
        hapticsRef.current = Haptics;
      }).catch(() => {
      });
    }
  }, [isNativePlatform]);

  const isNative = useCallback(() => {
    return isNativePlatform;
  }, [isNativePlatform]);

  const trigger = useCallback(async (style: HapticStyle = 'light') => {
    if (!isNativePlatform) return;

    try {
      const Haptics = hapticsRef.current;
      
      if (Haptics) {
        switch (style) {
          case 'light':
            await Haptics.impact({ style: ImpactStyle.Light });
            break;
          case 'medium':
            await Haptics.impact({ style: ImpactStyle.Medium });
            break;
          case 'heavy':
            await Haptics.impact({ style: ImpactStyle.Heavy });
            break;
          case 'selection':
            await Haptics.selectionChanged();
            break;
          case 'success':
            await Haptics.notification({ type: NotificationType.Success });
            break;
          case 'warning':
            await Haptics.notification({ type: NotificationType.Warning });
            break;
          case 'error':
            await Haptics.notification({ type: NotificationType.Error });
            break;
        }
      } else if (window.webkit?.messageHandlers?.haptics) {
        window.webkit.messageHandlers.haptics.postMessage({ style });
      }
    } catch {
    }
  }, [isNativePlatform]);

  const lightTap = useCallback(() => trigger('light'), [trigger]);
  const mediumTap = useCallback(() => trigger('medium'), [trigger]);
  const heavyTap = useCallback(() => trigger('heavy'), [trigger]);
  const selectionTap = useCallback(() => trigger('selection'), [trigger]);
  const successTap = useCallback(() => trigger('success'), [trigger]);
  const warningTap = useCallback(() => trigger('warning'), [trigger]);
  const errorTap = useCallback(() => trigger('error'), [trigger]);

  return {
    trigger,
    lightTap,
    mediumTap,
    heavyTap,
    selectionTap,
    successTap,
    warningTap,
    errorTap,
    isNative,
  };
}

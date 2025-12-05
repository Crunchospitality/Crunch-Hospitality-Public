import { useEffect, useCallback, useRef } from "react";
import { KeepAwake } from "@capacitor-community/keep-awake";
import { Capacitor } from "@capacitor/core";

export function useKeepAwake(isActive: boolean) {
  const isAwakeRef = useRef(false);
  const webWakeLockRef = useRef<any>(null);

  const acquireWakeLock = useCallback(async () => {
    if (isAwakeRef.current) return;
    
    try {
      if (Capacitor.isNativePlatform()) {
        await KeepAwake.keepAwake();
        isAwakeRef.current = true;
        console.log("[KeepAwake] Screen wake lock acquired (native)");
      } else {
        if ("wakeLock" in navigator) {
          try {
            const wakeLock = await (navigator as any).wakeLock.request("screen");
            webWakeLockRef.current = wakeLock;
            isAwakeRef.current = true;
            console.log("[KeepAwake] Web wake lock acquired");
            wakeLock.addEventListener("release", () => {
              console.log("[KeepAwake] Web wake lock released by system");
              webWakeLockRef.current = null;
              isAwakeRef.current = false;
            });
          } catch (err) {
            console.log("[KeepAwake] Web wake lock not available:", err);
          }
        }
      }
    } catch (error) {
      console.error("[KeepAwake] Failed to acquire wake lock:", error);
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    if (!isAwakeRef.current) return;
    
    try {
      if (Capacitor.isNativePlatform()) {
        await KeepAwake.allowSleep();
        isAwakeRef.current = false;
        console.log("[KeepAwake] Screen wake lock released (native)");
      } else {
        if (webWakeLockRef.current) {
          await webWakeLockRef.current.release();
          webWakeLockRef.current = null;
          isAwakeRef.current = false;
          console.log("[KeepAwake] Web wake lock released");
        }
      }
    } catch (error) {
      console.error("[KeepAwake] Failed to release wake lock:", error);
    }
  }, []);

  useEffect(() => {
    if (isActive) {
      acquireWakeLock();
    } else {
      releaseWakeLock();
    }

    return () => {
      releaseWakeLock();
    };
  }, [isActive, acquireWakeLock, releaseWakeLock]);

  return { isAwake: isAwakeRef.current };
}

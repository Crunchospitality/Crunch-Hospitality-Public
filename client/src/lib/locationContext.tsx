import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { translations, type TranslationKey } from "./translations";

export type LocationType = "costa-rica" | "florida";
export type LanguageType = "es" | "en";

interface LocationContextType {
  location: LocationType | null;
  language: LanguageType;
  setLocation: (location: LocationType) => void;
  clearLocation: () => void;
  t: (key: TranslationKey) => string;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<LocationType | null>(() => {
    const saved = localStorage.getItem("costa-spirits-location");
    return (saved as LocationType) || null;
  });

  const language: LanguageType = location === "costa-rica" ? "es" : "en";

  const setLocation = (newLocation: LocationType) => {
    setLocationState(newLocation);
    localStorage.setItem("costa-spirits-location", newLocation);
  };

  const clearLocation = () => {
    setLocationState(null);
    localStorage.removeItem("costa-spirits-location");
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || key;
  };

  useEffect(() => {
    if (location) {
      localStorage.setItem("costa-spirits-location", location);
    }
  }, [location]);

  return (
    <LocationContext.Provider value={{ location, language, setLocation, clearLocation, t }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error("useLocation must be used within a LocationProvider");
  }
  return context;
}

// Convenience hook for just translations
export function useTranslation() {
  const { t, language } = useLocation();
  return { t, language };
}

import { useState } from "react";
import { useLocation as useRouter } from "wouter";
import { useLocation } from "@/lib/locationContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";

export default function LocationSelection() {
  const [, navigate] = useRouter();
  const { setLocation } = useLocation();
  const [selectedLocation, setSelectedLocation] = useState<"costa-rica" | "florida" | null>(null);

  const handleContinue = () => {
    if (selectedLocation) {
      setLocation(selectedLocation);
      navigate("/");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <MapPin className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-3xl">Select Your Location</CardTitle>
          <CardTitle className="text-3xl text-muted-foreground">Selecciona Tu Ubicación</CardTitle>
          <CardDescription className="text-base mt-2">
            Choose your region to get started / Elige tu región para comenzar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setSelectedLocation("costa-rica")}
              data-testid="button-location-costa-rica"
              className={`p-6 rounded-lg border-2 transition-all hover-elevate active-elevate-2 ${
                selectedLocation === "costa-rica"
                  ? "border-primary bg-primary/5"
                  : "border-border"
              }`}
            >
              <div className="text-center space-y-2">
                <div className="text-4xl">🇨🇷</div>
                <div className="font-semibold text-xl">Costa Rica</div>
                <div className="text-sm text-muted-foreground">
                  Interfaz en Español
                </div>
              </div>
            </button>

            <button
              onClick={() => setSelectedLocation("florida")}
              data-testid="button-location-florida"
              className={`p-6 rounded-lg border-2 transition-all hover-elevate active-elevate-2 ${
                selectedLocation === "florida"
                  ? "border-primary bg-primary/5"
                  : "border-border"
              }`}
            >
              <div className="text-center space-y-2">
                <div className="text-4xl">🇺🇸</div>
                <div className="font-semibold text-xl">Florida</div>
                <div className="text-sm text-muted-foreground">
                  English Interface
                </div>
              </div>
            </button>
          </div>

          <Button
            onClick={handleContinue}
            disabled={!selectedLocation}
            className="w-full"
            size="lg"
            data-testid="button-continue"
          >
            Continue / Continuar
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

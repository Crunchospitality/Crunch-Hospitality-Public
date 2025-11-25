import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ChevronLeft, Sparkles, Loader2 } from "lucide-react";
import { Link, useLocation as useWouterLocation } from "wouter";
import DocumentUploadZone from "@/components/DocumentUploadZone";
import StepIndicator from "@/components/StepIndicator";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Upload() {
  const [, setWouterLocation] = useWouterLocation();
  const { toast } = useToast();
  const [accountName, setAccountName] = useState("");
  const [website, setWebsite] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [zone, setZone] = useState("");
  const [step, setStep] = useState(1);
  const [foodMenu, setFoodMenu] = useState<FileList | null>(null);
  const [cocktailMenu, setCocktailMenu] = useState<FileList | null>(null);
  const [additionalDocs, setAdditionalDocs] = useState<FileList | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("accountName", accountName);
      
      // Optional fields for enhanced BARSCAN V2 analysis
      if (website.trim()) {
        formData.append("website", website.trim());
      }
      if (instagram.trim()) {
        formData.append("instagram", instagram.trim());
      }
      if (facebook.trim()) {
        formData.append("facebook", facebook.trim());
      }
      if (zone.trim()) {
        formData.append("zone", zone.trim());
      }

      if (foodMenu?.[0]) {
        formData.append("foodMenu", foodMenu[0]);
      }
      if (cocktailMenu?.[0]) {
        formData.append("cocktailMenu", cocktailMenu[0]);
      }
      if (additionalDocs?.[0]) {
        formData.append("additionalDocs", additionalDocs[0]);
      }

      const response = await fetch("/api/visits/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to analyze menus");
      }

      return response.json();
    },
    onSuccess: (data) => {
      sessionStorage.setItem("latestVisit", JSON.stringify(data));
      setWouterLocation("/summary");
    },
    onError: () => {
      toast({
        title: "Analysis Failed",
        description: "There was an error analyzing the menus. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = () => {
    analyzeMutation.mutate();
  };

  const canProceed = accountName.trim() !== "" && (foodMenu || cocktailMenu);

  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">
              New Visit
            </h1>
            <p className="text-sm text-muted-foreground">Upload Menus</p>
          </div>
        </div>

        <StepIndicator
          currentStep={step}
          totalSteps={3}
          steps={["Account Info", "Upload Menus", "Generate"]}
        />
      </header>

      <main className="flex-1 overflow-auto">
        <div className="p-4 space-y-4">
          {step === 1 && (
            <Card className="p-6 space-y-4">
              <div>
                <label className="block mb-2 text-sm font-medium">
                  Account Name <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Enter account name"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  data-testid="input-account-name"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-muted-foreground">
                  Website <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="url"
                  placeholder="https://example.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  data-testid="input-website"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-muted-foreground">
                  Instagram <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="@username or URL"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  data-testid="input-instagram"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-muted-foreground">
                  Facebook <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="Page name or URL"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  data-testid="input-facebook"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-muted-foreground">
                  Zone <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="e.g., South FL, Central FL"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  data-testid="input-zone"
                />
              </div>

              <Button
                className="w-full"
                disabled={!accountName.trim()}
                onClick={() => setStep(2)}
                data-testid="button-continue-step1"
              >
                Continue
              </Button>
            </Card>
          )}

          {step === 2 && (
            <>
              <DocumentUploadZone
                title="Food Menu"
                description="Upload the client's current food menu"
                onUpload={(files) => setFoodMenu(files)}
              />

              <DocumentUploadZone
                title="Cocktail Menu"
                description="Upload the client's cocktail or beverage menu"
                onUpload={(files) => setCocktailMenu(files)}
              />

              <DocumentUploadZone
                title="Additional Documents (Optional)"
                description="Any other relevant documents"
                onUpload={(files) => setAdditionalDocs(files)}
              />

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep(1)}
                  data-testid="button-back-step2"
                >
                  Back
                </Button>
                <Button
                  className="flex-1"
                  disabled={!canProceed}
                  onClick={() => setStep(3)}
                  data-testid="button-continue-step2"
                >
                  Continue
                </Button>
              </div>
            </>
          )}

          {step === 3 && (
            <Card className="p-6">
              <div className="text-center mb-6">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-lg font-semibold mb-2">Ready to Generate</h2>
                <p className="text-sm text-muted-foreground">
                  We'll analyze the uploaded menus against your spirit catalog to
                  create personalized pitch recommendations
                </p>
              </div>

              <div className="bg-muted rounded-md p-4 mb-6 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Account:</span>
                  <span className="font-medium" data-testid="text-review-account">
                    {accountName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Food Menu:</span>
                  <span className="font-medium">{foodMenu ? "✓" : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cocktail Menu:</span>
                  <span className="font-medium">{cocktailMenu ? "✓" : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Additional Docs:</span>
                  <span className="font-medium">
                    {additionalDocs ? "✓" : "—"}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep(2)}
                  disabled={analyzeMutation.isPending}
                  data-testid="button-back-step3"
                >
                  Back
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleGenerate}
                  disabled={analyzeMutation.isPending}
                  data-testid="button-generate-summary"
                >
                  {analyzeMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Pitch
                    </>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

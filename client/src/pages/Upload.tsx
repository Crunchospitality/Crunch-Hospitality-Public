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
  const [cocktailMenu, setCocktailMenu] = useState<File[]>([]);
  const [wineList, setWineList] = useState<File[]>([]);
  const [foodMenu, setFoodMenu] = useState<File[]>([]);
  const [additionalDocs, setAdditionalDocs] = useState<File[]>([]);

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

      // Append all cocktail menu files (multiple pages supported)
      cocktailMenu.forEach((file) => {
        formData.append("cocktailMenu", file);
      });
      
      // Append all wine list files (multiple pages supported)
      wineList.forEach((file) => {
        formData.append("wineList", file);
      });
      
      // Append all food menu files (multiple pages supported)
      foodMenu.forEach((file) => {
        formData.append("foodMenu", file);
      });
      
      // Append all additional docs (multiple pages supported)
      additionalDocs.forEach((file) => {
        formData.append("additionalDocs", file);
      });

      const response = await fetch("/api/visits/analyze", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to analyze menus");
      }

      return response.json();
    },
    onSuccess: (data) => {
      sessionStorage.setItem("latestVisit", JSON.stringify(data));
      setWouterLocation("/summary");
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "There was an error analyzing the menus. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = () => {
    analyzeMutation.mutate();
  };

  const canProceed = accountName.trim() !== "" && (cocktailMenu.length > 0 || wineList.length > 0 || foodMenu.length > 0);

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              New Visit
            </h1>
            <p className="text-sm text-[#9CA3AF]">Upload Menus</p>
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
            <Card className="p-6 space-y-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
              <div>
                <label className="block mb-2 text-sm font-medium text-white">
                  Account Name <span className="text-[#F59E0B]">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Enter account name"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                  data-testid="input-account-name"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-[#9CA3AF]">
                  Website <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="url"
                  placeholder="https://example.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                  data-testid="input-website"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-[#9CA3AF]">
                  Instagram <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="@username or URL"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                  data-testid="input-instagram"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-[#9CA3AF]">
                  Facebook <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="Page name or URL"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                  data-testid="input-facebook"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-[#9CA3AF]">
                  Zone <span className="text-xs">(Optional)</span>
                </label>
                <Input
                  type="text"
                  placeholder="e.g., South FL, Central FL"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                  data-testid="input-zone"
                />
              </div>

              <Button
                className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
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
                title="Cocktail Menu"
                description="Upload the client's cocktail or beverage menu"
                files={cocktailMenu}
                onFilesChange={setCocktailMenu}
              />

              <DocumentUploadZone
                title="Wine List"
                description="Upload the client's wine list or wine menu"
                files={wineList}
                onFilesChange={setWineList}
              />

              <DocumentUploadZone
                title="Food Menu"
                description="Upload the client's current food menu"
                files={foodMenu}
                onFilesChange={setFoodMenu}
              />

              <DocumentUploadZone
                title="Additional Documents (Optional)"
                description="e.g., Happy Hour Menus, Specials, etc."
                files={additionalDocs}
                onFilesChange={setAdditionalDocs}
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
            <Card className="p-6 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
              <div className="text-center mb-6">
                <div className="h-16 w-16 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-8 w-8 text-[#0EA5E9]" />
                </div>
                <h2 className="text-lg font-semibold text-white mb-2">Ready to Generate</h2>
                <p className="text-sm text-[#9CA3AF]">
                  We'll analyze the uploaded menus against your spirit catalog to
                  create personalized pitch recommendations
                </p>
              </div>

              <div className="bg-[#0a0a0a] rounded-xl p-4 mb-6 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Account:</span>
                  <span className="font-medium text-white" data-testid="text-review-account">
                    {accountName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Cocktail Menu:</span>
                  <span className="font-medium text-[#22C55E]">
                    {cocktailMenu.length > 0 ? `${cocktailMenu.length} page${cocktailMenu.length > 1 ? 's' : ''}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Wine List:</span>
                  <span className="font-medium text-[#22C55E]">
                    {wineList.length > 0 ? `${wineList.length} page${wineList.length > 1 ? 's' : ''}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Food Menu:</span>
                  <span className="font-medium text-[#22C55E]">
                    {foodMenu.length > 0 ? `${foodMenu.length} page${foodMenu.length > 1 ? 's' : ''}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Additional Docs:</span>
                  <span className="font-medium text-[#22C55E]">
                    {additionalDocs.length > 0 ? `${additionalDocs.length} page${additionalDocs.length > 1 ? 's' : ''}` : "—"}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 h-12 border-[#2a2a2a] text-white hover:bg-white/10"
                  onClick={() => setStep(2)}
                  disabled={analyzeMutation.isPending}
                  data-testid="button-back-step3"
                >
                  Back
                </Button>
                <Button
                  className="flex-1 h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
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

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, Sparkles, MapPin, Search, X, Upload as UploadIcon, FileText, Brain, CheckCircle2 } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { Link, useLocation as useWouterLocation } from "wouter";
import DocumentUploadZone from "@/components/DocumentUploadZone";
import StepIndicator from "@/components/StepIndicator";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Base durations - will be scaled based on file count
const PROGRESS_STAGES = [
  { id: 1, label: "Uploading files", icon: UploadIcon, baseDuration: 2000, perFileDuration: 1000 },
  { id: 2, label: "Processing menus", icon: FileText, baseDuration: 8000, perFileDuration: 5000 },
  { id: 3, label: "Extracting text", icon: Brain, baseDuration: 10000, perFileDuration: 4000 },
  { id: 4, label: "Preparing report", icon: CheckCircle2, baseDuration: 5000, perFileDuration: 1000 },
];

interface PlacePrediction {
  placeId: string;
  name: string;
  address: string;
  description: string;
}

interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  website: string;
  phone: string;
  googleMapsUrl: string;
  type: string;
}

export default function Upload() {
  const [, setWouterLocation] = useWouterLocation();
  const { toast } = useToast();
  const [accountName, setAccountName] = useState("");
  const [website, setWebsite] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [zone, setZone] = useState("");
  const [step, setStep] = useState(1);
  
  // Pre-selected account state (when coming from Account Detail page)
  const [preSelectedAccountId, setPreSelectedAccountId] = useState<string | null>(null);
  const [preSelectedAccountName, setPreSelectedAccountName] = useState<string | null>(null);
  
  // Google Places autocomplete state
  const [searchQuery, setSearchQuery] = useState("");
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceDetails | null>(null);
  const [manualEntry, setManualEntry] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Check for pre-selected account on mount
  useEffect(() => {
    const storedAccountId = sessionStorage.getItem("selectedAccountId");
    const storedAccountName = sessionStorage.getItem("selectedAccountName");
    
    if (storedAccountId && storedAccountName) {
      setPreSelectedAccountId(storedAccountId);
      setPreSelectedAccountName(storedAccountName);
      setAccountName(storedAccountName);
      setManualEntry(true); // Skip search since we already have the account
      // Step remains at 1, which will show "Upload Menus" in the modified step array
      
      // Clear session storage after using
      sessionStorage.removeItem("selectedAccountId");
      sessionStorage.removeItem("selectedAccountName");
    }
  }, []);

  // Debounced search for places
  useEffect(() => {
    if (manualEntry) return;
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`/api/places/autocomplete?input=${encodeURIComponent(searchQuery)}`);
        if (response.ok) {
          const data = await response.json();
          setPredictions(data.predictions || []);
          setShowDropdown(data.predictions?.length > 0);
        }
      } catch (error) {
        console.error("Places search error:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, manualEntry]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle place selection
  const handleSelectPlace = async (prediction: PlacePrediction) => {
    setShowDropdown(false);
    setSearchQuery(prediction.name);
    setAccountName(prediction.name);
    
    // Fetch place details
    try {
      const response = await fetch(`/api/places/${prediction.placeId}`);
      if (response.ok) {
        const details: PlaceDetails = await response.json();
        setSelectedPlace(details);
        setAccountName(details.name);
        if (details.website) {
          setWebsite(details.website);
        }
      }
    } catch (error) {
      console.error("Failed to fetch place details:", error);
    }
  };

  // Switch to manual entry mode
  const handleManualEntry = () => {
    setManualEntry(true);
    setSearchQuery("");
    setAccountName("");
    setSelectedPlace(null);
    setPredictions([]);
    setShowDropdown(false);
  };

  // Clear selection and search again
  const handleClearSelection = () => {
    setSelectedPlace(null);
    setSearchQuery("");
    setAccountName("");
    setWebsite("");
    setManualEntry(false);
  };
  const [cocktailMenu, setCocktailMenu] = useState<File[]>([]);
  const [wineList, setWineList] = useState<File[]>([]);
  const [foodMenu, setFoodMenu] = useState<File[]>([]);
  const [additionalDocs, setAdditionalDocs] = useState<File[]>([]);
  
  // Progress tracking state
  const [progressStage, setProgressStage] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false); // Track full process including OCR polling
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("accountName", accountName);
      
      // Pass pre-selected account ID if this is a new visit for an existing account
      if (preSelectedAccountId) {
        formData.append("accountId", preSelectedAccountId);
      }
      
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
      
      // Send Google Places data if available
      if (selectedPlace) {
        formData.append("placeId", selectedPlace.placeId || "");
        formData.append("address", selectedPlace.address || "");
        formData.append("phone", selectedPlace.phone || "");
        formData.append("googleMapsUrl", selectedPlace.googleMapsUrl || "");
        formData.append("venueType", selectedPlace.type || "");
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

      const response = await fetch("/api/visits", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to save visit");
      }

      return response.json();
    },
    onSuccess: async (data) => {
      // Files uploaded - now poll until OCR is complete
      sessionStorage.setItem("latestVisit", JSON.stringify(data));
      const visitId = data.visit.id;
      
      // Poll for OCR completion (max 2 minutes)
      const maxAttempts = 24; // 24 attempts * 5 seconds = 2 minutes
      let attempts = 0;
      
      const pollForCompletion = async (): Promise<boolean> => {
        try {
          const response = await fetch(`/api/visits/${visitId}`, {
            credentials: "include",
          });
          if (!response.ok) return false;
          
          const visitData = await response.json();
          // Check if OCR has extracted menu data
          const hasExtractedData = visitData.visit.extractedMenuData && 
            Object.keys(visitData.visit.extractedMenuData).length > 0;
          return hasExtractedData;
        } catch {
          return false;
        }
      };
      
      const poll = async () => {
        while (attempts < maxAttempts) {
          const isComplete = await pollForCompletion();
          if (isComplete) {
            // OCR complete - navigate to Summary
            setProgressStage(PROGRESS_STAGES.length);
            setProgressPercent(100);
            if (progressIntervalRef.current) {
              clearInterval(progressIntervalRef.current);
            }
            setTimeout(() => {
              setIsProcessing(false);
              setWouterLocation(`/visit/${visitId}`);
            }, 300);
            return;
          }
          attempts++;
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
        }
        
        // Max attempts reached - navigate anyway (Summary will handle polling)
        setProgressStage(PROGRESS_STAGES.length);
        setProgressPercent(100);
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
        setIsProcessing(false);
        setWouterLocation(`/visit/${visitId}`);
      };
      
      poll();
    },
    onError: (error: Error) => {
      // Stop processing and reset progress on error
      setIsProcessing(false);
      setProgressStage(0);
      setProgressPercent(0);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      toast({
        title: "Upload Failed",
        description: error.message || "There was an error saving the visit. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // Store file counts for progress calculation (captured when processing starts)
  const fileCountRef = useRef(0);
  
  // Progress simulation effect - runs during the entire processing (upload + OCR polling)
  useEffect(() => {
    if (isProcessing) {
      let currentStage = 0;
      let stageProgress = 0;
      const totalFiles = fileCountRef.current;
      
      // Calculate duration for each stage based on file count
      const adjustedStages = PROGRESS_STAGES.map((stage) => ({
        ...stage,
        duration: stage.baseDuration + (totalFiles * stage.perFileDuration)
      }));
      
      const totalDuration = adjustedStages.reduce((sum, s) => sum + s.duration, 0);
      
      setProgressStage(1);
      setProgressPercent(0);
      
      // Update every 100ms for smooth progress
      progressIntervalRef.current = setInterval(() => {
        stageProgress += 100;
        
        const currentStageDuration = adjustedStages[currentStage]?.duration || 5000;
        
        // Calculate overall progress based on completed stages + current stage progress
        const completedStagesTime = adjustedStages
          .slice(0, currentStage)
          .reduce((sum, s) => sum + s.duration, 0);
        const currentStageTime = Math.min(stageProgress, currentStageDuration);
        const overallProgress = ((completedStagesTime + currentStageTime) / totalDuration) * 100;
        
        // Cap at 92% - leave room for actual completion to feel satisfying
        setProgressPercent(Math.min(overallProgress, 92));
        
        // Move to next stage when current stage is complete
        if (stageProgress >= currentStageDuration && currentStage < adjustedStages.length - 1) {
          currentStage++;
          stageProgress = 0;
          setProgressStage(currentStage + 1);
        }
      }, 100);
      
      return () => {
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
      };
    } else {
      // Reset when not processing
      setProgressStage(0);
      setProgressPercent(0);
    }
  }, [isProcessing]);

  const handleGenerate = () => {
    // Capture file count before starting
    fileCountRef.current = Math.max(1, cocktailMenu.length + wineList.length + foodMenu.length + additionalDocs.length);
    setIsProcessing(true);
    analyzeMutation.mutate();
  };

  const canProceed = accountName.trim() !== "" && (cocktailMenu.length > 0 || wineList.length > 0 || foodMenu.length > 0);

  return (
    <div className="flex flex-col h-full bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href={preSelectedAccountId ? `/account/${preSelectedAccountId}` : "/"}>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              New Visit
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {preSelectedAccountName ? `for ${preSelectedAccountName}` : "Upload Menus"}
            </p>
          </div>
        </div>

        <StepIndicator
          currentStep={step}
          totalSteps={preSelectedAccountId ? 2 : 3}
          steps={preSelectedAccountId ? ["Upload Menus", "Generate"] : ["Account Info", "Upload Menus", "Generate"]}
        />
      </header>

      <main className="flex-1 overflow-auto ios-scroll">
        <div className="p-4 space-y-4">
          {/* Account Info step - only shown if no pre-selected account */}
          {step === 1 && !preSelectedAccountId && (
            <Card className="p-6 space-y-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
              {/* Google Places Search or Manual Entry */}
              {!manualEntry ? (
                <div ref={dropdownRef} className="relative">
                  <label className="block mb-2 text-sm font-medium text-white">
                    Search Account <span className="text-[#F59E0B]">*</span>
                  </label>
                  
                  {selectedPlace ? (
                    // Selected place display
                    <div className="bg-[#0a0a0a] border border-[#0EA5E9] rounded-lg p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <MapPin className="h-5 w-5 text-[#0EA5E9] mt-0.5 shrink-0" />
                          <div>
                            <p className="font-medium text-white" data-testid="text-selected-place-name">
                              {selectedPlace.name}
                            </p>
                            <p className="text-sm text-[#9CA3AF]" data-testid="text-selected-place-address">
                              {selectedPlace.address}
                            </p>
                            {selectedPlace.type && (
                              <span className="inline-block mt-1 px-2 py-0.5 text-xs bg-[#0EA5E9]/10 text-[#0EA5E9] rounded">
                                {selectedPlace.type.replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleClearSelection}
                          className="text-[#9CA3AF] hover:text-white hover:bg-white/10"
                          data-testid="button-clear-selection"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // Search input
                    <>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
                        <Input
                          type="text"
                          placeholder="Search restaurants, bars, cafes..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10 bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                          data-testid="input-places-search"
                        />
                        {isSearching && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <IOSSpinner size="sm" color="primary" />
                          </div>
                        )}
                      </div>

                      {/* Predictions dropdown */}
                      {showDropdown && predictions.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg shadow-xl max-h-64 overflow-y-auto">
                          {predictions.map((prediction) => (
                            <button
                              key={prediction.placeId}
                              onClick={() => handleSelectPlace(prediction)}
                              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-[#2a2a2a] text-left transition-colors border-b border-[#2a2a2a] last:border-b-0"
                              data-testid={`button-place-${prediction.placeId}`}
                            >
                              <MapPin className="h-4 w-4 text-[#0EA5E9] mt-0.5 shrink-0" />
                              <div>
                                <p className="font-medium text-white text-sm">{prediction.name}</p>
                                <p className="text-xs text-[#9CA3AF]">{prediction.address}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  <button
                    onClick={handleManualEntry}
                    className="mt-2 text-xs text-[#0EA5E9] hover:underline"
                    data-testid="button-manual-entry"
                  >
                    Can't find it? Enter manually
                  </button>
                </div>
              ) : (
                // Manual entry mode
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-white">
                      Account Name <span className="text-[#F59E0B]">*</span>
                    </label>
                    <button
                      onClick={() => setManualEntry(false)}
                      className="text-xs text-[#0EA5E9] hover:underline"
                      data-testid="button-back-to-search"
                    >
                      Back to search
                    </button>
                  </div>
                  <Input
                    type="text"
                    placeholder="Enter account name"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
                    data-testid="input-account-name-manual"
                  />
                </div>
              )}

              <div>
                <label className="block mb-2 text-sm font-medium text-[#9CA3AF]">
                  Website <span className="text-xs">{selectedPlace?.website ? "(Auto-filled)" : "(Optional)"}</span>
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

          {/* Upload Menus step - step 2 for normal flow, step 1 for pre-selected account */}
          {(step === 2 || (step === 1 && preSelectedAccountId)) && (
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
                {!preSelectedAccountId && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setStep(1)}
                    data-testid="button-back-step2"
                  >
                    Back
                  </Button>
                )}
                <Button
                  className="flex-1"
                  disabled={!canProceed}
                  onClick={() => setStep(preSelectedAccountId ? 2 : 3)}
                  data-testid="button-continue-step2"
                >
                  Continue
                </Button>
              </div>
            </>
          )}

          {/* Generate step - step 3 for normal flow, step 2 for pre-selected account */}
          {(step === 3 || (step === 2 && preSelectedAccountId)) && (
            <Card className="p-6 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
              {analyzeMutation.isPending ? (
                /* Progress meter view */
                <div className="space-y-6" data-testid="progress-container">
                  <div className="text-center">
                    <div className="h-16 w-16 rounded-full bg-[#0EA5E9]/10 flex items-center justify-center mx-auto mb-4">
                      <IOSSpinner size="lg" color="primary" />
                    </div>
                    <h2 className="text-lg font-semibold text-white mb-2">Analyzing Menus</h2>
                    <p className="text-sm text-[#9CA3AF]">
                      Please wait while we process your uploads
                    </p>
                  </div>
                  
                  {/* Progress bar */}
                  <div className="space-y-2">
                    <Progress 
                      value={progressPercent} 
                      className="h-2 bg-[#2a2a2a]"
                      data-testid="progress-bar"
                    />
                    <div className="flex justify-between text-xs text-[#9CA3AF]">
                      <span>{Math.round(progressPercent)}%</span>
                      <span>
                        {progressStage > 0 && progressStage <= PROGRESS_STAGES.length 
                          ? PROGRESS_STAGES[progressStage - 1].label 
                          : "Starting..."}
                      </span>
                    </div>
                  </div>
                  
                  {/* Stage indicators */}
                  <div className="space-y-3 pt-2">
                    {PROGRESS_STAGES.map((stage) => {
                      const StageIcon = stage.icon;
                      const isActive = progressStage === stage.id;
                      const isComplete = progressStage > stage.id;
                      
                      return (
                        <div 
                          key={stage.id}
                          className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                            isActive 
                              ? "bg-[#0EA5E9]/10 border border-[#0EA5E9]/30" 
                              : isComplete 
                                ? "bg-[#22C55E]/10" 
                                : "bg-[#0a0a0a]"
                          }`}
                          data-testid={`progress-stage-${stage.id}`}
                        >
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            isActive 
                              ? "bg-[#0EA5E9]/20" 
                              : isComplete 
                                ? "bg-[#22C55E]/20" 
                                : "bg-[#2a2a2a]"
                          }`}>
                            {isComplete ? (
                              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                            ) : (
                              <StageIcon className={`h-4 w-4 ${
                                isActive ? "text-[#0EA5E9]" : "text-[#6B7280]"
                              }`} />
                            )}
                          </div>
                          <span className={`text-sm font-medium ${
                            isActive 
                              ? "text-[#0EA5E9]" 
                              : isComplete 
                                ? "text-[#22C55E]" 
                                : "text-[#6B7280]"
                          }`}>
                            {stage.label}
                          </span>
                          {isActive && (
                            <IOSSpinner size="sm" color="primary" className="ml-auto" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Ready to generate view */
                <>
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
                      onClick={() => setStep(preSelectedAccountId ? 1 : 2)}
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
                      <Sparkles className="h-4 w-4 mr-2" />
                      Continue
                    </Button>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

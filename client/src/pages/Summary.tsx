import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChevronLeft, CheckCircle2, Target, Lightbulb, MessageSquare, FileText, Calendar, TrendingUp, TrendingDown, Users, AlertTriangle, AlertCircle, ChefHat, Gift, ExternalLink, Star, DollarSign, Utensils, ArrowRight, Lock, Wine, GlassWater, Grape, Smartphone, Store, User, RotateCcw, GitMerge, Layers, HelpCircle, Package, Clock, Sparkles } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { Link, useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PreMeetingDocuments, IncentiveSection } from "@/components/WorkflowDocuments";
import type { Incentive, WineIntelligenceReport } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { useKeepAwake } from "@/hooks/use-keep-awake";

// Helper function to safely render values that might be objects
function safeRenderValue(value: unknown, fallback: string = "N/A"): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") return value || fallback;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value.map(v => safeRenderValue(v, "")).filter(Boolean).join(", ") || fallback;
  }
  if (typeof value === "object") {
    // Convert object to readable format
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return fallback;
    return entries
      .map(([key, val]) => `${key}: ${safeRenderValue(val, "")}`)
      .filter(Boolean)
      .join("; ") || fallback;
  }
  return fallback;
}

interface ProductFocus {
  skuName: string;
  description: string;
  bestUseCase: string;
  talkingAngle: string;
}

interface OpportunityItem {
  cocktailName: string;
  currentSpirit: string;
  suggestedProduct: string;
  rationale: string;
}

interface CompetitorBrand {
  brandName: string;
  category: string;
  mentions: number;
  ourSubstitute?: string;
  substitutionRationale?: string;
  targetCocktails?: string[];
}

interface PourCostItem {
  cocktailName: string;
  menuPrice: string;
  estimatedCost: string;
  estimatedPourCost: string;
  pourCostPercent?: number; // Numeric value for ranking (e.g., 18 for 18%)
  profitabilityTag: string;
  pricingSource?: "menu" | "market_estimate"; // Whether pricing came from actual menu or AI estimate
}

interface CustomCocktail {
  name: string;
  concept: string;
  glassware: string;
  ingredients: string[];
  method: string;
  garnish: string;
  suggestedPrice: string;
  notes: string;
}

interface BrandSpecial {
  id: string;
  name: string;
  category: string | null;
  zones: string[];
  trainingDocs: Array<{ url: string; filename: string }>;
  promotions: Array<{ url: string; filename: string }>;
  website: string | null;
  instagram: string | null;
  howToLeverage: string;
}

interface BrandSpotlightItem {
  brandName: string;
  paidIntensity: number;
  category?: string;
  overview?: string;
  venueFit?: string;
  accountFit?: string; // Legacy field, mapped to venueFit
  menuImprovement?: string;
  productCatalog?: Array<{ sku?: string; name?: string; productName?: string; size?: string; price?: string; wholesalePrice?: string; description?: string; category?: string }>;
  menuPairings?: Array<{ menuItem: string; pairing: string; talkingPoint?: string }>;
  pitchStrategy?: string;
}

interface CategoryBrandSpotlight {
  spirits: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  wine: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  beer: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  rtd: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  na: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  blankMessage?: string;
}

interface BarScanAnalysisV2 {
  metadata: {
    accountName: string;
    country: string;
    reportId: string;
    createdAt: string;
    version: string;
  };
  accountSnapshot: string;
  aboutAccount: {
    venueType: string;
    conceptCuisine: string;
    clienteleType: string;
    priceTier: string;
    demographic: string;
    seatingCapacity: string;
    atmosphere: string;
  };
  menuStyle: {
    classification: string;
    justification: string;
  };
  reviewsAndFeedback: {
    guestPraise: string;
    relevantComplaints: string;
    howToUse: string;
  };
  currentBeverageAnalysis: {
    categories: string;
    cocktailStyle: string;
    averagePricing: string;
    gaps: string;
  };
  opportunityMap: OpportunityItem[];
  recommendedProducts: ProductFocus[];
  salesTactics: {
    openingLine: string;
    referencePreWork: string;
    positioningAngle: string;
    sampleLines: string[];
    pitchFocus: string[];
  };
  strategicQuestions: string[];
  // Tactics Whitepaper Sections (Stage 2)
  primaryObjectives?: string[];
  tacticalEntryPoints?: string[];
  categoryTactics?: {
    agave?: string;
    whiskey?: string;
    gin?: string;
    rum?: string;
    vodka?: string;
    aperitifs?: string;
    liqueurs?: string;
    rtds?: string;
    wine?: string;
  };
  cocktailProgramTactics?: string[];
  backBarTactics?: string[];
  wineProgramTactics?: string[];
  buyerPsychology?: string[];
  companyIncentiveTactics?: string[];
  followUpRoadmap?: {
    thirtyDays: string[];
    sixtyDays: string[];
    ninetyDays: string[];
  };
  // Analysis Whitepaper Sections (Stage 3)
  menuStructureBreakdown?: {
    totalCocktails: number;
    dominantCategories: string[];
    classicsVsSignatures: string;
    menuStyle: string;
    glasswarePosture: string;
    seasonalDirection: string;
    consistencyNotes: string;
    comparisonToPrior: string;
  };
  categoryGapsOpportunities?: {
    completelyMissing: { category: string; whyItMatters: string }[];
    underrepresented: { category: string; whyItMatters: string }[];
    poorlyBalanced: { category: string; whyItMatters: string }[];
    competitorDominated: { category: string; whyItMatters: string }[];
    priceTierImbalance: string;
  };
  competitiveLandscape?: {
    frequentCompetitors: { brand: string; category: string; presence: string }[];
    lostPlacements: string[];
    newAdditions: string[];
    growingCategories: string[];
    shrinkingCategories: string[];
    vulnerableSpots: string[];
  };
  pricePositioning?: {
    priceBands: { tier: string; range: string; examples: string }[];
    marginDriverCategories: string[];
    unusualPricing: string[];
    historicalPriceChanges: string;
    higherMarginOpportunities: string[];
  };
  wineListAnalysis?: {
    btgStructure: string;
    bottlePricingTiers: string;
    varietalBalance: string;
    regionFocus: string;
    portfolioFitGaps: string[];
    seasonalAlignment: string;
    placementOpportunities: string[];
  };
  backBarAnalysis?: {
    categoryStrength: string;
    priceTierEmphasis: string;
    brandDominance: string[];
    missingFoundationalSpirits: string[];
    spaceAvailable: string;
    replacementOpportunities: string[];
    decliningSkus: string[];
    connectionToMenuConcept: string;
  };
  historicalEvolution?: {
    addedSkus: string[];
    removedSkus: string[];
    priceChanges: string[];
    seasonalSwitches: string[];
    categoryExpansions: string[];
    categoryContractions: string[];
    priorRecommendationsActedOn: string[];
    trajectoryAnalysis: string;
  };
  opportunityMapDetailed?: {
    category: string;
    gapIdentified: string;
    reasonItFits: string;
    portfolioBrands: string[];
    justification: string;
    positioningTobuyer: string;
    opportunityType: string;
  }[];
  risksConstraints?: {
    licensingConstraints: string;
    menuDirectionMismatches: string[];
    spaceLimitations: string;
    priceSensitivity: string;
    operationalPatterns: string;
    otherConsiderations: string[];
  };
  dealStructure: string | {
    eventName?: string;
    concept?: string;
    proposedDateWindow?: string;
    featureDrinks?: string[];
    incentives?: string;
    supportIncluded?: string;
  };
  preMeetingChecklist: string[];
  followUpPlan: string;
  pourCostAnalysis: {
    targetBenchmark: string;
    hasEstimatedPricing?: boolean; // True if any cocktails use market_estimate pricing
    top5MostProfitable?: PourCostItem[]; // Lowest pour cost = most profitable
    top5LeastProfitable?: PourCostItem[]; // Highest pour cost = least profitable
    cocktails: PourCostItem[];
    overallNotes: string;
  };
  competitionAnalysis: {
    topCompetitors: CompetitorBrand[];
    costComparison: string;
  };
  customCocktails: CustomCocktail[];
  shareableSummary: string[];
  brandSpecials?: {
    brands: BrandSpecial[];
  };
  brandSpotlightByCategory?: CategoryBrandSpotlight;
  brandSpotlight?: BrandSpotlightItem[]; // Legacy format - flat array
  wineIntelligence?: WineIntelligenceReport; // AI-generated wine intelligence for sales reps
}

interface VisitData {
  visit: {
    id: string;
    accountId?: string;
    accountName: string;
    barscanAnalysis: string | null;
    pitchSummary?: string | null;
    createdAt?: string | Date;
    isCompleted?: number;
  };
  analysis?: BarScanAnalysisV2;
  recommendations?: any[];
  pourCostAnalysis?: any[];
}

interface SummaryProps {
  visitId?: string;
  initialTab?: string;
}

export default function Summary({ visitId: propVisitId, initialTab }: SummaryProps) {
  const [activeTab, setActiveTab] = useState(initialTab || "overview");
  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [analysis, setAnalysis] = useState<BarScanAnalysisV2 | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null); // Track corrupted data
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Progressive BARSCAN state: tracks which stage (1-6) has been completed
  // Stage 1: Overview (auto-completed on initial analysis)
  // Stage 2: Tactics (salesTactics, strategicQuestions)
  // Stage 3: Analysis (opportunityMap, recommendedProducts, competition, pourCost)
  // Stage 4: Wine Deep Dive (wineDeepDive analysis)
  // Stage 5: Prep (checklist, dealStructure, followUp, cocktails)
  // Stage 6: Brand Spotlight (brandSpotlightByCategory, incentives)
  const [currentStage, setCurrentStage] = useState<number>(1); // Default to 1 for new visits
  const [isGeneratingStage, setIsGeneratingStage] = useState(false);
  
  // Brand Spotlight subtab state: "spirits" or "wine"
  const [spotlightSubtab, setSpotlightSubtab] = useState<"spirits" | "wine">("spirits");
  
  // Wine Intelligence Report generation state
  const [isGeneratingWine, setIsGeneratingWine] = useState(false);
  
  // Keep screen awake during report generation to prevent phone lock from interrupting
  useKeepAwake(isGeneratingStage || isGeneratingWine);
  
  // Use prop visitId (from URL) as the authoritative source
  // Fall back to visitData's visit.id only for display purposes
  const visitId = propVisitId || visitData?.visit?.id;
  
  // For mutations, ONLY use propVisitId (URL-provided) to prevent completing wrong visit
  // sessionStorage data can be stale from a previous visit
  const hasUrlVisitId = !!propVisitId;

  // Mutation for completing the visit
  const completeVisitMutation = useMutation({
    mutationFn: async () => {
      // ONLY use propVisitId - never fall back to sessionStorage
      if (!propVisitId) {
        throw new Error("Cannot complete visit: No visit ID in URL. Please navigate to this visit from your account page.");
      }
      const response = await apiRequest("POST", `/api/visits/${propVisitId}/complete`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Visit Completed",
        description: "The visit has been marked as complete.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      setLocation("/");
    },
    onError: (error: any) => {
      if (error.message?.includes("already completed")) {
        setIsCompleted(true);
        toast({
          title: "Already Completed",
          description: "This visit was already completed.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to complete visit",
          variant: "destructive",
        });
      }
    },
  });

  // Progressive BARSCAN stage mutations - use propVisitId only
  const generateStageMutation = useMutation({
    mutationFn: async (stage: number) => {
      // ONLY use propVisitId - never fall back to sessionStorage
      if (!propVisitId) {
        throw new Error("Cannot generate stage: No visit ID in URL.");
      }
      const endpoint = `/api/visits/${propVisitId}/barscan/stage${stage}`;
      
      // Use AbortController for timeout (90 seconds for AI + PDF generation)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
          credentials: "include",
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || `Stage ${stage} failed`);
        }
        
        return await response.json();
      } catch (error: any) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
          throw new Error("Request timed out. The report may still be generating. Please refresh in a moment.");
        }
        throw error;
      }
    },
    onSuccess: (data, stage) => {
      // Update analysis with new stage data
      if (data.fullAnalysis) {
        setAnalysis(data.fullAnalysis);
        // Also update sessionStorage if needed
        const storedData = sessionStorage.getItem("latestVisit");
        if (storedData) {
          const parsed = JSON.parse(storedData);
          parsed.analysis = data.fullAnalysis;
          parsed.visit.barscanAnalysis = JSON.stringify(data.fullAnalysis);
          sessionStorage.setItem("latestVisit", JSON.stringify(parsed));
        }
      }
      
      // Invalidate report caches so fresh data is fetched when viewing reports
      if (propVisitId) {
        queryClient.invalidateQueries({ queryKey: ["/api/reports/visit", propVisitId] });
        queryClient.invalidateQueries({ queryKey: ["/api/visits", propVisitId] });
      }
      
      // Update current stage
      setCurrentStage(stage);
      
      // Auto-advance to the appropriate tab (6-stage workflow)
      if (stage === 2) {
        setActiveTab("tactics");
      } else if (stage === 3) {
        setActiveTab("analysis");
      } else if (stage === 4) {
        setActiveTab("wine");
      } else if (stage === 5) {
        setActiveTab("prep");
      } else if (stage === 6) {
        setActiveTab("spotlight");
      }
      
      // Scroll to top so user can read from the beginning
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      const stageNames: Record<number, string> = {
        2: "Tactics",
        3: "Analysis",
        4: "Wine Deep Dive",
        5: "Prep",
        6: "Brand Spotlight"
      };
      
      toast({
        title: stage === 6 ? "Analysis Complete" : `Stage ${stage} Complete`,
        description: stage === 6 
          ? "Your BARSCAN report is ready. Continue to Meeting Mode when ready."
          : `Moving to ${stageNames[stage] || `Stage ${stage}`} section...`,
      });
    },
    onError: (error: any, stage) => {
      toast({
        title: "Generation Failed",
        description: error.message || `Failed to generate stage ${stage}`,
        variant: "destructive",
      });
    },
    onSettled: () => {
      // Always reset loading state, regardless of success or failure
      setIsGeneratingStage(false);
    },
  });

  const handleNextStage = async () => {
    const nextStage = currentStage + 1;
    if (nextStage <= 6) {
      setIsGeneratingStage(true);
      generateStageMutation.mutate(nextStage);
    }
  };

  // Wine Intelligence Report generation mutation
  const generateWineReportMutation = useMutation({
    mutationFn: async () => {
      if (!propVisitId) {
        throw new Error("Cannot generate wine report: No visit ID in URL.");
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      
      try {
        const response = await fetch(`/api/visits/${propVisitId}/wine-intelligence`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Wine Intelligence generation failed");
        }
        
        return await response.json();
      } catch (error: any) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
          throw new Error("Request timed out. The wine report may still be generating.");
        }
        throw error;
      }
    },
    onSuccess: (data) => {
      if (data.fullAnalysis) {
        setAnalysis(data.fullAnalysis);
      }
      
      // Invalidate report caches so fresh data is fetched when viewing reports
      if (propVisitId) {
        queryClient.invalidateQueries({ queryKey: ["/api/reports/visit", propVisitId] });
        queryClient.invalidateQueries({ queryKey: ["/api/visits", propVisitId] });
      }
      
      setActiveTab("wineintel");
      toast({
        title: "Wine Intelligence Report Ready",
        description: "Your wine analysis and tactics are ready.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Wine Report Generation Failed",
        description: error.message || "Failed to generate wine intelligence report",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsGeneratingWine(false);
    },
  });

  const handleGenerateWineReport = () => {
    setIsGeneratingWine(true);
    generateWineReportMutation.mutate();
  };

  // Fetch visit from API if propVisitId is provided
  const { data: fetchedVisit, isLoading: isFetchingVisit, isError } = useQuery<any>({
    queryKey: ['/api/visits', propVisitId],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${propVisitId}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch visit");
      return response.json();
    },
    enabled: !!propVisitId,
  });

  // Fetch workflow documents and incentives for this visit
  const { data: workflowData } = useQuery<{
    preMeetingDocuments: any[];
    pitchDocuments: any[];
    followUpDocuments: any[];
    incentivesPreMeeting?: Incentive[];
    incentivesMeeting?: Incentive[];
    incentivesPostMeeting?: Incentive[];
  }>({
    queryKey: ['/api/visits', propVisitId, 'documents'],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${propVisitId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch workflow documents");
      return response.json();
    },
    enabled: !!propVisitId,
    staleTime: 5 * 60 * 1000,
  });

  // Auto-refresh when menus are being processed in background
  useEffect(() => {
    if (currentStage === -1 && propVisitId) {
      const pollInterval = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/visits', propVisitId] });
      }, 3000); // Poll every 3 seconds
      return () => clearInterval(pollInterval);
    }
  }, [currentStage, propVisitId]);

  useEffect(() => {
    // If propVisitId is provided, load from API
    if (propVisitId && fetchedVisit) {
      const visit = fetchedVisit.visit;
      const data: VisitData = {
        visit: visit,
        recommendations: fetchedVisit.recommendations || [],
        pourCostAnalysis: fetchedVisit.pourCostAnalysis || [],
      };
      setVisitData(data);
      
      // Check if visit is already completed
      if (visit.isCompleted) {
        setIsCompleted(true);
      }
      
      // Parse BARSCAN analysis if present
      if (visit.barscanAnalysis) {
        try {
          // Check for common corruption patterns before parsing
          if (visit.barscanAnalysis === "[object Object]" || 
              visit.barscanAnalysis.startsWith("[object Object]")) {
            setParseError("This report's data was corrupted during generation. Please regenerate the report.");
          } else {
            const parsedAnalysis = JSON.parse(visit.barscanAnalysis);
            // Additional validation - ensure it's a proper object with expected structure
            if (parsedAnalysis && typeof parsedAnalysis === 'object' && !Array.isArray(parsedAnalysis)) {
              setAnalysis(parsedAnalysis);
              setParseError(null);
              
              // Check if menus are still being processed in background
              if (parsedAnalysis._processingMenus) {
                setCurrentStage(-1); // Special stage to indicate processing
              } else if (parsedAnalysis._currentStage !== undefined) {
                // Detect current stage from _currentStage field
                setCurrentStage(parsedAnalysis._currentStage);
              } else {
                // Legacy analysis - infer stage from available data
                if (parsedAnalysis.brandSpotlightByCategory || parsedAnalysis.brandSpotlight) {
                  setCurrentStage(6);
                } else if (parsedAnalysis.checklist || parsedAnalysis.dealStructure) {
                  setCurrentStage(5);
                } else if (parsedAnalysis.wineDeepDive || parsedAnalysis.wineAnalysis) {
                  setCurrentStage(4);
                } else if (parsedAnalysis.opportunityMap || parsedAnalysis.recommendedProducts) {
                  setCurrentStage(3);
                } else if (parsedAnalysis.salesTactics || parsedAnalysis.strategicQuestions) {
                  setCurrentStage(2);
                } else {
                  setCurrentStage(1);
                }
              }
            } else {
              setParseError("Report data has an unexpected format. Please regenerate the report.");
            }
          }
        } catch (e) {
          console.error("Failed to parse BARSCAN analysis:", e);
          setParseError("Unable to load report data. The data may be corrupted or incomplete.");
        }
      } else {
        // No barscanAnalysis at all - this is a fresh or incomplete visit
        setParseError(null);
      }
    } else if (!propVisitId) {
      // Load from sessionStorage for new visits
      const storedData = sessionStorage.getItem("latestVisit");
      if (storedData) {
        const data = JSON.parse(storedData) as VisitData;
        setVisitData(data);
        
        // Parse BARSCAN analysis from visit or direct analysis
        let parsedAnalysis: any = null;
        if (data.analysis) {
          parsedAnalysis = data.analysis;
          setAnalysis(data.analysis);
        } else if (data.visit.barscanAnalysis) {
          try {
            parsedAnalysis = JSON.parse(data.visit.barscanAnalysis);
            setAnalysis(parsedAnalysis);
          } catch (e) {
            console.error("Failed to parse BARSCAN analysis:", e);
          }
        }
        
        // Detect current stage from _currentStage field
        if (parsedAnalysis && parsedAnalysis._currentStage !== undefined) {
          setCurrentStage(parsedAnalysis._currentStage);
        } else if (parsedAnalysis) {
          // Legacy analysis - infer stage from available data
          if (parsedAnalysis.brandSpotlightByCategory || parsedAnalysis.brandSpotlight) {
            setCurrentStage(6);
          } else if (parsedAnalysis.checklist || parsedAnalysis.dealStructure) {
            setCurrentStage(5);
          } else if (parsedAnalysis.wineDeepDive || parsedAnalysis.wineAnalysis) {
            setCurrentStage(4);
          } else if (parsedAnalysis.opportunityMap || parsedAnalysis.recommendedProducts) {
            setCurrentStage(3);
          } else if (parsedAnalysis.salesTactics || parsedAnalysis.strategicQuestions) {
            setCurrentStage(2);
          } else {
            setCurrentStage(1);
          }
        }
      }
    }
  }, [propVisitId, fetchedVisit]);

  if (isError && propVisitId) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-4 bg-background">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-destructive" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Failed to load visit</h2>
        <p className="text-sm text-muted-foreground mb-4">Please try again later</p>
        <Link href="/">
          <Button data-testid="button-back-home">Back to Home</Button>
        </Link>
      </div>
    );
  }

  // Show loading state while fetching
  if (isFetchingVisit && propVisitId) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background">
        <IOSSpinner size="lg" color="primary" className="mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Loading Report</h2>
        <p className="text-muted-foreground">Fetching analysis data...</p>
      </div>
    );
  }

  // Show processing state when OCR is running in background
  if (currentStage === -1 && visitData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background px-4">
        <Card className="w-full max-w-sm">
          <CardContent className="flex flex-col items-center pt-8 pb-6 px-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-5">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-2 text-center">
              Processing Menus
            </h2>
            <p className="text-sm text-muted-foreground text-center mb-5">
              Extracting text from your uploaded files...
            </p>
            <IOSSpinner size="md" color="primary" className="mb-4" />
            <p className="text-xs text-muted-foreground text-center">
              This may take 1-2 minutes for large PDFs
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if visit has no data at all (legacy visit with no extracted data)
  const hasRecommendations = visitData?.recommendations && visitData.recommendations.length > 0;
  const hasPourCost = visitData?.pourCostAnalysis && visitData.pourCostAnalysis.length > 0;
  const hasAnyData = analysis || hasRecommendations || hasPourCost;

  // Show legacy message only if no data at all is available
  if (propVisitId && visitData && !hasAnyData && !parseError) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-4 bg-background">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Visit Record Found</h2>
        <p className="text-sm text-muted-foreground mb-2 text-center">
          {visitData.visit.accountName}
        </p>
        <Card className="mb-4 max-w-sm">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground text-center">
              This visit was created before the BARSCAN V2 system. Analysis data is not available for legacy visits.
            </p>
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Link href={visitData.visit.accountId ? `/account/${visitData.visit.accountId}` : "/"}>
            <Button variant="outline" data-testid="button-back-account">Back to Account</Button>
          </Link>
          <Link href="/">
            <Button data-testid="button-back-home">Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Show error message for corrupted/unparseable data
  if (parseError && visitData) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-4 bg-background">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Report Data Issue</h2>
        <p className="text-sm text-muted-foreground mb-2 text-center">
          {visitData.visit.accountName}
        </p>
        <Card className="mb-4 max-w-sm">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground text-center">
              {parseError}
            </p>
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Link href={visitData.visit.accountId ? `/account/${visitData.visit.accountId}` : "/"}>
            <Button variant="outline" data-testid="button-back-account">Back to Account</Button>
          </Link>
          <Link href="/">
            <Button data-testid="button-back-home">Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Show loading for new visits from sessionStorage or if no analysis is loaded yet
  if (!visitData || !analysis) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background">
        <IOSSpinner size="lg" color="primary" className="mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Loading Report</h2>
        <p className="text-muted-foreground">Preparing your analysis...</p>
      </div>
    );
  }

  const getProfitabilityColor = (tag: string) => {
    if (tag.includes("On-target")) return "bg-[#22C55E]/10 text-[#22C55E]";
    if (tag.includes("High-cost")) return "bg-red-500/10 text-red-400";
    return "bg-[#F59E0B]/10 text-[#F59E0B]";
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="bg-background p-4 sticky-top-safe z-10 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              data-testid="button-back"
              onClick={() => {
                const accountId = visitData?.visit?.accountId;
                if (accountId) {
                  setLocation(`/account/${accountId}`);
                } else {
                  setLocation("/");
                }
              }}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-foreground" data-testid="text-page-title">
                Sales Battle Plan
              </h1>
              <p className="text-sm text-muted-foreground">
                {analysis?.metadata?.accountName || visitData?.visit?.accountName || 'Account'} • {analysis?.metadata?.country || 'USA'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        
        <Tabs value={activeTab} onValueChange={(value) => {
          // Only allow switching to tabs that have been generated
          // 6-stage workflow: Overview(0+) → Tactics(1+) → Analysis(2+) → Wine(3+) → Prep(4+) → Spotlight(5+)
          // Stage 0 = no stages complete yet, but Overview tab is always accessible
          const tabStageMap: Record<string, number> = {
            overview: 0,     // Overview is accessible at stage 0 (shows generate button)
            tactics: 1,      // Tactics requires Stage 1 complete
            analysis: 2,     // Analysis requires Stage 2 complete
            wine: 3,         // Wine Deep Dive requires Stage 3 complete
            prep: 4,         // Prep requires Stage 4 complete
            brands: 5,       // Brands requires Stage 5 complete
            spotlight: 5,    // Spotlight requires Stage 5 complete
            wineintel: 5,    // Wine Intelligence (legacy) requires Stage 5 complete
          };
          if (tabStageMap[value] <= currentStage) {
            setActiveTab(value);
          }
        }} className="w-full">
          <div className="sticky top-0 bg-black z-10 border-b border-[#1a1a1a]">
            <div className="overflow-x-auto ios-scroll">
              <TabsList className="inline-flex min-w-full justify-start rounded-none h-12 bg-transparent px-4 gap-1">
                <TabsTrigger
                  value="overview"
                  className="shrink-0 px-4 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full"
                  data-testid="tab-overview"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger
                  value="tactics"
                  disabled={currentStage < 1}
                  className={`shrink-0 px-4 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full ${currentStage < 1 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                  data-testid="tab-tactics"
                >
                  {currentStage < 1 && <Lock className="h-3 w-3 mr-1" />}
                  Tactics
                </TabsTrigger>
                <TabsTrigger
                  value="analysis"
                  disabled={currentStage < 2}
                  className={`shrink-0 px-4 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full ${currentStage < 2 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                  data-testid="tab-analysis"
                >
                  {currentStage < 2 && <Lock className="h-3 w-3 mr-1" />}
                  Analysis
                </TabsTrigger>
                {/* Wine Deep Dive tab - Stage 4 comprehensive wine analysis */}
                <TabsTrigger
                  value="wine"
                  disabled={currentStage < 3}
                  className={`shrink-0 px-4 data-[state=active]:text-[#722F37] data-[state=active]:bg-[#722F37]/10 data-[state=active]:shadow-none rounded-full ${currentStage < 3 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                  data-testid="tab-wine"
                >
                  {currentStage < 3 && <Lock className="h-3 w-3 mr-1" />}
                  <Wine className="h-4 w-4 mr-1" />
                  Wine
                </TabsTrigger>
                <TabsTrigger
                  value="prep"
                  disabled={currentStage < 4}
                  className={`shrink-0 px-4 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full ${currentStage < 4 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                  data-testid="tab-prep"
                >
                  {currentStage < 4 && <Lock className="h-3 w-3 mr-1" />}
                  Prep
                </TabsTrigger>
                {/* Brands tab - Show at Stage 5+ (after Prep), or legacy 5-stage reports (Stage 4+ with no wineDeepDive and existing brand data) */}
                {(currentStage >= 5 || (currentStage >= 4 && !(analysis as any).wineDeepDive && analysis.brandSpecials && analysis.brandSpecials.brands.length > 0)) && analysis.brandSpecials && analysis.brandSpecials.brands.length > 0 && (
                  <TabsTrigger
                    value="brands"
                    className="shrink-0 px-4 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full"
                    data-testid="tab-brands"
                  >
                    <Gift className="h-4 w-4 mr-1" />
                    Brands
                  </TabsTrigger>
                )}
                {/* Brand Spotlight tab - Show at Stage 5+ (after Prep), or legacy 5-stage reports (Stage 4+ with no wineDeepDive and existing spotlight data) */}
                {(currentStage >= 5 || (currentStage >= 4 && !(analysis as any).wineDeepDive && (analysis.brandSpotlightByCategory || analysis.brandSpotlight))) && (
                  <TabsTrigger
                    value="spotlight"
                    className="shrink-0 px-4 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-[#0EA5E9]/10 data-[state=active]:shadow-none rounded-full"
                    data-testid="tab-spotlight"
                  >
                    <Star className="h-4 w-4 mr-1" />
                    Spotlight
                  </TabsTrigger>
                )}
              </TabsList>
            </div>
          </div>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="p-4 mt-0 space-y-4">
            {/* Account Snapshot */}
            <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-account-snapshot">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-white">
                  <Target className="h-5 w-5 text-[#0EA5E9]" />
                  Account Snapshot
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#9CA3AF] leading-relaxed mb-4">
                  {safeRenderValue(analysis.accountSnapshot, "No account snapshot available")}
                </p>
                {analysis.aboutAccount && (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="font-medium text-white">Venue Type</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.venueType, "N/A")}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Price Tier</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.priceTier, "N/A")}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Clientele</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.clienteleType, "N/A")}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Demographic</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.demographic, "N/A")}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Seating</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.seatingCapacity, "N/A")}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Atmosphere</p>
                      <p className="text-[#9CA3AF]">{safeRenderValue(analysis.aboutAccount.atmosphere, "N/A")}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Menu Style & Reviews */}
            <div className="grid gap-4 md:grid-cols-2">
              {analysis.menuStyle && (
                <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-menu-style">
                  <CardHeader>
                    <CardTitle className="text-base text-white">Menu Style</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Badge className="bg-[#0EA5E9]/20 text-[#0EA5E9] text-xs border-0">
                      {safeRenderValue(analysis.menuStyle.classification, "Unknown")}
                    </Badge>
                    <p className="text-sm text-[#9CA3AF]">{safeRenderValue(analysis.menuStyle.justification, "No justification available")}</p>
                  </CardContent>
                </Card>
              )}

              {analysis.reviewsAndFeedback && (
                <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-reviews">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 text-white">
                      <Users className="h-4 w-4 text-[#F59E0B]" />
                      Guest Feedback
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {analysis.reviewsAndFeedback.guestPraise && (
                      <div>
                        <p className="font-medium text-white">Praise:</p>
                        <p className="text-[#9CA3AF]">{safeRenderValue(analysis.reviewsAndFeedback.guestPraise, "N/A")}</p>
                      </div>
                    )}
                    {analysis.reviewsAndFeedback.relevantComplaints && (
                      <div>
                        <p className="font-medium text-white">Concerns:</p>
                        <p className="text-[#9CA3AF]">{safeRenderValue(analysis.reviewsAndFeedback.relevantComplaints, "N/A")}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Current Beverage Analysis */}
            {analysis.currentBeverageAnalysis && (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-beverage-analysis">
                <CardHeader>
                  <CardTitle className="text-lg text-white">Current Beverage Program</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <h4 className="font-medium mb-1 text-white">Categories</h4>
                    <p className="text-[#9CA3AF]">{safeRenderValue(analysis.currentBeverageAnalysis.categories, "N/A")}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1 text-white">Cocktail Style</h4>
                    <p className="text-[#9CA3AF]">{safeRenderValue(analysis.currentBeverageAnalysis.cocktailStyle, "N/A")}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1 text-white">Pricing</h4>
                    <p className="text-[#9CA3AF]">{safeRenderValue(analysis.currentBeverageAnalysis.averagePricing, "N/A")}</p>
                  </div>
                  <div className="pt-2 border-t border-[#2a2a2a]">
                    <h4 className="font-medium mb-1 flex items-center gap-2 text-white">
                      <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                      Gaps & Opportunities
                    </h4>
                    <p className="text-[#9CA3AF]">{safeRenderValue(analysis.currentBeverageAnalysis.gaps, "No gaps identified")}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Opportunity Map - Only shows after Stage 3 */}
            {currentStage >= 3 && analysis.opportunityMap && analysis.opportunityMap.length > 0 && (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-opportunity-map">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-white">
                    <Lightbulb className="h-5 w-5 text-[#F59E0B]" />
                    Opportunity Map
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.opportunityMap.map((opp, idx) => (
                    <div key={idx} className="border-l-2 border-[#0EA5E9] pl-3 py-2" data-testid={`opportunity-${idx}`}>
                      <h4 className="font-medium text-sm text-white">{opp.cocktailName}</h4>
                      <div className="mt-1 text-xs text-[#9CA3AF] space-y-1">
                        <p><span className="font-medium text-white">Currently:</span> {opp.currentSpirit}</p>
                        <p><span className="font-medium text-white">Suggested:</span> {opp.suggestedProduct}</p>
                        <p className="italic">{opp.rationale}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Recommended Products - Only shows after Stage 3 */}
            {currentStage >= 3 && analysis.recommendedProducts && analysis.recommendedProducts.length > 0 && (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-recommended-products">
                <CardHeader>
                  <CardTitle className="text-lg text-white">Priority Product Focus</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.recommendedProducts.map((product, idx) => (
                    <div key={idx} className="bg-[#0a0a0a] rounded-lg p-3" data-testid={`product-${idx}`}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-semibold text-sm text-white">{product.skuName}</h4>
                        <Badge className="bg-[#0EA5E9]/20 text-[#0EA5E9] text-xs border-0">
                          #{idx + 1}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#9CA3AF] mb-2">{product.description}</p>
                      <div className="space-y-1 text-xs text-[#9CA3AF]">
                        <p><span className="font-medium text-white">Use Case:</span> {product.bestUseCase}</p>
                        <p><span className="font-medium text-white">Talking Point:</span> {product.talkingAngle}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Generate Overview Button - Only show if stage 0 (no stages completed yet) */}
            {currentStage === 0 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-1"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Overview...
                    </>
                  ) : (
                    <>
                      Generate Overview
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#0EA5E9] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Tap to analyze the account and generate your battle plan
                  </p>
                )}
              </div>
            )}

            {/* Next Stage Button - Only show if stage 1 is current */}
            {currentStage === 1 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-2"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Tactics...
                    </>
                  ) : (
                    <>
                      Generate Tactics
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#0EA5E9] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Tap to generate sales tactics and strategic questions
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* TACTICS TAB - 9 Sections per Whitepaper */}
          <TabsContent value="tactics" className="p-4 mt-0 space-y-4">
            {/* SECTION 1: Primary Sales Objectives */}
            {analysis.primaryObjectives && analysis.primaryObjectives.length > 0 && (
              <Card data-testid="card-primary-objectives">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-[#0EA5E9]" />
                    Primary Sales Objectives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.primaryObjectives.map((objective, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`objective-${idx}`}>
                        <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0 mt-0.5" />
                        <span>{safeRenderValue(objective, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 2: Tactical Entry Points */}
            {analysis.tacticalEntryPoints && analysis.tacticalEntryPoints.length > 0 && (
              <Card data-testid="card-tactical-entry-points">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-[#F59E0B]" />
                    Tactical Entry Points
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Conversation starters to build trust and lead into your pitch</p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {analysis.tacticalEntryPoints.map((entry, idx) => (
                      <li key={idx} className="text-sm bg-muted/30 p-3 rounded-lg" data-testid={`entry-point-${idx}`}>
                        <span className="text-[#0EA5E9] font-bold mr-2">{idx + 1}.</span>
                        {safeRenderValue(entry, "")}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 3: Category-Level Tactics */}
            {analysis.categoryTactics && Object.keys(analysis.categoryTactics).some(k => analysis.categoryTactics?.[k as keyof typeof analysis.categoryTactics]) && (
              <Card data-testid="card-category-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Layers className="h-5 w-5 text-[#8B5CF6]" />
                    Category-Level Tactics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.categoryTactics.agave && (
                    <div className="border-l-2 border-[#F59E0B] pl-3">
                      <h4 className="font-medium text-sm text-[#F59E0B] mb-1">Agave (Tequila/Mezcal)</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.agave, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.whiskey && (
                    <div className="border-l-2 border-[#B45309] pl-3">
                      <h4 className="font-medium text-sm text-[#B45309] mb-1">Whiskey</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.whiskey, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.gin && (
                    <div className="border-l-2 border-[#10B981] pl-3">
                      <h4 className="font-medium text-sm text-[#10B981] mb-1">Gin</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.gin, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.rum && (
                    <div className="border-l-2 border-[#EF4444] pl-3">
                      <h4 className="font-medium text-sm text-[#EF4444] mb-1">Rum</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.rum, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.vodka && (
                    <div className="border-l-2 border-[#6366F1] pl-3">
                      <h4 className="font-medium text-sm text-[#6366F1] mb-1">Vodka</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.vodka, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.aperitifs && (
                    <div className="border-l-2 border-[#EC4899] pl-3">
                      <h4 className="font-medium text-sm text-[#EC4899] mb-1">Aperitifs/Amari</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.aperitifs, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.liqueurs && (
                    <div className="border-l-2 border-[#14B8A6] pl-3">
                      <h4 className="font-medium text-sm text-[#14B8A6] mb-1">Liqueurs</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.liqueurs, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.rtds && (
                    <div className="border-l-2 border-[#F97316] pl-3">
                      <h4 className="font-medium text-sm text-[#F97316] mb-1">RTDs</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.rtds, "")}</p>
                    </div>
                  )}
                  {analysis.categoryTactics.wine && (
                    <div className="border-l-2 border-[#722F37] pl-3">
                      <h4 className="font-medium text-sm text-[#722F37] mb-1">Wine</h4>
                      <p className="text-sm text-muted-foreground">{safeRenderValue(analysis.categoryTactics.wine, "")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SECTION 4: Cocktail Program Tactics */}
            {analysis.cocktailProgramTactics && analysis.cocktailProgramTactics.length > 0 && (
              <Card data-testid="card-cocktail-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ChefHat className="h-5 w-5 text-[#EC4899]" />
                    Cocktail Program Tactics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.cocktailProgramTactics.map((tactic, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`cocktail-tactic-${idx}`}>
                        <span className="text-[#EC4899] font-bold shrink-0">•</span>
                        <span>{safeRenderValue(tactic, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 5: Back-Bar Tactics */}
            {analysis.backBarTactics && analysis.backBarTactics.length > 0 && (
              <Card data-testid="card-back-bar-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Store className="h-5 w-5 text-[#6366F1]" />
                    Back-Bar Tactics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.backBarTactics.map((tactic, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`back-bar-tactic-${idx}`}>
                        <span className="text-[#6366F1] font-bold shrink-0">•</span>
                        <span>{safeRenderValue(tactic, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 6: Wine Program Tactics */}
            {analysis.wineProgramTactics && analysis.wineProgramTactics.length > 0 && (
              <Card data-testid="card-wine-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Wine className="h-5 w-5 text-[#722F37]" />
                    Wine Program Tactics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.wineProgramTactics.map((tactic, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`wine-tactic-${idx}`}>
                        <span className="text-[#722F37] font-bold shrink-0">•</span>
                        <span>{safeRenderValue(tactic, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 7: Buyer Psychology & Relationship Tactics */}
            {analysis.buyerPsychology && analysis.buyerPsychology.length > 0 && (
              <Card data-testid="card-buyer-psychology">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="h-5 w-5 text-[#F59E0B]" />
                    Buyer Psychology & Relationship Tactics
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">How to sell to THIS specific buyer</p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {analysis.buyerPsychology.map((tactic, idx) => (
                      <li key={idx} className="text-sm bg-[#F59E0B]/10 p-3 rounded-lg border border-[#F59E0B]/20" data-testid={`buyer-tactic-${idx}`}>
                        {safeRenderValue(tactic, "")}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 8: Company Incentive & Trade Program Tactics */}
            {analysis.companyIncentiveTactics && analysis.companyIncentiveTactics.length > 0 && (
              <Card data-testid="card-incentive-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Gift className="h-5 w-5 text-[#22C55E]" />
                    Incentive & Trade Program Tactics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.companyIncentiveTactics.map((tactic, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`incentive-tactic-${idx}`}>
                        <span className="text-[#22C55E] font-bold shrink-0">•</span>
                        <span>{safeRenderValue(tactic, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* SECTION 9: Follow-Up Roadmap */}
            {analysis.followUpRoadmap && (
              <Card data-testid="card-follow-up-roadmap">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-[#0EA5E9]" />
                    Follow-Up: 30/60/90 Day Roadmap
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.followUpRoadmap.thirtyDays && analysis.followUpRoadmap.thirtyDays.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-[#22C55E] mb-2 flex items-center gap-1">
                        <span className="bg-[#22C55E] text-white text-xs px-2 py-0.5 rounded">30 Days</span>
                        Immediate Actions
                      </h4>
                      <ul className="space-y-1 text-sm text-muted-foreground pl-2">
                        {analysis.followUpRoadmap.thirtyDays.map((item, idx) => (
                          <li key={idx}>• {safeRenderValue(item, "")}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.followUpRoadmap.sixtyDays && analysis.followUpRoadmap.sixtyDays.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-[#F59E0B] mb-2 flex items-center gap-1">
                        <span className="bg-[#F59E0B] text-white text-xs px-2 py-0.5 rounded">60 Days</span>
                        Development & Engagement
                      </h4>
                      <ul className="space-y-1 text-sm text-muted-foreground pl-2">
                        {analysis.followUpRoadmap.sixtyDays.map((item, idx) => (
                          <li key={idx}>• {safeRenderValue(item, "")}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.followUpRoadmap.ninetyDays && analysis.followUpRoadmap.ninetyDays.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-[#8B5CF6] mb-2 flex items-center gap-1">
                        <span className="bg-[#8B5CF6] text-white text-xs px-2 py-0.5 rounded">90 Days</span>
                        Deeper Penetration
                      </h4>
                      <ul className="space-y-1 text-sm text-muted-foreground pl-2">
                        {analysis.followUpRoadmap.ninetyDays.map((item, idx) => (
                          <li key={idx}>• {safeRenderValue(item, "")}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Strategic Questions (legacy support + still useful) */}
            {analysis.strategicQuestions && analysis.strategicQuestions.length > 0 && (
              <Card data-testid="card-strategic-questions">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <HelpCircle className="h-5 w-5" />
                    Strategic Questions to Ask
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {analysis.strategicQuestions.map((question, idx) => (
                      <li key={idx} className="text-sm flex gap-2 items-start" data-testid={`question-${idx}`}>
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{question}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Legacy Sales Tactics Fallback (for existing reports without new whitepaper fields) */}
            {analysis.salesTactics && !analysis.primaryObjectives && (
              <Card data-testid="card-legacy-sales-tactics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Talk Tracks & Positioning
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.salesTactics.openingLine && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Opening Line</h4>
                      <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                        "{safeRenderValue(analysis.salesTactics.openingLine, "")}"
                      </p>
                    </div>
                  )}
                  {analysis.salesTactics.referencePreWork && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Reference Your Pre-Work</h4>
                      <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                        "{safeRenderValue(analysis.salesTactics.referencePreWork, "")}"
                      </p>
                    </div>
                  )}
                  {analysis.salesTactics.positioningAngle && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Positioning Angle</h4>
                      <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                        "{safeRenderValue(analysis.salesTactics.positioningAngle, "")}"
                      </p>
                    </div>
                  )}
                  {analysis.salesTactics.sampleLines && analysis.salesTactics.sampleLines.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Sample Lines to Use</h4>
                      <ul className="space-y-2">
                        {analysis.salesTactics.sampleLines.map((line, idx) => (
                          <li key={idx} className="text-sm bg-muted/30 p-3 rounded-lg italic flex gap-2">
                            <span className="text-primary font-bold">{idx + 1}.</span>
                            <span>"{safeRenderValue(line, "")}"</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.salesTactics.pitchFocus && analysis.salesTactics.pitchFocus.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Pitch Focus</h4>
                      <ul className="space-y-2 text-sm">
                        {analysis.salesTactics.pitchFocus.map((point, idx) => (
                          <li key={idx} className="flex gap-2">
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Next Stage Button - Only show if stage 2 is current */}
            {currentStage === 2 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-3"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Analysis...
                    </>
                  ) : (
                    <>
                      Generate Analysis
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#0EA5E9] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Tap to generate opportunity map, products, and pour cost analysis
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* ANALYSIS TAB - Per Analysis Whitepaper (9 Sections) */}
          <TabsContent value="analysis" className="p-4 mt-0 space-y-4">
            
            {/* Section 1: Menu Structure & Category Breakdown */}
            {analysis.menuStructureBreakdown && (
              <Card data-testid="card-menu-structure">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-500" />
                    Menu Structure & Category Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-blue-500">{analysis.menuStructureBreakdown.totalCocktails || 0}</p>
                      <p className="text-xs text-muted-foreground">Total Cocktails</p>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <p className="text-sm font-semibold">{safeRenderValue(analysis.menuStructureBreakdown.menuStyle, "N/A")}</p>
                      <p className="text-xs text-muted-foreground">Menu Style</p>
                    </div>
                  </div>
                  {analysis.menuStructureBreakdown.dominantCategories?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Dominant Categories</p>
                      <div className="flex flex-wrap gap-1">
                        {analysis.menuStructureBreakdown.dominantCategories.map((cat, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">{cat}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.menuStructureBreakdown.classicsVsSignatures && (
                    <div className="text-sm">
                      <span className="font-medium">Classics vs Signatures:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.menuStructureBreakdown.classicsVsSignatures, "")}</span>
                    </div>
                  )}
                  {analysis.menuStructureBreakdown.seasonalDirection && (
                    <div className="text-sm">
                      <span className="font-medium">Seasonal Direction:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.menuStructureBreakdown.seasonalDirection, "")}</span>
                    </div>
                  )}
                  {analysis.menuStructureBreakdown.consistencyNotes && (
                    <div className="bg-muted/30 rounded-lg p-3 text-sm text-muted-foreground">
                      {safeRenderValue(analysis.menuStructureBreakdown.consistencyNotes, "")}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 2: Category Gaps & Missed Opportunities */}
            {analysis.categoryGapsOpportunities && (
              <Card data-testid="card-category-gaps">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-500" />
                    Category Gaps & Opportunities
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Where the money is</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.categoryGapsOpportunities.completelyMissing?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-red-500 mb-2">Completely Missing</h4>
                      <div className="space-y-2">
                        {analysis.categoryGapsOpportunities.completelyMissing.map((item, idx) => (
                          <div key={idx} className="border-l-2 border-red-500 pl-3 py-1">
                            <p className="font-medium text-sm">{safeRenderValue(item.category, "")}</p>
                            <p className="text-xs text-muted-foreground">{safeRenderValue(item.whyItMatters, "")}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.categoryGapsOpportunities.underrepresented?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-amber-500 mb-2">Underrepresented</h4>
                      <div className="space-y-2">
                        {analysis.categoryGapsOpportunities.underrepresented.map((item, idx) => (
                          <div key={idx} className="border-l-2 border-amber-500 pl-3 py-1">
                            <p className="font-medium text-sm">{safeRenderValue(item.category, "")}</p>
                            <p className="text-xs text-muted-foreground">{safeRenderValue(item.whyItMatters, "")}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.categoryGapsOpportunities.competitorDominated?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-orange-500 mb-2">Competitor Dominated</h4>
                      <div className="space-y-2">
                        {analysis.categoryGapsOpportunities.competitorDominated.map((item, idx) => (
                          <div key={idx} className="border-l-2 border-orange-500 pl-3 py-1">
                            <p className="font-medium text-sm">{safeRenderValue(item.category, "")}</p>
                            <p className="text-xs text-muted-foreground">{safeRenderValue(item.whyItMatters, "")}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.categoryGapsOpportunities.priceTierImbalance && (
                    <div className="bg-muted/30 rounded-lg p-3 text-sm">
                      <span className="font-medium">Price Tier Imbalance:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.categoryGapsOpportunities.priceTierImbalance, "")}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 3: Competitive Landscape */}
            {analysis.competitiveLandscape && (
              <Card data-testid="card-competitive-landscape">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="h-5 w-5 text-orange-500" />
                    Competitive Landscape
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.competitiveLandscape.frequentCompetitors?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Frequent Competitors</h4>
                      <div className="space-y-2">
                        {analysis.competitiveLandscape.frequentCompetitors.map((comp, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 border-l-2 border-orange-500 pl-3 py-1">
                            <div>
                              <p className="font-medium text-sm">{safeRenderValue(comp.brand, "")}</p>
                              <p className="text-xs text-muted-foreground">{safeRenderValue(comp.category, "")}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">{safeRenderValue(comp.presence, "")}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.competitiveLandscape.vulnerableSpots?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-green-500 mb-2">Vulnerable Spots (Our Opportunity)</h4>
                      <ul className="space-y-1">
                        {analysis.competitiveLandscape.vulnerableSpots.map((spot, idx) => (
                          <li key={idx} className="text-sm flex gap-2">
                            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                            <span>{safeRenderValue(spot, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.competitiveLandscape.newAdditions?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">New Additions</h4>
                      <div className="flex flex-wrap gap-1">
                        {analysis.competitiveLandscape.newAdditions.map((item, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs bg-green-500/10 text-green-600">{safeRenderValue(item, "")}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 4: Price Positioning & Pour Cost */}
            {analysis.pricePositioning && (
              <Card data-testid="card-price-positioning">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-500" />
                    Price Positioning & Pour Cost
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.pricePositioning.priceBands?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Price Bands</h4>
                      <div className="space-y-2">
                        {analysis.pricePositioning.priceBands.map((band, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 bg-muted/30 rounded-lg p-2">
                            <div>
                              <p className="font-medium text-sm">{safeRenderValue(band.tier, "")}</p>
                              <p className="text-xs text-muted-foreground">{safeRenderValue(band.examples, "")}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">{safeRenderValue(band.range, "")}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.pricePositioning.marginDriverCategories?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Margin Drivers</h4>
                      <div className="flex flex-wrap gap-1">
                        {analysis.pricePositioning.marginDriverCategories.map((cat, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">{cat}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.pricePositioning.higherMarginOpportunities?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-green-500 mb-2">Higher Margin Opportunities</h4>
                      <ul className="space-y-1">
                        {analysis.pricePositioning.higherMarginOpportunities.map((opp, idx) => (
                          <li key={idx} className="text-sm flex gap-2">
                            <TrendingUp className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                            <span>{safeRenderValue(opp, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Pour Cost Analysis - shows Top 5 Most/Least Profitable cocktails */}
            {analysis.pourCostAnalysis && (analysis.pourCostAnalysis.top5MostProfitable?.length > 0 || analysis.pourCostAnalysis.top5LeastProfitable?.length > 0 || analysis.pourCostAnalysis.cocktails?.length > 0) && (
              <Card data-testid="card-pour-cost-analysis">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Pour Cost Analysis
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Target Benchmark: {safeRenderValue(analysis.pourCostAnalysis.targetBenchmark, "18-22%")}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Disclosure banner when pricing is estimated */}
                  {analysis.pourCostAnalysis.hasEstimatedPricing && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 flex items-start gap-2" data-testid="pour-cost-estimate-disclosure">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-sm text-amber-700 dark:text-amber-400">
                        Some prices are estimates based on market averages. Items marked with * use estimated pricing.
                      </p>
                    </div>
                  )}

                  {/* Top 5 Most Profitable */}
                  {analysis.pourCostAnalysis.top5MostProfitable && analysis.pourCostAnalysis.top5MostProfitable.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-green-600 dark:text-green-400 mb-2 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Top {analysis.pourCostAnalysis.top5MostProfitable.length} Most Profitable
                      </h4>
                      <div className="space-y-2">
                        {analysis.pourCostAnalysis.top5MostProfitable.map((item: any, idx: number) => (
                          <div key={idx} className="border border-green-500/30 bg-green-500/5 rounded-lg p-3" data-testid={`pour-cost-profitable-${idx}`}>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h4 className="font-medium text-sm">
                                {safeRenderValue(item.cocktailName, "Cocktail")}
                                {item.pricingSource === "market_estimate" && <span className="text-amber-500 ml-1">*</span>}
                              </h4>
                              <Badge variant="secondary" className="bg-green-500/20 text-green-700 dark:text-green-300 text-xs">
                                {safeRenderValue(item.estimatedPourCost, "N/A")}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div>
                                <p className="text-muted-foreground">Menu Price</p>
                                <p className="font-medium">{safeRenderValue(item.menuPrice, "N/A")}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Est. Cost</p>
                                <p className="font-medium">{safeRenderValue(item.estimatedCost, "N/A")}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Profit Tag</p>
                                <p className="font-medium text-green-600 dark:text-green-400">{safeRenderValue(item.profitabilityTag, "N/A")}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Top 5 Least Profitable */}
                  {analysis.pourCostAnalysis.top5LeastProfitable && analysis.pourCostAnalysis.top5LeastProfitable.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                        <TrendingDown className="h-4 w-4" />
                        Top {analysis.pourCostAnalysis.top5LeastProfitable.length} Least Profitable
                      </h4>
                      <div className="space-y-2">
                        {analysis.pourCostAnalysis.top5LeastProfitable.map((item: any, idx: number) => (
                          <div key={idx} className="border border-red-500/30 bg-red-500/5 rounded-lg p-3" data-testid={`pour-cost-unprofitable-${idx}`}>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h4 className="font-medium text-sm">
                                {safeRenderValue(item.cocktailName, "Cocktail")}
                                {item.pricingSource === "market_estimate" && <span className="text-amber-500 ml-1">*</span>}
                              </h4>
                              <Badge variant="secondary" className="bg-red-500/20 text-red-700 dark:text-red-300 text-xs">
                                {safeRenderValue(item.estimatedPourCost, "N/A")}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div>
                                <p className="text-muted-foreground">Menu Price</p>
                                <p className="font-medium">{safeRenderValue(item.menuPrice, "N/A")}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Est. Cost</p>
                                <p className="font-medium">{safeRenderValue(item.estimatedCost, "N/A")}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Profit Tag</p>
                                <p className="font-medium text-red-600 dark:text-red-400">{safeRenderValue(item.profitabilityTag, "N/A")}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fallback: Show all cocktails if no top5 arrays or empty (backwards compatibility) */}
                  {(!analysis.pourCostAnalysis.top5MostProfitable?.length && !analysis.pourCostAnalysis.top5LeastProfitable?.length) && analysis.pourCostAnalysis.cocktails?.length > 0 && (
                    <div className="space-y-2">
                      {analysis.pourCostAnalysis.cocktails.map((item: any, idx: number) => (
                        <div key={idx} className="border rounded-lg p-3" data-testid={`pour-cost-${idx}`}>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h4 className="font-medium text-sm">
                              {safeRenderValue(item.cocktailName, "Cocktail")}
                              {item.pricingSource === "market_estimate" && <span className="text-amber-500 ml-1">*</span>}
                            </h4>
                            <Badge variant="secondary" className={getProfitabilityColor(safeRenderValue(item.profitabilityTag, ""))}>
                              {safeRenderValue(item.profitabilityTag, "N/A")}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-muted-foreground">Menu Price</p>
                              <p className="font-medium">{safeRenderValue(item.menuPrice, "N/A")}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Est. Cost</p>
                              <p className="font-medium">{safeRenderValue(item.estimatedCost, "N/A")}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Pour Cost</p>
                              <p className="font-medium">{safeRenderValue(item.estimatedPourCost, "N/A")}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Overall Notes */}
                  {analysis.pourCostAnalysis.overallNotes && (
                    <div className="bg-muted/30 rounded-lg p-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {safeRenderValue(analysis.pourCostAnalysis.overallNotes, "")}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 5: Wine List Analysis */}
            {analysis.wineListAnalysis && (
              <Card data-testid="card-wine-list-analysis">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-[#722F37]">
                    <Wine className="h-5 w-5" />
                    Wine List Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {analysis.wineListAnalysis.btgStructure && (
                      <div>
                        <p className="font-medium">BTG Structure</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.wineListAnalysis.btgStructure, "")}</p>
                      </div>
                    )}
                    {analysis.wineListAnalysis.varietalBalance && (
                      <div>
                        <p className="font-medium">Varietal Balance</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.wineListAnalysis.varietalBalance, "")}</p>
                      </div>
                    )}
                    {analysis.wineListAnalysis.regionFocus && (
                      <div>
                        <p className="font-medium">Region Focus</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.wineListAnalysis.regionFocus, "")}</p>
                      </div>
                    )}
                  </div>
                  {analysis.wineListAnalysis.placementOpportunities?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-[#722F37] mb-2">Placement Opportunities</h4>
                      <ul className="space-y-1">
                        {analysis.wineListAnalysis.placementOpportunities.map((opp, idx) => (
                          <li key={idx} className="text-sm flex gap-2">
                            <Wine className="h-4 w-4 text-[#722F37] shrink-0 mt-0.5" />
                            <span>{safeRenderValue(opp, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 6: Back-Bar Analysis */}
            {analysis.backBarAnalysis && (
              <Card data-testid="card-back-bar-analysis">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="h-5 w-5 text-purple-500" />
                    Back-Bar Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {analysis.backBarAnalysis.categoryStrength && (
                      <div>
                        <p className="font-medium">Category Strength</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.backBarAnalysis.categoryStrength, "")}</p>
                      </div>
                    )}
                    {analysis.backBarAnalysis.priceTierEmphasis && (
                      <div>
                        <p className="font-medium">Price Tier Focus</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.backBarAnalysis.priceTierEmphasis, "")}</p>
                      </div>
                    )}
                    {analysis.backBarAnalysis.spaceAvailable && (
                      <div>
                        <p className="font-medium">Space Available</p>
                        <p className="text-muted-foreground text-xs">{safeRenderValue(analysis.backBarAnalysis.spaceAvailable, "")}</p>
                      </div>
                    )}
                  </div>
                  {analysis.backBarAnalysis.missingFoundationalSpirits?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-amber-500 mb-2">Missing Foundational Spirits</h4>
                      <div className="flex flex-wrap gap-1">
                        {analysis.backBarAnalysis.missingFoundationalSpirits.map((spirit, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs bg-amber-500/10 text-amber-600">{spirit}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.backBarAnalysis.replacementOpportunities?.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-green-500 mb-2">Replacement Opportunities</h4>
                      <ul className="space-y-1">
                        {analysis.backBarAnalysis.replacementOpportunities.map((opp, idx) => (
                          <li key={idx} className="text-sm flex gap-2">
                            <ArrowRight className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                            <span>{safeRenderValue(opp, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.backBarAnalysis.connectionToMenuConcept && (
                    <div className="bg-muted/30 rounded-lg p-3 text-sm text-muted-foreground">
                      {safeRenderValue(analysis.backBarAnalysis.connectionToMenuConcept, "")}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 7: Historical Evolution */}
            {analysis.historicalEvolution && (
              <Card data-testid="card-historical-evolution">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-500" />
                    Historical Evolution & Trends
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Array.isArray(analysis.historicalEvolution.addedSkus) && analysis.historicalEvolution.addedSkus.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-green-500 mb-2">Added SKUs</h4>
                      <div className="flex flex-wrap gap-1">
                        {analysis.historicalEvolution.addedSkus.map((sku, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs bg-green-500/10 text-green-600">{sku}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {Array.isArray(analysis.historicalEvolution.removedSkus) && analysis.historicalEvolution.removedSkus.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-red-500 mb-2">Removed SKUs</h4>
                      <div className="flex flex-wrap gap-1">
                        {analysis.historicalEvolution.removedSkus.map((sku, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs bg-red-500/10 text-red-600">{sku}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {Array.isArray(analysis.historicalEvolution.priorRecommendationsActedOn) && analysis.historicalEvolution.priorRecommendationsActedOn.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-blue-500 mb-2">Prior Recommendations Acted On</h4>
                      <ul className="space-y-1">
                        {analysis.historicalEvolution.priorRecommendationsActedOn.map((rec, idx) => (
                          <li key={idx} className="text-sm flex gap-2">
                            <CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                            <span>{safeRenderValue(rec, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.historicalEvolution.trajectoryAnalysis && (
                    <div className="bg-muted/30 rounded-lg p-3 text-sm">
                      <span className="font-medium">Trajectory:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.historicalEvolution.trajectoryAnalysis, "")}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 8: Opportunity Map (Heart of the Report) */}
            {analysis.opportunityMapDetailed && analysis.opportunityMapDetailed.length > 0 && (
              <Card data-testid="card-opportunity-map-detailed">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Opportunity Map
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">The heart of the report</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.opportunityMapDetailed.map((opp, idx) => (
                    <div key={idx} className="border rounded-lg p-3 space-y-2" data-testid={`opportunity-detailed-${idx}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm">{safeRenderValue(opp.category, "")}</p>
                          <p className="text-xs text-muted-foreground">{safeRenderValue(opp.gapIdentified, "")}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">{safeRenderValue(opp.opportunityType, "")}</Badge>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Why It Fits:</span>
                        <span className="text-muted-foreground ml-1">{safeRenderValue(opp.reasonItFits, "")}</span>
                      </div>
                      {opp.portfolioBrands?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {opp.portfolioBrands.map((brand, bidx) => (
                            <Badge key={bidx} variant="secondary" className="text-xs bg-primary/10 text-primary">{brand}</Badge>
                          ))}
                        </div>
                      )}
                      {opp.positioningTobuyer && (
                        <div className="bg-muted/30 rounded p-2 text-xs italic">
                          <span className="font-medium not-italic">How to pitch:</span> "{safeRenderValue(opp.positioningTobuyer, "")}"
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Section 9: Risks, Constraints & Considerations */}
            {analysis.risksConstraints && (
              <Card data-testid="card-risks-constraints">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Considerations & Constraints
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.risksConstraints.licensingConstraints && (
                    <div className="text-sm">
                      <span className="font-medium">Licensing:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.risksConstraints.licensingConstraints, "")}</span>
                    </div>
                  )}
                  {analysis.risksConstraints.spaceLimitations && (
                    <div className="text-sm">
                      <span className="font-medium">Space:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.risksConstraints.spaceLimitations, "")}</span>
                    </div>
                  )}
                  {analysis.risksConstraints.priceSensitivity && (
                    <div className="text-sm">
                      <span className="font-medium">Price Sensitivity:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.risksConstraints.priceSensitivity, "")}</span>
                    </div>
                  )}
                  {analysis.risksConstraints.operationalPatterns && (
                    <div className="text-sm">
                      <span className="font-medium">Operations:</span>
                      <span className="text-muted-foreground ml-1">{safeRenderValue(analysis.risksConstraints.operationalPatterns, "")}</span>
                    </div>
                  )}
                  {analysis.risksConstraints.menuDirectionMismatches?.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Menu Direction Mismatches</p>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {analysis.risksConstraints.menuDirectionMismatches.map((item, idx) => (
                          <li key={idx}>• {safeRenderValue(item, "")}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Legacy Competition Analysis - for backwards compatibility */}
            {analysis.competitionAnalysis && analysis.competitionAnalysis.topCompetitors && !analysis.competitiveLandscape && (
              <Card data-testid="card-competition-analysis">
                <CardHeader>
                  <CardTitle className="text-lg">Competition Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.competitionAnalysis.topCompetitors.map((comp, idx) => (
                    <div key={idx} className="border-l-2 border-orange-500 pl-3 py-2" data-testid={`competitor-${idx}`}>
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-sm">{safeRenderValue(comp.brandName, "Competitor")}</h4>
                        <Badge variant="outline" className="text-xs">
                          {comp.mentions || 0} mentions
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">{safeRenderValue(comp.category, "")}</p>
                      {comp.ourSubstitute && (
                        <div className="mt-2 bg-muted/30 rounded p-2 text-xs">
                          <p><span className="font-medium">Our Alternative:</span> {safeRenderValue(comp.ourSubstitute, "N/A")}</p>
                          <p className="text-muted-foreground mt-1">{safeRenderValue(comp.substitutionRationale, "")}</p>
                          {comp.targetCocktails && comp.targetCocktails.length > 0 && (
                            <p className="mt-1 text-muted-foreground">
                              <span className="font-medium">Target cocktails:</span> {safeRenderValue(comp.targetCocktails, "")}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {analysis.competitionAnalysis.costComparison && (
                    <div className="bg-muted/30 rounded-lg p-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {safeRenderValue(analysis.competitionAnalysis.costComparison, "")}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Next Stage Button - Only show if stage 3 is current */}
            {currentStage === 3 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#722F37] hover:bg-[#722F37]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-4"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Wine Deep Dive...
                    </>
                  ) : (
                    <>
                      <Wine className="h-5 w-5 mr-2" />
                      Generate Wine Deep Dive
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#722F37] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Tap to generate comprehensive wine program analysis
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* WINE DEEP DIVE TAB - Stage 4 */}
          <TabsContent value="wine" className="p-4 mt-0 space-y-4">
            {/* Check if Wine Deep Dive data exists */}
            {(analysis as any).wineDeepDive ? (
              <>
                {/* Wine Program Summary */}
                <Card data-testid="card-wine-program-summary">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2 text-[#722F37]">
                      <Wine className="h-5 w-5" />
                      Wine Program Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-muted/30 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-[#722F37]">{(analysis as any).wineDeepDive.wineProgramSummary?.totalWinesListed || 0}</p>
                        <p className="text-xs text-muted-foreground">Total Wines</p>
                      </div>
                      <div className="bg-muted/30 rounded-lg p-3 text-center">
                        <p className="text-lg font-semibold">{(analysis as any).wineDeepDive.wineProgramSummary?.btgVsBottleRatio || 'N/A'}</p>
                        <p className="text-xs text-muted-foreground">BTG vs Bottle</p>
                      </div>
                    </div>
                    {/* Category Breakdown */}
                    {(analysis as any).wineDeepDive.wineProgramSummary?.categoryBreakdown && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Category Breakdown</p>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="bg-red-500/10 rounded p-2 text-center">
                            <p className="font-bold text-red-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.red || 0}</p>
                            <p>Red</p>
                          </div>
                          <div className="bg-yellow-500/10 rounded p-2 text-center">
                            <p className="font-bold text-yellow-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.white || 0}</p>
                            <p>White</p>
                          </div>
                          <div className="bg-pink-500/10 rounded p-2 text-center">
                            <p className="font-bold text-pink-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.rose || 0}</p>
                            <p>Rosé</p>
                          </div>
                          <div className="bg-amber-500/10 rounded p-2 text-center">
                            <p className="font-bold text-amber-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.sparkling || 0}</p>
                            <p>Sparkling</p>
                          </div>
                          <div className="bg-orange-500/10 rounded p-2 text-center">
                            <p className="font-bold text-orange-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.orange || 0}</p>
                            <p>Orange</p>
                          </div>
                          <div className="bg-purple-500/10 rounded p-2 text-center">
                            <p className="font-bold text-purple-500">{(analysis as any).wineDeepDive.wineProgramSummary.categoryBreakdown.fortified || 0}</p>
                            <p>Fortified</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {/* Top Opportunities */}
                    {(analysis as any).wineDeepDive.wineProgramSummary?.topOpportunities?.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-[#722F37]">Top Opportunities</p>
                        <ul className="space-y-1">
                          {(analysis as any).wineDeepDive.wineProgramSummary.topOpportunities.map((opp: string, idx: number) => (
                            <li key={idx} className="text-sm flex gap-2">
                              <span className="text-[#722F37] font-bold">•</span>
                              <span>{opp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Gap Analysis */}
                {(analysis as any).wineDeepDive.gapAnalysis && (
                  <Card data-testid="card-wine-gap-analysis">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-amber-500" />
                        Gap Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(analysis as any).wineDeepDive.gapAnalysis.missingVarietals?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-1">Missing Varietals</p>
                          <div className="flex flex-wrap gap-1">
                            {(analysis as any).wineDeepDive.gapAnalysis.missingVarietals.map((v: string, i: number) => (
                              <span key={i} className="text-xs bg-amber-500/10 text-amber-600 px-2 py-1 rounded">{v}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(analysis as any).wineDeepDive.gapAnalysis.missingRegions?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-1">Missing Regions</p>
                          <div className="flex flex-wrap gap-1">
                            {(analysis as any).wineDeepDive.gapAnalysis.missingRegions.map((r: string, i: number) => (
                              <span key={i} className="text-xs bg-blue-500/10 text-blue-600 px-2 py-1 rounded">{r}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(analysis as any).wineDeepDive.gapAnalysis.missingPricePoints?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-1">Missing Price Points</p>
                          <ul className="text-sm space-y-1">
                            {(analysis as any).wineDeepDive.gapAnalysis.missingPricePoints.map((p: string, i: number) => (
                              <li key={i} className="flex gap-2"><span className="text-muted-foreground">•</span>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* List Architecture & Pricing */}
                {(analysis as any).wineDeepDive.listArchitecture && (
                  <Card data-testid="card-wine-pricing">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-green-500" />
                        Pricing Insights
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-muted/30 rounded-lg p-3">
                          <p className="text-lg font-bold">{(analysis as any).wineDeepDive.listArchitecture.averageGlassPrice || 'N/A'}</p>
                          <p className="text-xs text-muted-foreground">Avg Glass Price</p>
                        </div>
                        <div className="bg-muted/30 rounded-lg p-3">
                          <p className="text-lg font-bold">{(analysis as any).wineDeepDive.listArchitecture.averageBottleMarkup || 'N/A'}</p>
                          <p className="text-xs text-muted-foreground">Avg Markup</p>
                        </div>
                      </div>
                      <p className="text-sm">{(analysis as any).wineDeepDive.listArchitecture.priceLadderClarity}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Tactical Recommendations */}
                {(analysis as any).wineDeepDive.tacticalRecommendations && (
                  <Card data-testid="card-wine-tactical">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Target className="h-5 w-5 text-[#722F37]" />
                        Tactical Sales Recommendations
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Fill-the-Gap Plays */}
                      {(analysis as any).wineDeepDive.tacticalRecommendations.fillTheGapPlays?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-[#722F37] mb-2">Fill-the-Gap Plays</p>
                          <div className="space-y-2">
                            {(analysis as any).wineDeepDive.tacticalRecommendations.fillTheGapPlays.map((play: any, idx: number) => (
                              <div key={idx} className="bg-muted/30 rounded-lg p-3">
                                <p className="text-sm font-medium">{play.opportunity}</p>
                                <p className="text-xs text-muted-foreground mt-1">SKU: {play.suggestedSku} • {play.placement}</p>
                                <p className="text-xs mt-1 italic">{play.pitch}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Portfolio Fit Suggestions */}
                      {(analysis as any).wineDeepDive.tacticalRecommendations.portfolioFitSuggestions?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-[#722F37] mb-2">Portfolio Fit Suggestions</p>
                          <div className="space-y-2">
                            {(analysis as any).wineDeepDive.tacticalRecommendations.portfolioFitSuggestions.map((sug: any, idx: number) => (
                              <div key={idx} className="bg-muted/30 rounded-lg p-3">
                                <p className="text-sm font-medium">{sug.sku}</p>
                                <p className="text-xs text-muted-foreground">{sug.placement} • {sug.pricePoint}</p>
                                <p className="text-xs mt-1">{sug.whyItFits}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Meeting Prep Notes */}
                {(analysis as any).wineDeepDive.meetingPrep && (
                  <Card data-testid="card-wine-meeting-prep">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Wine Meeting Prep
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(analysis as any).wineDeepDive.meetingPrep.buyerProfile && (
                        <div>
                          <p className="text-sm font-medium mb-1">Buyer Profile</p>
                          <p className="text-sm text-muted-foreground">{(analysis as any).wineDeepDive.meetingPrep.buyerProfile}</p>
                        </div>
                      )}
                      {(analysis as any).wineDeepDive.meetingPrep.keyQuestions?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-1">Key Questions</p>
                          <ul className="text-sm space-y-1">
                            {(analysis as any).wineDeepDive.meetingPrep.keyQuestions.map((q: string, i: number) => (
                              <li key={i} className="flex gap-2"><span className="text-[#722F37] font-bold">?</span>{q}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {(analysis as any).wineDeepDive.meetingPrep.talkingPoints?.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-1">Talking Points</p>
                          <ul className="text-sm space-y-1">
                            {(analysis as any).wineDeepDive.meetingPrep.talkingPoints.map((tp: string, i: number) => (
                              <li key={i} className="flex gap-2"><span className="text-primary font-bold">•</span>{tp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <Wine className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Wine Deep Dive analysis not yet generated.</p>
                </CardContent>
              </Card>
            )}

            {/* Next Stage Button - Generate Prep (Stage 5) */}
            {currentStage === 4 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-5"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Meeting Prep...
                    </>
                  ) : (
                    <>
                      Generate Meeting Prep
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#0EA5E9] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Tap to generate meeting prep, custom cocktails, and shareable summary
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* PREP TAB */}
          <TabsContent value="prep" className="p-4 mt-0 space-y-4">
            {/* Active Incentives for Pre-Meeting */}
            {workflowData?.incentivesPreMeeting && workflowData.incentivesPreMeeting.length > 0 && (
              <IncentiveSection
                title="Active Incentives"
                subtitle="Current promotions to mention during your pitch"
                incentives={workflowData.incentivesPreMeeting}
                defaultOpen={true}
              />
            )}
            
            {/* Pre-Meeting Documents - Brand Library materials for review */}
            {visitId && <PreMeetingDocuments visitId={visitId} />}
            
            {/* Section 1: Quick Account Snapshot */}
            {(analysis as any).quickAccountSnapshot && (
              <Card data-testid="card-quick-account-snapshot">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Store className="h-5 w-5" />
                    Quick Account Snapshot
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {(analysis as any).quickAccountSnapshot.venueType && (
                    <p><strong>Venue:</strong> {(analysis as any).quickAccountSnapshot.venueType}</p>
                  )}
                  {(analysis as any).quickAccountSnapshot.menuDirection && (
                    <p><strong>Menu Direction:</strong> {(analysis as any).quickAccountSnapshot.menuDirection}</p>
                  )}
                  {(analysis as any).quickAccountSnapshot.backBarIdentity && (
                    <p><strong>Back-Bar:</strong> {(analysis as any).quickAccountSnapshot.backBarIdentity}</p>
                  )}
                  {(analysis as any).quickAccountSnapshot.licensingType && (
                    <p><strong>License:</strong> {(analysis as any).quickAccountSnapshot.licensingType}</p>
                  )}
                  {(analysis as any).quickAccountSnapshot.neighborhoodContext && (
                    <p><strong>Neighborhood:</strong> {(analysis as any).quickAccountSnapshot.neighborhoodContext}</p>
                  )}
                  {(analysis as any).quickAccountSnapshot.publicPerception && (
                    <p><strong>Public Perception:</strong> {(analysis as any).quickAccountSnapshot.publicPerception}</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 2: Today's Top 3 Sales Objectives */}
            {(analysis as any).top3SalesObjectives && (analysis as any).top3SalesObjectives.length > 0 && (
              <Card data-testid="card-sales-objectives">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Today's Top 3 Sales Objectives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2 list-decimal list-inside">
                    {(analysis as any).top3SalesObjectives.map((obj: string, idx: number) => (
                      <li key={idx} className="text-sm" data-testid={`objective-${idx}`}>{obj}</li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )}

            {/* Section 3: Primary Opportunity Highlights */}
            {(analysis as any).primaryOpportunityHighlights && (analysis as any).primaryOpportunityHighlights.length > 0 && (
              <Card data-testid="card-opportunity-highlights">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Lightbulb className="h-5 w-5" />
                    Primary Opportunity Highlights
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(analysis as any).primaryOpportunityHighlights.map((opp: any, idx: number) => (
                    <div key={idx} className="border-l-2 border-primary pl-3" data-testid={`opportunity-${idx}`}>
                      <p className="text-sm font-medium">{opp.opportunity}</p>
                      {opp.portfolioBrand && <p className="text-xs text-primary">Brand: {opp.portfolioBrand}</p>}
                      {opp.whyItFits && <p className="text-xs text-muted-foreground">{opp.whyItFits}</p>}
                      {opp.buyerBenefit && <p className="text-xs text-muted-foreground">Benefit: {opp.buyerBenefit}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Section 4: Competitor Check */}
            {(analysis as any).competitorCheck && (
              <Card data-testid="card-competitor-check">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" />
                    Competitor Check
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {(analysis as any).competitorCheck.dominantCategories?.length > 0 && (
                    <div><strong>Dominant:</strong> {(analysis as any).competitorCheck.dominantCategories.join(', ')}</div>
                  )}
                  {(analysis as any).competitorCheck.competitorGaps?.length > 0 && (
                    <div><strong>Gaps:</strong> {(analysis as any).competitorCheck.competitorGaps.join(', ')}</div>
                  )}
                  {(analysis as any).competitorCheck.weakPlacements?.length > 0 && (
                    <div><strong>Weak Points:</strong> {(analysis as any).competitorCheck.weakPlacements.join(', ')}</div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 5: Buyer Profile & Meeting Approach */}
            {(analysis as any).buyerProfile && (
              <Card data-testid="card-buyer-profile">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Buyer Profile & Meeting Approach
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {(analysis as any).buyerProfile.howTheyThink && (
                    <p><strong>How They Think:</strong> {(analysis as any).buyerProfile.howTheyThink}</p>
                  )}
                  {(analysis as any).buyerProfile.whatTheyValue && (
                    <p><strong>What They Value:</strong> {(analysis as any).buyerProfile.whatTheyValue}</p>
                  )}
                  {(analysis as any).buyerProfile.messagingThatResonates && (
                    <p><strong>Messaging:</strong> {(analysis as any).buyerProfile.messagingThatResonates}</p>
                  )}
                  {(analysis as any).buyerProfile.whatToAvoid && (
                    <p className="text-destructive"><strong>Avoid:</strong> {(analysis as any).buyerProfile.whatToAvoid}</p>
                  )}
                  {(analysis as any).buyerProfile.effectiveApproach && (
                    <p><strong>Approach:</strong> {(analysis as any).buyerProfile.effectiveApproach}</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Section 6: Prior Report Follow-Up Items */}
            {(analysis as any).priorReportFollowUp && (analysis as any).priorReportFollowUp.length > 0 && (
              <Card data-testid="card-prior-follow-up">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <RotateCcw className="h-5 w-5" />
                    Prior Report Follow-Up
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {(analysis as any).priorReportFollowUp.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm flex gap-2" data-testid={`follow-up-${idx}`}>
                        <span className="text-primary">•</span>
                        <span>{safeRenderValue(item, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Section 7: Quick Pitches for Portfolio Brands */}
            {(analysis as any).quickPitches && (analysis as any).quickPitches.length > 0 && (
              <Card data-testid="card-quick-pitches">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Quick Pitches
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(analysis as any).quickPitches.map((pitch: any, idx: number) => (
                    <div key={idx} className="bg-muted/30 rounded-lg p-2" data-testid={`pitch-${idx}`}>
                      <p className="text-xs font-semibold text-primary">{pitch.brand}</p>
                      <p className="text-sm">{pitch.pitch}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Section 8: Suggested Meeting Flow */}
            {(analysis as any).suggestedMeetingFlow && (
              <Card data-testid="card-meeting-flow">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GitMerge className="h-5 w-5" />
                    Suggested Meeting Flow
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2 text-sm">
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">1.</span>
                      <span><strong>Open:</strong> {(analysis as any).suggestedMeetingFlow.openWithInsight}</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">2.</span>
                      <span><strong>Validate:</strong> {(analysis as any).suggestedMeetingFlow.validateWithSpecific}</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">3.</span>
                      <span><strong>Opportunity:</strong> {(analysis as any).suggestedMeetingFlow.introduceTopOpportunity}</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">4.</span>
                      <span><strong>Present SKU:</strong> {(analysis as any).suggestedMeetingFlow.presentStrongestSku}</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">5.</span>
                      <span><strong>Close:</strong> {(analysis as any).suggestedMeetingFlow.closingQuestion}</span>
                    </li>
                  </ol>
                </CardContent>
              </Card>
            )}

            {/* Section 9: Activation Ideas */}
            {(analysis as any).activationIdeas && (analysis as any).activationIdeas.length > 0 && (
              <Card data-testid="card-activation-ideas">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    Activation Ideas
                  </CardTitle>
                  <CardDescription>Venue-specific promotional concepts to pitch</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(analysis as any).activationIdeas.map((idea: any, idx: number) => (
                    <div key={idx} className="border rounded-lg p-4 space-y-3" data-testid={`activation-idea-${idx}`}>
                      <h4 className="font-semibold text-primary">{idea.title}</h4>
                      <p className="text-sm text-muted-foreground">{idea.concept}</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="font-medium">Featured Brands:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {idea.featuredBrands?.map((brand: string, bidx: number) => (
                              <Badge key={bidx} variant="secondary">{brand}</Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">Target Audience:</span>
                          <p className="text-muted-foreground">{idea.targetAudience}</p>
                        </div>
                        <div>
                          <span className="font-medium">Timing:</span>
                          <p className="text-muted-foreground">{idea.timing}</p>
                        </div>
                        <div>
                          <span className="font-medium">Expected Outcome:</span>
                          <p className="text-muted-foreground">{idea.expectedOutcome}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Legacy: Pre-Meeting Checklist - for backwards compatibility */}
            {analysis.preMeetingChecklist && analysis.preMeetingChecklist.length > 0 && !(analysis as any).quickAccountSnapshot && (
              <Card data-testid="card-pre-meeting-checklist">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    Pre-Meeting Checklist
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {analysis.preMeetingChecklist.map((item, idx) => (
                      <li key={idx} className="text-sm flex gap-2 items-start" data-testid={`checklist-${idx}`}>
                        <div className="h-4 w-4 border-2 border-primary rounded shrink-0 mt-0.5" />
                        <span>{safeRenderValue(item, "")}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Legacy: Follow-Up Plan - for backwards compatibility */}
            {analysis.followUpPlan && !(analysis as any).quickAccountSnapshot && (
              <Card data-testid="card-follow-up-plan">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Follow-Up Plan
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {safeRenderValue(analysis.followUpPlan, "No follow-up plan available")}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Next Stage Button - Only show if stage 5 is current (need to generate Brand Spotlight) */}
            {currentStage === 5 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage || !hasUrlVisitId}
                  className="w-full h-14 bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-6"
                >
                  {isGeneratingStage ? (
                    <>
                      <IOSSpinner size="sm" color="white" className="mr-2" />
                      Generating Brand Spotlight...
                    </>
                  ) : (
                    <>
                      <Star className="h-5 w-5 mr-2" />
                      Generate Brand Spotlight
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                {isGeneratingStage ? (
                  <p className="text-xs text-[#F59E0B] text-center mt-2 flex items-center justify-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    Keep screen on while generating
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280] text-center mt-2">
                    Final step! Tap to generate brand spotlight, incentives, and complete the report
                  </p>
                )}
              </div>
            )}

            {/* Continue to Meeting Mode - Show when Stage 4+ but only enable at Stage 6 */}
            {currentStage >= 4 && !isCompleted && (
              <div className="mt-6 mb-4">
                {currentStage >= 6 ? (
                  <Link href={`/meeting/${visitId}`}>
                    <Button
                      className="w-full h-14 bg-[#22C55E] hover:bg-[#22C55E]/90 text-white font-semibold text-base"
                      data-testid="button-continue-meeting"
                    >
                      <CheckCircle2 className="h-5 w-5 mr-2" />
                      Continue to Meeting Mode
                    </Button>
                  </Link>
                ) : (
                  <Button
                    className="w-full h-14 bg-[#22C55E]/40 text-white/50 font-semibold text-base cursor-not-allowed"
                    data-testid="button-continue-meeting"
                    disabled
                  >
                    <CheckCircle2 className="h-5 w-5 mr-2" />
                    Continue to Meeting Mode
                  </Button>
                )}
                <p className="text-xs text-[#6B7280] text-center mt-2">
                  {currentStage >= 6 
                    ? "Ready to document your meeting and generate action items"
                    : "Complete all stages to unlock Meeting Mode"
                  }
                </p>
              </div>
            )}

            {/* Visit Already Completed Notice */}
            {isCompleted && (
              <div className="mt-6 mb-4 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#22C55E] mx-auto mb-2" />
                <p className="text-white font-medium">Visit Completed</p>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  This visit has been marked as complete.
                </p>
              </div>
            )}
          </TabsContent>

          {/* BRAND SPECIALS TAB - Show at Stage 6, or legacy 5-stage reports (Stage 4+ with no wineDeepDive and existing brand data) */}
          {(currentStage >= 6 || (currentStage >= 4 && !(analysis as any).wineDeepDive && analysis.brandSpecials && analysis.brandSpecials.brands.length > 0)) && analysis.brandSpecials && analysis.brandSpecials.brands.length > 0 && (
            <TabsContent value="brands" className="p-4 mt-0 space-y-4">
              {analysis.brandSpecials.brands.map((brand, idx) => (
                <Card key={brand.id} data-testid={`card-brand-${idx}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Gift className="h-5 w-5 text-primary" />
                          {brand.name}
                        </CardTitle>
                        <div className="flex gap-2 mt-2">
                          {brand.category && (
                            <Badge variant="secondary" data-testid={`brand-category-${idx}`}>
                              {brand.category}
                            </Badge>
                          )}
                          {brand.zones.map((zone, zoneIdx) => (
                            <Badge key={zoneIdx} variant="outline" data-testid={`brand-zone-${idx}-${zoneIdx}`}>
                              {zone}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {brand.website && (
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            data-testid={`brand-website-${idx}`}
                          >
                            <a href={brand.website} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        {brand.instagram && (
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            data-testid={`brand-instagram-${idx}`}
                          >
                            <a href={brand.instagram} target="_blank" rel="noopener noreferrer">
                              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                              </svg>
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* How to Leverage */}
                    <div className="bg-primary/5 rounded-lg p-3">
                      <p className="text-sm font-medium mb-1">How to Leverage</p>
                      <p className="text-sm text-muted-foreground">{brand.howToLeverage}</p>
                    </div>

                    {/* Zone Promotions */}
                    {brand.promotions.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">Zone Promotions</p>
                        <div className="space-y-2">
                          {brand.promotions.map((promo, promoIdx) => (
                            <a
                              key={promoIdx}
                              href={promo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-md bg-muted/50 hover-elevate active-elevate-2 group"
                              data-testid={`brand-promotion-${idx}-${promoIdx}`}
                            >
                              <FileText className="h-4 w-4 text-primary shrink-0" />
                              <span className="text-sm flex-1">{promo.filename}</span>
                              <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-foreground shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Training Documents */}
                    {brand.trainingDocs.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">Training Documents</p>
                        <div className="space-y-2">
                          {brand.trainingDocs.map((doc, docIdx) => (
                            <a
                              key={docIdx}
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-md bg-muted/50 hover-elevate active-elevate-2 group"
                              data-testid={`brand-training-${idx}-${docIdx}`}
                            >
                              <FileText className="h-4 w-4 text-primary shrink-0" />
                              <span className="text-sm flex-1">{doc.filename}</span>
                              <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-foreground shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          )}

          {/* BRAND SPOTLIGHT TAB - Show at Stage 6, or legacy 5-stage reports (Stage 4+ with no wineDeepDive and existing spotlight data) */}
          {(currentStage >= 6 || (currentStage >= 4 && !(analysis as any).wineDeepDive && (analysis.brandSpotlightByCategory || analysis.brandSpotlight))) && (
            <TabsContent value="spotlight" className="p-4 mt-0 space-y-4">
              {(() => {
                const hasLegacySpotlight = analysis.brandSpotlight && analysis.brandSpotlight.length > 0;
                const hasCategorySpotlight = analysis.brandSpotlightByCategory && 
                  !analysis.brandSpotlightByCategory.blankMessage &&
                  (["spirits", "wine", "beer", "rtd", "na"] as const).some(cat => {
                    const data = analysis.brandSpotlightByCategory?.[cat];
                    return data && data !== "NO BRAND SPONSORED" && Array.isArray(data) && data.length > 0;
                  });
                const hasIncentives = workflowData?.incentivesPreMeeting && workflowData.incentivesPreMeeting.length > 0;
                
                // Check for spirits and wine content specifically
                const spiritsData = analysis.brandSpotlightByCategory?.spirits;
                const wineData = analysis.brandSpotlightByCategory?.wine;
                const hasSpiritsContent = spiritsData && spiritsData !== "NO BRAND SPONSORED" && Array.isArray(spiritsData) && spiritsData.length > 0;
                const hasWineContent = wineData && wineData !== "NO BRAND SPONSORED" && Array.isArray(wineData) && wineData.length > 0;
                const hasOtherContent = (["beer", "rtd", "na"] as const).some(cat => {
                  const data = analysis.brandSpotlightByCategory?.[cat];
                  return data && data !== "NO BRAND SPONSORED" && Array.isArray(data) && data.length > 0;
                });
                
                // NON-NEGOTIABLE: If no brands with Paid Intensity AND no incentives, show blank message
                if (!hasLegacySpotlight && !hasCategorySpotlight && !hasIncentives) {
                  const blankMessage = analysis.brandSpotlightByCategory?.blankMessage || 
                    "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!";
                  
                  return (
                    <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
                      <CardContent className="py-12 text-center">
                        <Star className="h-12 w-12 text-[#F59E0B]/30 mx-auto mb-4" />
                        <p className="text-[#9CA3AF] text-sm leading-relaxed max-w-md mx-auto">
                          {blankMessage}
                        </p>
                      </CardContent>
                    </Card>
                  );
                }
                
                // Helper function to render brand spotlight cards for a category
                const renderBrandCards = (categoryData: BrandSpotlightItem[], categoryName: string) => (
                  <div className="space-y-3">
                    {categoryData.map((brand, idx) => (
                      <Card key={idx} className="bg-[#1a1a1a] border-[#2a2a2a]" data-testid={`card-spotlight-${categoryName.toLowerCase()}-${idx}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg text-white flex items-center gap-2">
                              {brand.brandName}
                            </CardTitle>
                            <Badge variant="secondary" className="bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30">
                              {categoryName}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {brand.overview && (
                            <div>
                              <p className="text-sm font-medium text-[#9CA3AF] mb-1">Overview</p>
                              <p className="text-sm text-white">{brand.overview}</p>
                            </div>
                          )}
                          {(brand.venueFit || brand.accountFit) && (
                            <div className="bg-[#0EA5E9]/10 rounded-lg p-3">
                              <p className="text-sm font-medium text-[#0EA5E9] mb-1 flex items-center gap-1">
                                <Target className="h-4 w-4" />
                                Why It Fits This Venue
                              </p>
                              <p className="text-sm text-white">{brand.venueFit || brand.accountFit}</p>
                            </div>
                          )}
                          {brand.menuImprovement && (
                            <div className="bg-[#10B981]/10 rounded-lg p-3">
                              <p className="text-sm font-medium text-[#10B981] mb-1 flex items-center gap-1">
                                <Utensils className="h-4 w-4" />
                                Menu Improvement
                              </p>
                              <p className="text-sm text-white">{brand.menuImprovement}</p>
                            </div>
                          )}
                          {brand.productCatalog && brand.productCatalog.length > 0 && (
                            <div>
                              <p className="text-sm font-medium text-[#9CA3AF] mb-2 flex items-center gap-1">
                                <DollarSign className="h-4 w-4" />
                                Product Catalog
                              </p>
                              <div className="space-y-1">
                                {brand.productCatalog.map((product, pIdx) => (
                                  <div key={pIdx} className="flex items-center justify-between text-sm bg-[#2a2a2a] rounded p-2">
                                    <div className="flex-1">
                                      <span className="text-white">{product.name || product.productName}</span>
                                      {product.description && (
                                        <p className="text-xs text-[#9CA3AF] mt-0.5">{product.description}</p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 text-[#9CA3AF]">
                                      {product.size && <span>{product.size}</span>}
                                      {(product.price || product.wholesalePrice) && (
                                        <Badge variant="outline" className="text-[#10B981] border-[#10B981]/30">
                                          {product.price || product.wholesalePrice}
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {brand.menuPairings && brand.menuPairings.length > 0 && (
                            <div>
                              <p className="text-sm font-medium text-[#9CA3AF] mb-2">Menu Pairings</p>
                              <div className="space-y-2">
                                {brand.menuPairings.map((pairing, pIdx) => (
                                  <div key={pIdx} className="bg-[#2a2a2a] rounded-lg p-3">
                                    <p className="text-sm font-medium text-white">{pairing.menuItem}</p>
                                    <p className="text-xs text-[#9CA3AF] mt-1">{pairing.pairing}</p>
                                    {pairing.talkingPoint && (
                                      <p className="text-xs text-[#F59E0B] mt-1 italic">"{pairing.talkingPoint}"</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {brand.pitchStrategy && (
                            <div className="bg-[#F59E0B]/10 rounded-lg p-3">
                              <p className="text-sm font-medium text-[#F59E0B] mb-1 flex items-center gap-1">
                                <Lightbulb className="h-4 w-4" />
                                Pitch Strategy
                              </p>
                              <p className="text-sm text-white">{brand.pitchStrategy}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                );
                
                return (
                  <>
                    {/* Active Incentives Section */}
                    {hasIncentives && workflowData?.incentivesPreMeeting && (
                      <IncentiveSection
                        title="Active Incentives & Promotions"
                        subtitle="Current deals to highlight during your pitch"
                        incentives={workflowData.incentivesPreMeeting}
                        defaultOpen={true}
                      />
                    )}
                    
                    {/* Spirits / Wine Subtabs for Brand-Controlled Content */}
                    {(hasSpiritsContent || hasWineContent) && (
                      <div className="space-y-4">
                        <div className="flex gap-2 border-b border-[#2a2a2a] pb-2">
                          <Button
                            variant={spotlightSubtab === "spirits" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setSpotlightSubtab("spirits")}
                            className={spotlightSubtab === "spirits" 
                              ? "bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-black" 
                              : "text-[#9CA3AF] hover:text-white"}
                            data-testid="subtab-spirits"
                          >
                            <GlassWater className="h-4 w-4 mr-1" />
                            Spirits
                          </Button>
                          <Button
                            variant={spotlightSubtab === "wine" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setSpotlightSubtab("wine")}
                            className={spotlightSubtab === "wine" 
                              ? "bg-[#722F37] hover:bg-[#722F37]/90 text-white" 
                              : "text-[#9CA3AF] hover:text-white"}
                            data-testid="subtab-wine"
                          >
                            <Wine className="h-4 w-4 mr-1" />
                            Wine
                          </Button>
                        </div>
                        
                        {/* Spirits Subtab Content */}
                        {spotlightSubtab === "spirits" && (
                          <>
                            {hasSpiritsContent && spiritsData && Array.isArray(spiritsData) ? (
                              renderBrandCards(spiritsData, "Spirits")
                            ) : (
                              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
                                <CardContent className="py-8 text-center">
                                  <GlassWater className="h-10 w-10 text-[#9CA3AF]/30 mx-auto mb-3" />
                                  <p className="text-[#9CA3AF] text-sm">No spirits brand content available.</p>
                                </CardContent>
                              </Card>
                            )}
                          </>
                        )}
                        
                        {/* Wine Subtab Content */}
                        {spotlightSubtab === "wine" && (
                          <>
                            {hasWineContent && wineData && Array.isArray(wineData) ? (
                              renderBrandCards(wineData, "Wine")
                            ) : (
                              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
                                <CardContent className="py-8 text-center">
                                  <Wine className="h-10 w-10 text-[#722F37]/30 mx-auto mb-3" />
                                  <p className="text-[#9CA3AF] text-sm">No wine brand content available.</p>
                                </CardContent>
                              </Card>
                            )}
                          </>
                        )}
                      </div>
                    )}
                    
                    {/* Render legacy brandSpotlight (flat array) */}
                    {hasLegacySpotlight && analysis.brandSpotlight && !hasSpiritsContent && !hasWineContent && (
                      <div className="space-y-3">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Star className="h-5 w-5 text-[#F59E0B]" />
                          Brand Spotlight
                        </h3>
                        {analysis.brandSpotlight.map((brand, idx) => (
                          <Card key={idx} className="bg-[#1a1a1a] border-[#2a2a2a]" data-testid={`card-spotlight-legacy-${idx}`}>
                            <CardHeader className="pb-2">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-lg text-white flex items-center gap-2">
                                  {brand.brandName}
                                </CardTitle>
                                <Badge variant="secondary" className="bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30">
                                  {brand.category || 'Spirits'}
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              {brand.overview && (
                                <div>
                                  <p className="text-sm font-medium text-[#9CA3AF] mb-1">Overview</p>
                                  <p className="text-sm text-white">{brand.overview}</p>
                                </div>
                              )}
                              {(brand.venueFit || brand.accountFit) && (
                                <div className="bg-[#0EA5E9]/10 rounded-lg p-3">
                                  <p className="text-sm font-medium text-[#0EA5E9] mb-1 flex items-center gap-1">
                                    <Target className="h-4 w-4" />
                                    Why It Fits This Venue
                                  </p>
                                  <p className="text-sm text-white">{brand.venueFit || brand.accountFit}</p>
                                </div>
                              )}
                              {brand.pitchStrategy && (
                                <div className="bg-[#F59E0B]/10 rounded-lg p-3">
                                  <p className="text-sm font-medium text-[#F59E0B] mb-1 flex items-center gap-1">
                                    <Lightbulb className="h-4 w-4" />
                                    Pitch Strategy
                                  </p>
                                  <p className="text-sm text-white">{brand.pitchStrategy}</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  
                    {/* Render other category-based brandSpotlightByCategory (Beer, RTD, N/A) */}
                    {hasOtherContent && analysis.brandSpotlightByCategory && (["beer", "rtd", "na"] as const).map((category) => {
                      const categoryData = analysis.brandSpotlightByCategory?.[category];
                      if (!categoryData || categoryData === "NO BRAND SPONSORED") return null;
                      if (!Array.isArray(categoryData) || categoryData.length === 0) return null;
                      
                      const categoryLabels = {
                        beer: "Beer",
                        rtd: "RTD",
                        na: "Non-Alcoholic"
                      };
                
                      return (
                        <div key={category} className="space-y-3">
                          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Star className="h-5 w-5 text-[#F59E0B]" />
                            {categoryLabels[category]}
                          </h3>
                          {renderBrandCards(categoryData, categoryLabels[category])}
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </TabsContent>
          )}

          {/* WINE INTELLIGENCE REPORT TAB - Show at Stage 6, or legacy 5-stage reports (Stage 5+ with no wineDeepDive and existing wineIntelligence data) */}
          {(currentStage >= 6 || (currentStage >= 5 && !(analysis as any).wineDeepDive && analysis.wineIntelligence)) && (
            <TabsContent value="wineintel" className="p-4 mt-0 space-y-4">
              {/* Generate Wine Report Button - show if no wine intelligence data */}
              {!analysis.wineIntelligence && (
                <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
                  <CardContent className="py-8 text-center">
                    <Wine className="h-12 w-12 text-[#722F37] mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">Wine Intelligence Report</h3>
                    <p className="text-sm text-[#9CA3AF] mb-4 max-w-md mx-auto">
                      Generate AI-powered wine analysis with margin insights, category gaps, tactics, and selling scripts tailored for this venue.
                    </p>
                    <Button
                      onClick={handleGenerateWineReport}
                      disabled={isGeneratingWine || !hasUrlVisitId}
                      className="bg-[#722F37] hover:bg-[#722F37]/90 text-white"
                      data-testid="button-generate-wine-report"
                    >
                      {isGeneratingWine ? (
                        <>
                          <IOSSpinner size="sm" color="white" className="mr-2" />
                          Generating Wine Intelligence...
                        </>
                      ) : (
                        <>
                          <Wine className="h-4 w-4 mr-2" />
                          Generate Wine Report
                        </>
                      )}
                    </Button>
                    {isGeneratingWine && (
                      <p className="text-xs text-[#722F37] text-center mt-3 flex items-center justify-center gap-1">
                        <Smartphone className="h-3 w-3" />
                        Keep screen on while generating
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Wine Intelligence Report Content */}
              {analysis.wineIntelligence && (
                <>
                  {/* Wine Overview Section */}
                  <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-wine-overview">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2 text-white">
                        <Wine className="h-5 w-5 text-[#722F37]" />
                        Wine Overview
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-[#9CA3AF] mb-1">Program Style</p>
                        <p className="text-sm text-white">{analysis.wineIntelligence.wineOverview?.programStyle || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#9CA3AF] mb-1">Price Tiers</p>
                        <p className="text-sm text-white">{analysis.wineIntelligence.wineOverview?.priceTiers || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#9CA3AF] mb-1">Guest Behavior</p>
                        <p className="text-sm text-white">{analysis.wineIntelligence.wineOverview?.guestBehavior || "N/A"}</p>
                      </div>
                      {analysis.wineIntelligence.wineOverview?.neighborhoodPositioning && (
                        <div>
                          <p className="text-sm font-medium text-[#9CA3AF] mb-1">Neighborhood Positioning</p>
                          <p className="text-sm text-white">{analysis.wineIntelligence.wineOverview.neighborhoodPositioning}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Wine Analysis Section */}
                  <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-wine-analysis">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2 text-white">
                        <TrendingUp className="h-5 w-5 text-[#10B981]" />
                        Wine Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* BTG Margin Map */}
                      {analysis.wineIntelligence.wineAnalysis?.btgMarginMap && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">BTG Margin Map</p>
                          {(analysis.wineIntelligence.wineAnalysis.btgMarginMap.strongMargin?.length ?? 0) > 0 && (
                            <div className="mb-2">
                              <p className="text-xs text-[#10B981] mb-1">Strong Margin SKUs:</p>
                              {analysis.wineIntelligence.wineAnalysis.btgMarginMap.strongMargin?.map((item, idx) => (
                                <div key={idx} className="text-sm text-[#9CA3AF] ml-2">• {item.sku}: {item.reason}</div>
                              ))}
                            </div>
                          )}
                          {(analysis.wineIntelligence.wineAnalysis.btgMarginMap.weakMargin?.length ?? 0) > 0 && (
                            <div>
                              <p className="text-xs text-[#F59E0B] mb-1">Weak Margin SKUs (Upgrade Opportunities):</p>
                              {analysis.wineIntelligence.wineAnalysis.btgMarginMap.weakMargin?.map((item, idx) => (
                                <div key={idx} className="text-sm text-[#9CA3AF] ml-2">
                                  • {item.sku}: {item.reason}
                                  {item.upgradeOption && <span className="text-[#10B981]"> → {item.upgradeOption}</span>}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Category Gaps */}
                      {analysis.wineIntelligence.wineAnalysis?.categoryGaps && analysis.wineIntelligence.wineAnalysis.categoryGaps.length > 0 && (
                        <div className="bg-[#F59E0B]/10 rounded-lg p-3">
                          <p className="text-sm font-medium text-[#F59E0B] mb-1">Category Gaps</p>
                          <ul className="text-sm text-white space-y-1">
                            {analysis.wineIntelligence.wineAnalysis.categoryGaps.map((gap, idx) => (
                              <li key={idx}>• {gap}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Food Pairing Alignment */}
                      {analysis.wineIntelligence.wineAnalysis?.foodPairingAlignment && analysis.wineIntelligence.wineAnalysis.foodPairingAlignment.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">Food & Wine Pairing Opportunities</p>
                          <div className="space-y-2">
                            {analysis.wineIntelligence.wineAnalysis.foodPairingAlignment.map((pairing, idx) => (
                              <div key={idx} className="bg-[#2a2a2a] rounded-lg p-3">
                                <p className="text-sm text-white">{pairing.dish}</p>
                                <p className="text-xs text-[#9CA3AF] mt-1">Pairs with: {pairing.wineStyle}</p>
                                {pairing.distributorSku && (
                                  <Badge className="mt-1 bg-[#722F37]/20 text-[#722F37] border-[#722F37]/30">
                                    Suggest: {pairing.distributorSku}
                                  </Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Seasonal Strategy */}
                      {analysis.wineIntelligence.wineAnalysis?.seasonalStrategy && (
                        <div className="bg-[#722F37]/10 rounded-lg p-3">
                          <p className="text-sm font-medium text-[#722F37] mb-1 flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Seasonal Strategy
                          </p>
                          <p className="text-sm text-white">{analysis.wineIntelligence.wineAnalysis.seasonalStrategy}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Wine Tactics Section */}
                  <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-wine-tactics">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2 text-white">
                        <Target className="h-5 w-5 text-[#0EA5E9]" />
                        Wine Tactics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Drop-in Suggestions */}
                      {analysis.wineIntelligence.wineTactics?.dropInSuggestions && analysis.wineIntelligence.wineTactics.dropInSuggestions.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">Drop-in SKU Suggestions</p>
                          <div className="space-y-2">
                            {analysis.wineIntelligence.wineTactics.dropInSuggestions.map((suggestion, idx) => (
                              <div key={idx} className="border-l-2 border-[#722F37] pl-3 py-2">
                                <p className="text-sm font-medium text-white">{suggestion.sku}</p>
                                <p className="text-xs text-[#9CA3AF]">Placement: {suggestion.placement}</p>
                                {suggestion.replaces && <p className="text-xs text-[#F59E0B]">Replaces: {suggestion.replaces}</p>}
                                <p className="text-xs text-[#10B981] mt-1">{suggestion.marginNote}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Trade-Up Opportunities */}
                      {analysis.wineIntelligence.wineTactics?.tradeUpOpportunities && analysis.wineIntelligence.wineTactics.tradeUpOpportunities.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">Trade-Up Opportunities</p>
                          <div className="space-y-2">
                            {analysis.wineIntelligence.wineTactics.tradeUpOpportunities.map((opp, idx) => (
                              <div key={idx} className="bg-[#10B981]/10 rounded-lg p-3">
                                <p className="text-sm text-white">
                                  <span className="text-[#9CA3AF]">{opp.from}</span>
                                  <ArrowRight className="h-3 w-3 inline mx-2 text-[#10B981]" />
                                  <span className="font-medium">{opp.to}</span>
                                </p>
                                <p className="text-xs text-[#9CA3AF] mt-1 italic">"{opp.pitch}"</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Selling Scripts */}
                      {analysis.wineIntelligence.wineTactics?.sellingScripts && analysis.wineIntelligence.wineTactics.sellingScripts.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2 flex items-center gap-1">
                            <MessageSquare className="h-4 w-4" />
                            Staff Selling Scripts
                          </p>
                          <div className="space-y-2">
                            {analysis.wineIntelligence.wineTactics.sellingScripts.map((script, idx) => (
                              <div key={idx} className="bg-[#2a2a2a] rounded-lg p-3">
                                <p className="text-sm text-[#F59E0B] italic">"{script}"</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Wine Prep Section */}
                  <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-wine-prep">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2 text-white">
                        <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                        Wine Prep Checklist
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Top Opportunities */}
                      {analysis.wineIntelligence.winePrep?.topOpportunities && analysis.wineIntelligence.winePrep.topOpportunities.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">Top 3 Wine Opportunities</p>
                          <ul className="space-y-1">
                            {analysis.wineIntelligence.winePrep.topOpportunities.map((opp, idx) => (
                              <li key={idx} className="text-sm text-[#9CA3AF] flex gap-2 items-start">
                                <span className="text-[#22C55E] font-bold">{idx + 1}.</span>
                                <span>{opp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Priority SKUs */}
                      {analysis.wineIntelligence.winePrep?.prioritySkus && analysis.wineIntelligence.winePrep.prioritySkus.length > 0 && (
                        <div className="bg-[#722F37]/10 rounded-lg p-3">
                          <p className="text-sm font-medium text-[#722F37] mb-1">Priority SKUs to Present</p>
                          <div className="flex flex-wrap gap-2">
                            {analysis.wineIntelligence.winePrep.prioritySkus.map((sku, idx) => (
                              <Badge key={idx} variant="outline" className="border-[#722F37]/30 text-white">
                                {sku}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Hero Bottle */}
                      {analysis.wineIntelligence.winePrep?.heroBottle && (
                        <div className="bg-[#F59E0B]/10 rounded-lg p-3">
                          <p className="text-sm font-medium text-[#F59E0B] mb-1 flex items-center gap-1">
                            <Star className="h-4 w-4" />
                            Hero Bottle for Bottle List
                          </p>
                          <p className="text-sm text-white">{analysis.wineIntelligence.winePrep.heroBottle}</p>
                        </div>
                      )}

                      {/* Key Pairings */}
                      {analysis.wineIntelligence.winePrep?.keyPairings && analysis.wineIntelligence.winePrep.keyPairings.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-white mb-2">Key Pairings to Mention</p>
                          <ul className="space-y-1">
                            {analysis.wineIntelligence.winePrep.keyPairings.map((pairing, idx) => (
                              <li key={idx} className="text-sm text-[#9CA3AF]">• {pairing}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Pain Points */}
                      {analysis.wineIntelligence.winePrep?.painPoints && analysis.wineIntelligence.winePrep.painPoints.length > 0 && (
                        <div className="bg-[#EF4444]/10 rounded-lg p-3">
                          <p className="text-sm font-medium text-[#EF4444] mb-1 flex items-center gap-1">
                            <AlertTriangle className="h-4 w-4" />
                            Inferred Pain Points
                          </p>
                          <ul className="space-y-1">
                            {analysis.wineIntelligence.winePrep.painPoints.map((point, idx) => (
                              <li key={idx} className="text-sm text-white">• {point}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Wine Brand Spotlight (Mini, Internal) */}
                  {analysis.wineIntelligence.wineBrandSpotlight?.priorityBrands && analysis.wineIntelligence.wineBrandSpotlight.priorityBrands.length > 0 && (
                    <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-wine-brand-spotlight">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2 text-white">
                          <Star className="h-5 w-5 text-[#F59E0B]" />
                          Priority Wine Brands
                        </CardTitle>
                        <p className="text-xs text-[#9CA3AF]">Internal rep guidance - wine brands to prioritize</p>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {analysis.wineIntelligence.wineBrandSpotlight.priorityBrands.map((brand, idx) => (
                          <div key={idx} className="border-l-2 border-[#F59E0B] pl-3 py-2">
                            <p className="text-sm font-medium text-white">{brand.name}</p>
                            {brand.skus && brand.skus.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {brand.skus.map((sku, sIdx) => (
                                  <Badge key={sIdx} variant="outline" className="text-xs border-[#722F37]/30 text-[#9CA3AF]">
                                    {sku}
                                  </Badge>
                                ))}
                              </div>
                            )}
                            {brand.incentives && brand.incentives.length > 0 && (
                              <div className="mt-2">
                                {brand.incentives.map((incentive, iIdx) => (
                                  <p key={iIdx} className="text-xs text-[#10B981]">🎁 {incentive}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </TabsContent>
          )}
        </Tabs>

        <div className="p-4 space-y-3">
          {hasUrlVisitId && (
            <Button 
              className={currentStage >= 6 
                ? "w-full h-12 bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-black font-semibold text-base"
                : "w-full h-12 bg-[#F59E0B]/40 text-black/50 font-semibold text-base cursor-not-allowed"
              }
              data-testid="button-meeting-mode"
              onClick={() => currentStage >= 6 ? window.location.href = `/meeting/${propVisitId}` : undefined}
              disabled={currentStage < 6}
            >
              <MessageSquare className="h-5 w-5 mr-2" />
              Continue to Meeting Mode
            </Button>
          )}
          <Button 
            variant="outline"
            className={currentStage >= 6 
              ? "w-full h-12 border-[#2a2a2a] text-white hover:bg-white/10 text-base"
              : "w-full h-12 border-[#2a2a2a]/50 text-white/50 text-base cursor-not-allowed"
            }
            data-testid="button-complete"
            onClick={() => hasUrlVisitId && currentStage >= 6 ? completeVisitMutation.mutate() : currentStage >= 6 ? setLocation("/") : undefined}
            disabled={isCompleted || completeVisitMutation.isPending || !hasUrlVisitId || currentStage < 6}
            title={currentStage < 6 ? "Complete all 6 stages to enable this option" : !hasUrlVisitId ? "Navigate to this visit from your account page to complete it" : undefined}
          >
            {completeVisitMutation.isPending ? (
              <IOSSpinner size="sm" color="white" className="mr-2" />
            ) : isCompleted ? (
              <CheckCircle2 className="h-5 w-5 mr-2" />
            ) : null}
            {isCompleted ? "Visit Completed" : "Complete Visit"}
          </Button>
          {currentStage < 6 && !isCompleted && (
            <p className="text-xs text-[#6B7280] text-center">
              Complete all 6 stages to unlock these options
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, Download, Share2, CheckCircle2, Target, Lightbulb, MessageSquare, FileText, Calendar, TrendingUp, Users, AlertTriangle, ChefHat, Gift, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";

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
  profitabilityTag: string;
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
  dealStructure: string;
  preMeetingChecklist: string[];
  followUpPlan: string;
  pourCostAnalysis: {
    targetBenchmark: string;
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
}

interface VisitData {
  visit: {
    id: string;
    accountName: string;
    barscanAnalysis: string | null;
  };
  analysis?: BarScanAnalysisV2;
  recommendations?: any[];
  pourCostAnalysis?: any[];
}

interface SummaryProps {
  visitId?: string;
}

export default function Summary({ visitId }: SummaryProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [analysis, setAnalysis] = useState<BarScanAnalysisV2 | null>(null);

  // Fetch visit from API if visitId is provided
  const { data: fetchedVisit, isLoading: isFetchingVisit, isError } = useQuery<any>({
    queryKey: ['/api/visits', visitId],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${visitId}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch visit");
      return response.json();
    },
    enabled: !!visitId,
  });

  useEffect(() => {
    // If visitId is provided, load from API
    if (visitId && fetchedVisit) {
      const visit = fetchedVisit.visit;
      const data: VisitData = {
        visit: visit,
        recommendations: fetchedVisit.recommendations || [],
        pourCostAnalysis: fetchedVisit.pourCostAnalysis || [],
      };
      setVisitData(data);
      
      // Parse BARSCAN analysis if present
      if (visit.barscanAnalysis) {
        try {
          const parsedAnalysis = JSON.parse(visit.barscanAnalysis);
          setAnalysis(parsedAnalysis);
        } catch (e) {
          console.error("Failed to parse BARSCAN analysis:", e);
          // Leave analysis as null but still show other data if available
        }
      }
    } else if (!visitId) {
      // Load from sessionStorage for new visits
      const storedData = sessionStorage.getItem("latestVisit");
      if (storedData) {
        const data = JSON.parse(storedData) as VisitData;
        setVisitData(data);
        
        // Parse BARSCAN analysis from visit or direct analysis
        if (data.analysis) {
          setAnalysis(data.analysis);
        } else if (data.visit.barscanAnalysis) {
          try {
            setAnalysis(JSON.parse(data.visit.barscanAnalysis));
          } catch (e) {
            console.error("Failed to parse BARSCAN analysis:", e);
          }
        }
      }
    }
  }, [visitId, fetchedVisit]);

  const handleShare = () => {
    if (!analysis) return;
    
    // Create shareable summary text
    const summary = analysis.shareableSummary.join('\n');
    const shareText = `${analysis.metadata.accountName} - Sales Analysis\n\n${summary}`;
    
    if (navigator.share) {
      navigator.share({
        title: `${analysis.metadata.accountName} Sales Plan`,
        text: shareText,
      }).catch(() => {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(shareText);
      });
    } else {
      // Copy to clipboard
      navigator.clipboard.writeText(shareText);
    }
  };

  const handleDownload = () => {
    console.log("Downloading BARSCAN analysis as PDF...");
  };

  if (isError && visitId) {
    return (
      <div className="flex flex-col items-center justify-center h-screen pb-16 px-4">
        <p className="text-destructive mb-2">Failed to load visit</p>
        <p className="text-sm text-muted-foreground mb-4">Please try again later</p>
        <Link href="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  // Show loading state while fetching
  if (isFetchingVisit && visitId) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading analysis...</p>
      </div>
    );
  }

  // Check if visit has no data at all (legacy visit with no extracted data)
  const hasRecommendations = visitData?.recommendations && visitData.recommendations.length > 0;
  const hasPourCost = visitData?.pourCostAnalysis && visitData.pourCostAnalysis.length > 0;
  const hasAnyData = analysis || hasRecommendations || hasPourCost;

  // Show legacy message only if no data at all is available
  if (visitId && visitData && !hasAnyData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen pb-16 px-4">
        <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
        <h2 className="text-lg font-semibold mb-2">Visit Record Found</h2>
        <p className="text-sm text-muted-foreground mb-2 text-center">
          {visitData.visit.accountName}
        </p>
        <div className="bg-muted/50 rounded-md p-4 mb-4 max-w-sm">
          <p className="text-sm text-muted-foreground text-center">
            This visit was created before the BARSCAN V2 system. Analysis data is not available for legacy visits.
          </p>
        </div>
        <Link href="/">
          <Button data-testid="button-back-home">Back to Home</Button>
        </Link>
      </div>
    );
  }

  // Show loading for new visits from sessionStorage or if no analysis is loaded yet
  if (!visitData || !analysis) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading analysis...</p>
      </div>
    );
  }

  const getProfitabilityColor = (tag: string) => {
    if (tag.includes("On-target")) return "bg-green-500/10 text-green-700 dark:text-green-400";
    if (tag.includes("High-cost")) return "bg-red-500/10 text-red-700 dark:text-red-400";
    return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
  };

  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Link href="/upload">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-page-title">
                Sales Battle Plan
              </h1>
              <p className="text-sm text-muted-foreground">
                {analysis.metadata.accountName} • {analysis.metadata.country}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleShare}
              data-testid="button-share"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleDownload}
              data-testid="button-download"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sticky top-0 bg-background z-10 border-b">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger
                value="overview"
                className="flex-1"
                data-testid="tab-overview"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="tactics"
                className="flex-1"
                data-testid="tab-tactics"
              >
                Tactics
              </TabsTrigger>
              <TabsTrigger
                value="analysis"
                className="flex-1"
                data-testid="tab-analysis"
              >
                Analysis
              </TabsTrigger>
              <TabsTrigger
                value="prep"
                className="flex-1"
                data-testid="tab-prep"
              >
                Prep
              </TabsTrigger>
              {analysis.brandSpecials && analysis.brandSpecials.brands.length > 0 && (
                <TabsTrigger
                  value="brands"
                  className="flex-1"
                  data-testid="tab-brands"
                >
                  <Gift className="h-4 w-4 mr-1" />
                  Brand Specials
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="p-4 mt-0 space-y-4">
            {/* Account Snapshot */}
            <Card data-testid="card-account-snapshot">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Account Snapshot
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {analysis.accountSnapshot}
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="font-medium text-foreground">Venue Type</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.venueType}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Price Tier</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.priceTier}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Clientele</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.clienteleType}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Demographic</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.demographic}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Seating</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.seatingCapacity}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Atmosphere</p>
                    <p className="text-muted-foreground">{analysis.aboutAccount.atmosphere}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Menu Style & Reviews */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card data-testid="card-menu-style">
                <CardHeader>
                  <CardTitle className="text-base">Menu Style</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Badge variant="secondary" className="text-xs">
                    {analysis.menuStyle.classification}
                  </Badge>
                  <p className="text-sm text-muted-foreground">{analysis.menuStyle.justification}</p>
                </CardContent>
              </Card>

              <Card data-testid="card-reviews">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Guest Feedback
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {analysis.reviewsAndFeedback.guestPraise && (
                    <div>
                      <p className="font-medium text-foreground">Praise:</p>
                      <p className="text-muted-foreground">{analysis.reviewsAndFeedback.guestPraise}</p>
                    </div>
                  )}
                  {analysis.reviewsAndFeedback.relevantComplaints && (
                    <div>
                      <p className="font-medium text-foreground">Concerns:</p>
                      <p className="text-muted-foreground">{analysis.reviewsAndFeedback.relevantComplaints}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Current Beverage Analysis */}
            <Card data-testid="card-beverage-analysis">
              <CardHeader>
                <CardTitle className="text-lg">Current Beverage Program</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <h4 className="font-medium mb-1">Categories</h4>
                  <p className="text-muted-foreground">{analysis.currentBeverageAnalysis.categories}</p>
                </div>
                <div>
                  <h4 className="font-medium mb-1">Cocktail Style</h4>
                  <p className="text-muted-foreground">{analysis.currentBeverageAnalysis.cocktailStyle}</p>
                </div>
                <div>
                  <h4 className="font-medium mb-1">Pricing</h4>
                  <p className="text-muted-foreground">{analysis.currentBeverageAnalysis.averagePricing}</p>
                </div>
                <div className="pt-2 border-t">
                  <h4 className="font-medium mb-1 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    Gaps & Opportunities
                  </h4>
                  <p className="text-muted-foreground">{analysis.currentBeverageAnalysis.gaps}</p>
                </div>
              </CardContent>
            </Card>

            {/* Opportunity Map */}
            <Card data-testid="card-opportunity-map">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  Opportunity Map
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analysis.opportunityMap.map((opp, idx) => (
                  <div key={idx} className="border-l-2 border-primary pl-3 py-2" data-testid={`opportunity-${idx}`}>
                    <h4 className="font-medium text-sm">{opp.cocktailName}</h4>
                    <div className="mt-1 text-xs text-muted-foreground space-y-1">
                      <p><span className="font-medium">Currently:</span> {opp.currentSpirit}</p>
                      <p><span className="font-medium">Suggested:</span> {opp.suggestedProduct}</p>
                      <p className="italic">{opp.rationale}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recommended Products */}
            <Card data-testid="card-recommended-products">
              <CardHeader>
                <CardTitle className="text-lg">Priority Product Focus</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analysis.recommendedProducts.map((product, idx) => (
                  <div key={idx} className="bg-muted/30 rounded-lg p-3" data-testid={`product-${idx}`}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-semibold text-sm">{product.skuName}</h4>
                      <Badge variant="secondary" className="text-xs">
                        #{idx + 1}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">{product.description}</p>
                    <div className="space-y-1 text-xs">
                      <p><span className="font-medium">Use Case:</span> {product.bestUseCase}</p>
                      <p><span className="font-medium">Talking Point:</span> {product.talkingAngle}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TACTICS TAB */}
          <TabsContent value="tactics" className="p-4 mt-0 space-y-4">
            {/* Pitch Focus */}
            {analysis.salesTactics.pitchFocus && analysis.salesTactics.pitchFocus.length > 0 && (
              <Card data-testid="card-pitch-focus">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    How to Adjust Your Pitch
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {analysis.salesTactics.pitchFocus.map((point, idx) => (
                      <li key={idx} className="flex gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Sales Tactics */}
            <Card data-testid="card-sales-tactics">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Talk Tracks & Positioning
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-2">Opening Line</h4>
                  <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                    "{analysis.salesTactics.openingLine}"
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-2">Reference Your Pre-Work</h4>
                  <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                    "{analysis.salesTactics.referencePreWork}"
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-2">Positioning Angle</h4>
                  <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                    "{analysis.salesTactics.positioningAngle}"
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-2">Sample Lines to Use</h4>
                  <ul className="space-y-2">
                    {analysis.salesTactics.sampleLines.map((line, idx) => (
                      <li key={idx} className="text-sm bg-muted/30 p-3 rounded-lg italic flex gap-2">
                        <span className="text-primary font-bold">{idx + 1}.</span>
                        <span>"{line}"</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Strategic Questions */}
            <Card data-testid="card-strategic-questions">
              <CardHeader>
                <CardTitle className="text-lg">Strategic Questions to Ask</CardTitle>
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

            {/* Deal Structure */}
            <Card data-testid="card-deal-structure">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Suggested Deal Structure
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {analysis.dealStructure}
                </p>
              </CardContent>
            </Card>

            {/* Custom Cocktails */}
            <Card data-testid="card-custom-cocktails">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ChefHat className="h-5 w-5" />
                  Signature Cocktail Proposals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysis.customCocktails.map((cocktail, idx) => (
                  <div key={idx} className="border rounded-lg p-4" data-testid={`cocktail-${idx}`}>
                    <h4 className="font-bold text-base mb-1">{cocktail.name}</h4>
                    <p className="text-xs text-muted-foreground italic mb-3">{cocktail.concept}</p>
                    
                    <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                      <div>
                        <span className="font-medium">Glassware:</span> {cocktail.glassware}
                      </div>
                      <div>
                        <span className="font-medium">Method:</span> {cocktail.method}
                      </div>
                      <div>
                        <span className="font-medium">Garnish:</span> {cocktail.garnish}
                      </div>
                      <div>
                        <span className="font-medium">Suggested Price:</span> {cocktail.suggestedPrice}
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <p className="font-medium text-xs mb-1">Ingredients:</p>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {cocktail.ingredients.map((ingredient, i) => (
                          <li key={i}>• {ingredient}</li>
                        ))}
                      </ul>
                    </div>
                    
                    <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">
                      <span className="font-medium">Why it works:</span> {cocktail.notes}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ANALYSIS TAB */}
          <TabsContent value="analysis" className="p-4 mt-0 space-y-4">
            {/* Pour Cost Analysis */}
            <Card data-testid="card-pour-cost-analysis">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Pour Cost Analysis
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Target Benchmark: {analysis.pourCostAnalysis.targetBenchmark}
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {analysis.pourCostAnalysis.cocktails.map((item, idx) => (
                  <div key={idx} className="border rounded-lg p-3" data-testid={`pour-cost-${idx}`}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-medium text-sm">{item.cocktailName}</h4>
                      <Badge variant="secondary" className={getProfitabilityColor(item.profitabilityTag)}>
                        {item.profitabilityTag}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Menu Price</p>
                        <p className="font-medium">{item.menuPrice}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Est. Cost</p>
                        <p className="font-medium">{item.estimatedCost}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Pour Cost</p>
                        <p className="font-medium">{item.estimatedPourCost}</p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {analysis.pourCostAnalysis.overallNotes}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Competition Analysis */}
            <Card data-testid="card-competition-analysis">
              <CardHeader>
                <CardTitle className="text-lg">Competition Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analysis.competitionAnalysis.topCompetitors.map((comp, idx) => (
                  <div key={idx} className="border-l-2 border-orange-500 pl-3 py-2" data-testid={`competitor-${idx}`}>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm">{comp.brandName}</h4>
                      <Badge variant="outline" className="text-xs">
                        {comp.mentions} mentions
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-1">{comp.category}</p>
                    {comp.ourSubstitute && (
                      <div className="mt-2 bg-muted/30 rounded p-2 text-xs">
                        <p><span className="font-medium">Our Alternative:</span> {comp.ourSubstitute}</p>
                        <p className="text-muted-foreground mt-1">{comp.substitutionRationale}</p>
                        {comp.targetCocktails && comp.targetCocktails.length > 0 && (
                          <p className="mt-1 text-muted-foreground">
                            <span className="font-medium">Target cocktails:</span> {comp.targetCocktails.join(', ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {analysis.competitionAnalysis.costComparison}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PREP TAB */}
          <TabsContent value="prep" className="p-4 mt-0 space-y-4">
            {/* Pre-Meeting Checklist */}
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
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Follow-Up Plan */}
            <Card data-testid="card-follow-up-plan">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Follow-Up Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {analysis.followUpPlan}
                </p>
              </CardContent>
            </Card>

            {/* Shareable Summary */}
            <Card data-testid="card-shareable-summary">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Share2 className="h-5 w-5" />
                  Quick Summary (Ready to Share)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/30 rounded-lg p-3">
                  <ul className="space-y-2 text-sm">
                    {analysis.shareableSummary.map((point, idx) => (
                      <li key={idx} className="flex gap-2" data-testid={`summary-${idx}`}>
                        <span className="text-primary font-bold">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full mt-3" 
                  onClick={handleShare}
                  data-testid="button-share-summary"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share Summary
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BRAND SPECIALS TAB */}
          {analysis.brandSpecials && analysis.brandSpecials.brands.length > 0 && (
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
        </Tabs>

        <div className="p-4">
          <Link href="/">
            <Button className="w-full" data-testid="button-complete">
              Complete Visit
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

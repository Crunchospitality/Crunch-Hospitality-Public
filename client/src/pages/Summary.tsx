import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, Download, Share2, CheckCircle2, Target, Lightbulb, MessageSquare, FileText, Calendar, TrendingUp, Users, AlertTriangle, ChefHat, Gift, ExternalLink, Loader2, Star, DollarSign, Utensils, ArrowRight, Lock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PreMeetingDocuments, IncentiveSection } from "@/components/WorkflowDocuments";
import { ShareSheet } from "@/components/ShareSheet";
import type { Incentive } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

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
  brandSpotlightByCategory?: CategoryBrandSpotlight;
  brandSpotlight?: BrandSpotlightItem[]; // Legacy format - flat array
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
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Progressive BARSCAN state: tracks which stage (1-4) has been completed
  // Stage 1: Overview (auto-completed on initial analysis)
  // Stage 2: Tactics (salesTactics, strategicQuestions)
  // Stage 3: Analysis (opportunityMap, recommendedProducts, competition, pourCost)
  // Stage 4: Prep+Brands (checklist, dealStructure, followUp, cocktails, brandSpotlight, incentives, summary)
  const [currentStage, setCurrentStage] = useState<number>(4); // Default to 4 for completed analyses
  const [isGeneratingStage, setIsGeneratingStage] = useState(false);
  
  // Use prop visitId or fall back to visitData's visit.id (from sessionStorage)
  const visitId = propVisitId || visitData?.visit?.id;

  // Mutation for completing the visit
  const completeVisitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/visits/${visitId}/complete`, {});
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

  // Progressive BARSCAN stage mutations
  const generateStageMutation = useMutation({
    mutationFn: async (stage: number) => {
      const endpoint = `/api/visits/${visitId}/barscan/stage${stage}`;
      const response = await apiRequest("POST", endpoint, {});
      return response.json();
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
      
      // Update current stage
      setCurrentStage(stage);
      setIsGeneratingStage(false);
      
      // Auto-advance to the appropriate tab
      if (stage === 2) {
        setActiveTab("tactics");
      } else if (stage === 3) {
        setActiveTab("analysis");
      } else if (stage === 4) {
        setActiveTab("prep");
      }
      
      toast({
        title: stage === 4 ? "Analysis Complete" : `Stage ${stage} Complete`,
        description: stage === 4 
          ? "Your BARSCAN report is ready. Continue to Meeting Mode when ready."
          : `Moving to ${stage === 2 ? "Tactics" : stage === 3 ? "Analysis" : "Prep"} section...`,
      });
    },
    onError: (error: any, stage) => {
      setIsGeneratingStage(false);
      toast({
        title: "Generation Failed",
        description: error.message || `Failed to generate stage ${stage}`,
        variant: "destructive",
      });
    },
  });

  const handleNextStage = async () => {
    const nextStage = currentStage + 1;
    if (nextStage <= 4) {
      setIsGeneratingStage(true);
      generateStageMutation.mutate(nextStage);
    }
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
          const parsedAnalysis = JSON.parse(visit.barscanAnalysis);
          setAnalysis(parsedAnalysis);
          
          // Detect current stage from _currentStage field
          if (parsedAnalysis._currentStage !== undefined) {
            setCurrentStage(parsedAnalysis._currentStage);
          } else {
            // Legacy analysis - assume fully complete
            setCurrentStage(4);
          }
        } catch (e) {
          console.error("Failed to parse BARSCAN analysis:", e);
          // Leave analysis as null but still show other data if available
        }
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
          // Legacy analysis - assume fully complete
          setCurrentStage(4);
        }
      }
    }
  }, [propVisitId, fetchedVisit]);

  const handleShare = () => {
    setIsShareSheetOpen(true);
  };

  const getShareContent = () => {
    if (!analysis) return { title: '', textContent: '' };
    
    const accountName = analysis.metadata?.accountName || 'Unknown Account';
    const date = analysis.metadata?.createdAt 
      ? new Date(analysis.metadata.createdAt).toLocaleDateString() 
      : new Date().toLocaleDateString();
    
    // Build shareable text based on available data (stage-aware)
    let contentParts: string[] = [
      `BARSCAN Analysis for ${accountName}`,
      `Generated: ${date}`,
      ''
    ];
    
    // Only include shareable summary if available (Stage 4+)
    if (currentStage >= 4 && analysis.shareableSummary && analysis.shareableSummary.length > 0) {
      const summary = analysis.shareableSummary.join('\n• ');
      contentParts.push(`KEY INSIGHTS:\n• ${summary}`, '');
    }
    
    // Only include venue info if available (Stage 1+)
    if (analysis.aboutAccount) {
      contentParts.push(
        `VENUE: ${analysis.aboutAccount.venueType || 'N/A'} | ${analysis.aboutAccount.priceTier || 'N/A'}`,
        `CONCEPT: ${analysis.aboutAccount.conceptCuisine || 'N/A'}`,
        ''
      );
    }
    
    // Only include recommendations if available (Stage 3+)
    if (currentStage >= 3 && analysis.recommendedProducts && analysis.recommendedProducts.length > 0) {
      contentParts.push(
        `TOP RECOMMENDATIONS:`,
        ...analysis.recommendedProducts.slice(0, 3).map((p, i) => `${i + 1}. ${p.skuName} - ${p.bestUseCase}`)
      );
    }
    
    contentParts.push('', '---', 'Generated by Crunch Hospitality');
    
    return {
      title: `Sales Analysis: ${accountName}`,
      textContent: contentParts.join('\n'),
      reportUrl: visitId ? `${window.location.origin}/visit/${visitId}/summary` : undefined,
    };
  };

  const handleDownload = () => {
    // Handle both new BARSCAN V2 analysis AND legacy visit data
    const accountName = analysis?.metadata?.accountName || visitData?.visit?.accountName || 'Unknown Account';
    const date = analysis?.metadata?.createdAt 
      ? new Date(analysis.metadata.createdAt).toLocaleDateString()
      : visitData?.visit?.createdAt 
        ? new Date(visitData.visit.createdAt).toLocaleDateString()
        : new Date().toLocaleDateString();
    const country = analysis?.metadata?.country || '';
    const reportId = analysis?.metadata?.reportId || visitData?.visit?.id || 'N/A';
    
    // Build sections based on available stage data
    let sectionsHtml = '';
    let hasAnyContent = false;
    
    // BARSCAN V2 Analysis sections (new format)
    if (analysis) {
      // Stage 1: Account info, beverage analysis
      if (analysis.accountSnapshot) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Account Snapshot</h2>
            <p>${analysis.accountSnapshot}</p>
            ${analysis.aboutAccount ? `
            <div class="grid">
              <div class="grid-item"><strong>Venue Type</strong><span>${analysis.aboutAccount.venueType || 'N/A'}</span></div>
              <div class="grid-item"><strong>Price Tier</strong><span>${analysis.aboutAccount.priceTier || 'N/A'}</span></div>
              <div class="grid-item"><strong>Clientele</strong><span>${analysis.aboutAccount.clienteleType || 'N/A'}</span></div>
              <div class="grid-item"><strong>Demographic</strong><span>${analysis.aboutAccount.demographic || 'N/A'}</span></div>
              <div class="grid-item"><strong>Atmosphere</strong><span>${analysis.aboutAccount.atmosphere || 'N/A'}</span></div>
              ${analysis.menuStyle ? `<div class="grid-item"><strong>Menu Style</strong><span>${analysis.menuStyle.classification || 'N/A'}</span></div>` : ''}
            </div>
            ` : ''}
          </div>
        `;
      }
      
      if (analysis.currentBeverageAnalysis) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Beverage Program Analysis</h2>
            <p><strong>Categories:</strong> ${analysis.currentBeverageAnalysis.categories || 'N/A'}</p>
            <p><strong>Cocktail Style:</strong> ${analysis.currentBeverageAnalysis.cocktailStyle || 'N/A'}</p>
            <p><strong>Pricing:</strong> ${analysis.currentBeverageAnalysis.averagePricing || 'N/A'}</p>
            <p><strong>Gaps & Opportunities:</strong> ${analysis.currentBeverageAnalysis.gaps || 'N/A'}</p>
          </div>
        `;
      }
      
      // Stage 2: Sales tactics, strategic questions
      if (currentStage >= 2 && analysis.salesTactics) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Sales Tactics</h2>
            ${analysis.salesTactics.openingLine ? `<h3>Opening Line</h3><p><em>"${analysis.salesTactics.openingLine}"</em></p>` : ''}
            ${analysis.salesTactics.positioningAngle ? `<h3>Positioning</h3><p><em>"${analysis.salesTactics.positioningAngle}"</em></p>` : ''}
            ${analysis.salesTactics.sampleLines && analysis.salesTactics.sampleLines.length > 0 ? `
              <h3>Sample Lines</h3>
              <ul>
                ${analysis.salesTactics.sampleLines.map(line => `<li><em>"${line}"</em></li>`).join('')}
              </ul>
            ` : ''}
          </div>
        `;
      }
      
      if (currentStage >= 2 && analysis.strategicQuestions && analysis.strategicQuestions.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Strategic Questions</h2>
            <ul>
              ${analysis.strategicQuestions.map(q => `<li>${q}</li>`).join('')}
            </ul>
          </div>
        `;
      }
      
      // Stage 3: Opportunity map, products, pour cost
      if (currentStage >= 3 && analysis.opportunityMap && analysis.opportunityMap.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Opportunity Map</h2>
            ${analysis.opportunityMap.map(opp => `
              <div class="opportunity">
                <h4>${opp.cocktailName}</h4>
                <p><strong>Current:</strong> ${opp.currentSpirit}</p>
                <p><strong>Suggested:</strong> ${opp.suggestedProduct}</p>
                <p><em>${opp.rationale}</em></p>
              </div>
            `).join('')}
          </div>
        `;
      }
      
      if (currentStage >= 3 && analysis.recommendedProducts && analysis.recommendedProducts.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Priority Products</h2>
            ${analysis.recommendedProducts.map((product, idx) => `
              <div class="product">
                <span class="badge">#${idx + 1}</span>
                <span class="product-name">${product.skuName}</span>
                <p>${product.description}</p>
                <p><strong>Best Use:</strong> ${product.bestUseCase}</p>
                <p><strong>Talking Point:</strong> ${product.talkingAngle}</p>
              </div>
            `).join('')}
          </div>
        `;
      }
      
      if (currentStage >= 3 && analysis.pourCostAnalysis?.cocktails && analysis.pourCostAnalysis.cocktails.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Pour Cost Analysis</h2>
            <p><strong>Target Benchmark:</strong> ${analysis.pourCostAnalysis.targetBenchmark}</p>
            <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
              <tr style="background: #f5f5f5;">
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Cocktail</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Menu Price</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Pour Cost</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Status</th>
              </tr>
              ${analysis.pourCostAnalysis.cocktails.map(c => `
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.cocktailName}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.menuPrice}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.estimatedPourCost}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.profitabilityTag}</td>
                </tr>
              `).join('')}
            </table>
            ${analysis.pourCostAnalysis.overallNotes ? `<p style="margin-top: 15px;">${analysis.pourCostAnalysis.overallNotes}</p>` : ''}
          </div>
        `;
      }
      
      // Stage 4: Checklist, deal structure, follow-up, summary
      if (currentStage >= 4 && analysis.preMeetingChecklist && analysis.preMeetingChecklist.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Pre-Meeting Checklist</h2>
            <ul class="checklist">
              ${analysis.preMeetingChecklist.map(item => `<li>${item}</li>`).join('')}
            </ul>
          </div>
        `;
      }
      
      if (currentStage >= 4 && analysis.dealStructure) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Deal Structure</h2>
            <p>${analysis.dealStructure}</p>
          </div>
        `;
      }
      
      if (currentStage >= 4 && analysis.followUpPlan) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Follow-Up Plan</h2>
            <p>${analysis.followUpPlan}</p>
          </div>
        `;
      }
      
      if (currentStage >= 4 && analysis.shareableSummary && analysis.shareableSummary.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="summary-box">
            <h2>Key Takeaways</h2>
            <ul>
              ${analysis.shareableSummary.map(item => `<li>${item}</li>`).join('')}
            </ul>
          </div>
        `;
      }
    }
    
    // Legacy data fallback - use recommendations and pourCostAnalysis from visitData if no V2 content
    if (!hasAnyContent && visitData) {
      // Legacy recommendations
      if (visitData.recommendations && visitData.recommendations.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Product Recommendations</h2>
            ${visitData.recommendations.map((rec: any, idx: number) => `
              <div class="product">
                <span class="badge">#${idx + 1}</span>
                <span class="product-name">${rec.productName || rec.skuName || 'Product'}</span>
                ${rec.reason ? `<p>${rec.reason}</p>` : ''}
                ${rec.talkingPoints ? `<p><strong>Talking Points:</strong> ${rec.talkingPoints}</p>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      }
      
      // Legacy pour cost analysis
      if (visitData.pourCostAnalysis && visitData.pourCostAnalysis.length > 0) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Pour Cost Analysis</h2>
            <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
              <tr style="background: #f5f5f5;">
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Item</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Price</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Cost</th>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Pour Cost %</th>
              </tr>
              ${visitData.pourCostAnalysis.map((item: any) => `
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.cocktailName || item.itemName || 'Item'}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.menuPrice || item.price || 'N/A'}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.estimatedCost || item.cost || 'N/A'}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.pourCostPercentage || item.pourCost || 'N/A'}</td>
                </tr>
              `).join('')}
            </table>
          </div>
        `;
      }
      
      // Check for pitchSummary in raw visit data
      const rawVisit = visitData.visit as any;
      if (rawVisit.pitchSummary) {
        hasAnyContent = true;
        sectionsHtml += `
          <div class="section">
            <h2>Pitch Summary</h2>
            <p>${rawVisit.pitchSummary}</p>
          </div>
        `;
      }
    }
    
    // If still no content, show a message
    if (!hasAnyContent) {
      sectionsHtml = `
        <div class="section">
          <h2>Report Information</h2>
          <p>This is a legacy visit record. Detailed analysis data is not available for visits created before the BARSCAN V2 system was implemented.</p>
          <p>To generate a new analysis, please create a new visit for this account and upload current menu files.</p>
        </div>
      `;
    }
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Crunch Hospitality - Sales Report - ${accountName}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
          h1 { color: #0EA5E9; border-bottom: 2px solid #0EA5E9; padding-bottom: 10px; }
          h2 { color: #1a1a1a; margin-top: 30px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
          h3 { color: #0EA5E9; margin-top: 20px; }
          .header { background: #1a1a1a; color: white; padding: 20px; margin: -40px -40px 30px -40px; }
          .header h1 { color: #0EA5E9; border: none; margin: 0; }
          .header p { color: #9CA3AF; margin: 5px 0 0 0; }
          .section { margin-bottom: 25px; page-break-inside: avoid; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px; }
          .grid-item { background: #f5f5f5; padding: 10px; border-radius: 5px; }
          .grid-item strong { display: block; color: #333; margin-bottom: 3px; }
          .grid-item span { color: #666; font-size: 14px; }
          .opportunity { border-left: 3px solid #0EA5E9; padding-left: 15px; margin: 15px 0; }
          .product { background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 10px 0; }
          .product-name { font-weight: bold; color: #1a1a1a; }
          .badge { background: #0EA5E9; color: white; padding: 3px 8px; border-radius: 12px; font-size: 12px; }
          .checklist li { margin: 8px 0; }
          ul { padding-left: 20px; }
          .summary-box { background: #0EA5E9; color: white; padding: 20px; border-radius: 10px; margin-top: 30px; }
          .summary-box h2 { color: white; border-bottom-color: rgba(255,255,255,0.3); }
          .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px; }
          @media print { 
            body { padding: 20px; } 
            .header { margin: -20px -20px 20px -20px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Crunch Hospitality - Sales Report</h1>
          <p>${accountName}${country ? ` • ${country}` : ''} • ${date}</p>
        </div>
        
        ${sectionsHtml}

        <div class="footer">
          <p>Generated by Spirit Sales Companion • BARSCAN V2</p>
          <p>Report ID: ${reportId}</p>
        </div>
      </body>
      </html>
    `;
    
    // Open new window and trigger print dialog
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      // Wait for content to load, then trigger print
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  };

  if (isError && propVisitId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe px-4 bg-background">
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
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe bg-background">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Loading Report</h2>
        <p className="text-muted-foreground">Fetching analysis data...</p>
      </div>
    );
  }

  // Check if visit has no data at all (legacy visit with no extracted data)
  const hasRecommendations = visitData?.recommendations && visitData.recommendations.length > 0;
  const hasPourCost = visitData?.pourCostAnalysis && visitData.pourCostAnalysis.length > 0;
  const hasAnyData = analysis || hasRecommendations || hasPourCost;

  // Show legacy message only if no data at all is available
  if (propVisitId && visitData && !hasAnyData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe px-4 bg-background">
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

  // Show loading for new visits from sessionStorage or if no analysis is loaded yet
  if (!visitData || !analysis) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe bg-background">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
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
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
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
        {/* Progressive BARSCAN Stepper - Only show if not fully complete */}
        {currentStage < 4 && (
          <div className="bg-[#0a0a0a] border-b border-[#1a1a1a] px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#9CA3AF]">Generating Analysis</span>
              <span className="text-xs text-[#0EA5E9]">Stage {currentStage} of 4</span>
            </div>
            <Progress value={(currentStage / 4) * 100} className="h-1 bg-[#1a1a1a]" />
            <div className="flex justify-between mt-2 text-xs">
              <span className={currentStage >= 1 ? "text-[#22C55E]" : "text-[#6B7280]"}>
                {currentStage >= 1 ? <CheckCircle2 className="h-3 w-3 inline mr-1" /> : null}
                Overview
              </span>
              <span className={currentStage >= 2 ? "text-[#22C55E]" : "text-[#6B7280]"}>
                {currentStage >= 2 ? <CheckCircle2 className="h-3 w-3 inline mr-1" /> : currentStage === 1 ? <Lock className="h-3 w-3 inline mr-1" /> : null}
                Tactics
              </span>
              <span className={currentStage >= 3 ? "text-[#22C55E]" : "text-[#6B7280]"}>
                {currentStage >= 3 ? <CheckCircle2 className="h-3 w-3 inline mr-1" /> : currentStage < 3 ? <Lock className="h-3 w-3 inline mr-1" /> : null}
                Analysis
              </span>
              <span className={currentStage >= 4 ? "text-[#22C55E]" : "text-[#6B7280]"}>
                {currentStage >= 4 ? <CheckCircle2 className="h-3 w-3 inline mr-1" /> : currentStage < 4 ? <Lock className="h-3 w-3 inline mr-1" /> : null}
                Prep
              </span>
            </div>
          </div>
        )}
        
        <Tabs value={activeTab} onValueChange={(value) => {
          // Only allow switching to tabs that have been generated
          const tabStageMap: Record<string, number> = {
            overview: 1,
            tactics: 2,
            analysis: 3,
            prep: 4,
            brands: 4,
            spotlight: 4,
          };
          if (tabStageMap[value] <= currentStage) {
            setActiveTab(value);
          }
        }} className="w-full">
          <div className="sticky top-0 bg-black z-10 border-b border-[#1a1a1a]">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger
                value="overview"
                className="flex-1 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                data-testid="tab-overview"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="tactics"
                disabled={currentStage < 2}
                className={`flex-1 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none ${currentStage < 2 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                data-testid="tab-tactics"
              >
                {currentStage < 2 && <Lock className="h-3 w-3 mr-1" />}
                Tactics
              </TabsTrigger>
              <TabsTrigger
                value="analysis"
                disabled={currentStage < 3}
                className={`flex-1 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none ${currentStage < 3 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                data-testid="tab-analysis"
              >
                {currentStage < 3 && <Lock className="h-3 w-3 mr-1" />}
                Analysis
              </TabsTrigger>
              <TabsTrigger
                value="prep"
                disabled={currentStage < 4}
                className={`flex-1 data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none ${currentStage < 4 ? "text-[#4a4a4a] opacity-50" : "text-[#9CA3AF]"}`}
                data-testid="tab-prep"
              >
                {currentStage < 4 && <Lock className="h-3 w-3 mr-1" />}
                Prep
              </TabsTrigger>
              {currentStage >= 4 && analysis.brandSpecials && analysis.brandSpecials.brands.length > 0 && (
                <TabsTrigger
                  value="brands"
                  className="flex-1 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                  data-testid="tab-brands"
                >
                  <Gift className="h-4 w-4 mr-1" />
                  Brands
                </TabsTrigger>
              )}
              {/* Brand Spotlight tab - ALWAYS show after Stage 4 (shows blank message if no paid brands) */}
              {currentStage >= 4 && (
                <TabsTrigger
                  value="spotlight"
                  className="flex-1 text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                  data-testid="tab-spotlight"
                >
                  <Star className="h-4 w-4 mr-1" />
                  Spotlight
                </TabsTrigger>
              )}
            </TabsList>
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
                  {analysis.accountSnapshot || "No account snapshot available"}
                </p>
                {analysis.aboutAccount && (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="font-medium text-white">Venue Type</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.venueType || "N/A"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Price Tier</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.priceTier || "N/A"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Clientele</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.clienteleType || "N/A"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Demographic</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.demographic || "N/A"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Seating</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.seatingCapacity || "N/A"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-white">Atmosphere</p>
                      <p className="text-[#9CA3AF]">{analysis.aboutAccount.atmosphere || "N/A"}</p>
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
                      {analysis.menuStyle.classification || "Unknown"}
                    </Badge>
                    <p className="text-sm text-[#9CA3AF]">{analysis.menuStyle.justification || "No justification available"}</p>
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
                        <p className="text-[#9CA3AF]">{analysis.reviewsAndFeedback.guestPraise}</p>
                      </div>
                    )}
                    {analysis.reviewsAndFeedback.relevantComplaints && (
                      <div>
                        <p className="font-medium text-white">Concerns:</p>
                        <p className="text-[#9CA3AF]">{analysis.reviewsAndFeedback.relevantComplaints}</p>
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
                    <p className="text-[#9CA3AF]">{analysis.currentBeverageAnalysis.categories || "N/A"}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1 text-white">Cocktail Style</h4>
                    <p className="text-[#9CA3AF]">{analysis.currentBeverageAnalysis.cocktailStyle || "N/A"}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1 text-white">Pricing</h4>
                    <p className="text-[#9CA3AF]">{analysis.currentBeverageAnalysis.averagePricing || "N/A"}</p>
                  </div>
                  <div className="pt-2 border-t border-[#2a2a2a]">
                    <h4 className="font-medium mb-1 flex items-center gap-2 text-white">
                      <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                      Gaps & Opportunities
                    </h4>
                    <p className="text-[#9CA3AF]">{analysis.currentBeverageAnalysis.gaps || "No gaps identified"}</p>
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

            {/* Next Stage Button - Only show if stage 1 is current */}
            {currentStage === 1 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-2"
                >
                  {isGeneratingStage ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Generating Tactics...
                    </>
                  ) : (
                    <>
                      Generate Tactics
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                <p className="text-xs text-[#6B7280] text-center mt-2">
                  Tap to generate sales tactics and strategic questions
                </p>
              </div>
            )}
          </TabsContent>

          {/* TACTICS TAB */}
          <TabsContent value="tactics" className="p-4 mt-0 space-y-4">
            {/* Pitch Focus */}
            {analysis.salesTactics?.pitchFocus && analysis.salesTactics.pitchFocus.length > 0 && (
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

            {/* Sales Tactics - Stage 2 data */}
            {analysis.salesTactics && (
              <Card data-testid="card-sales-tactics">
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
                        "{analysis.salesTactics.openingLine}"
                      </p>
                    </div>
                  )}
                  {analysis.salesTactics.referencePreWork && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Reference Your Pre-Work</h4>
                      <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                        "{analysis.salesTactics.referencePreWork}"
                      </p>
                    </div>
                  )}
                  {analysis.salesTactics.positioningAngle && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Positioning Angle</h4>
                      <p className="text-sm bg-muted/30 p-3 rounded-lg italic">
                        "{analysis.salesTactics.positioningAngle}"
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
                            <span>"{line}"</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Strategic Questions - Stage 2 data */}
            {analysis.strategicQuestions && analysis.strategicQuestions.length > 0 && (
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
            )}

            {/* Deal Structure - Only shows after Stage 4 */}
            {currentStage >= 4 && analysis.dealStructure && (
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
            )}

            {/* Custom Cocktails - Only shows after Stage 4 */}
            {currentStage >= 4 && analysis.customCocktails && analysis.customCocktails.length > 0 && (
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
                        <span className="font-medium">Why it works:</span> {cocktail.notes}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Next Stage Button - Only show if stage 2 is current */}
            {currentStage === 2 && (
              <div className="mt-6 mb-4">
                <Button
                  onClick={handleNextStage}
                  disabled={isGeneratingStage}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-3"
                >
                  {isGeneratingStage ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Generating Analysis...
                    </>
                  ) : (
                    <>
                      Generate Analysis
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                <p className="text-xs text-[#6B7280] text-center mt-2">
                  Tap to generate opportunity map, products, and pour cost analysis
                </p>
              </div>
            )}
          </TabsContent>

          {/* ANALYSIS TAB */}
          <TabsContent value="analysis" className="p-4 mt-0 space-y-4">
            {/* Pour Cost Analysis - Stage 3 data */}
            {analysis.pourCostAnalysis && analysis.pourCostAnalysis.cocktails && (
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
            )}

            {/* Competition Analysis - Stage 3 data */}
            {analysis.competitionAnalysis && analysis.competitionAnalysis.topCompetitors && (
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
                  {analysis.competitionAnalysis.costComparison && (
                    <div className="bg-muted/30 rounded-lg p-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {analysis.competitionAnalysis.costComparison}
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
                  disabled={isGeneratingStage}
                  className="w-full h-14 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold text-base"
                  data-testid="button-next-stage-4"
                >
                  {isGeneratingStage ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Generating Prep & Brands...
                    </>
                  ) : (
                    <>
                      Generate Prep & Brands
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
                <p className="text-xs text-[#6B7280] text-center mt-2">
                  Tap to generate meeting prep, cocktail proposals, and brand spotlights
                </p>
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
            
            {/* Pre-Meeting Checklist - Stage 4 data */}
            {analysis.preMeetingChecklist && analysis.preMeetingChecklist.length > 0 && (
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
            )}

            {/* Follow-Up Plan - Stage 4 data */}
            {analysis.followUpPlan && (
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
            )}

            {/* Shareable Summary - Stage 4 data */}
            {analysis.shareableSummary && analysis.shareableSummary.length > 0 && (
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
                    <Share2 className="h-4 w-5 mr-2" />
                    Share Summary
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Continue to Meeting Mode - Only show when all stages complete and not already completed */}
            {currentStage >= 4 && !isCompleted && (
              <div className="mt-6 mb-4">
                <Link href={`/meeting/${visitId}`}>
                  <Button
                    className="w-full h-14 bg-[#22C55E] hover:bg-[#22C55E]/90 text-white font-semibold text-base"
                    data-testid="button-continue-meeting"
                  >
                    <CheckCircle2 className="h-5 w-5 mr-2" />
                    Continue to Meeting Mode
                  </Button>
                </Link>
                <p className="text-xs text-[#6B7280] text-center mt-2">
                  Ready to document your meeting and generate action items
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

          {/* BRAND SPOTLIGHT TAB - Always renders after Stage 4 */}
          {currentStage >= 4 && (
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
                    {/* Render legacy brandSpotlight (flat array) */}
                    {hasLegacySpotlight && analysis.brandSpotlight && (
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
                  
                  {/* Render category-based brandSpotlightByCategory */}
                  {analysis.brandSpotlightByCategory && (["spirits", "wine", "beer", "rtd", "na"] as const).map((category) => {
                    const categoryData = analysis.brandSpotlightByCategory?.[category];
                    if (!categoryData || categoryData === "NO BRAND SPONSORED") return null;
                    if (!Array.isArray(categoryData) || categoryData.length === 0) return null;
                    
                    const categoryLabels = {
                      spirits: "Spirits",
                      wine: "Wine",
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
                    {categoryData.map((brand, idx) => (
                      <Card key={idx} className="bg-[#1a1a1a] border-[#2a2a2a]" data-testid={`card-spotlight-${category}-${idx}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg text-white flex items-center gap-2">
                              {brand.brandName}
                            </CardTitle>
                            <Badge variant="secondary" className="bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30">
                              {categoryLabels[category]}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Overview */}
                          {brand.overview && (
                            <div>
                              <p className="text-sm font-medium text-[#9CA3AF] mb-1">Overview</p>
                              <p className="text-sm text-white">{brand.overview}</p>
                            </div>
                          )}
                          
                          {/* Venue Fit (also check legacy accountFit field) */}
                          {(brand.venueFit || brand.accountFit) && (
                            <div className="bg-[#0EA5E9]/10 rounded-lg p-3">
                              <p className="text-sm font-medium text-[#0EA5E9] mb-1 flex items-center gap-1">
                                <Target className="h-4 w-4" />
                                Why It Fits This Venue
                              </p>
                              <p className="text-sm text-white">{brand.venueFit || brand.accountFit}</p>
                            </div>
                          )}
                          
                          {/* Menu Improvement */}
                          {brand.menuImprovement && (
                            <div className="bg-[#10B981]/10 rounded-lg p-3">
                              <p className="text-sm font-medium text-[#10B981] mb-1 flex items-center gap-1">
                                <Utensils className="h-4 w-4" />
                                Menu Improvement
                              </p>
                              <p className="text-sm text-white">{brand.menuImprovement}</p>
                            </div>
                          )}
                          
                          {/* Product Catalog */}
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
                                      {product.category && <span className="text-xs">{product.category}</span>}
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
                          
                          {/* Menu Pairings */}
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
                          
                          {/* Pitch Strategy */}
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
                })}
                </>
              );
            })()}
            </TabsContent>
          )}
        </Tabs>

        <div className="p-4 space-y-3">
          {visitId && (
            <Button 
              className="w-full bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-black font-semibold" 
              data-testid="button-meeting-mode"
              onClick={() => window.location.href = `/meeting/${visitId}`}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Continue to Meeting Mode
            </Button>
          )}
          <Button 
            variant="outline"
            className="w-full border-[#2a2a2a] text-white hover:bg-white/10" 
            data-testid="button-complete"
            onClick={() => visitId ? completeVisitMutation.mutate() : setLocation("/")}
            disabled={isCompleted || completeVisitMutation.isPending}
          >
            {completeVisitMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : isCompleted ? (
              <CheckCircle2 className="h-4 w-4 mr-2" />
            ) : null}
            {isCompleted ? "Visit Completed" : "Complete Visit"}
          </Button>
        </div>
      </main>

      <ShareSheet
        isOpen={isShareSheetOpen}
        onClose={() => setIsShareSheetOpen(false)}
        title={getShareContent().title}
        textContent={getShareContent().textContent}
        reportUrl={getShareContent().reportUrl}
      />
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, Download, Share2, CheckCircle2, Target, Lightbulb, MessageSquare, FileText, Calendar } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface BarScanAnalysis {
  accountSnapshot: string;
  currentBeverageAnalysis: {
    categories: string;
    cocktailStyle: string;
    averagePricing: string;
    gaps: string;
  };
  opportunityMap: Array<{
    cocktailName: string;
    currentSpirit: string;
    suggestedProduct: string;
    rationale: string;
  }>;
  recommendedProducts: Array<{
    skuName: string;
    description: string;
    bestUseCase: string;
    talkingAngle: string;
  }>;
  salesTactics: {
    openingLine: string;
    referencePreWork: string;
    positioningAngle: string;
    sampleLines: string[];
  };
  strategicQuestions: string[];
  dealStructure: string;
  preMeetingChecklist: string[];
  followUpPlan: string;
}

interface VisitData {
  visit: {
    id: string;
    accountName: string;
    barscanAnalysis: string | null;
  };
  analysis?: BarScanAnalysis;
}

export default function Summary() {
  const [activeTab, setActiveTab] = useState("overview");
  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [analysis, setAnalysis] = useState<BarScanAnalysis | null>(null);

  useEffect(() => {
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
  }, []);

  const handleShare = () => {
    console.log("Sharing BARSCAN analysis...");
  };

  const handleDownload = () => {
    console.log("Downloading BARSCAN analysis as PDF...");
  };

  if (!visitData || !analysis) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading analysis...</p>
      </div>
    );
  }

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
                {visitData.visit.accountName}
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
                value="prep"
                className="flex-1"
                data-testid="tab-prep"
              >
                Prep
              </TabsTrigger>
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
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {analysis.accountSnapshot}
                </p>
              </CardContent>
            </Card>

            {/* Current Beverage Analysis */}
            <Card data-testid="card-beverage-analysis">
              <CardHeader>
                <CardTitle className="text-lg">Current Beverage Program</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-1">Categories</h4>
                  <p className="text-sm text-muted-foreground">{analysis.currentBeverageAnalysis.categories}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-1">Cocktail Style</h4>
                  <p className="text-sm text-muted-foreground">{analysis.currentBeverageAnalysis.cocktailStyle}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-1">Pricing</h4>
                  <p className="text-sm text-muted-foreground">{analysis.currentBeverageAnalysis.averagePricing}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-1">Gaps & Opportunities</h4>
                  <p className="text-sm text-muted-foreground">{analysis.currentBeverageAnalysis.gaps}</p>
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
          </TabsContent>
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

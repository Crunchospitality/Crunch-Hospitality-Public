import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Download, Share2 } from "lucide-react";
import { Link } from "wouter";
import PitchCard from "@/components/PitchCard";
import PourCostTable from "@/components/PourCostTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface VisitData {
  visit: {
    id: string;
    accountName: string;
    pitchSummary: string | null;
  };
  recommendations: Array<{
    productName: string;
    category: string;
    keyPoints: string[];
    pairingSuggestions: string[];
    insights: string[] | null;
  }>;
  pourCostAnalysis: Array<{
    spiritName: string;
    wholesalePrice: string;
    cocktailName: string;
    cocktailPrice: string;
    pourSize: string;
    pourCost: string;
    pourCostPercentage: string;
    status: string;
  }>;
}

export default function Summary() {
  const [activeTab, setActiveTab] = useState("overview");
  const [visitData, setVisitData] = useState<VisitData | null>(null);

  useEffect(() => {
    const storedData = sessionStorage.getItem("latestVisit");
    if (storedData) {
      setVisitData(JSON.parse(storedData));
    }
  }, []);

  const handleShare = () => {
    console.log("Sharing pitch summary...");
  };

  const handleDownload = () => {
    console.log("Downloading pitch summary as PDF...");
  };

  if (!visitData) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading visit data...</p>
      </div>
    );
  }

  const menuAnalysis = visitData.visit.pitchSummary
    ? JSON.parse(visitData.visit.pitchSummary)
    : {
        currentSpirits: "Analysis not available",
        pricePoints: "Analysis not available",
        foodPairings: "Analysis not available",
        profitability: "Analysis not available",
      };

  const pourCostItems = visitData.pourCostAnalysis.map((item) => ({
    spiritName: item.spiritName,
    wholesalePrice: parseFloat(item.wholesalePrice),
    cocktailName: item.cocktailName,
    cocktailPrice: parseFloat(item.cocktailPrice),
    pourSize: parseFloat(item.pourSize),
    pourCost: parseFloat(item.pourCost),
    pourCostPercentage: parseFloat(item.pourCostPercentage),
    status: item.status as "optimal" | "high" | "low",
  }));

  const pitches = visitData.recommendations.map((rec) => ({
    ...rec,
    insights: rec.insights || [],
  }));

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
                Pitch Summary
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
                value="products"
                className="flex-1"
                data-testid="tab-products"
              >
                Products
              </TabsTrigger>
              <TabsTrigger
                value="analysis"
                className="flex-1"
                data-testid="tab-analysis"
              >
                Analysis
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="p-4 mt-0">
            <h3 className="font-semibold mb-3">Top Recommendations</h3>
            <div className="space-y-4">
              {pitches.map((pitch, idx) => (
                <PitchCard key={idx} {...pitch} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="products" className="p-4 mt-0">
            <div className="space-y-4">
              {pitches.map((pitch, idx) => (
                <PitchCard key={idx} {...pitch} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="p-4 mt-0">
            <div className="space-y-6">
              {pourCostItems.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Pour Cost Analysis</h3>
                  <div className="bg-muted/50 rounded-md p-4 mb-4 text-sm">
                    <p className="mb-2">
                      <strong>Industry Standard:</strong> Spirit cost should be
                      approximately 20% of cocktail price
                    </p>
                    <p className="text-muted-foreground">
                      Typical pour sizes range from 0.5 oz (half pour) to 1.5 oz
                      (standard pour). The analysis below compares your wholesale
                      prices against their menu prices.
                    </p>
                  </div>
                  <PourCostTable items={pourCostItems} />
                </div>
              )}

              <div>
                <h3 className="font-semibold mb-3">Menu Analysis</h3>
                <div className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-medium mb-2">Current Spirit Selection</h4>
                    <p className="text-muted-foreground">
                      {menuAnalysis.currentSpirits}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Price Point Analysis</h4>
                    <p className="text-muted-foreground">
                      {menuAnalysis.pricePoints}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">
                      Food Pairing Opportunities
                    </h4>
                    <p className="text-muted-foreground">
                      {menuAnalysis.foodPairings}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Profitability Insights</h4>
                    <p className="text-muted-foreground">
                      {menuAnalysis.profitability}
                    </p>
                  </div>
                </div>
              </div>
            </div>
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

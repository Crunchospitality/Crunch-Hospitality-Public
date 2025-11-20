import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Download, Share2 } from "lucide-react";
import { Link } from "wouter";
import PitchCard from "@/components/PitchCard";
import PourCostTable from "@/components/PourCostTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

//todo: remove mock functionality
const mockPitches = [
  {
    productName: "Highland Reserve Single Malt",
    category: "Premium Whisky",
    keyPoints: [
      "Aged 12 years in sherry casks for rich, complex flavor",
      "Perfect for their upscale clientele seeking premium spirits",
      "Higher margin potential with current menu price points"
    ],
    pairingSuggestions: [
      "Pairs excellently with their signature beef wellington",
      "Ideal digestif for the tasting menu experience",
      "Can elevate their cocktail program with whisky sours"
    ],
    insights: ["Menu Gap", "High Margin"]
  },
  {
    productName: "Artisan Craft Gin",
    category: "Premium Gin",
    keyPoints: [
      "Locally sourced botanicals appeal to their farm-to-table philosophy",
      "Unique flavor profile not currently represented in their bar",
      "Perfect base for craft cocktails on their menu"
    ],
    pairingSuggestions: [
      "Complements their seafood dishes beautifully",
      "Works with their existing herb garden garnish program",
      "Creates signature martini opportunities"
    ],
    insights: ["Seasonal Match"]
  },
  {
    productName: "Premium Añejo Tequila",
    category: "Aged Tequila",
    keyPoints: [
      "Smooth aging process makes it accessible to tequila newcomers",
      "Growing demand for premium tequila in their market segment",
      "Can replace lower-quality options currently on menu"
    ],
    pairingSuggestions: [
      "Perfect pairing with their Mexican-fusion appetizers",
      "Excellent for sipping or elevated margaritas",
      "Complements their dessert menu"
    ],
    insights: ["Menu Gap"]
  }
];

//todo: remove mock functionality
const mockPourCostItems = [
  {
    spiritName: "Highland Reserve Single Malt",
    wholesalePrice: 45.00,
    cocktailName: "Old Fashioned",
    cocktailPrice: 16.00,
    pourSize: 1.5,
    pourCost: 3.38,
    pourCostPercentage: 21.1,
    status: "optimal" as const
  },
  {
    spiritName: "Artisan Craft Gin",
    wholesalePrice: 32.00,
    cocktailName: "Gin & Tonic",
    cocktailPrice: 12.00,
    pourSize: 1.5,
    pourCost: 1.90,
    pourCostPercentage: 15.8,
    status: "low" as const
  },
  {
    spiritName: "Premium Añejo Tequila",
    wholesalePrice: 58.00,
    cocktailName: "Margarita",
    cocktailPrice: 14.00,
    pourSize: 1.5,
    pourCost: 3.45,
    pourCostPercentage: 24.6,
    status: "high" as const
  },
  {
    spiritName: "Classic Vodka",
    wholesalePrice: 22.00,
    cocktailName: "Moscow Mule",
    cocktailPrice: 13.00,
    pourSize: 1.0,
    pourCost: 1.65,
    pourCostPercentage: 12.7,
    status: "low" as const
  },
  {
    spiritName: "Spiced Rum",
    wholesalePrice: 28.00,
    cocktailName: "Dark & Stormy",
    cocktailPrice: 14.00,
    pourSize: 1.5,
    pourCost: 2.65,
    pourCostPercentage: 18.9,
    status: "optimal" as const
  }
];

export default function Summary() {
  const [activeTab, setActiveTab] = useState("overview");

  const handleShare = () => {
    console.log('Sharing pitch summary...');
  };

  const handleDownload = () => {
    console.log('Downloading pitch summary as PDF...');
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
              <h1 className="text-xl font-bold" data-testid="text-page-title">Pitch Summary</h1>
              <p className="text-sm text-muted-foreground">Generated just now</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={handleShare} data-testid="button-share">
              <Share2 className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleDownload} data-testid="button-download">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sticky top-0 bg-background z-10 border-b">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger value="overview" className="flex-1" data-testid="tab-overview">
                Overview
              </TabsTrigger>
              <TabsTrigger value="products" className="flex-1" data-testid="tab-products">
                Products
              </TabsTrigger>
              <TabsTrigger value="analysis" className="flex-1" data-testid="tab-analysis">
                Analysis
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="p-4 mt-0">
            <div className="bg-primary/5 rounded-md p-4 mb-6">
              <h2 className="font-semibold mb-2">Key Insights</h2>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Menu shows preference for premium, craft spirits</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Strong cocktail program with room for whisky expansion</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Farm-to-table philosophy aligns with artisan spirits</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span>Several opportunities for margin optimization on cocktails</span>
                </li>
              </ul>
            </div>

            <h3 className="font-semibold mb-3">Top Recommendations</h3>
            <div className="space-y-4">
              {mockPitches.map((pitch, idx) => (
                <PitchCard key={idx} {...pitch} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="products" className="p-4 mt-0">
            <div className="space-y-4">
              {mockPitches.map((pitch, idx) => (
                <PitchCard key={idx} {...pitch} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="p-4 mt-0">
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold mb-3">Pour Cost Analysis</h3>
                <div className="bg-muted/50 rounded-md p-4 mb-4 text-sm">
                  <p className="mb-2">
                    <strong>Industry Standard:</strong> Spirit cost should be approximately 20% of cocktail price
                  </p>
                  <p className="text-muted-foreground">
                    Typical pour sizes range from 0.5 oz (half pour) to 1.5 oz (standard pour). 
                    The analysis below compares your wholesale prices against their menu prices.
                  </p>
                </div>
                <PourCostTable items={mockPourCostItems} />
              </div>

              <div>
                <h3 className="font-semibold mb-3">Menu Analysis</h3>
                <div className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-medium mb-2">Current Spirit Selection</h4>
                    <p className="text-muted-foreground">
                      The cocktail menu features 8 signature cocktails with a focus on gin and vodka bases. 
                      Limited whisky options present an opportunity for expansion.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Price Point Analysis</h4>
                    <p className="text-muted-foreground">
                      Cocktails range from $12-$18, indicating clientele comfortable with premium pricing. 
                      This supports introducing higher-end spirits. Several cocktails show opportunity for 
                      price optimization or spirit upgrades.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Food Pairing Opportunities</h4>
                    <p className="text-muted-foreground">
                      Menu includes robust flavors (aged steaks, rich sauces) that pair excellently with 
                      aged spirits. Seafood selection creates opportunities for lighter spirits and cocktails.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Profitability Insights</h4>
                    <p className="text-muted-foreground">
                      2 of 5 analyzed cocktails show optimal pour cost ratios. 2 cocktails are underpriced 
                      relative to spirit cost (opportunity for menu price increases or upselling premium options). 
                      1 cocktail exceeds recommended pour cost percentage (consider suggesting alternative spirits 
                      or adjusting cocktail pricing).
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

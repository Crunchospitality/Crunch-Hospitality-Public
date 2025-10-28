import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Download, Share2 } from "lucide-react";
import { Link } from "wouter";
import PitchCard from "@/components/PitchCard";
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
            <div className="prose prose-sm max-w-none">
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
                    Cocktails range from $14-$18, indicating clientele comfortable with premium pricing. 
                    This supports introducing higher-end spirits.
                  </p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Food Pairing Opportunities</h4>
                  <p className="text-muted-foreground">
                    Menu includes robust flavors (aged steaks, rich sauces) that pair excellently with 
                    aged spirits. Seafood selection creates opportunities for lighter spirits and cocktails.
                  </p>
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

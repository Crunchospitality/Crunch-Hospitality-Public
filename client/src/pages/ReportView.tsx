import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  BarChart3,
  Target,
  CheckSquare,
  Sparkles,
  Users,
  TrendingUp,
  AlertCircle,
  Lightbulb,
  MessageSquare,
  Gift,
  Star,
  Home,
  RefreshCw,
} from "lucide-react";

interface ReportViewProps {
  visitId: string;
  reportType: string;
}

const reportConfig: Record<string, { name: string; icon: any; color: string }> = {
  overview: { name: "Overview", icon: FileText, color: "bg-blue-500" },
  analysis: { name: "Analysis", icon: BarChart3, color: "bg-emerald-500" },
  tactics: { name: "Tactics", icon: Target, color: "bg-amber-500" },
  preparation: { name: "Preparation", icon: CheckSquare, color: "bg-violet-500" },
  "brand-spotlight": { name: "Brand Spotlight", icon: Sparkles, color: "bg-rose-500" },
};

const reportOrder = ["overview", "analysis", "tactics", "preparation", "brand-spotlight"];

function getNextReport(currentReport: string): string | null {
  const currentIndex = reportOrder.indexOf(currentReport);
  if (currentIndex === -1 || currentIndex === reportOrder.length - 1) {
    return null;
  }
  return reportOrder[currentIndex + 1];
}

export default function ReportView({ visitId, reportType }: ReportViewProps) {
  const [, setLocation] = useLocation();

  const { data: report, isLoading, isError, refetch, isFetching } = useQuery<{
    content: any;
    generatedAt: string;
  }>({
    queryKey: ["/api/reports/visit", visitId, reportType],
  });

  const handleRefresh = async () => {
    queryClient.invalidateQueries({ queryKey: ["/api/reports/visit", visitId, reportType] });
    await refetch();
  };

  const config = reportConfig[reportType] || { name: reportType, icon: FileText, color: "bg-gray-500" };
  const IconComponent = config.icon;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4" data-testid="loading-skeleton">
        <div className="max-w-lg mx-auto space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !report?.content) {
    return (
      <div className="min-h-screen bg-background p-4" data-testid="error-state">
        <div className="max-w-lg mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(`/visit/${visitId}/reports`)}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Card data-testid="card-error">
            <CardContent className="p-6 text-center">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-lg font-semibold mb-2" data-testid="text-error-title">Report Not Available</h2>
              <p className="text-muted-foreground" data-testid="text-error-message">
                This report hasn't been generated yet or is still loading. Try refreshing or go back to generate it.
              </p>
              <div className="flex flex-col gap-2 mt-4">
                <Button
                  variant="default"
                  onClick={handleRefresh}
                  disabled={isFetching}
                  data-testid="button-refresh-report"
                >
                  {isFetching ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  {isFetching ? "Refreshing..." : "Refresh Report"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setLocation(`/visit/${visitId}/reports`)}
                  data-testid="button-back-to-reports"
                >
                  Back to Reports
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const content = report.content;
  const nextReport = getNextReport(reportType);
  const nextConfig = nextReport ? reportConfig[nextReport] : null;

  return (
    <div className="min-h-screen bg-background" data-testid="report-view">
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b z-50">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(`/visit/${visitId}/reports`)}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className={`p-2 rounded-lg ${config.color}`} data-testid="icon-report-type">
            <IconComponent className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold" data-testid="text-report-title">{config.name} Report</h1>
            <p className="text-xs text-muted-foreground" data-testid="text-generated-at">
              Generated {report.generatedAt ? new Date(report.generatedAt).toLocaleString() : "recently"}
            </p>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-160px)]">
        <div className="p-4 max-w-lg mx-auto space-y-4 pb-8" data-testid="report-content">
          {reportType === "overview" && <OverviewContent content={content} />}
          {reportType === "analysis" && <AnalysisContent content={content} />}
          {reportType === "tactics" && <TacticsContent content={content} />}
          {reportType === "preparation" && <PreparationContent content={content} />}
          {reportType === "brand-spotlight" && <BrandSpotlightContent content={content} />}
        </div>
      </ScrollArea>

      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t p-4 z-50">
        <div className="max-w-lg mx-auto flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setLocation(`/visit/${visitId}/reports`)}
            data-testid="button-all-reports"
          >
            <Home className="h-4 w-4 mr-2" />
            All Reports
          </Button>
          {nextReport && nextConfig && (
            <Button
              className="flex-1"
              onClick={() => setLocation(`/visit/${visitId}/report/${nextReport}`)}
              data-testid="button-next-report"
            >
              Next: {nextConfig.name}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function OverviewContent({ content }: { content: any }) {
  return (
    <>
      <Card data-testid="card-quick-take">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Quick Take
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed" data-testid="text-quick-take">{content.aiSummary?.quickTake || "No quick take available"}</p>
        </CardContent>
      </Card>

      <Card data-testid="card-venue-details">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Venue Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div data-testid="text-venue-type">
            <span className="font-medium">Type:</span> {content.venueType || "Unknown"}
          </div>
          <div data-testid="text-venue-concept">
            <span className="font-medium">Concept:</span> {content.concept || "Unknown"}
          </div>
          {content.cuisine && (
            <div data-testid="text-venue-cuisine">
              <span className="font-medium">Cuisine:</span> {content.cuisine}
            </div>
          )}
          {content.priceTier && (
            <div data-testid="text-venue-price-tier">
              <span className="font-medium">Price Tier:</span> {content.priceTier}
            </div>
          )}
        </CardContent>
      </Card>

      {content.keyPeople && (
        <Card data-testid="card-key-people">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Key People
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {content.keyPeople.owner && <div data-testid="text-owner"><span className="font-medium">Owner:</span> {content.keyPeople.owner}</div>}
            {content.keyPeople.chef && <div data-testid="text-chef"><span className="font-medium">Chef:</span> {content.keyPeople.chef}</div>}
            {content.keyPeople.beverageDirector && <div data-testid="text-beverage-director"><span className="font-medium">Beverage Director:</span> {content.keyPeople.beverageDirector}</div>}
            {content.keyPeople.barManager && <div data-testid="text-bar-manager"><span className="font-medium">Bar Manager:</span> {content.keyPeople.barManager}</div>}
          </CardContent>
        </Card>
      )}

      {content.aiSummary && (
        <Card data-testid="card-ai-summary">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">AI Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div data-testid="text-who-they-are">
              <span className="font-medium block text-muted-foreground">Who They Are</span>
              {content.aiSummary.whoTheyAre}
            </div>
            <div data-testid="text-known-for">
              <span className="font-medium block text-muted-foreground">Known For</span>
              {content.aiSummary.knownFor}
            </div>
            <div data-testid="text-guest-feedback">
              <span className="font-medium block text-muted-foreground">Guest Feedback</span>
              {content.aiSummary.guestFeedback}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function AnalysisContent({ content }: { content: any }) {
  return (
    <>
      {content.spiritCategoryUsage && (
        <Card data-testid="card-spirit-usage">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Spirit Category Usage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {content.spiritCategoryUsage.mostUsed?.length > 0 && (
              <div data-testid="section-most-used">
                <span className="text-sm font-medium text-muted-foreground mb-2 block">Most Used</span>
                <div className="space-y-2">
                  {content.spiritCategoryUsage.mostUsed.map((cat: any, i: number) => (
                    <div key={i} className="flex items-center justify-between text-sm" data-testid={`item-most-used-${i}`}>
                      <span>{cat.category}</span>
                      <Badge variant="secondary">{cat.percentage}%</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {content.spiritCategoryUsage.missingCategories?.length > 0 && (
              <div data-testid="section-missing-categories">
                <span className="text-sm font-medium text-muted-foreground mb-2 block">Missing Categories</span>
                <div className="flex flex-wrap gap-2">
                  {content.spiritCategoryUsage.missingCategories.map((cat: string, i: number) => (
                    <Badge key={i} variant="outline" data-testid={`badge-missing-${i}`}>{cat}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {content.pourCostProfitability && (
        <Card data-testid="card-profitability">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Pour Cost & Profitability
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {content.pourCostProfitability.topProfitable?.length > 0 && (
              <div data-testid="section-top-profitable">
                <span className="text-sm font-medium text-emerald-600 mb-2 block">Top Profitable</span>
                <div className="space-y-3">
                  {content.pourCostProfitability.topProfitable.map((item: any, i: number) => (
                    <div key={i} className="text-sm border-l-2 border-emerald-500 pl-3" data-testid={`item-profitable-${i}`}>
                      <div className="font-medium">{item.cocktailName}</div>
                      <div className="text-muted-foreground flex flex-wrap gap-2">
                        <span>Menu: ${item.menuPrice || item.price}</span>
                        {item.estimatedCost && <span>Cost: ${item.estimatedCost}</span>}
                        <span className="text-emerald-600 font-medium">{item.pourCostPercent}% pour cost</span>
                      </div>
                      <div className="text-xs mt-1">{item.explanation}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {content.pourCostProfitability.leastProfitable?.length > 0 && (
              <div data-testid="section-least-profitable">
                <span className="text-sm font-medium text-amber-600 mb-2 block">Least Profitable</span>
                <div className="space-y-3">
                  {content.pourCostProfitability.leastProfitable.map((item: any, i: number) => (
                    <div key={i} className="text-sm border-l-2 border-amber-500 pl-3" data-testid={`item-unprofitable-${i}`}>
                      <div className="font-medium">{item.cocktailName}</div>
                      <div className="text-muted-foreground flex flex-wrap gap-2">
                        <span>Menu: ${item.menuPrice || item.price}</span>
                        {item.estimatedCost && <span>Cost: ${item.estimatedCost}</span>}
                        <span className="text-amber-600 font-medium">{item.pourCostPercent}% pour cost</span>
                      </div>
                      <div className="text-xs mt-1">{item.explanation}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {content.opportunities && (
        <Card data-testid="card-opportunities">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              Opportunities
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {content.opportunities.marginImprovements?.map((item: string, i: number) => (
              <div key={i} className="flex gap-2" data-testid={`item-margin-${i}`}>
                <span className="text-emerald-500">•</span>
                {item}
              </div>
            ))}
            {content.opportunities.brandSubstitutions?.map((sub: any, i: number) => (
              <div key={i} className="bg-muted/50 p-3 rounded-lg" data-testid={`item-substitution-${i}`}>
                <div className="font-medium">Replace: {sub.current} → {sub.suggested}</div>
                <div className="text-muted-foreground text-xs mt-1">{sub.reason}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function TacticsContent({ content }: { content: any }) {
  return (
    <>
      {content.recommendedProducts?.length > 0 && (
        <Card data-testid="card-recommended-products">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recommended Products</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {content.recommendedProducts.map((product: any, i: number) => (
              <div key={i} className="border-b last:border-0 pb-4 last:pb-0" data-testid={`item-product-${i}`}>
                <div className="font-medium">{product.productName}</div>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-sm text-muted-foreground">{product.brand}</span>
                  {product.category && (
                    <Badge variant="outline" className="text-xs">{product.category}</Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 mt-2 text-xs">
                  {product.abv && (
                    <span className="text-muted-foreground"><span className="font-medium">ABV:</span> {product.abv}</span>
                  )}
                  {product.size && (
                    <span className="text-muted-foreground"><span className="font-medium">Size:</span> {product.size}</span>
                  )}
                  {product.wholesalePrice && (
                    <span className="text-emerald-600"><span className="font-medium">Wholesale:</span> {product.wholesalePrice}</span>
                  )}
                  {product.suggestedRetail && (
                    <span className="text-muted-foreground"><span className="font-medium">MSRP:</span> {product.suggestedRetail}</span>
                  )}
                </div>
                <p className="text-sm mt-2">{product.whyItFits}</p>
                {product.marginOpportunity && (
                  <p className="text-xs text-emerald-600 mt-1">{product.marginOpportunity}</p>
                )}
                {product.cocktailPlugins?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {product.cocktailPlugins.map((cocktail: string, j: number) => (
                      <Badge key={j} variant="outline" className="text-xs" data-testid={`badge-cocktail-${i}-${j}`}>{cocktail}</Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {content.bestSubstitutions?.length > 0 && (
        <Card data-testid="card-substitutions">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Best Substitutions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {content.bestSubstitutions.map((sub: any, i: number) => (
              <div key={i} className="bg-muted/50 p-3 rounded-lg text-sm" data-testid={`item-sub-${i}`}>
                <div className="font-medium">
                  {sub.currentProduct} → {sub.suggestedProduct}
                </div>
                {(sub.suggestedProductAbv || sub.suggestedProductPrice) && (
                  <div className="flex gap-3 text-xs mt-1">
                    {sub.suggestedProductAbv && <span><span className="font-medium">ABV:</span> {sub.suggestedProductAbv}</span>}
                    {sub.suggestedProductPrice && <span className="text-emerald-600"><span className="font-medium">Price:</span> {sub.suggestedProductPrice}</span>}
                  </div>
                )}
                <div className="text-muted-foreground mt-1">{sub.conceptFit}</div>
                {sub.flavorProfile && <div className="text-muted-foreground text-xs mt-1">{sub.flavorProfile}</div>}
                <div className="text-xs text-emerald-600 mt-1 font-medium">{sub.marginBenefit}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {content.storytellingPositioning?.length > 0 && (
        <Card data-testid="card-brand-stories">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Brand Stories
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {content.storytellingPositioning.map((story: any, i: number) => (
              <div key={i} className="border-l-2 border-primary pl-3" data-testid={`item-story-${i}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{story.brandName}</span>
                  {story.category && <Badge variant="outline" className="text-xs">{story.category}</Badge>}
                  {story.abv && <span className="text-xs text-muted-foreground">ABV: {story.abv}</span>}
                </div>
                <p className="text-sm mt-1">{story.storyBlurb}</p>
                {story.idealServe && (
                  <p className="text-xs text-muted-foreground mt-1 italic">Best served: {story.idealServe}</p>
                )}
                <div className="mt-2 space-y-1">
                  {story.keyTalkingPoints?.map((point: string, j: number) => (
                    <div key={j} className="text-xs text-muted-foreground flex gap-1" data-testid={`point-${i}-${j}`}>
                      <span>•</span> {point}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function PreparationContent({ content }: { content: any }) {
  return (
    <>
      {content.preparationQuestions?.length > 0 && (
        <Card data-testid="card-questions">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Questions to Ask
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {content.preparationQuestions.map((q: any, i: number) => (
              <div key={i} className="border-l-2 border-violet-500 pl-3 text-sm" data-testid={`item-question-${i}`}>
                <Badge variant="outline" className="mb-1 text-xs">{q.category}</Badge>
                <p>"{q.question}"</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {content.ideasToOffer?.length > 0 && (
        <Card data-testid="card-ideas">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              Ideas to Offer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {content.ideasToOffer.map((idea: any, i: number) => (
              <div key={i} className="bg-amber-50 dark:bg-amber-500/10 p-3 rounded-lg text-sm" data-testid={`item-idea-${i}`}>
                <Badge variant="secondary" className="mb-2 text-xs">{idea.category}</Badge>
                <div className="font-medium">{idea.idea}</div>
                <p className="text-muted-foreground mt-1">{idea.details}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function BrandSpotlightContent({ content }: { content: any }) {
  if (!content.hasPaidBrands) {
    return (
      <Card data-testid="card-no-brands">
        <CardContent className="p-6 text-center">
          <Sparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold mb-2" data-testid="text-no-brands-title">No Brand Spotlight</h2>
          <p className="text-muted-foreground" data-testid="text-no-brands-message">
            No featured brands are available for this account.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {content.featuredBrands?.length > 0 && (
        <>
          {content.featuredBrands.map((brand: any, i: number) => (
            <Card key={i} data-testid={`card-brand-${i}`}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-500" />
                    {brand.brandName}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {brand.category && (
                      <Badge variant="outline" className="text-xs">{brand.category}</Badge>
                    )}
                    <Badge variant="secondary" data-testid={`badge-priority-${i}`}>Featured</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {brand.portfolio?.map((sku: any, j: number) => (
                  <div key={j} className="border-b last:border-0 pb-3 last:pb-0 text-sm" data-testid={`item-sku-${i}-${j}`}>
                    <div className="font-medium">{sku.skuName}</div>
                    <div className="flex flex-wrap gap-3 text-xs mt-1">
                      {sku.abv && <span><span className="font-medium">ABV:</span> {sku.abv}</span>}
                      {sku.size && <span><span className="font-medium">Size:</span> {sku.size}</span>}
                      {sku.price && <span className="text-emerald-600"><span className="font-medium">Price:</span> {sku.price}</span>}
                    </div>
                    <p className="text-muted-foreground mt-1">{sku.application}</p>
                    {sku.conceptFit && <p className="text-xs text-muted-foreground mt-1">{sku.conceptFit}</p>}
                    {sku.cocktailStyles?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {sku.cocktailStyles.map((style: string, k: number) => (
                          <Badge key={k} variant="outline" className="text-xs" data-testid={`badge-style-${i}-${j}-${k}`}>{style}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </>
      )}

      {content.incentives?.length > 0 && (
        <Card data-testid="card-incentives">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Gift className="h-4 w-4 text-emerald-500" />
              Active Incentives
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {content.incentives.map((incentive: any, i: number) => (
              <div key={i} className="bg-emerald-50 dark:bg-emerald-500/10 p-3 rounded-lg text-sm" data-testid={`item-incentive-${i}`}>
                <div className="font-medium">{incentive.incentiveName}</div>
                <div className="text-xs text-muted-foreground">{incentive.brandName}</div>
                <p className="mt-2">{incentive.summary}</p>
                <div className="flex justify-between mt-2 text-xs">
                  <span className="text-emerald-600 font-medium">{incentive.bonus}</span>
                  <span className="text-muted-foreground">{incentive.validityPeriod}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

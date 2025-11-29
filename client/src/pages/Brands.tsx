import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, Tag, Megaphone, TrendingUp, Gift, FileText, ExternalLink, DollarSign, Presentation, BookOpen, Video, FileImage, Sparkles, Clock, FolderOpen, ChevronDown, ChevronUp, Calendar, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { Brand, BrandDocument, Incentive } from "@shared/schema";

const categoryIcons: Record<string, typeof FileText> = {
  "Price List": DollarSign,
  "Deck": Presentation,
  "Presentation": Presentation,
  "Training": BookOpen,
  "Video": Video,
  "POS": FileImage,
  "Incentive": Sparkles,
  "Seasonal": Clock,
  "Other": FileText,
};

const categoryColors: Record<string, string> = {
  "Price List": "bg-[#10B981]/20 text-[#10B981]",
  "Deck": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Presentation": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Training": "bg-[#6366F1]/20 text-[#6366F1]",
  "Video": "bg-[#EC4899]/20 text-[#EC4899]",
  "POS": "bg-[#14B8A6]/20 text-[#14B8A6]",
  "Incentive": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "Seasonal": "bg-[#F97316]/20 text-[#F97316]",
  "Other": "bg-[#6B7280]/20 text-[#6B7280]",
};

interface BrandLibraryResponse {
  brands: {
    brandName: string;
    brandId: string;
    documents: BrandDocument[];
  }[];
}

export default function Brands() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [expandedBrands, setExpandedBrands] = useState<Set<string>>(new Set());

  const { data: brands = [], isLoading: isLoadingBrands } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
    queryFn: async () => {
      const response = await fetch("/api/brands", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brands");
      return response.json();
    },
  });

  const { data: brandLibraryData, isLoading: isLoadingDocs } = useQuery<BrandLibraryResponse>({
    queryKey: ["/api/brand-library"],
    queryFn: async () => {
      const response = await fetch("/api/brand-library", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brand documents");
      return response.json();
    },
  });

  const { data: incentives = [], isLoading: isLoadingIncentives } = useQuery<Incentive[]>({
    queryKey: ["/api/incentives"],
    queryFn: async () => {
      const response = await fetch("/api/incentives", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch incentives");
      return response.json();
    },
  });

  const brandDocuments = brandLibraryData?.brands || [];
  const totalBrandDocs = brandDocuments.reduce((sum, b) => sum + b.documents.length, 0);

  const getDocsForBrand = (brandId: string): BrandDocument[] => {
    const brandLib = brandDocuments.find(b => b.brandId === brandId);
    return brandLib?.documents || [];
  };

  const toggleBrandExpanded = (brandId: string) => {
    setExpandedBrands(prev => {
      const next = new Set(prev);
      if (next.has(brandId)) {
        next.delete(brandId);
      } else {
        next.add(brandId);
      }
      return next;
    });
  };

  const filteredBrands = brands.filter((brand) => {
    const matchesSearch = brand.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeTab === "all") return matchesSearch;
    if (activeTab === "promotions") return matchesSearch && brand.paidIntensity > 50;
    if (activeTab === "featured") return matchesSearch && brand.paidIntensity > 75;
    return matchesSearch;
  });

  const filteredBrandDocuments = brandDocuments.map(brand => ({
    ...brand,
    documents: brand.documents.filter(doc =>
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      brand.brandName.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(brand => brand.documents.length > 0);

  const filteredIncentives = incentives.filter(incentive =>
    incentive.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (incentive.description && incentive.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (incentive.brandName && incentive.brandName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleBrandDocClick = (doc: BrandDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    if (doc.fileUrl) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const formatDate = (date: Date | string | null): string => {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isLoading = isLoadingBrands || isLoadingDocs || isLoadingIncentives;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Brands
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Promotions, incentives & documents
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
          <Input
            type="search"
            placeholder="Search brands..."
            className="pl-10 h-12 bg-[#1a1a1a] border-[#2a2a2a] rounded-full text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-brands"
          />
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sticky top-0 bg-black z-10 border-b border-[#1a1a1a]">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4 overflow-x-auto">
              <TabsTrigger value="all" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-all">
                All
              </TabsTrigger>
              <TabsTrigger value="incentives" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-incentives">
                Incentives ({incentives.length})
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-documents">
                Docs ({totalBrandDocs})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="all" className="p-4 mt-0">
            {filteredBrands.length > 0 ? (
              <div className="space-y-4">
                {filteredBrands.map((brand) => {
                  const brandDocs = getDocsForBrand(brand.id);
                  const isExpanded = expandedBrands.has(brand.id);
                  
                  return (
                    <Card 
                      key={brand.id}
                      className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden"
                      data-testid={`card-brand-${brand.id}`}
                    >
                      <div className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={`h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            brand.paidIntensity > 75 
                              ? "bg-[#F59E0B]/20" 
                              : brand.paidIntensity > 50 
                              ? "bg-[#0EA5E9]/20" 
                              : "bg-[#1a1a1a] border border-[#2a2a2a]"
                          }`}>
                            {brand.paidIntensity > 75 ? (
                              <Gift className="h-6 w-6 text-[#F59E0B]" />
                            ) : brand.paidIntensity > 50 ? (
                              <Megaphone className="h-6 w-6 text-[#0EA5E9]" />
                            ) : (
                              <Tag className="h-6 w-6 text-[#6B7280]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-white truncate" data-testid="text-brand-name">
                                {brand.name}
                              </h3>
                              {brand.paidIntensity > 75 && (
                                <span className="px-2 py-0.5 bg-[#F59E0B]/20 text-[#F59E0B] text-xs rounded-full">
                                  Featured
                                </span>
                              )}
                              {brand.paidIntensity > 50 && brand.paidIntensity <= 75 && (
                                <span className="px-2 py-0.5 bg-[#0EA5E9]/20 text-[#0EA5E9] text-xs rounded-full">
                                  Promo
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-[#9CA3AF] mt-1">
                              {brand.category || "Spirits"}
                            </p>
                            {brand.zone && brand.zone.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {brand.zone.map((z, i) => (
                                  <span 
                                    key={i} 
                                    className="px-2 py-0.5 bg-[#2a2a2a] text-[#6B7280] text-xs rounded"
                                  >
                                    {z}
                                  </span>
                                ))}
                              </div>
                            )}
                            {brand.paidIntensity > 50 && (
                              <div className="flex items-center gap-1 mt-2 text-xs text-[#0EA5E9]">
                                <TrendingUp className="h-3 w-3" />
                                <span>Featured Brand</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {brandDocs.length > 0 && (
                        <Collapsible open={isExpanded} onOpenChange={() => toggleBrandExpanded(brand.id)}>
                          <CollapsibleTrigger className="w-full px-4 py-2 border-t border-[#2a2a2a] flex items-center justify-between bg-[#0a0a0a] hover:bg-[#1a1a1a] transition-colors">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-[#0EA5E9]" />
                              <span className="text-sm text-[#9CA3AF]">
                                {brandDocs.length} document{brandDocs.length !== 1 ? 's' : ''}
                              </span>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-[#6B7280]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                            )}
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="px-4 pb-3 pt-2 space-y-2 bg-[#0a0a0a]">
                              {brandDocs.map((doc) => {
                                const CategoryIcon = categoryIcons[doc.category] || FileText;
                                const colorClass = categoryColors[doc.category] || categoryColors["Other"];
                                
                                return (
                                  <div
                                    key={doc.id}
                                    onClick={(e) => handleBrandDocClick(doc, e)}
                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#1a1a1a] cursor-pointer transition-colors group"
                                    data-testid={`doc-inline-${doc.id}`}
                                  >
                                    <div className={`h-8 w-8 rounded-md flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
                                      <CategoryIcon className={`h-4 w-4 ${colorClass.split(' ')[1]}`} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-white truncate">
                                        {doc.name}
                                      </p>
                                      <Badge variant="secondary" className={`text-xs px-1.5 py-0 mt-0.5 ${colorClass}`}>
                                        {doc.category}
                                      </Badge>
                                    </div>
                                    <ExternalLink className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                                  </div>
                                );
                              })}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </Card>
                  );
                })}
              </div>
            ) : brands.length === 0 ? (
              <EmptyState
                icon={Tag}
                title="Brand Content & Incentives Coming Soon"
                description="We're currently working with your company to bring your brand incentives and promotions here. We'll keep you updated!"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No brands found"
                description="Try adjusting your search"
              />
            )}
          </TabsContent>

          <TabsContent value="incentives" className="p-4 mt-0">
            {filteredIncentives.length > 0 ? (
              <div className="space-y-4">
                {filteredIncentives.map((incentive) => (
                  <Card 
                    key={incentive.id}
                    className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4"
                    data-testid={`card-incentive-${incentive.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#F59E0B]/20">
                        <Zap className="h-6 w-6 text-[#F59E0B]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-white" data-testid="text-incentive-name">
                            {incentive.name}
                          </h3>
                          {incentive.requiredPriorityBoost && (
                            <Badge className="bg-[#10B981]/20 text-[#10B981] text-xs">
                              Priority Boost
                            </Badge>
                          )}
                        </div>
                        
                        {incentive.brandName && (
                          <div className="flex items-center gap-1 mt-1">
                            <Tag className="h-3 w-3 text-[#0EA5E9]" />
                            <span className="text-sm text-[#0EA5E9]">{incentive.brandName}</span>
                          </div>
                        )}
                        
                        {incentive.description && (
                          <p className="text-sm text-[#9CA3AF] mt-2">
                            {incentive.description}
                          </p>
                        )}
                        
                        <div className="flex flex-wrap items-center gap-3 mt-3">
                          {(incentive.startDate || incentive.endDate) && (
                            <div className="flex items-center gap-1 text-xs text-[#6B7280]">
                              <Calendar className="h-3 w-3" />
                              <span>
                                {incentive.startDate && formatDate(incentive.startDate)}
                                {incentive.startDate && incentive.endDate && ' - '}
                                {incentive.endDate && formatDate(incentive.endDate)}
                              </span>
                            </div>
                          )}
                          
                          {incentive.territories && incentive.territories.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {incentive.territories.map((territory, i) => (
                                <span 
                                  key={i}
                                  className="px-2 py-0.5 bg-[#2a2a2a] text-[#6B7280] text-xs rounded"
                                >
                                  {territory}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        {incentive.visibilityMode && incentive.visibilityMode.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {incentive.visibilityMode.map((mode, i) => (
                              <Badge 
                                key={i}
                                variant="outline"
                                className="text-xs text-[#9CA3AF] border-[#2a2a2a]"
                              >
                                {mode}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : incentives.length === 0 ? (
              <EmptyState
                icon={Zap}
                title="No Active Incentives"
                description="Incentive programs will appear here when available."
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No Incentives Found"
                description="Try adjusting your search terms"
              />
            )}
          </TabsContent>

          <TabsContent value="documents" className="p-4 mt-0">
            {filteredBrandDocuments.length > 0 ? (
              <div className="space-y-6">
                {filteredBrandDocuments.map((brand) => (
                  <div key={brand.brandId} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-[#0EA5E9]" />
                      <h3 className="text-sm font-semibold text-white">
                        {brand.brandName}
                      </h3>
                      <Badge variant="outline" className="text-xs text-[#9CA3AF] border-[#2a2a2a]">
                        {brand.documents.length} doc{brand.documents.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 pl-6">
                      {brand.documents.map((doc) => {
                        const CategoryIcon = categoryIcons[doc.category] || FileText;
                        const colorClass = categoryColors[doc.category] || categoryColors["Other"];

                        return (
                          <Card
                            key={doc.id}
                            onClick={(e) => handleBrandDocClick(doc, e)}
                            className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-3 cursor-pointer hover:bg-[#2a2a2a]/50 transition-colors group"
                            data-testid={`doc-brand-${doc.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
                                <CategoryIcon className={`h-5 w-5 ${colorClass.split(' ')[1]}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  {doc.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <Badge variant="secondary" className={`text-xs px-2 py-0 ${colorClass}`}>
                                    {doc.category}
                                  </Badge>
                                  {doc.intendedUse && doc.intendedUse.length > 0 && (
                                    <span className="text-xs text-[#6B7280]">
                                      {doc.intendedUse[0]}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <ExternalLink className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : totalBrandDocs === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No Brand Documents"
                description="Brand-specific sales materials will appear here once they're added."
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No Documents Found"
                description="Try adjusting your search terms"
              />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

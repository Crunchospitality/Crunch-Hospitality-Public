import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, FileText, FolderOpen, ExternalLink, DollarSign, Presentation, BookOpen, Video, FileImage, Sparkles, Clock, Tag, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDocument, BrandDocument } from "@shared/schema";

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

export default function CompanyLibrary() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("company");

  const { data: companyDocuments = [], isLoading: isLoadingCompany } = useQuery<CompanyDocument[]>({
    queryKey: ["/api/company-documents"],
    queryFn: async () => {
      const response = await fetch("/api/company-documents", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch company documents");
      return response.json();
    },
  });

  const { data: brandLibraryData, isLoading: isLoadingBrands } = useQuery<BrandLibraryResponse>({
    queryKey: ["/api/brand-library"],
    queryFn: async () => {
      const response = await fetch("/api/brand-library", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brand documents");
      return response.json();
    },
  });

  const brandDocuments = brandLibraryData?.brands || [];
  const totalBrandDocs = brandDocuments.reduce((sum, b) => sum + b.documents.length, 0);

  const filteredCompanyDocuments = companyDocuments.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBrandDocuments = brandDocuments.map(brand => ({
    ...brand,
    documents: brand.documents.filter(doc =>
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      brand.brandName.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(brand => brand.documents.length > 0);

  const handleCompanyDocClick = (doc: CompanyDocument) => {
    if (doc.documentUrl) {
      window.open(doc.documentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleBrandDocClick = (doc: BrandDocument) => {
    if (doc.fileUrl) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const isLoading = isLoadingCompany || isLoadingBrands;

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen pb-16 bg-black">
        <header className="bg-black p-4 sticky top-0 z-10">
          <Skeleton className="h-8 w-48 mb-2 bg-[#2a2a2a]" />
          <Skeleton className="h-4 w-64 mb-4 bg-[#2a2a2a]" />
          <Skeleton className="h-12 w-full rounded-full bg-[#2a2a2a]" />
        </header>
        <main className="flex-1 overflow-auto p-4 space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-20 w-full rounded-xl bg-[#1a1a1a]" />
          ))}
        </main>
      </div>
    );
  }

  const totalDocs = companyDocuments.length + totalBrandDocs;

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Library
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {totalDocs} document{totalDocs !== 1 ? 's' : ''} available
            </p>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
          <Input
            type="search"
            placeholder="Search documents..."
            className="pl-10 h-12 bg-[#1a1a1a] border-[#2a2a2a] rounded-full text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-documents"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-[#1a1a1a] rounded-lg p-1">
            <TabsTrigger 
              value="company" 
              className="data-[state=active]:bg-[#0EA5E9] data-[state=active]:text-white rounded-md"
              data-testid="tab-company-docs"
            >
              <Building2 className="h-4 w-4 mr-2" />
              Company ({companyDocuments.length})
            </TabsTrigger>
            <TabsTrigger 
              value="brands" 
              className="data-[state=active]:bg-[#0EA5E9] data-[state=active]:text-white rounded-md"
              data-testid="tab-brand-docs"
            >
              <Tag className="h-4 w-4 mr-2" />
              Brands ({totalBrandDocs})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <main className="flex-1 overflow-auto p-4">
        {activeTab === "company" && (
          <>
            {filteredCompanyDocuments.length > 0 ? (
              <div className="space-y-3">
                {filteredCompanyDocuments.map((doc) => {
                  const CategoryIcon = categoryIcons[doc.category] || FileText;
                  const colorClass = categoryColors[doc.category] || categoryColors["Other"];

                  return (
                    <Card
                      key={doc.id}
                      onClick={() => handleCompanyDocClick(doc)}
                      className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4 cursor-pointer hover:bg-[#2a2a2a]/50 transition-colors group"
                      data-testid={`doc-company-${doc.id}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
                          <CategoryIcon className={`h-6 w-6 ${colorClass.split(' ')[1]}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-medium text-white truncate" data-testid="text-doc-title">
                            {doc.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className={`text-xs px-2 py-0.5 ${colorClass}`}>
                              {doc.category}
                            </Badge>
                            <span className="text-xs text-[#6B7280]">
                              {new Date(doc.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <ExternalLink className="h-5 w-5 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : companyDocuments.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No Company Documents"
                description="Documents will appear here once they're added to your company's library."
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No Documents Found"
                description="Try adjusting your search terms"
              />
            )}
          </>
        )}

        {activeTab === "brands" && (
          <>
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
                            onClick={() => handleBrandDocClick(doc)}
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
                icon={Tag}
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
          </>
        )}
      </main>
    </div>
  );
}

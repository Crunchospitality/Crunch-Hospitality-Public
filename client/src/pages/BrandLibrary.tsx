import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, FileText, FolderOpen, ExternalLink, Video, BookOpen, Presentation, DollarSign, FileImage, Sparkles, Clock } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { BrandDocument } from "@shared/schema";

type BrandLibraryResponse = {
  brands: {
    brandName: string;
    brandId: string;
    documents: BrandDocument[];
  }[];
};

const categoryIcons: Record<string, typeof FileText> = {
  "Sell Sheet": FileText,
  "Pricing Sheet": DollarSign,
  "Brand Presentation": Presentation,
  "Recipe / Cocktail Menu": BookOpen,
  "Training Video": Video,
  "Training PDF": BookOpen,
  "Incentive Flyer": Sparkles,
  "POS Material": FileImage,
  "Brand Playbook": FolderOpen,
  "Seasonal Push": Clock,
  "Other": FileText,
};

const categoryColors: Record<string, string> = {
  "Sell Sheet": "bg-[#0EA5E9]/20 text-[#0EA5E9]",
  "Pricing Sheet": "bg-[#10B981]/20 text-[#10B981]",
  "Brand Presentation": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Recipe / Cocktail Menu": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "Training Video": "bg-[#EC4899]/20 text-[#EC4899]",
  "Training PDF": "bg-[#6366F1]/20 text-[#6366F1]",
  "Incentive Flyer": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "POS Material": "bg-[#14B8A6]/20 text-[#14B8A6]",
  "Brand Playbook": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Seasonal Push": "bg-[#F97316]/20 text-[#F97316]",
  "Other": "bg-[#6B7280]/20 text-[#6B7280]",
};

export default function BrandLibrary() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedBrands, setExpandedBrands] = useState<string[]>([]);

  const { data, isLoading } = useQuery<BrandLibraryResponse>({
    queryKey: ["/api/brand-library"],
    queryFn: async () => {
      const response = await fetch("/api/brand-library", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brand library");
      return response.json();
    },
  });

  const brands = data?.brands || [];

  const filteredBrands = brands.map(brand => ({
    ...brand,
    documents: brand.documents.filter(doc => 
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      brand.brandName.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter(brand => brand.documents.length > 0);

  const totalDocuments = brands.reduce((acc, b) => acc + b.documents.length, 0);

  const handleDocumentClick = (doc: BrandDocument) => {
    if (doc.fileUrl) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
    }
  };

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
            <Skeleton key={i} className="h-24 w-full rounded-xl bg-[#1a1a1a]" />
          ))}
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Company Library
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {totalDocuments} document{totalDocuments !== 1 ? 's' : ''} available
            </p>
          </div>
        </div>

        <div className="relative">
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
      </header>

      <main className="flex-1 overflow-auto p-4">
        {filteredBrands.length > 0 ? (
          <Accordion
            type="multiple"
            value={expandedBrands}
            onValueChange={setExpandedBrands}
            className="space-y-3"
          >
            {filteredBrands.map((brand) => (
              <AccordionItem
                key={brand.brandId}
                value={brand.brandId}
                className="border-0"
              >
                <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden">
                  <AccordionTrigger
                    className="px-4 py-3 hover:no-underline hover:bg-[#2a2a2a]/50 transition-colors"
                    data-testid={`accordion-brand-${brand.brandId}`}
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div className="h-10 w-10 rounded-lg bg-[#0EA5E9]/20 flex items-center justify-center flex-shrink-0">
                        <FolderOpen className="h-5 w-5 text-[#0EA5E9]" />
                      </div>
                      <div className="flex-1 text-left">
                        <h3 className="font-semibold text-white" data-testid="text-brand-name">
                          {brand.brandName}
                        </h3>
                        <p className="text-xs text-[#6B7280]">
                          {brand.documents.length} document{brand.documents.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4 pt-0">
                    <div className="space-y-2 mt-2">
                      {brand.documents.map((doc) => {
                        const CategoryIcon = categoryIcons[doc.category] || FileText;
                        const colorClass = categoryColors[doc.category] || categoryColors["Other"];
                        
                        return (
                          <div
                            key={doc.id}
                            onClick={() => handleDocumentClick(doc)}
                            className="flex items-center gap-3 p-3 bg-[#0f0f0f] rounded-lg cursor-pointer hover:bg-[#1a1a1a] transition-colors group"
                            data-testid={`doc-${doc.id}`}
                          >
                            <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
                              <CategoryIcon className={`h-4 w-4 ${colorClass.split(' ')[1]}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate" data-testid="text-doc-name">
                                {doc.name}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary" className={`text-[10px] px-2 py-0 h-5 ${colorClass}`}>
                                  {doc.category}
                                </Badge>
                                {doc.intendedUse && doc.intendedUse.length > 0 && (
                                  <span className="text-[10px] text-[#6B7280]">
                                    {doc.intendedUse[0]}{doc.intendedUse.length > 1 ? ` +${doc.intendedUse.length - 1}` : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                            <ExternalLink className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </Card>
              </AccordionItem>
            ))}
          </Accordion>
        ) : brands.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No Documents Available"
            description="Documents will appear here once they're added to your company's library."
          />
        ) : (
          <EmptyState
            icon={Search}
            title="No Documents Found"
            description="Try adjusting your search terms"
          />
        )}
      </main>
    </div>
  );
}

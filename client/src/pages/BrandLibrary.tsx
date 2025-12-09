import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, FileText, FolderOpen, ExternalLink, DollarSign, Presentation, BookOpen, Video, FileImage, Sparkles, Clock, Brain, CheckCircle, AlertCircle, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import EmptyState from "@/components/EmptyState";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { CompanyDocument, BrandIntelligence } from "@shared/schema";

interface BrandLibraryEntry {
  brandName: string;
  brandId: string;
  documents: any[];
}
import DocumentPreview from "@/components/DocumentPreview";
import { useToast } from "@/hooks/use-toast";

const categoryIcons: Record<string, typeof FileText> = {
  "Price List": DollarSign,
  "Deck": Presentation,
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
  "Training": "bg-[#6366F1]/20 text-[#6366F1]",
  "Video": "bg-[#EC4899]/20 text-[#EC4899]",
  "POS": "bg-[#14B8A6]/20 text-[#14B8A6]",
  "Incentive": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "Seasonal": "bg-[#F97316]/20 text-[#F97316]",
  "Other": "bg-[#6B7280]/20 text-[#6B7280]",
};

export default function CompanyLibrary() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<{
    name: string;
    fileUrl: string | null;
    category?: string;
  } | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isIntelligenceOpen, setIsIntelligenceOpen] = useState(false);
  const { toast } = useToast();

  const { data: documents = [], isLoading } = useQuery<CompanyDocument[]>({
    queryKey: ["/api/company-documents"],
    queryFn: async () => {
      const response = await fetch("/api/company-documents", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch company documents");
      return response.json();
    },
  });

  const { data: brandLibrary } = useQuery<{ brands: BrandLibraryEntry[] }>({
    queryKey: ["/api/brand-library"],
    queryFn: async () => {
      const response = await fetch("/api/brand-library", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brands");
      return response.json();
    },
  });

  const { data: brandIntelligence = [], refetch: refetchIntelligence } = useQuery<BrandIntelligence[]>({
    queryKey: ["/api/brand-intelligence"],
    queryFn: async () => {
      const response = await fetch("/api/brand-intelligence", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch brand intelligence");
      return response.json();
    },
  });

  const generateIntelligenceMutation = useMutation({
    mutationFn: async (options: { brandIds?: string[]; forceRegenerate?: boolean }) => {
      const res = await apiRequest("POST", "/api/brand-intelligence/generate", options);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Intelligence Generated",
        description: `Generated intelligence for ${data.successCount} brands`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/brand-intelligence"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const brands = brandLibrary?.brands || [];
  const intelligenceMap = new Map(brandIntelligence.map(i => [i.brandId, i]));
  const brandsWithIntel = brands.filter(b => intelligenceMap.has(b.brandId));
  const brandsWithoutIntel = brands.filter(b => !intelligenceMap.has(b.brandId));

  const filteredDocuments = documents.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDocumentClick = (doc: CompanyDocument) => {
    if (doc.documentUrl) {
      setSelectedDocument({
        name: doc.title,
        fileUrl: doc.documentUrl,
        category: doc.category,
      });
      setIsPreviewOpen(true);
    }
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    setSelectedDocument(null);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-black">
        <header className="bg-black p-4 sticky-top-safe z-10">
          <Skeleton className="h-8 w-48 mb-2 bg-[#2a2a2a]" />
          <Skeleton className="h-4 w-64 mb-4 bg-[#2a2a2a]" />
          <Skeleton className="h-12 w-full rounded-full bg-[#2a2a2a]" />
        </header>
        <main className="flex-1 overflow-auto ios-scroll p-4 space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-20 w-full rounded-xl bg-[#1a1a1a]" />
          ))}
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Company Library
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {documents.length} document{documents.length !== 1 ? 's' : ''} available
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

      <main className="flex-1 overflow-auto ios-scroll p-4">
        {/* Brand Intelligence Section */}
        {brands.length > 0 && (
          <Collapsible 
            open={isIntelligenceOpen} 
            onOpenChange={setIsIntelligenceOpen}
            className="mb-4"
          >
            <Card className="bg-gradient-to-r from-[#8B5CF6]/10 to-[#6366F1]/10 border-[#8B5CF6]/30 rounded-xl p-4">
              <CollapsibleTrigger className="w-full" data-testid="button-toggle-intelligence">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-[#8B5CF6]/20 flex items-center justify-center">
                      <Brain className="h-5 w-5 text-[#8B5CF6]" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">Brand Intelligence</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {brandsWithIntel.length}/{brands.length} brands analyzed
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {brandsWithoutIntel.length > 0 && (
                      <Badge variant="secondary" className="bg-amber-500/20 text-amber-400 text-xs">
                        {brandsWithoutIntel.length} pending
                      </Badge>
                    )}
                    {isIntelligenceOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#6B7280]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                    )}
                  </div>
                </div>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="mt-4 space-y-3">
                {brandsWithoutIntel.length > 0 && (
                  <div className="bg-[#1a1a1a] rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-400" />
                        <span className="text-sm text-white">Missing Intelligence</span>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => generateIntelligenceMutation.mutate({ brandIds: brandsWithoutIntel.map(b => b.brandId) })}
                        disabled={generateIntelligenceMutation.isPending}
                        data-testid="button-generate-missing"
                        className="bg-[#8B5CF6] hover:bg-[#7C3AED] text-white"
                      >
                        {generateIntelligenceMutation.isPending ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3 mr-1" />
                            Generate ({brandsWithoutIntel.length})
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {brandsWithoutIntel.slice(0, 5).map(b => (
                        <Badge key={b.brandId} variant="outline" className="text-xs border-[#3a3a3a] text-[#9CA3AF]">
                          {b.brandName}
                        </Badge>
                      ))}
                      {brandsWithoutIntel.length > 5 && (
                        <Badge variant="outline" className="text-xs border-[#3a3a3a] text-[#9CA3AF]">
                          +{brandsWithoutIntel.length - 5} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
                
                {brandsWithIntel.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                        <span className="text-sm text-white">Analyzed Brands</span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => generateIntelligenceMutation.mutate({ forceRegenerate: true })}
                        disabled={generateIntelligenceMutation.isPending}
                        data-testid="button-regenerate-all"
                        className="text-[#8B5CF6] hover:text-[#7C3AED] hover:bg-[#8B5CF6]/10"
                      >
                        Refresh All
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {brandsWithIntel.slice(0, 8).map(b => (
                        <Badge key={b.brandId} variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400">
                          {b.brandName}
                        </Badge>
                      ))}
                      {brandsWithIntel.length > 8 && (
                        <Badge variant="secondary" className="text-xs bg-emerald-500/20 text-emerald-400">
                          +{brandsWithIntel.length - 8} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CollapsibleContent>
            </Card>
          </Collapsible>
        )}

        {filteredDocuments.length > 0 ? (
          <div className="space-y-3">
            {filteredDocuments.map((doc) => {
              const CategoryIcon = categoryIcons[doc.category] || FileText;
              const colorClass = categoryColors[doc.category] || categoryColors["Other"];

              return (
                <Card
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4 cursor-pointer hover:bg-[#2a2a2a]/50 transition-colors group"
                  data-testid={`doc-${doc.id}`}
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
        ) : documents.length === 0 ? (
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

      <DocumentPreview
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        document={selectedDocument}
      />
    </div>
  );
}

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, FileText, FolderOpen, ExternalLink, DollarSign, Presentation, BookOpen, Video, FileImage, Sparkles, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDocument } from "@shared/schema";
import DocumentPreview from "@/components/DocumentPreview";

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
      <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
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
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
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

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, FileText, ExternalLink, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDocument } from "@shared/schema";
import DocumentPreview from "@/components/DocumentPreview";

export default function Documents() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedDocument, setSelectedDocument] = useState<{
    name: string;
    fileUrl: string | null;
    category?: string;
  } | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const { data: documents = [], isLoading } = useQuery<CompanyDocument[]>({
    queryKey: ["/api/company-documents"],
    queryFn: async () => {
      const response = await fetch("/api/company-documents");
      if (!response.ok) throw new Error("Failed to fetch documents");
      return response.json();
    },
  });

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesTab =
      activeTab === "all" ||
      doc.category.toLowerCase().includes(activeTab.toLowerCase());
    return matchesSearch && matchesTab;
  });

  const formatDate = (date: Date) => {
    const now = new Date();
    const docDate = new Date(date);
    const diffMs = now.getTime() - docDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30)
      return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? "s" : ""} ago`;
    return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? "s" : ""} ago`;
  };

  const handleViewDocument = (doc: CompanyDocument) => {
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
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Library
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Company reference materials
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

      <main className="flex-1 overflow-auto ios-scroll">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <div className="sticky top-0 bg-black z-10 border-b border-[#1a1a1a]">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger value="all" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-all">
                All
              </TabsTrigger>
              <TabsTrigger value="price" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-price">
                Price Lists
              </TabsTrigger>
              <TabsTrigger value="deck" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-deck">
                Decks
              </TabsTrigger>
              <TabsTrigger value="training" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-training">
                Training
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="p-4 mt-0">
            {filteredDocuments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDocuments.map((doc) => (
                  <Card 
                    key={doc.id} 
                    className="p-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl hover-elevate cursor-pointer"
                    onClick={() => handleViewDocument(doc)}
                    data-testid={`card-document-${doc.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-[#0EA5E9]/10 flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5 text-[#0EA5E9]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm text-white truncate" data-testid="text-document-title">
                          {doc.title}
                        </h3>
                        <p className="text-xs text-[#0EA5E9] mt-0.5">
                          {doc.category}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-1">
                          Updated {formatDate(doc.uploadedAt)}
                        </p>
                      </div>
                      {doc.documentUrl && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-[#0EA5E9] hover:bg-[#0EA5E9]/10 flex-shrink-0"
                          data-testid={`button-view-${doc.id}`}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            ) : documents.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No documents available"
                description="Company documents will appear here once uploaded by your admin"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No documents found"
                description="Try adjusting your search or category filter"
              />
            )}
          </TabsContent>
        </Tabs>
      </main>

      <DocumentPreview
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        document={selectedDocument}
      />
    </div>
  );
}

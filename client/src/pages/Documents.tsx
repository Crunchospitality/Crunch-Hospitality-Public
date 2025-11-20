import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import DocumentCard from "@/components/DocumentCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDocument } from "@shared/schema";

export default function Documents() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const { data: documents = [], isLoading } = useQuery<CompanyDocument[]>({
    queryKey: ["/api/company-documents"],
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">
              Documents
            </h1>
            <p className="text-sm text-muted-foreground">Reference materials</p>
          </div>
          <Button
            size="icon"
            onClick={() => console.log("Upload document")}
            data-testid="button-upload-doc"
          >
            <Upload className="h-5 w-5" />
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search documents..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-documents"
          />
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <div className="sticky top-0 bg-background z-10 border-b">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger value="all" data-testid="tab-all">
                All
              </TabsTrigger>
              <TabsTrigger value="catalog" data-testid="tab-catalog">
                Catalogs
              </TabsTrigger>
              <TabsTrigger value="sales" data-testid="tab-sales">
                Sales
              </TabsTrigger>
              <TabsTrigger value="training" data-testid="tab-training">
                Training
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="p-4 mt-0">
            {filteredDocuments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDocuments.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    title={doc.title}
                    category={doc.category}
                    lastUpdated={formatDate(doc.uploadedAt)}
                    onView={() => console.log(`View document: ${doc.title}`)}
                    onDownload={() => console.log(`Download document: ${doc.title}`)}
                  />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <EmptyState
                icon={Upload}
                title="No documents yet"
                description="Upload company documents to reference during client visits"
                actionLabel="Upload Document"
                onAction={() => console.log("Upload document")}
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
    </div>
  );
}

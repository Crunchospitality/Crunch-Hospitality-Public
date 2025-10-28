import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import DocumentCard from "@/components/DocumentCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";

//todo: remove mock functionality
const mockDocuments = [
  {
    id: 1,
    title: "Premium Spirits Catalog 2025",
    category: "Product Catalog",
    lastUpdated: "1 week ago",
    type: "catalog"
  },
  {
    id: 2,
    title: "Whisky Pairing Guide",
    category: "Sales Materials",
    lastUpdated: "3 days ago",
    type: "sales"
  },
  {
    id: 3,
    title: "Craft Gin Product Specs",
    category: "Spec Sheets",
    lastUpdated: "5 days ago",
    type: "specs"
  },
  {
    id: 4,
    title: "Tequila Training Manual",
    category: "Training",
    lastUpdated: "2 weeks ago",
    type: "training"
  },
  {
    id: 5,
    title: "Seasonal Cocktail Recipes",
    category: "Sales Materials",
    lastUpdated: "1 week ago",
    type: "sales"
  },
  {
    id: 6,
    title: "Premium Vodka Portfolio",
    category: "Product Catalog",
    lastUpdated: "4 days ago",
    type: "catalog"
  }
];

export default function Documents() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const filteredDocuments = mockDocuments.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === "all" || doc.type === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">Documents</h1>
            <p className="text-sm text-muted-foreground">Reference materials</p>
          </div>
          <Button size="icon" onClick={() => console.log('Upload document')} data-testid="button-upload-doc">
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sticky top-0 bg-background z-10 border-b">
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
              <TabsTrigger value="catalog" data-testid="tab-catalog">Catalogs</TabsTrigger>
              <TabsTrigger value="sales" data-testid="tab-sales">Sales</TabsTrigger>
              <TabsTrigger value="training" data-testid="tab-training">Training</TabsTrigger>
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
                    lastUpdated={doc.lastUpdated}
                    onView={() => console.log(`View document: ${doc.title}`)}
                    onDownload={() => console.log(`Download document: ${doc.title}`)}
                  />
                ))}
              </div>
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

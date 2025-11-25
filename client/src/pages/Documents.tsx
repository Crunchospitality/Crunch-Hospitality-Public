import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { CompanyDocument } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Documents() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Product Catalog");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const { toast } = useToast();

  const { data: documents = [], isLoading } = useQuery<CompanyDocument[]>({
    queryKey: ["/api/company-documents"],
    queryFn: async () => {
      const response = await fetch("/api/company-documents");
      if (!response.ok) throw new Error("Failed to fetch documents");
      return response.json();
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!uploadFile || !uploadTitle) {
        throw new Error("Please fill in all required fields");
      }

      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("title", uploadTitle);
      formData.append("category", uploadCategory);

      const response = await fetch("/api/company-documents", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `Upload failed with status ${response.status}`);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-documents"] });
      setUploadDialogOpen(false);
      setUploadTitle("");
      setUploadFile(null);
      toast({
        title: "Document Uploaded",
        description: "The document has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "There was an error uploading the document.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/company-documents/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || "Failed to delete document");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-documents"] });
      toast({
        title: "Document Deleted",
        description: "The document has been removed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message || "There was an error deleting the document.",
        variant: "destructive",
      });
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col h-screen pb-16 bg-black">
        <header className="bg-black p-4 sticky top-0 z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
                Library
              </h1>
              <p className="text-sm text-[#9CA3AF]">
                Company reference materials
              </p>
            </div>
            <Button
              size="icon"
              className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/90"
              onClick={() => setUploadDialogOpen(true)}
              data-testid="button-upload-doc"
            >
              <Upload className="h-5 w-5" />
            </Button>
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

        <main className="flex-1 overflow-auto">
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
                <TabsTrigger value="catalog" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-catalog">
                  Catalogs
                </TabsTrigger>
                <TabsTrigger value="sales" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-sales">
                  Sales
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
                    <Card key={doc.id} className="p-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
                      <div className="flex items-start justify-between gap-3 mb-3">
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
                        <Button
                          size="icon"
                          variant="ghost"
                          className="hover:bg-red-500/10"
                          onClick={() => deleteMutation.mutate(doc.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${doc.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : documents.length === 0 ? (
                <EmptyState
                  icon={Upload}
                  title="No documents yet"
                  description="Upload company documents to reference during client visits"
                  actionLabel="Upload Document"
                  onAction={() => setUploadDialogOpen(true)}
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

      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent data-testid="dialog-upload-document">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>
              Add a new company reference document to your library.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Document Title
              </label>
              <Input
                placeholder="e.g., Premium Spirits Catalog 2025"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                data-testid="input-document-title"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Category</label>
              <Select value={uploadCategory} onValueChange={setUploadCategory}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Product Catalog">Product Catalog</SelectItem>
                  <SelectItem value="Sales Materials">Sales Materials</SelectItem>
                  <SelectItem value="Training">Training</SelectItem>
                  <SelectItem value="Spec Sheets">Spec Sheets</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">File</label>
              <Input
                type="file"
                accept=".pdf,.txt,.doc,.docx"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                data-testid="input-document-file"
              />
              {uploadFile && (
                <p className="text-xs text-muted-foreground mt-2">
                  Selected: {uploadFile.name}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setUploadDialogOpen(false)}
              disabled={uploadMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => uploadMutation.mutate()}
              disabled={!uploadFile || !uploadTitle || uploadMutation.isPending}
              data-testid="button-upload-confirm"
            >
              {uploadMutation.isPending ? "Uploading..." : "Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

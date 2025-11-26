import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, Tag, Megaphone, TrendingUp, Gift } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { Brand } from "@shared/schema";

export default function Brands() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const { data: brands = [], isLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
    queryFn: async () => {
      const response = await fetch("/api/brands");
      if (!response.ok) throw new Error("Failed to fetch brands");
      return response.json();
    },
  });

  const filteredBrands = brands.filter((brand) => {
    const matchesSearch = brand.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeTab === "all") return matchesSearch;
    if (activeTab === "promotions") return matchesSearch && brand.paidIntensity > 50;
    if (activeTab === "featured") return matchesSearch && brand.paidIntensity > 75;
    return matchesSearch;
  });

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
              Promotions & updates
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
            <TabsList className="w-full justify-start rounded-none h-12 bg-transparent px-4">
              <TabsTrigger value="all" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-all">
                All
              </TabsTrigger>
              <TabsTrigger value="promotions" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-promotions">
                Promotions
              </TabsTrigger>
              <TabsTrigger value="featured" className="text-[#9CA3AF] data-[state=active]:text-[#0EA5E9] data-[state=active]:bg-transparent data-[state=active]:shadow-none" data-testid="tab-featured">
                Featured
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="p-4 mt-0">
            {filteredBrands.length > 0 ? (
              <div className="space-y-4">
                {filteredBrands.map((brand) => (
                  <Card 
                    key={brand.id} 
                    className="p-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl"
                    data-testid={`card-brand-${brand.id}`}
                  >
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
                            <span>Priority: {brand.paidIntensity}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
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
        </Tabs>
      </main>
    </div>
  );
}

import { useState } from "react";
import { ExternalLink, Newspaper, RefreshCw, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

interface NewsItem {
  id: string;
  title: string;
  description: string;
  link: string;
  pubDate: string;
  source: string;
  sourceColor: string;
  imageUrl: string | null;
}

// Gradient backgrounds for tiles without images - based on source
const sourceGradients: Record<string, string> = {
  "Beverage Daily": "linear-gradient(135deg, #0EA5E9 0%, #0284C7 50%, #0369A1 100%)",
  "The Drinks Business": "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 50%, #6D28D9 100%)",
  "Bar Magazine": "linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)",
};

// Default gradient fallback
const defaultGradient = "linear-gradient(135deg, #374151 0%, #1F2937 50%, #111827 100%)";

export default function News() {
  const { data: news = [], isLoading, isRefetching } = useQuery<NewsItem[]>({
    queryKey: ["/api/news"],
    queryFn: async () => {
      const response = await fetch("/api/news");
      if (!response.ok) throw new Error("Failed to fetch news");
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/news"] });
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffHours < 1) return "Just now";
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  const handleOpenArticle = (link: string, e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(link, "_blank");
  };

  // Get source initials for badge
  const getSourceInitials = (source: string) => {
    return source.split(" ").map(word => word[0]).join("").slice(0, 2).toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe bg-black">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#0EA5E9] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9CA3AF] text-sm">Loading news...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      <header className="bg-black p-4 safe-area-top sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Industry News
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Food & Beverage updates
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="text-[#0EA5E9]"
            onClick={handleRefresh}
            disabled={isRefetching}
            data-testid="button-refresh-news"
          >
            <RefreshCw className={`h-5 w-5 ${isRefetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-auto px-3 py-2">
        {news.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 auto-rows-[140px]">
            {news.map((item, index) => {
              // Make first item and every 5th item larger (span 2 rows)
              const isLarge = index === 0 || index % 5 === 0;
              const gradient = sourceGradients[item.source] || defaultGradient;
              
              return (
                <div
                  key={item.id}
                  className={`
                    relative overflow-hidden rounded-xl cursor-pointer
                    transform transition-all duration-300 ease-out
                    hover:scale-[1.02] hover:shadow-xl hover:shadow-black/50
                    hover:z-10
                    ${isLarge ? "row-span-2" : ""}
                  `}
                  onClick={(e) => handleOpenArticle(item.link, e)}
                  data-testid={`card-news-${item.id}`}
                >
                  {/* Background - Image or Gradient */}
                  <div 
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: item.imageUrl 
                        ? `url(${item.imageUrl})` 
                        : gradient,
                      backgroundColor: "#1a1a1a"
                    }}
                  />
                  
                  {/* Dark gradient overlay for text readability */}
                  <div 
                    className="absolute inset-0"
                    style={{
                      background: item.imageUrl 
                        ? "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.2) 70%, rgba(0,0,0,0.3) 100%)"
                        : "linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.1) 100%)"
                    }}
                  />
                  
                  {/* Source badge in top-left */}
                  <div 
                    className="absolute top-2 left-2 px-2 py-1 rounded-md text-xs font-semibold text-white flex items-center gap-1.5 backdrop-blur-sm"
                    style={{ 
                      backgroundColor: `${item.sourceColor}CC`,
                      boxShadow: `0 2px 8px ${item.sourceColor}40`
                    }}
                  >
                    <span className="w-4 h-4 rounded bg-white/20 flex items-center justify-center text-[10px] font-bold">
                      {getSourceInitials(item.source)}
                    </span>
                    <span className="hidden sm:inline">{item.source}</span>
                  </div>
                  
                  {/* External link icon in top-right */}
                  <div className="absolute top-2 right-2">
                    <div className="p-1.5 rounded-full bg-black/40 backdrop-blur-sm text-white/70 hover:text-white hover:bg-black/60 transition-colors">
                      <ExternalLink className="h-3 w-3" />
                    </div>
                  </div>
                  
                  {/* Content at bottom */}
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <h3 
                      className={`font-semibold text-white leading-tight ${isLarge ? "text-base line-clamp-3" : "text-sm line-clamp-2"}`}
                      data-testid="text-news-title"
                    >
                      {item.title}
                    </h3>
                    
                    {/* Description - only show on large tiles */}
                    {isLarge && item.description && (
                      <p className="text-xs text-white/70 mt-1.5 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    
                    {/* Time badge */}
                    <div className="flex items-center gap-1 mt-2 text-white/60">
                      <Clock className="h-3 w-3" />
                      <span className="text-xs">{formatDate(item.pubDate)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Newspaper}
            title="No news available"
            description="Industry news will appear here. Try refreshing."
            actionLabel="Refresh"
            onAction={handleRefresh}
          />
        )}
      </main>
    </div>
  );
}

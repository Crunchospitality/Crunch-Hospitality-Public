import { useState } from "react";
import { Card } from "@/components/ui/card";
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
}

export default function News() {
  const { data: news = [], isLoading, isRefetching } = useQuery<NewsItem[]>({
    queryKey: ["/api/news"],
    queryFn: async () => {
      const response = await fetch("/api/news");
      if (!response.ok) throw new Error("Failed to fetch news");
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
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

  const handleOpenArticle = (link: string) => {
    window.open(link, "_blank");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading news...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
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

      <main className="flex-1 overflow-auto px-4 py-2">
        {news.length > 0 ? (
          <div className="space-y-4">
            {news.map((item) => (
              <Card 
                key={item.id} 
                className="p-4 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl hover-elevate cursor-pointer"
                onClick={() => handleOpenArticle(item.link)}
                data-testid={`card-news-${item.id}`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0EA5E9]/10 flex items-center justify-center flex-shrink-0">
                    <Newspaper className="h-5 w-5 text-[#0EA5E9]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm text-white line-clamp-2" data-testid="text-news-title">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-xs text-[#9CA3AF] mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-[#0EA5E9]">{item.source}</span>
                      <div className="flex items-center gap-1 text-xs text-[#6B7280]">
                        <Clock className="h-3 w-3" />
                        <span>{formatDate(item.pubDate)}</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-[#6B7280] hover:text-[#0EA5E9] flex-shrink-0"
                    data-testid={`button-open-${item.id}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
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

import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, Tag, Calendar, MapPin, Eye, Zap, FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Incentive, BrandDocument } from "@shared/schema";

interface IncentiveDetailsProps {
  incentiveId: string;
}

export default function IncentiveDetails({ incentiveId }: IncentiveDetailsProps) {
  const [, setLocation] = useLocation();

  const { data: incentives = [], isLoading: isLoadingIncentive } = useQuery<Incentive[]>({
    queryKey: ["/api/incentives"],
    queryFn: async () => {
      const response = await fetch("/api/incentives", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch incentives");
      return response.json();
    },
  });

  const { data: documentsData, isLoading: isLoadingDocs } = useQuery<{ documents: BrandDocument[] }>({
    queryKey: ["/api/incentives", incentiveId, "documents"],
    queryFn: async () => {
      const response = await fetch(`/api/incentives/${incentiveId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch incentive documents");
      return response.json();
    },
    enabled: !!incentiveId,
  });

  const incentive = incentives.find(i => i.id === incentiveId);
  const documents = documentsData?.documents || [];
  const isLoading = isLoadingIncentive || isLoadingDocs;

  const formatDate = (date: Date | string | null): string => {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const handleBack = () => {
    setLocation("/brands");
  };

  const handleDocumentClick = (doc: BrandDocument) => {
    if (doc.fileUrl) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe bg-black">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!incentive) {
    return (
      <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
        <header className="bg-black p-4 sticky-top-safe border-b border-[#1a1a1a]">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="text-white"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-[#9CA3AF]">Incentive not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      <header className="bg-black p-4 sticky-top-safe border-b border-[#1a1a1a] z-10">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="text-white"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-white" data-testid="text-incentive-title">
              Incentive Details
            </h1>
            <p className="text-sm text-[#9CA3AF]">View incentive information</p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto ios-scroll p-4 space-y-4">
        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#F59E0B]/20">
              <Zap className="h-7 w-7 text-[#F59E0B]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white" data-testid="text-incentive-name">
                  {incentive.name}
                </h2>
                {incentive.requiredPriorityBoost && (
                  <Badge className="bg-[#10B981]/20 text-[#10B981]">
                    Priority Boost
                  </Badge>
                )}
              </div>
              
              {incentive.brandName && (
                <div className="flex items-center gap-2 mt-2">
                  <Tag className="h-4 w-4 text-[#0EA5E9]" />
                  <span className="text-[#0EA5E9] font-medium">{incentive.brandName}</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        {incentive.description && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wide mb-3">
              Description
            </h3>
            <p className="text-white leading-relaxed" data-testid="text-incentive-description">
              {incentive.description}
            </p>
          </Card>
        )}

        {(incentive.startDate || incentive.endDate) && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-4 w-4 text-[#0EA5E9]" />
              <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wide">
                Validity Period
              </h3>
            </div>
            <div className="flex flex-col gap-2">
              {incentive.startDate && (
                <div className="flex items-center gap-2">
                  <span className="text-[#6B7280] text-sm w-16">Start:</span>
                  <span className="text-white">{formatDate(incentive.startDate)}</span>
                </div>
              )}
              {incentive.endDate && (
                <div className="flex items-center gap-2">
                  <span className="text-[#6B7280] text-sm w-16">End:</span>
                  <span className="text-white">{formatDate(incentive.endDate)}</span>
                </div>
              )}
            </div>
          </Card>
        )}

        {incentive.territories && incentive.territories.length > 0 && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="h-4 w-4 text-[#10B981]" />
              <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wide">
                Territories
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {incentive.territories.map((territory, i) => (
                <Badge 
                  key={i}
                  className="bg-[#10B981]/20 text-[#10B981]"
                >
                  {territory}
                </Badge>
              ))}
            </div>
          </Card>
        )}

        {incentive.visibilityMode && incentive.visibilityMode.length > 0 && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Eye className="h-4 w-4 text-[#8B5CF6]" />
              <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wide">
                Visibility
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {incentive.visibilityMode.map((mode, i) => (
                <Badge 
                  key={i}
                  variant="outline"
                  className="text-[#8B5CF6] border-[#8B5CF6]/30"
                >
                  {mode}
                </Badge>
              ))}
            </div>
          </Card>
        )}

        {documents.length > 0 && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="h-4 w-4 text-[#0EA5E9]" />
              <h3 className="text-sm font-semibold text-[#9CA3AF] uppercase tracking-wide">
                Related Documents
              </h3>
              <Badge variant="outline" className="text-[#6B7280] border-[#2a2a2a] text-xs">
                {documents.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="flex items-center gap-3 p-3 rounded-lg bg-[#0a0a0a] hover:bg-[#2a2a2a]/50 cursor-pointer transition-colors group"
                  data-testid={`doc-incentive-${doc.id}`}
                >
                  <div className="h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#0EA5E9]/20">
                    <FileText className="h-5 w-5 text-[#0EA5E9]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {doc.name}
                    </p>
                    <p className="text-xs text-[#6B7280]">{doc.category}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                </div>
              ))}
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}

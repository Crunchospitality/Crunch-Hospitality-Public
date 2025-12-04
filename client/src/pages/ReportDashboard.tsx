import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  FileText,
  BarChart3,
  Target,
  CheckSquare,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  MessageSquare,
  Share2,
  Download,
  Copy,
  Check,
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Visit, Account } from "@shared/schema";

interface ReportDashboardProps {
  visitId: string;
}

const reportTypes = [
  {
    id: "overview",
    name: "Overview",
    icon: FileText,
    description: "Venue snapshot, key people, reviews, quick take",
    color: "bg-blue-500",
  },
  {
    id: "analysis",
    name: "Analysis",
    icon: BarChart3,
    description: "Menu analysis, pour costs, profitability insights",
    color: "bg-emerald-500",
  },
  {
    id: "tactics",
    name: "Tactics",
    icon: Target,
    description: "Recommended products, substitutions, storytelling",
    color: "bg-amber-500",
  },
  {
    id: "preparation",
    name: "Preparation",
    icon: CheckSquare,
    description: "Questions to ask & ideas to offer",
    color: "bg-violet-500",
  },
  {
    id: "brand-spotlight",
    name: "Brand Spotlight",
    icon: Sparkles,
    description: "Featured brands & active incentives",
    color: "bg-rose-500",
  },
];

interface ReportStatus {
  reportType: string;
  status: "pending" | "generating" | "completed" | "error";
  generatedAt: string | null;
  hasContent: boolean;
}

export default function ReportDashboard({ visitId }: ReportDashboardProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [generatingReports, setGeneratingReports] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const { data: visitData, isLoading: isLoadingVisit } = useQuery<{ visit: Visit }>({
    queryKey: ["/api/visits", visitId],
  });
  const visit = visitData?.visit;

  const { data: account } = useQuery<Account>({
    queryKey: ["/api/accounts", visit?.accountId],
    enabled: !!visit?.accountId,
  });

  const { data: reportStatuses } = useQuery<{
    visitId: string;
    reports: ReportStatus[];
  }>({
    queryKey: ["/api/reports/visit", visitId],
    refetchInterval: generatingReports.size > 0 ? 2000 : false,
  });

  const generateReportMutation = useMutation({
    mutationFn: async (reportType: string) => {
      if (!visit) {
        throw new Error("Visit data not loaded");
      }
      const effectiveCompanyId = visit.companyId || account?.companyId || "";
      const effectiveUserId = visit.userId || account?.userId || "";
      
      const response = await apiRequest("POST", `/api/reports/generate/${reportType}`, {
        visitId,
        accountId: visit.accountId,
        companyId: effectiveCompanyId,
        userId: effectiveUserId,
      });
      return response;
    },
    onMutate: (reportType) => {
      setGeneratingReports(prev => new Set(prev).add(reportType));
    },
    onSuccess: (_, reportType) => {
      setGeneratingReports(prev => {
        const next = new Set(prev);
        next.delete(reportType);
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reports/visit", visitId] });
      toast({
        title: "Report Generated",
        description: `${reportTypes.find(r => r.id === reportType)?.name || reportType} report is ready.`,
      });
    },
    onError: (error: any, reportType) => {
      setGeneratingReports(prev => {
        const next = new Set(prev);
        next.delete(reportType);
        return next;
      });
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate report",
        variant: "destructive",
      });
    },
  });

  const generateAllMutation = useMutation({
    mutationFn: async () => {
      console.log('[GenerateAll] Starting mutation...');
      if (!visit) {
        console.error('[GenerateAll] Visit data not loaded');
        throw new Error("Visit data not loaded");
      }
      const effectiveCompanyId = visit.companyId || account?.companyId || "";
      const effectiveUserId = visit.userId || account?.userId || "";
      
      console.log('[GenerateAll] Making API request with:', {
        visitId,
        accountId: visit.accountId,
        companyId: effectiveCompanyId,
        userId: effectiveUserId,
      });
      
      const response = await apiRequest("POST", "/api/reports/generate-all", {
        visitId,
        accountId: visit.accountId,
        companyId: effectiveCompanyId,
        userId: effectiveUserId,
      });
      console.log('[GenerateAll] API response:', response);
      return response;
    },
    onMutate: () => {
      console.log('[GenerateAll] onMutate triggered');
      setGeneratingReports(new Set(reportTypes.map(r => r.id)));
    },
    onSuccess: (data) => {
      console.log('[GenerateAll] onSuccess:', data);
      setGeneratingReports(new Set());
      queryClient.invalidateQueries({ queryKey: ["/api/reports/visit", visitId] });
      queryClient.invalidateQueries({ queryKey: ["/api/visits", visitId] });
      toast({
        title: "All Reports Generated",
        description: "All 5 reports are now ready to view.",
      });
    },
    onError: (error: any) => {
      console.error('[GenerateAll] onError:', error);
      setGeneratingReports(new Set());
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate reports",
        variant: "destructive",
      });
    },
  });

  const getReportStatus = (reportType: string): ReportStatus | undefined => {
    return reportStatuses?.reports?.find(r => r.reportType === reportType);
  };

  const handleReportClick = (reportType: string) => {
    const status = getReportStatus(reportType);
    
    if (status?.status === "completed" && status.hasContent) {
      setLocation(`/visit/${visitId}/report/${reportType}`);
    } else if (!generatingReports.has(reportType) && visit) {
      generateReportMutation.mutate(reportType);
    }
  };

  const getStatusIcon = (reportType: string) => {
    if (generatingReports.has(reportType)) {
      return <Loader2 className="h-5 w-5 animate-spin text-white" data-testid={`icon-generating-${reportType}`} />;
    }
    
    const status = getReportStatus(reportType);
    
    if (status?.status === "completed") {
      return <CheckCircle2 className="h-5 w-5 text-white" data-testid={`icon-completed-${reportType}`} />;
    }
    if (status?.status === "error") {
      return <AlertCircle className="h-5 w-5 text-white" data-testid={`icon-error-${reportType}`} />;
    }
    return <Clock className="h-5 w-5 text-white opacity-60" data-testid={`icon-pending-${reportType}`} />;
  };

  const completedCount = reportStatuses?.reports?.filter(r => r.status === "completed").length || 0;
  const totalCount = 5;
  const progressPercent = (completedCount / totalCount) * 100;

  if (isLoadingVisit) {
    return (
      <div className="min-h-screen bg-background p-4" data-testid="loading-skeleton">
        <div className="max-w-lg mx-auto space-y-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="report-dashboard">
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b z-50">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(`/account/${visit?.accountId}`)}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold truncate" data-testid="text-account-name">
              {visit?.accountName || "Reports"}
            </h1>
            <p className="text-sm text-muted-foreground" data-testid="text-progress">
              {completedCount} of {totalCount} reports ready
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateAllMutation.mutate()}
            disabled={generateAllMutation.isPending || generatingReports.size > 0 || !visit}
            data-testid="button-generate-all"
          >
            {generateAllMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Generate All
          </Button>
        </div>
        
        <div className="px-4 pb-4">
          <Progress value={progressPercent} className="h-2" data-testid="progress-bar" />
        </div>
      </div>

      <div className="p-4 max-w-lg mx-auto">
        <div className="grid grid-cols-2 gap-4" data-testid="report-grid">
          {reportTypes.map((report) => {
            const status = getReportStatus(report.id);
            const isGenerating = generatingReports.has(report.id);
            const isCompleted = status?.status === "completed" && status.hasContent;
            const IconComponent = report.icon;

            return (
              <Card
                key={report.id}
                className={`relative overflow-visible cursor-pointer transition-all duration-200 ${
                  isCompleted ? "ring-2 ring-primary/20" : ""
                } ${isGenerating ? "opacity-80" : "hover-elevate"}`}
                onClick={() => handleReportClick(report.id)}
                data-testid={`card-report-${report.id}`}
              >
                <div className={`absolute inset-0 ${report.color} opacity-10 rounded-lg`} />
                <CardContent className="p-4 relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2.5 rounded-xl ${report.color}`} data-testid={`icon-wrapper-${report.id}`}>
                      <IconComponent className="h-6 w-6 text-white" />
                    </div>
                    {getStatusIcon(report.id)}
                  </div>
                  
                  <h3 className="font-semibold text-base mb-1" data-testid={`text-report-name-${report.id}`}>
                    {report.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2" data-testid={`text-report-desc-${report.id}`}>
                    {report.description}
                  </p>

                  {isGenerating && (
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center rounded-lg" data-testid={`overlay-generating-${report.id}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">Generating...</span>
                      </div>
                    </div>
                  )}

                  {isCompleted && (
                    <Badge 
                      variant="secondary" 
                      className="absolute bottom-3 right-3 text-xs bg-primary/10 text-primary"
                      data-testid={`badge-ready-${report.id}`}
                    >
                      Ready
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="h-32" />
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t p-4 z-50">
        <div className="max-w-lg mx-auto space-y-3">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={async () => {
                const shareUrl = `${window.location.origin}/visit/${visitId}/reports`;
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setIsCopied(true);
                  setTimeout(() => setIsCopied(false), 2000);
                  toast({
                    title: "Link Copied",
                    description: "Report link copied to clipboard",
                  });
                } catch {
                  toast({
                    title: "Copy Failed",
                    description: "Please copy the URL manually",
                    variant: "destructive",
                  });
                }
              }}
              data-testid="button-copy-link"
            >
              {isCopied ? (
                <Check className="h-4 w-4 mr-2" />
              ) : (
                <Copy className="h-4 w-4 mr-2" />
              )}
              {isCopied ? "Copied" : "Copy Link"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={isExporting || completedCount === 0}
              onClick={async () => {
                setIsExporting(true);
                try {
                  const response = await fetch(`/api/reports/export/${visitId}`, {
                    credentials: "include",
                  });
                  if (!response.ok) throw new Error("Export failed");
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${visit?.accountName || "report"}-barscan.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  window.URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Report Exported",
                    description: "Your reports have been downloaded",
                  });
                } catch (error: any) {
                  toast({
                    title: "Export Failed",
                    description: error.message || "Could not export reports",
                    variant: "destructive",
                  });
                } finally {
                  setIsExporting(false);
                }
              }}
              data-testid="button-export"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Export
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              className="flex-1"
              size="lg"
              onClick={() => setLocation(`/meeting/${visitId}`)}
              disabled={completedCount === 0}
              data-testid="button-meeting-mode"
            >
              <MessageSquare className="h-5 w-5 mr-2" />
              Continue to Meeting Mode
            </Button>
            
            <Button
              variant="outline"
              size="lg"
              onClick={() => setLocation(`/visit/${visitId}/complete`)}
              disabled={completedCount === 0}
              data-testid="button-complete-visit"
            >
              <CheckCircle2 className="h-5 w-5 mr-2" />
              Complete Visit
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

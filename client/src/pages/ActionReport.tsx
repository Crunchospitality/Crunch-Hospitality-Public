import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, CheckCircle2, Circle, FileText, Target, TrendingUp, AlertTriangle, Calendar, Share2, Download } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { FollowUpDocuments, IncentiveSection } from "@/components/WorkflowDocuments";
import { ShareSheet } from "@/components/ShareSheet";
import type { Incentive } from "@shared/schema";

interface ActionReportProps {
  visitId: string;
}

interface ActionItem {
  id: string;
  description: string;
  status: string;
  dueDate: string | null;
  priority?: string;
}

interface ActionReportData {
  metadata: {
    accountName: string;
    reportId: string;
    createdAt: string;
    meetingDate: string;
  };
  meetingSummary: string;
  keyOutcomes: string[];
  actionItems: ActionItem[];
  comparedToplan: {
    productsPresented: string[];
    reactionSummary: string;
    objectionsHandled: string[];
    unexpectedOpportunities: string[];
  };
  nextSteps: string;
  followUpDate: string;
}

interface VisitData {
  visit: {
    id: string;
    accountName: string;
    accountId: string;
    barscanAnalysis: string | null;
    meetingNotes: string | null;
    actionReport: string | null;
  };
  actionItems?: ActionItem[];
}

export default function ActionReport({ visitId }: ActionReportProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [actionReport, setActionReport] = useState<ActionReportData | null>(null);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);

  // Mutation for completing the visit
  const completeVisitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/visits/${visitId}/complete`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Visit Completed",
        description: "The visit has been marked as complete.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      setLocation("/");
    },
    onError: (error: any) => {
      if (error.message?.includes("already completed")) {
        setIsCompleted(true);
        toast({
          title: "Already Completed",
          description: "This visit was already completed.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to complete visit",
          variant: "destructive",
        });
      }
    },
  });

  useEffect(() => {
    const fetchVisit = async () => {
      try {
        const response = await fetch(`/api/visits/${visitId}`, {
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          setVisitData(data);
          
          // Check if visit is already completed
          if (data.visit.isCompleted) {
            setIsCompleted(true);
          }
          
          if (data.visit.actionReport) {
            try {
              const parsed = JSON.parse(data.visit.actionReport);
              setActionReport(parsed);
            } catch (e) {
              console.error("Failed to parse action report:", e);
            }
          }
          
          if (data.actionItems) {
            setActionItems(data.actionItems);
          }
        }
      } catch (error) {
        console.error("Failed to fetch visit:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchVisit();
  }, [visitId]);

  // Fetch workflow documents and post-meeting incentives
  const { data: workflowData } = useQuery<{
    preMeetingDocuments: any[];
    pitchDocuments: any[];
    followUpDocuments: any[];
    incentivesPreMeeting?: Incentive[];
    incentivesMeeting?: Incentive[];
    incentivesPostMeeting?: Incentive[];
  }>({
    queryKey: ['/api/visits', visitId, 'documents'],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${visitId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch workflow documents");
      return response.json();
    },
    enabled: !!visitId,
    staleTime: 5 * 60 * 1000,
  });

  const toggleItemMutation = useMutation({
    mutationFn: async ({ itemId, status }: { itemId: string; status: string }) => {
      const newStatus = status === "open" ? "complete" : "open";
      const response = await apiRequest("PATCH", `/api/action-items/${itemId}`, {
        status: newStatus,
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      setActionItems(prev => 
        prev.map(item => 
          item.id === variables.itemId 
            ? { ...item, status: item.status === "open" ? "complete" : "open" }
            : item
        )
      );
      queryClient.invalidateQueries({ queryKey: ['/api/action-items'] });
      toast({
        title: "Item Updated",
        description: "Action item status changed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update item",
        variant: "destructive",
      });
    },
  });

  const handleShare = () => {
    setIsShareSheetOpen(true);
  };

  const getShareContent = () => {
    if (!actionReport) return { title: '', textContent: '' };
    
    const textContent = 
      `Action Report for ${actionReport.metadata.accountName}\n` +
      `Meeting Date: ${actionReport.metadata.meetingDate}\n\n` +
      `SUMMARY:\n${actionReport.meetingSummary}\n\n` +
      `KEY OUTCOMES:\n${actionReport.keyOutcomes.map(o => `• ${o}`).join('\n')}\n\n` +
      `ACTION ITEMS:\n${actionItems.map(a => `${a.status === 'complete' ? '[Done]' : '[Open]'} ${a.description}`).join('\n')}\n\n` +
      `NEXT STEPS:\n${actionReport.nextSteps}\n\n` +
      `---\nGenerated by Crunch Hospitality`;
    
    return {
      title: `Action Report: ${actionReport.metadata.accountName}`,
      textContent,
      reportUrl: `${window.location.origin}/visit/${visitId}/action-report`,
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe bg-black">
        <p className="text-[#9CA3AF]">Loading action report...</p>
      </div>
    );
  }

  if (!visitData || !actionReport) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe px-4 bg-black">
        <FileText className="h-12 w-12 text-[#6B7280] mb-4" />
        <p className="text-white mb-2">No Action Report Found</p>
        <p className="text-sm text-[#9CA3AF] mb-4 text-center">
          Complete a meeting and generate an action report first.
        </p>
        <Link href={`/visit/${visitId}`}>
          <Button variant="outline" className="border-[#2a2a2a] text-white hover:bg-white/10">
            Back to Sales Plan
          </Button>
        </Link>
      </div>
    );
  }

  const openItems = actionItems.filter(i => i.status === "open").length;
  const completeItems = actionItems.filter(i => i.status === "complete").length;

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10 border-b border-[#1a1a1a]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Link href={`/visit/${visitId}`}>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" data-testid="button-back">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
                Action Report
              </h1>
              <p className="text-sm text-[#9CA3AF]">
                {actionReport.metadata.accountName}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="border-[#2a2a2a] text-white hover:bg-white/10"
            onClick={handleShare}
            data-testid="button-share"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex gap-2">
          <Badge className="bg-[#22C55E]/20 text-[#22C55E] border-0">
            {completeItems} complete
          </Badge>
          <Badge className="bg-[#F59E0B]/20 text-[#F59E0B] border-0">
            {openItems} pending
          </Badge>
        </div>
      </header>

      <main className="flex-1 overflow-auto ios-scroll p-4 space-y-4">
        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-meeting-summary">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-white">
              <Target className="h-5 w-5 text-[#0EA5E9]" />
              Meeting Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              {actionReport.meetingSummary}
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#6B7280]">
              <Calendar className="h-3 w-3" />
              {new Date(actionReport.metadata.meetingDate).toLocaleDateString()}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-key-outcomes">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-white">
              <TrendingUp className="h-5 w-5 text-[#22C55E]" />
              Key Outcomes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {actionReport.keyOutcomes.map((outcome, idx) => (
                <li key={idx} className="flex gap-2 text-sm text-[#9CA3AF]">
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0 mt-0.5" />
                  {outcome}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-action-items">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-white">
              <FileText className="h-5 w-5 text-[#F59E0B]" />
              Action Items
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {actionItems.length === 0 ? (
              <p className="text-sm text-[#6B7280]">No action items generated.</p>
            ) : (
              actionItems.map((item) => (
                <div 
                  key={item.id}
                  className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    item.status === "complete" ? "bg-[#22C55E]/10" : "bg-[#0a0a0a]"
                  }`}
                  onClick={() => toggleItemMutation.mutate({ itemId: item.id, status: item.status })}
                  data-testid={`action-item-${item.id}`}
                >
                  {item.status === "complete" ? (
                    <CheckCircle2 className="h-5 w-5 text-[#22C55E] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#6B7280] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm ${item.status === "complete" ? "line-through text-[#6B7280]" : "text-white"}`}>
                      {item.description}
                    </p>
                    {item.dueDate && (
                      <p className="text-xs text-[#6B7280] mt-1">
                        Due: {new Date(item.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {actionReport.comparedToplan && (
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-compared-to-plan">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5 text-[#0EA5E9]" />
                Compared to Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {actionReport.comparedToplan.productsPresented.length > 0 && (
                <div>
                  <p className="font-medium text-white text-sm mb-2">Products Presented</p>
                  <div className="flex flex-wrap gap-2">
                    {actionReport.comparedToplan.productsPresented.map((product, idx) => (
                      <Badge key={idx} className="bg-[#0EA5E9]/20 text-[#0EA5E9] border-0">
                        {product}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              <div>
                <p className="font-medium text-white text-sm mb-1">Buyer Reaction</p>
                <p className="text-sm text-[#9CA3AF]">{actionReport.comparedToplan.reactionSummary}</p>
              </div>

              {actionReport.comparedToplan.objectionsHandled.length > 0 && (
                <div>
                  <p className="font-medium text-white text-sm mb-2">Objections Handled</p>
                  <ul className="space-y-1">
                    {actionReport.comparedToplan.objectionsHandled.map((obj, idx) => (
                      <li key={idx} className="text-sm text-[#9CA3AF] flex gap-2">
                        <span className="text-[#F59E0B]">•</span>
                        {obj}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {actionReport.comparedToplan.unexpectedOpportunities.length > 0 && (
                <div>
                  <p className="font-medium text-white text-sm mb-2">Unexpected Opportunities</p>
                  <ul className="space-y-1">
                    {actionReport.comparedToplan.unexpectedOpportunities.map((opp, idx) => (
                      <li key={idx} className="text-sm text-[#9CA3AF] flex gap-2">
                        <span className="text-[#22C55E]">+</span>
                        {opp}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-next-steps">
          <CardHeader>
            <CardTitle className="text-base text-white">Next Steps</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#9CA3AF]">{actionReport.nextSteps}</p>
            {actionReport.followUpDate && (
              <div className="mt-3 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#0EA5E9]" />
                <span className="text-sm text-white">
                  Follow-up by: {new Date(actionReport.followUpDate).toLocaleDateString()}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Post-Meeting Incentives - Active promotions for follow-up */}
        {workflowData?.incentivesPostMeeting && workflowData.incentivesPostMeeting.length > 0 && (
          <IncentiveSection
            title="Active Incentives for Follow-Up"
            subtitle="Include these promotions in your follow-up"
            incentives={workflowData.incentivesPostMeeting}
            defaultOpen={true}
          />
        )}
        
        {/* Follow-Up Documents - Materials to send to buyer */}
        <FollowUpDocuments visitId={visitId} />

        <div className="space-y-3 pt-2">
          <Button
            className="w-full bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white"
            onClick={() => completeVisitMutation.mutate()}
            disabled={isCompleted || completeVisitMutation.isPending}
            data-testid="button-complete"
          >
            {completeVisitMutation.isPending ? (
              <IOSSpinner size="sm" color="white" className="mr-2" />
            ) : isCompleted ? (
              <CheckCircle2 className="h-4 w-4 mr-2" />
            ) : null}
            {isCompleted ? "Visit Completed" : "Complete Visit"}
          </Button>
          <Button
            variant="outline"
            className="w-full border-[#2a2a2a] text-white hover:bg-white/10"
            onClick={() => setLocation(`/visit/${visitId}`)}
            data-testid="button-back-to-summary"
          >
            Back to Sales Plan
          </Button>
        </div>
      </main>

      <ShareSheet
        isOpen={isShareSheetOpen}
        onClose={() => setIsShareSheetOpen(false)}
        title={getShareContent().title}
        textContent={getShareContent().textContent}
        reportUrl={getShareContent().reportUrl}
      />
    </div>
  );
}

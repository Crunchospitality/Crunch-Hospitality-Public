import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp, Eye, Calendar as CalendarIcon, Bell, MessageSquare, ChevronRight, ChevronDown, CheckCircle2, Circle, ClipboardList, AlertCircle, Trash2, Clock, ExternalLink, Megaphone } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import crunchLogo from "@assets/Gemini_Generated_Image_8ma5hb8ma5hb8ma5_1764827250269.png";
import { Badge } from "@/components/ui/badge";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import type { Account, Visit, ActionItem, AdminMessage } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isVisitsDialogOpen, setIsVisitsDialogOpen] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState<Visit | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    queryFn: async () => {
      const response = await fetch("/api/accounts");
      if (!response.ok) throw new Error("Failed to fetch accounts");
      return response.json();
    },
  });

  const { data: actionItems = [] } = useQuery<ActionItem[]>({
    queryKey: ["/api/action-items"],
    queryFn: async () => {
      const response = await fetch("/api/action-items", {
        credentials: "include",
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Fetch admin messages from Airtable
  const { data: adminMessages = [] } = useQuery<AdminMessage[]>({
    queryKey: ["/api/messages"],
    queryFn: async () => {
      const response = await fetch("/api/messages", {
        credentials: "include",
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Fetch all visits to count completed ones
  const { data: allVisits = [] } = useQuery<Visit[]>({
    queryKey: ["/api/visits/all"],
    queryFn: async () => {
      const response = await fetch("/api/visits", {
        credentials: "include",
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  const completedVisitsCount = allVisits.filter(v => v.isCompleted).length;

  // Calculate incomplete visits older than 4 hours that need attention
  const incompleteVisits = useMemo(() => {
    const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
    return allVisits.filter(v => {
      // Visit is not completed
      if (v.isCompleted) return false;
      // Visit has some report data (meaning analysis was done)
      const hasReportData = v.barscanAnalysis && 
        typeof v.barscanAnalysis === 'object' && 
        Object.keys(v.barscanAnalysis).length > 0;
      if (!hasReportData) return false;
      // Visit is older than 4 hours
      const visitDate = v.createdAt ? new Date(v.createdAt).getTime() : 0;
      return visitDate < fourHoursAgo;
    });
  }, [allVisits]);

  // Get account name for a visit
  const getAccountNameForVisit = (accountId: string) => {
    const account = accounts.find(a => a.id === accountId);
    return account?.name || "Unknown Account";
  };

  // Helper function to get completed visits count for a specific account
  const getCompletedVisitsCountForAccount = (accountId: string) => {
    return allVisits.filter(v => v.accountId === accountId && v.isCompleted).length;
  };

  const deleteVisitMutation = useMutation({
    mutationFn: async (visitId: string) => {
      const response = await apiRequest("DELETE", `/api/visits/${visitId}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete report");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/visits", { accountId: selectedAccount?.id }] });
      queryClient.invalidateQueries({ queryKey: ["/api/action-items"] });
      setVisitToDelete(null);
      toast({
        title: "Report Deleted",
        description: "The report has been permanently deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const openActionItems = actionItems.filter(item => item.status === "open");

  const getActionItemCountForVisit = (visitId: string) => {
    return actionItems.filter(item => item.visitId === visitId && item.status === "open").length;
  };

  // Fetch visits for selected account
  const { data: accountVisits = [], isLoading: isLoadingVisits, isError: isVisitsError } = useQuery<Visit[]>({
    queryKey: ["/api/visits", { accountId: selectedAccount?.id }],
    queryFn: async () => {
      const response = await fetch(`/api/visits?accountId=${selectedAccount?.id}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch visits");
      return response.json();
    },
    enabled: !!selectedAccount?.id,
  });

  const filteredAccounts = accounts.filter((account) =>
    account.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (date: Date | null) => {
    if (!date) return undefined;
    try {
      return format(new Date(date), "MMM d, yyyy");
    } catch {
      return undefined;
    }
  };

  const handleAccountClick = (account: Account) => {
    setLocation(`/account/${account.id}`);
  };

  const handleViewVisit = (visitId: string) => {
    setIsVisitsDialogOpen(false);
    setLocation(`/visit/${visitId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Header */}
      <header className="bg-black p-4 sticky-top-safe z-10">
        <div className="flex items-center justify-between">
          <img 
            src={crunchLogo} 
            alt="Crunch Hospitality" 
            className="h-10 w-auto"
            data-testid="img-logo"
          />
          <div className="flex items-center gap-1">
            {/* Admin Messages (read-only) */}
            <Popover open={isMessagesOpen} onOpenChange={setIsMessagesOpen}>
              <PopoverTrigger asChild>
                <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 relative" data-testid="button-messages">
                  <MessageSquare className="h-5 w-5" />
                  {adminMessages.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-[#0EA5E9] text-white text-xs flex items-center justify-center font-medium">
                      {adminMessages.length > 9 ? "9+" : adminMessages.length}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                className="w-80 p-0 bg-[#1a1a1a] border-[#2a2a2a]" 
                align="end"
                sideOffset={8}
              >
                <div className="p-3 border-b border-[#2a2a2a]">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#0EA5E9]" />
                    Messages
                  </h3>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Updates from your team
                  </p>
                </div>
                <ScrollArea className="max-h-[320px]">
                  {adminMessages.length === 0 ? (
                    <div className="p-4 text-center">
                      <MessageSquare className="h-8 w-8 text-[#6B7280] mx-auto mb-2" />
                      <p className="text-sm text-[#9CA3AF]">No messages yet</p>
                      <p className="text-xs text-[#6B7280] mt-1">Check back later for updates</p>
                    </div>
                  ) : (
                    <div className="p-3 space-y-3">
                      {adminMessages
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .slice(0, 20)
                        .map((message) => (
                          <div
                            key={message.id}
                            className="flex justify-start"
                            data-testid={`message-${message.id}`}
                          >
                            <div className={`max-w-[85%] rounded-lg p-2.5 ${
                              message.priority === 'high'
                                ? 'bg-red-500/20 border border-red-500/30'
                                : 'bg-[#2a2a2a]'
                            }`}>
                              <p className="text-xs font-medium text-[#0EA5E9] mb-1 flex items-center gap-1">
                                <Megaphone className="h-3 w-3" />
                                {message.title}
                              </p>
                              <p className="text-sm text-[#E5E7EB]">
                                {message.content}
                              </p>
                              {message.linkUrl && (
                                (() => {
                                  const isInternalLink = message.linkUrl.startsWith('/');
                                  
                                  if (isInternalLink) {
                                    return (
                                      <button
                                        className="text-xs text-[#0EA5E9] mt-1.5 flex items-center gap-1 hover:underline"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setIsMessagesOpen(false);
                                          setLocation(message.linkUrl!);
                                        }}
                                      >
                                        {message.linkText || "Open"}
                                        <ChevronRight className="h-3 w-3" />
                                      </button>
                                    );
                                  }
                                  
                                  return (
                                    <a
                                      href={message.linkUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-[#0EA5E9] mt-1.5 flex items-center gap-1 hover:underline"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {message.linkText || "Learn more"}
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  );
                                })()
                              )}
                              <p className="text-xs text-[#6B7280] mt-1">
                                {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>

            {/* Incomplete Reports Notifications */}
            <Popover open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
              <PopoverTrigger asChild>
                <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 relative" data-testid="button-notifications">
                  <Bell className="h-5 w-5" />
                  {incompleteVisits.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-medium">
                      {incompleteVisits.length > 9 ? "9+" : incompleteVisits.length}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                className="w-80 p-0 bg-[#1a1a1a] border-[#2a2a2a]" 
                align="end"
                sideOffset={8}
              >
                <div className="p-3 border-b border-[#2a2a2a]">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    Incomplete Reports
                  </h3>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Reports waiting to be completed
                  </p>
                </div>
                <ScrollArea className="max-h-[300px]">
                  {incompleteVisits.length === 0 ? (
                    <div className="p-4 text-center">
                      <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
                      <p className="text-sm text-[#9CA3AF]">All caught up!</p>
                      <p className="text-xs text-[#6B7280] mt-1">No incomplete reports</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#2a2a2a]">
                      {incompleteVisits.map((visit) => (
                        <button
                          key={visit.id}
                          className="w-full p-3 text-left hover:bg-white/5 transition-colors"
                          onClick={() => {
                            setIsNotificationsOpen(false);
                            setLocation(`/visit/${visit.id}`);
                          }}
                          data-testid={`notification-visit-${visit.id}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                              <Clock className="h-4 w-4 text-amber-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate">
                                {getAccountNameForVisit(visit.accountId)}
                              </p>
                              <p className="text-xs text-[#9CA3AF] mt-0.5">
                                Created {visit.createdAt ? formatDistanceToNow(new Date(visit.createdAt), { addSuffix: true }) : "recently"}
                              </p>
                              <p className="text-xs text-amber-500 mt-1 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                Tap to complete visit
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-[#6B7280] flex-shrink-0 mt-1" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        
        {/* Welcome Message */}
        <div className="pt-4">
          <p className="text-[#9CA3AF] text-sm mb-1">Welcome,</p>
          <h2 className="text-white text-2xl font-bold" data-testid="text-welcome-name">
            {user?.name || "User"}
          </h2>
          <p className="text-[#0EA5E9] text-base mt-1" data-testid="text-company-name">
            {user?.companyName || "—"}
          </p>
        </div>
      </header>

      {/* Search Bar */}
      <div className="px-4 py-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
          <Input
            type="search"
            placeholder="Search accounts..."
            className="pl-10 h-12 bg-[#1a1a1a] border-[#2a2a2a] rounded-full text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-accounts"
          />
        </div>
      </div>

      <main className="flex-1 overflow-auto ios-scroll">
        {/* Stats Card */}
        <div className="px-4 pt-6 pb-4">
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-4 rounded-xl">
            <div className="flex items-center justify-around">
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[#0EA5E9]" />
                  <span className="text-white text-2xl font-bold" data-testid="text-accounts-count">{accounts.length}</span>
                </div>
                <span className="text-[#9CA3AF] text-sm">Accounts</span>
              </div>
              <div className="w-px h-12 bg-[#2a2a2a]" />
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                  <span className="text-white text-2xl font-bold" data-testid="text-completed-visits-count">{completedVisitsCount}</span>
                </div>
                <span className="text-[#9CA3AF] text-sm">Completed</span>
              </div>
              <div className="w-px h-12 bg-[#2a2a2a]" />
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[#F59E0B]" />
                  <span className="text-white text-2xl font-bold" data-testid="text-action-items-count">{openActionItems.length}</span>
                </div>
                <span className="text-[#9CA3AF] text-sm">To-Dos</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Action Items Section */}
        {openActionItems.length > 0 && (
          <div className="px-4 pb-4">
            <button
              className="flex items-center justify-between mb-3 w-full text-left"
              onClick={() => setLocation("/action-items")}
              data-testid="button-view-all-action-items"
            >
              <h2 className="font-semibold text-white text-lg flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-[#F59E0B]" />
                My Action Items
                <span className="text-[#9CA3AF] text-sm font-normal">({openActionItems.length})</span>
              </h2>
              <span className="text-[#0EA5E9] text-sm flex items-center gap-1">
                View All <ChevronRight className="h-4 w-4" />
              </span>
            </button>
            <div className="space-y-2">
              {openActionItems.slice(0, 5).map((item) => (
                <Collapsible key={item.id}>
                  <Card
                    className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden"
                    data-testid={`action-item-${item.id}`}
                  >
                    <CollapsibleTrigger className="w-full p-3 text-left">
                      <div className="flex items-center gap-3">
                        {item.status === "complete" ? (
                          <CheckCircle2 className="h-5 w-5 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#6B7280] shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm truncate ${item.status === "complete" ? "line-through text-[#6B7280]" : "text-white"}`}>
                            {item.name || item.description?.split('\n')[0] || "Action Item"}
                          </p>
                        </div>
                        <ChevronDown className="h-4 w-4 text-[#6B7280] shrink-0 transition-transform group-data-[state=open]:rotate-180" />
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="px-3 pb-3 pt-0">
                        <div className="pl-8">
                          {item.description && (
                            <p className="text-sm text-[#9CA3AF] whitespace-pre-wrap">
                              {item.description}
                            </p>
                          )}
                          {item.dueDate && (
                            <p className="text-xs text-[#6B7280] mt-2 flex items-center gap-1">
                              <CalendarIcon className="h-3 w-3" />
                              Due: {format(new Date(item.dueDate), "MMM d")}
                            </p>
                          )}
                          <button
                            className="text-xs text-[#0EA5E9] mt-2 flex items-center gap-1 hover:underline"
                            onClick={() => setLocation("/action-items")}
                            data-testid={`button-view-item-${item.id}`}
                          >
                            View Details <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              ))}
              {openActionItems.length > 5 && (
                <button
                  className="text-center text-[#0EA5E9] text-sm py-2 w-full hover:underline"
                  onClick={() => setLocation("/action-items")}
                  data-testid="button-view-more-items"
                >
                  +{openActionItems.length - 5} more items
                </button>
              )}
            </div>
          </div>
        )}

        <div className="px-4">
          <h2 className="font-semibold text-white text-lg mb-3">My Accounts</h2>

          {filteredAccounts.length > 0 ? (
            <div className="space-y-3">
              {filteredAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  accountName={account.name}
                  accountType={account.type}
                  createdAt={formatDate(account.createdAt)}
                  updatedAt={formatDate(account.updatedAt)}
                  completedVisitsCount={getCompletedVisitsCountForAccount(account.id)}
                  onClick={() => handleAccountClick(account)}
                />
              ))}
            </div>
          ) : accounts.length === 0 ? (
            <EmptyState
              icon={Plus}
              title="No accounts yet"
              description="Start by uploading menus for your first account visit"
              actionLabel="New Visit"
              onAction={() => (window.location.href = "/upload")}
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No accounts found"
              description="Try adjusting your search terms"
            />
          )}
        </div>
      </main>

      {/* Visits Dialog */}
      <Dialog open={isVisitsDialogOpen} onOpenChange={setIsVisitsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Past Visits</DialogTitle>
            <DialogDescription>
              {selectedAccount?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[400px] overflow-y-auto">
            {isLoadingVisits ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground text-sm">Loading visits...</p>
              </div>
            ) : isVisitsError ? (
              <div className="py-8 text-center">
                <p className="text-destructive text-sm mb-2">Failed to load visits</p>
                <p className="text-xs text-muted-foreground">
                  Please try again later
                </p>
              </div>
            ) : accountVisits.length > 0 ? (
              <div className="space-y-2">
                {accountVisits.map((visit) => {
                  const actionItemCount = getActionItemCountForVisit(visit.id);
                  return (
                    <Card
                      key={visit.id}
                      className="p-3 hover-elevate active-elevate-2 cursor-pointer"
                      onClick={() => handleViewVisit(visit.id)}
                      data-testid={`card-visit-${visit.id}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 flex-shrink-0">
                            <FileText className="h-4 w-4 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium truncate">
                                Visit Report
                              </p>
                              {actionItemCount > 0 && (
                                <Badge variant="outline" className="bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30 text-xs h-5">
                                  {actionItemCount} to-do{actionItemCount !== 1 ? 's' : ''}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" />
                                Created {visit.createdAt ? format(new Date(visit.createdAt), "MMM d, yyyy") : "N/A"}
                              </span>
                              {visit.updatedAt && (
                                <span className="flex items-center gap-1 text-[#6B7280]">
                                  Updated {format(new Date(visit.updatedAt), "MMM d, yyyy")}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="ghost" data-testid="button-view-visit">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVisitToDelete(visit);
                            }}
                            data-testid={`button-delete-visit-${visit.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground mb-1">No visits yet</p>
                <p className="text-xs text-muted-foreground">
                  Create your first visit for this account
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!visitToDelete} onOpenChange={(open) => !open && setVisitToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this report and all associated action items. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => visitToDelete && deleteVisitMutation.mutate(visitToDelete.id)}
              disabled={deleteVisitMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteVisitMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

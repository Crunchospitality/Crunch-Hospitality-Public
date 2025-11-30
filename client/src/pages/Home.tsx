import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp, Eye, Calendar as CalendarIcon, Bell, MessageSquare, ChevronRight, CheckCircle2, Circle, ClipboardList, AlertCircle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import type { Account, Visit, ActionItem } from "@shared/schema";
import cityBackground from "@assets/stock_images/night_aerial_city_vi_96a286e5.jpg";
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
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isVisitsDialogOpen, setIsVisitsDialogOpen] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState<Visit | null>(null);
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

  // Helper function to get completed visits count for a specific account
  const getCompletedVisitsCountForAccount = (accountId: string) => {
    return allVisits.filter(v => v.accountId === accountId && v.isCompleted).length;
  };

  const toggleItemMutation = useMutation({
    mutationFn: async ({ itemId, status }: { itemId: string; status: string }) => {
      const newStatus = status === "open" ? "complete" : "open";
      const response = await apiRequest("PATCH", `/api/action-items/${itemId}`, {
        status: newStatus,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/action-items"] });
      toast({
        title: "Item Updated",
        description: "Action item status changed.",
      });
    },
  });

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
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      {/* Welcome Hero with City Background */}
      <div 
        className="relative bg-cover bg-center"
        style={{ 
          backgroundImage: `url(${cityBackground})`,
          paddingTop: 'env(safe-area-inset-top, 0px)',
          minHeight: 'calc(12rem + env(safe-area-inset-top, 0px))'
        }}
      >
        {/* Dark overlay for readability - extends into safe area */}
        <div className="absolute inset-0 bg-black/60" style={{ top: 'calc(-1 * env(safe-area-inset-top, 0px))' }} />
        
        {/* Header icons on top */}
        <header className="relative z-10 p-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-white" data-testid="text-app-title">
            Crunch
          </h1>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" data-testid="button-messages">
              <MessageSquare className="h-5 w-5" />
            </Button>
            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" data-testid="button-notifications">
              <Bell className="h-5 w-5" />
            </Button>
          </div>
        </header>
        
        {/* Welcome Message */}
        <div className="relative z-10 px-4 pt-4">
          <p className="text-[#9CA3AF] text-sm mb-1">Welcome,</p>
          <h2 className="text-white text-2xl font-bold" data-testid="text-welcome-name">
            {user?.name || "User"}
          </h2>
          <p className="text-[#0EA5E9] text-base mt-1" data-testid="text-company-name">
            {user?.companyName || "Crunch Hospitality"}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 -mt-6 relative z-20">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
          <Input
            type="search"
            placeholder="Search accounts..."
            className="pl-10 h-12 bg-[#1a1a1a] border-[#2a2a2a] rounded-full text-white placeholder:text-[#6B7280] focus:border-[#0EA5E9] shadow-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-accounts"
          />
        </div>
      </div>

      <main className="flex-1 overflow-auto">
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
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-white text-lg flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-[#F59E0B]" />
                My Action Items
              </h2>
              <span className="text-[#9CA3AF] text-sm">{openActionItems.length} pending</span>
            </div>
            <div className="space-y-2">
              {openActionItems.slice(0, 5).map((item) => (
                <Card
                  key={item.id}
                  className="bg-[#1a1a1a] border-[#2a2a2a] p-3 rounded-xl cursor-pointer"
                  onClick={() => toggleItemMutation.mutate({ itemId: item.id, status: item.status })}
                  data-testid={`action-item-${item.id}`}
                >
                  <div className="flex items-start gap-3">
                    {item.status === "complete" ? (
                      <CheckCircle2 className="h-5 w-5 text-[#22C55E] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-5 w-5 text-[#6B7280] shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${item.status === "complete" ? "line-through text-[#6B7280]" : "text-white"}`}>
                        {item.description}
                      </p>
                      {item.dueDate && (
                        <p className="text-xs text-[#6B7280] mt-1 flex items-center gap-1">
                          <CalendarIcon className="h-3 w-3" />
                          Due: {format(new Date(item.dueDate), "MMM d")}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
              {openActionItems.length > 5 && (
                <p className="text-center text-[#9CA3AF] text-sm py-2">
                  +{openActionItems.length - 5} more items
                </p>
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

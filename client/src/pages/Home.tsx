import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp, Eye, Calendar as CalendarIcon, Bell, MessageSquare, ChevronRight, CheckCircle2, Circle, ClipboardList, AlertCircle } from "lucide-react";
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
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isVisitsDialogOpen, setIsVisitsDialogOpen] = useState(false);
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

  const formatLastVisit = (date: Date | null) => {
    if (!date) return "Never";
    const now = new Date();
    const visitDate = new Date(date);
    const diffMs = now.getTime() - visitDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
    return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
  };

  const handleAccountClick = (account: Account) => {
    setSelectedAccount(account);
    setIsVisitsDialogOpen(true);
    queryClient.invalidateQueries({ queryKey: ["/api/action-items"] });
  };

  const handleViewVisit = (visitId: string) => {
    setIsVisitsDialogOpen(false);
    setLocation(`/visit/${visitId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen pb-16">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      {/* Welcome Hero with City Background */}
      <div 
        className="relative h-48 bg-cover bg-center"
        style={{ backgroundImage: `url(${cityBackground})` }}
      >
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/60" />
        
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
                  <FileText className="h-5 w-5 text-[#F59E0B]" />
                  <span className="text-white text-2xl font-bold" data-testid="text-visits-count">{accounts.filter((a) => a.lastVisit).length}</span>
                </div>
                <span className="text-[#9CA3AF] text-sm">Visited</span>
              </div>
              <div className="w-px h-12 bg-[#2a2a2a]" />
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[#22C55E]" />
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
                  lastVisit={formatLastVisit(account.lastVisit)}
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
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <CalendarIcon className="h-3 w-3" />
                              <span>
                                {visit.createdAt ? format(new Date(visit.createdAt), "MMM d, yyyy") : "N/A"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Button size="sm" variant="ghost" data-testid="button-view-visit">
                          <Eye className="h-4 w-4" />
                        </Button>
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
    </div>
  );
}

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, FileText } from "lucide-react";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Account, Visit } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Eye, Calendar as CalendarIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function Accounts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isVisitsDialogOpen, setIsVisitsDialogOpen] = useState(false);
  const [, setLocation] = useLocation();

  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    queryFn: async () => {
      const response = await fetch("/api/accounts");
      if (!response.ok) throw new Error("Failed to fetch accounts");
      return response.json();
    },
  });

  // Fetch all visits to count completed ones per account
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

  // Helper function to get completed visits count for a specific account
  const getCompletedVisitsCountForAccount = (accountId: string) => {
    return allVisits.filter(v => v.accountId === accountId && v.isCompleted).length;
  };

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

  const handleNewAccount = () => {
    setLocation("/upload");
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
      <header className="bg-black p-4 safe-area-top sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Accounts
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {accounts.length} total accounts
            </p>
          </div>
          <Button
            size="icon"
            className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/90"
            onClick={handleNewAccount}
            data-testid="button-new-account"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>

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
      </header>

      <main className="flex-1 overflow-auto px-4 py-2">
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
            description="Start by adding your first account"
            actionLabel="Add Account"
            onAction={handleNewAccount}
          />
        ) : (
          <EmptyState
            icon={Search}
            title="No accounts found"
            description="Try adjusting your search terms"
          />
        )}
      </main>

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
                {accountVisits.map((visit) => (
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
                          <p className="text-sm font-medium truncate">
                            Visit Report
                          </p>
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
                ))}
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

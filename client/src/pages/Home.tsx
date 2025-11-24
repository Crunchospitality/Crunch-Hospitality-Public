import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp, LogOut, Eye, Calendar as CalendarIcon } from "lucide-react";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import type { Account, Visit } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { format } from "date-fns";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isVisitsDialogOpen, setIsVisitsDialogOpen] = useState(false);
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    queryFn: async () => {
      const response = await fetch("/api/accounts");
      if (!response.ok) throw new Error("Failed to fetch accounts");
      return response.json();
    },
  });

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
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-app-title">
              Spirit Sales
            </h1>
            <p className="text-sm text-muted-foreground">My Accounts</p>
          </div>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" data-testid="button-user-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {user?.name?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.name || "User"}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logout()} data-testid="menu-logout">
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link href="/upload">
              <Button size="icon" data-testid="button-new-visit">
                <Plus className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search accounts..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-accounts"
          />
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        <div className="p-4">
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">Active</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-accounts-count">
                {accounts.length}
              </p>
              <p className="text-xs text-muted-foreground">Accounts</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">Recent</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-visits-count">
                {accounts.filter((a) => a.lastVisit).length}
              </p>
              <p className="text-xs text-muted-foreground">Visited</p>
            </Card>
          </div>

          <h2 className="font-semibold text-base mb-3">My Accounts</h2>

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

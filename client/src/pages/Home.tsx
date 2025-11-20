import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp, MapPin } from "lucide-react";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useTranslation } from "@/lib/locationContext";
import type { Account } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, setWouterLocation] = useWouterLocation();
  const { location, clearLocation } = useLocation();
  const { t } = useTranslation();

  const handleChangeLocation = () => {
    clearLocation();
    setWouterLocation("/select-location");
  };

  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts", location],
    queryFn: async () => {
      const response = await fetch(`/api/accounts?location=${location}`);
      if (!response.ok) throw new Error("Failed to fetch accounts");
      return response.json();
    },
    enabled: !!location, // Only run query if location is set
  });

  const filteredAccounts = accounts.filter((account) =>
    account.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatLastVisit = (date: Date | null) => {
    if (!date) return t("never");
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
            <p className="text-sm text-muted-foreground">{t("myAccounts")}</p>
          </div>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" data-testid="button-location-menu">
                  <MapPin className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {location === "costa-rica" ? "Costa Rica" : "Florida"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleChangeLocation} data-testid="menu-change-location">
                  Change Location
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
            placeholder={`${t("accounts")}...`}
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
              <p className="text-xs text-muted-foreground">{t("accounts")}</p>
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

          <h2 className="font-semibold text-base mb-3">{t("myAccounts")}</h2>

          {filteredAccounts.length > 0 ? (
            <div className="space-y-3">
              {filteredAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  accountName={account.name}
                  accountType={account.type}
                  lastVisit={formatLastVisit(account.lastVisit)}
                  onClick={() => console.log(`Clicked account: ${account.name}`)}
                />
              ))}
            </div>
          ) : accounts.length === 0 ? (
            <EmptyState
              icon={Plus}
              title={t("noAccounts")}
              description={t("noAccountsDesc")}
              actionLabel={t("newVisit")}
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
    </div>
  );
}

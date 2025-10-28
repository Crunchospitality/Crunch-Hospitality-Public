import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Search, Plus, FileText, TrendingUp } from "lucide-react";
import AccountCard from "@/components/AccountCard";
import EmptyState from "@/components/EmptyState";
import { Link } from "wouter";

//todo: remove mock functionality
const mockAccounts = [
  { id: 1, name: "The Grand Hotel Restaurant", type: "Fine Dining", lastVisit: "2 days ago" },
  { id: 2, name: "Urban Cocktail Lounge", type: "Bar & Lounge", lastVisit: "1 week ago" },
  { id: 3, name: "Riverside Bistro", type: "Casual Dining", lastVisit: "3 days ago" },
  { id: 4, name: "Skyline Rooftop Bar", type: "Rooftop Bar", lastVisit: "5 days ago" },
  { id: 5, name: "Coastal Seafood House", type: "Fine Dining", lastVisit: "1 week ago" },
];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [accounts] = useState(mockAccounts);

  const filteredAccounts = accounts.filter(account =>
    account.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-app-title">Spirit Sales</h1>
            <p className="text-sm text-muted-foreground">Your accounts</p>
          </div>
          <div className="flex gap-2">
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
                <span className="text-xs text-muted-foreground">This Week</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-visits-count">8</p>
              <p className="text-xs text-muted-foreground">Visits</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">Active</span>
              </div>
              <p className="text-2xl font-bold" data-testid="text-accounts-count">{accounts.length}</p>
              <p className="text-xs text-muted-foreground">Accounts</p>
            </Card>
          </div>

          <h2 className="font-semibold text-base mb-3">Recent Accounts</h2>
          
          {filteredAccounts.length > 0 ? (
            <div className="space-y-3">
              {filteredAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  accountName={account.name}
                  accountType={account.type}
                  lastVisit={account.lastVisit}
                  onClick={() => console.log(`Clicked account: ${account.name}`)}
                />
              ))}
            </div>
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

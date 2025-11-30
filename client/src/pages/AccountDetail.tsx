import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Clock,
  Star,
  FileText,
  Target,
  BarChart3,
  CheckSquare,
  Sparkles,
  History,
  Building2,
  Globe,
  Camera,
  Plus,
  Eye,
  Calendar as CalendarIcon,
} from "lucide-react";
import type { Account, Visit } from "@shared/schema";
import { format } from "date-fns";

interface AccountDetailProps {
  accountId: string;
}

const reportTypes = [
  {
    id: "overview",
    name: "Overview",
    icon: FileText,
    description: "Account snapshot & menu analysis",
    color: "bg-primary",
  },
  {
    id: "tactics",
    name: "Tactics",
    icon: Target,
    description: "Sales strategies & pitch focus",
    color: "bg-chart-3",
  },
  {
    id: "analysis",
    name: "Analysis",
    icon: BarChart3,
    description: "Opportunities & pour cost",
    color: "bg-chart-2",
  },
  {
    id: "prep",
    name: "Prep",
    icon: CheckSquare,
    description: "Meeting checklist & follow-up",
    color: "bg-chart-5",
  },
  {
    id: "brands",
    name: "Brands",
    icon: Sparkles,
    description: "Brand spotlight & incentives",
    color: "bg-chart-4",
  },
];

export default function AccountDetail({ accountId }: AccountDetailProps) {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("reports");

  const { data: account, isLoading: isLoadingAccount, isError: isAccountError } = useQuery<Account>({
    queryKey: ["/api/accounts", accountId],
    queryFn: async () => {
      const response = await fetch(`/api/accounts/${accountId}`);
      if (!response.ok) throw new Error("Failed to fetch account");
      return response.json();
    },
  });

  const { data: visits = [], isLoading: isLoadingVisits } = useQuery<Visit[]>({
    queryKey: ["/api/visits", { accountId }],
    queryFn: async () => {
      const response = await fetch(`/api/visits?accountId=${accountId}`, {
        credentials: "include",
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  const handleReportClick = (reportType: string) => {
    // Find the most recent visit for this account
    if (visits.length > 0) {
      // Sort visits by createdAt descending to get the latest
      const sortedVisits = [...visits].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      const latestVisit = sortedVisits[0];
      // Navigate to the visit summary page with specific tab
      setLocation(`/visit/${latestVisit.id}/${reportType}`);
    } else {
      // No visits yet - redirect to create new visit
      handleNewVisit();
    }
  };

  const handleViewVisit = (visitId: string) => {
    setLocation(`/visit/${visitId}`);
  };

  const handleNewVisit = () => {
    sessionStorage.setItem("selectedAccountId", accountId);
    if (account) {
      sessionStorage.setItem("selectedAccountName", account.name);
    }
    setLocation("/upload");
  };

  const parseJsonField = (field: string | string[] | null | undefined): string[] => {
    if (!field) return [];
    if (Array.isArray(field)) return field;
    try {
      const parsed = JSON.parse(field);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const formatBusinessHours = (hours: string | null | undefined): string => {
    if (!hours) return "Hours not available";
    try {
      const parsed = JSON.parse(hours);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed[0] || "Hours not available";
      }
      return hours;
    } catch {
      return hours;
    }
  };

  const getPriceLevel = (level: number | null | undefined): string => {
    if (!level) return "";
    return "$".repeat(level);
  };

  if (isLoadingAccount) {
    return (
      <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
        <header className="bg-background p-4 safe-area-top sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto px-4 py-4">
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (isAccountError || !account) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe bg-background text-foreground">
        <Building2 className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2" data-testid="text-error-title">
          Account Not Found
        </h2>
        <p className="text-muted-foreground mb-4" data-testid="text-error-message">
          This account may have been deleted
        </p>
        <Button onClick={() => setLocation("/accounts")} data-testid="button-back-to-accounts">
          Back to Accounts
        </Button>
      </div>
    );
  }

  const googleTypes = parseJsonField(account.googleTypes);
  const googlePhotos = parseJsonField(account.googlePhotos);
  const mediaUrls = parseJsonField(account.mediaUrls);
  
  // Collect menu URLs from all visits
  const visitMenuUrls = visits.flatMap((visit: any) => parseJsonField(visit.menuUrls));

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
      <header className="bg-gradient-to-b from-card to-background p-4 safe-area-top sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setLocation("/accounts")}
            className="text-foreground"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1
              className="text-xl font-bold text-foreground truncate"
              data-testid="text-account-name"
            >
              {account.name}
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="text-xs" data-testid="badge-account-type">
                {account.type}
              </Badge>
              {account.googleRating && (
                <div className="flex items-center gap-1 text-yellow-400 text-xs" data-testid="text-rating">
                  <Star className="h-3 w-3 fill-current" />
                  <span>{account.googleRating}</span>
                  {account.googleReviewCount && (
                    <span className="text-muted-foreground">
                      ({account.googleReviewCount})
                    </span>
                  )}
                </div>
              )}
              {account.priceLevel && (
                <span className="text-green-400 text-xs font-medium" data-testid="text-price-level">
                  {getPriceLevel(account.priceLevel)}
                </span>
              )}
            </div>
          </div>
        </div>

        <Card className="bg-card border-border">
          <CardContent className="p-3 space-y-2">
            {account.formattedAddress && (
              <div className="flex items-start gap-2 text-sm" data-testid="text-address">
                <MapPin className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <span className="text-muted-foreground">{account.formattedAddress}</span>
              </div>
            )}
            {account.phone && (
              <div className="flex items-center gap-2 text-sm" data-testid="text-phone">
                <Phone className="h-4 w-4 text-primary" />
                <a
                  href={`tel:${account.phone}`}
                  className="text-primary hover:underline"
                >
                  {account.phone}
                </a>
              </div>
            )}
            {account.businessHours && (
              <div className="flex items-start gap-2 text-sm" data-testid="text-hours">
                <Clock className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <span className="text-muted-foreground">
                  {formatBusinessHours(account.businessHours)}
                </span>
              </div>
            )}
            {googleTypes.length > 0 && (
              <div className="flex items-start gap-2 text-sm" data-testid="text-categories">
                <Globe className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div className="flex flex-wrap gap-1">
                  {googleTypes.slice(0, 3).map((type, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {type.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </header>

      <main className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none px-4 h-12">
            <TabsTrigger
              value="reports"
              className="data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4"
              data-testid="tab-reports"
            >
              <FileText className="h-4 w-4 mr-2" />
              Reports
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4"
              data-testid="tab-history"
            >
              <History className="h-4 w-4 mr-2" />
              History
            </TabsTrigger>
            <TabsTrigger
              value="media"
              className="data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4"
              data-testid="tab-media"
            >
              <Camera className="h-4 w-4 mr-2" />
              Media
            </TabsTrigger>
          </TabsList>

          <TabsContent value="reports" className="p-4 mt-0">
            <div className="grid grid-cols-2 gap-3">
              {reportTypes.map((report) => (
                <Card
                  key={report.id}
                  className="bg-card border-border hover-elevate active-elevate-2 cursor-pointer overflow-visible"
                  onClick={() => handleReportClick(report.id)}
                  data-testid={`card-report-${report.id}`}
                >
                  <CardContent className="p-4 flex flex-col items-center text-center">
                    <div
                      className={`w-12 h-12 rounded-xl ${report.color} flex items-center justify-center mb-3`}
                    >
                      <report.icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-foreground font-medium text-sm mb-1">
                      {report.name}
                    </h3>
                    <p className="text-muted-foreground text-xs line-clamp-2">
                      {report.description}
                    </p>
                  </CardContent>
                </Card>
              ))}

              <Card
                className="bg-card border-border border-dashed hover-elevate active-elevate-2 cursor-pointer overflow-visible"
                onClick={handleNewVisit}
                data-testid="card-new-visit"
              >
                <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full">
                  <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                    <Plus className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-muted-foreground font-medium text-sm mb-1">
                    New Visit
                  </h3>
                  <p className="text-muted-foreground text-xs">Upload new menu</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="p-4 mt-0">
            {isLoadingVisits ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            ) : visits.length > 0 ? (
              <div className="space-y-3">
                {visits.map((visit) => (
                  <Card
                    key={visit.id}
                    className="bg-card border-border hover-elevate active-elevate-2 cursor-pointer overflow-visible"
                    onClick={() => handleViewVisit(visit.id)}
                    data-testid={`card-visit-${visit.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 flex-shrink-0">
                            <FileText className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-foreground font-medium text-sm truncate">
                              Visit Report
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <CalendarIcon className="h-3 w-3" />
                              <span>
                                {visit.createdAt
                                  ? format(new Date(visit.createdAt), "MMM d, yyyy")
                                  : "N/A"}
                              </span>
                              {visit.isCompleted && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs bg-green-500/10 text-green-400"
                                >
                                  Completed
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewVisit(visit.id);
                          }}
                          aria-label={`View visit from ${visit.createdAt ? format(new Date(visit.createdAt), "MMM d, yyyy") : "unknown date"}`}
                          data-testid={`button-view-visit-${visit.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12" data-testid="empty-history">
                <History className="h-12 w-12 text-muted mb-4" />
                <h3 className="text-foreground font-medium mb-2">No visits yet</h3>
                <p className="text-muted-foreground text-sm text-center mb-4">
                  Start by creating your first visit for this account
                </p>
                <Button
                  onClick={handleNewVisit}
                  className="bg-primary hover:bg-primary/90"
                  data-testid="button-create-first-visit"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Visit
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="media" className="p-4 mt-0">
            {mediaUrls.length > 0 || visitMenuUrls.length > 0 || googlePhotos.length > 0 ? (
              <div className="space-y-4">
                {/* Account Media */}
                {mediaUrls.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Account Media</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {mediaUrls.slice(0, 8).map((url, i) => (
                        <div
                          key={`media-${i}`}
                          className="aspect-square rounded-xl overflow-hidden bg-card"
                          data-testid={`media-image-${i}`}
                        >
                          <img
                            src={url}
                            alt={`Account media ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Uploaded Menus */}
                {visitMenuUrls.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Uploaded Menus</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {visitMenuUrls.slice(0, 8).map((url, i) => (
                        <div
                          key={`menu-${i}`}
                          className="aspect-square rounded-xl overflow-hidden bg-card"
                          data-testid={`menu-image-${i}`}
                        >
                          <img
                            src={url}
                            alt={`Menu ${i + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.parentElement!.innerHTML = '<div class="flex items-center justify-center h-full text-muted-foreground"><span class="text-xs">PDF/Doc</span></div>';
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Google Photos */}
                {googlePhotos.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Google Photos</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {googlePhotos.slice(0, 8).map((url, i) => (
                        <div
                          key={`google-${i}`}
                          className="aspect-square rounded-xl overflow-hidden bg-card"
                          data-testid={`google-photo-${i}`}
                        >
                          <img
                            src={url}
                            alt={`Google photo ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12" data-testid="empty-media">
                <Camera className="h-12 w-12 text-muted mb-4" />
                <h3 className="text-foreground font-medium mb-2">No media yet</h3>
                <p className="text-muted-foreground text-sm text-center">
                  Photos will appear here when added
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

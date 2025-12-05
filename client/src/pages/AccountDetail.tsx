import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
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
  Upload,
  Check,
  ChevronRight,
  Loader2,
  Wine,
  UtensilsCrossed,
  BookOpen,
  Calendar as CalendarIcon,
  Image,
  X,
  ImagePlus,
  RefreshCcw,
  ExternalLink,
  Lock,
} from "lucide-react";
import { SiInstagram, SiFacebook, SiTiktok, SiYelp, SiGooglemaps } from "react-icons/si";
import type { Account, Visit } from "@shared/schema";
import { format } from "date-fns";

interface AccountDetailProps {
  accountId: string;
}

type MenuType = "cocktail" | "dinner" | "wine" | "additional";

interface MenuUploadStatus {
  type: MenuType;
  label: string;
  icon: any;
  required: boolean;
  uploaded: boolean;
  url?: string;
}

const reportTypes = [
  {
    id: "overview",
    name: "Overview",
    icon: FileText,
    description: "Account snapshot & menu analysis",
    color: "bg-primary",
    stage: 1,
  },
  {
    id: "tactics",
    name: "Tactics",
    icon: Target,
    description: "Sales strategies & pitch focus",
    color: "bg-chart-3",
    stage: 2,
  },
  {
    id: "analysis",
    name: "Analysis",
    icon: BarChart3,
    description: "Opportunities & pour cost",
    color: "bg-chart-2",
    stage: 3,
  },
  {
    id: "wine",
    name: "Wine Deep Dive",
    icon: Wine,
    description: "Wine program analysis & tactics",
    color: "bg-[#722F37]",
    stage: 4,
  },
  {
    id: "prep",
    name: "Prep",
    icon: CheckSquare,
    description: "Meeting checklist & follow-up",
    color: "bg-chart-5",
    stage: 5,
  },
  {
    id: "spotlight",
    name: "Brand Spotlight",
    icon: Sparkles,
    description: "Brand spotlight & incentives",
    color: "bg-chart-4",
    stage: 6,
  },
];

export default function AccountDetail({ accountId }: AccountDetailProps) {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("new-visit");
  const [menuUploads, setMenuUploads] = useState<Record<MenuType, File | null>>({
    cocktail: null,
    dinner: null,
    wine: null,
    additional: null,
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const fileInputRefs = {
    cocktail: useRef<HTMLInputElement>(null),
    dinner: useRef<HTMLInputElement>(null),
    wine: useRef<HTMLInputElement>(null),
    additional: useRef<HTMLInputElement>(null),
  };
  const { toast } = useToast();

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

  const menuTypes: MenuUploadStatus[] = [
    {
      type: "cocktail",
      label: "Cocktail Menu",
      icon: Wine,
      required: true,
      uploaded: !!menuUploads.cocktail,
    },
    {
      type: "dinner",
      label: "Dinner Menu",
      icon: UtensilsCrossed,
      required: true,
      uploaded: !!menuUploads.dinner,
    },
    {
      type: "wine",
      label: "Wine Menu",
      icon: Wine,
      required: true,
      uploaded: !!menuUploads.wine,
    },
    {
      type: "additional",
      label: "Additional Menu",
      icon: BookOpen,
      required: false,
      uploaded: !!menuUploads.additional,
    },
  ];

  const requiredMenusUploaded = menuTypes
    .filter((m) => m.required)
    .every((m) => m.uploaded);

  const anyMenuUploaded = menuTypes.some((m) => m.uploaded);

  const handleFileSelect = (type: MenuType, file: File | null) => {
    if (file) {
      setMenuUploads((prev) => ({ ...prev, [type]: file }));
    }
  };

  const handleUploadClick = (type: MenuType) => {
    fileInputRefs[type].current?.click();
  };

  const handleViewVisit = (visitId: string) => {
    setLocation(`/visit/${visitId}`);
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

  const uploadMenusMutation = useMutation({
    mutationFn: async () => {
      if (!account) throw new Error("Account not loaded");
      
      const formData = new FormData();
      formData.append("accountId", accountId);
      formData.append("accountName", account.name);

      if (menuUploads.cocktail) {
        formData.append("cocktailMenu", menuUploads.cocktail);
      }
      if (menuUploads.dinner) {
        formData.append("foodMenu", menuUploads.dinner);
      }
      if (menuUploads.wine) {
        formData.append("wineList", menuUploads.wine);
      }
      if (menuUploads.additional) {
        formData.append("additionalDocs", menuUploads.additional);
      }

      setUploadProgress(20);

      const response = await fetch("/api/visits", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to upload menus");
      }

      setUploadProgress(80);
      return response.json();
    },
    onSuccess: (data) => {
      setUploadProgress(100);
      sessionStorage.setItem("latestVisit", JSON.stringify(data));
      queryClient.invalidateQueries({ queryKey: ["/api/visits", { accountId }] });

      toast({
        title: "Menus Uploaded",
        description: "Redirecting to report generation...",
      });

      setTimeout(() => {
        setLocation(`/visit/${data.visit.id}/reports`);
      }, 500);
    },
    onError: (error: Error) => {
      setUploadProgress(0);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload menus",
        variant: "destructive",
      });
    },
  });

  const handleContinue = () => {
    if (!anyMenuUploaded || !account) return;
    setUploadProgress(0);
    uploadMenusMutation.mutate();
  };

  const uploadMediaMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("media", file);
      });

      const response = await fetch(`/api/accounts/${accountId}/upload-media`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to upload media");
      }

      return response.json();
    },
    onSuccess: () => {
      setMediaFiles([]);
      queryClient.invalidateQueries({ queryKey: ["/api/accounts", accountId] });
      toast({
        title: "Media Uploaded",
        description: "Your photos have been added to this account.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload media",
        variant: "destructive",
      });
    },
  });

  const refreshSocialMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/accounts/${accountId}/refresh-social`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to refresh social data");
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts", accountId] });
      toast({
        title: "Social Data Refreshed",
        description: data.instagramProfile 
          ? `Found @${data.instagramProfile.handle} with ${data.instagramProfile.followerCount?.toLocaleString() || 'unknown'} followers`
          : "Scanned for social links",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Refresh Failed",
        description: error.message || "Failed to refresh social data",
        variant: "destructive",
      });
    },
  });

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setMediaFiles((prev) => [...prev, ...files]);
    }
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadMedia = () => {
    if (mediaFiles.length > 0) {
      uploadMediaMutation.mutate(mediaFiles);
    }
  };

  const parseMediaUrls = (urls: string | string[] | null | undefined): string[] => {
    if (!urls) return [];
    if (Array.isArray(urls)) return urls;
    try {
      const parsed = JSON.parse(urls);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  if (isLoadingAccount) {
    return (
      <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
        <header className="bg-background p-4 sticky-top-safe z-10">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto px-4 py-4">
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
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

  if (uploadMenusMutation.isPending) {
    return (
      <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
        <header className="bg-background p-4 sticky-top-safe z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Loader2 className="h-5 w-5 text-primary animate-spin" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-foreground truncate">
                Uploading Menus
              </h1>
              <p className="text-sm text-muted-foreground">{account.name}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto px-4 py-6">
          <div className="max-w-md mx-auto space-y-6">
            <div className="text-center mb-8">
              <p className="text-muted-foreground">
                Uploading menus and preparing for analysis...
              </p>
            </div>

            <Progress value={uploadProgress} className="h-2 mb-6" />

            <Card className="bg-card border-border">
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Upload className="h-8 w-8 text-primary" />
                </div>
                <p className="font-medium text-foreground mb-2">
                  {uploadProgress < 50 ? "Uploading files..." : "Preparing reports..."}
                </p>
                <p className="text-sm text-muted-foreground">
                  You'll be redirected to the report generation page
                </p>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-background">
      <header className="bg-gradient-to-b from-card to-background p-4 sticky-top-safe z-10">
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
                <div className="flex items-center gap-1 text-yellow-500 text-xs" data-testid="text-rating">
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
                <span className="text-green-500 text-xs font-medium" data-testid="text-price-level">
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
            
            {/* Social Links Section */}
            <div className="flex items-center justify-between pt-2 border-t border-border mt-2">
              <div className="flex items-center gap-3">
                {account.googleMapsUrl && (
                  <a
                    href={account.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-green-600 transition-colors"
                    data-testid="link-google-maps"
                    title="Open in Google Maps"
                  >
                    <SiGooglemaps className="h-4 w-4" />
                  </a>
                )}
                {account.website && (
                  <a
                    href={account.website.startsWith('http') ? account.website : `https://${account.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary transition-colors"
                    data-testid="link-website"
                    title="Visit Website"
                  >
                    <Globe className="h-4 w-4" />
                  </a>
                )}
                {account.instagram && (
                  <a
                    href={account.instagram.startsWith('http') ? account.instagram : `https://instagram.com/${account.instagram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-pink-500 transition-colors"
                    data-testid="link-instagram"
                    title="Instagram"
                  >
                    <SiInstagram className="h-4 w-4" />
                  </a>
                )}
                {account.facebook && (
                  <a
                    href={account.facebook.startsWith('http') ? account.facebook : `https://facebook.com/${account.facebook}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-blue-600 transition-colors"
                    data-testid="link-facebook"
                    title="Facebook"
                  >
                    <SiFacebook className="h-4 w-4" />
                  </a>
                )}
                {account.tiktok && (
                  <a
                    href={account.tiktok.startsWith('http') ? account.tiktok : `https://tiktok.com/@${account.tiktok.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    data-testid="link-tiktok"
                    title="TikTok"
                  >
                    <SiTiktok className="h-4 w-4" />
                  </a>
                )}
                {account.yelp && (
                  <a
                    href={account.yelp.startsWith('http') ? account.yelp : `https://yelp.com/biz/${account.yelp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-red-500 transition-colors"
                    data-testid="link-yelp"
                    title="Yelp"
                  >
                    <SiYelp className="h-4 w-4" />
                  </a>
                )}
                {!account.googleMapsUrl && !account.website && !account.instagram && !account.facebook && !account.tiktok && !account.yelp && (
                  <span className="text-xs text-muted-foreground">No social links</span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refreshSocialMutation.mutate()}
                disabled={refreshSocialMutation.isPending}
                className="text-xs"
                data-testid="button-refresh-social"
              >
                {refreshSocialMutation.isPending ? (
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                ) : (
                  <RefreshCcw className="h-3 w-3 mr-1" />
                )}
                Refresh Social
              </Button>
            </div>
          </CardContent>
        </Card>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none px-4 h-12 shrink-0">
          <TabsTrigger
            value="new-visit"
            className="data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4"
            data-testid="tab-new-visit"
          >
            <Upload className="h-4 w-4 mr-2" />
            New Visit
          </TabsTrigger>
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
        </TabsList>

        <TabsContent value="new-visit" className="flex-1 overflow-auto mt-0">
          <div className="p-4 space-y-4">
            <div className="text-center mb-2">
              <h2 className="text-lg font-semibold text-foreground">Upload Menus</h2>
              <p className="text-sm text-muted-foreground">
                Upload menus to generate AI-powered sales reports
              </p>
            </div>

            <div className="space-y-3">
              {menuTypes.map((menu) => (
                <Card
                  key={menu.type}
                  className={`bg-card border-border overflow-visible ${
                    menu.uploaded ? "border-green-500/30" : ""
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          menu.uploaded
                            ? "bg-green-500/10"
                            : "bg-muted"
                        }`}
                      >
                        {menu.uploaded ? (
                          <Check className="h-6 w-6 text-green-500" />
                        ) : (
                          <menu.icon className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground">{menu.label}</p>
                          {!menu.required && (
                            <Badge variant="outline" className="text-xs">
                              Optional
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {menu.uploaded
                            ? menuUploads[menu.type]?.name || "Uploaded"
                            : menu.required
                            ? "Required"
                            : "Optional"}
                        </p>
                      </div>
                      <Button
                        variant={menu.uploaded ? "outline" : "default"}
                        size="sm"
                        onClick={() => handleUploadClick(menu.type)}
                        data-testid={`button-upload-${menu.type}`}
                      >
                        {menu.uploaded ? "Change" : "Upload"}
                      </Button>
                      <input
                        ref={fileInputRefs[menu.type]}
                        type="file"
                        accept="image/*,.pdf,application/pdf"
                        className="hidden"
                        onChange={(e) =>
                          handleFileSelect(menu.type, e.target.files?.[0] || null)
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-md font-semibold text-foreground flex items-center gap-2">
                  <Camera className="h-4 w-4 text-primary" />
                  Account Media
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => mediaInputRef.current?.click()}
                  disabled={uploadMediaMutation.isPending}
                  data-testid="button-add-media"
                >
                  <ImagePlus className="h-4 w-4 mr-1" />
                  Add Photos
                </Button>
                <input
                  ref={mediaInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleMediaSelect}
                />
              </div>

              {parseMediaUrls(account.mediaUrls).length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-muted-foreground mb-2">Existing Media</p>
                  <div className="grid grid-cols-3 gap-2">
                    {parseMediaUrls(account.mediaUrls).map((url, index) => (
                      <div
                        key={index}
                        className="aspect-square rounded-lg overflow-hidden bg-muted"
                        data-testid={`media-existing-${index}`}
                      >
                        <img
                          src={url}
                          alt={`Account media ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "";
                            (e.target as HTMLImageElement).className = "hidden";
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mediaFiles.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-muted-foreground mb-2">New Photos to Upload</p>
                  <div className="grid grid-cols-3 gap-2">
                    {mediaFiles.map((file, index) => (
                      <div
                        key={index}
                        className="aspect-square rounded-lg overflow-hidden bg-muted relative group"
                        data-testid={`media-new-${index}`}
                      >
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`New upload ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={() => removeMediaFile(index)}
                          className="absolute top-1 right-1 bg-background/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          data-testid={`button-remove-media-${index}`}
                        >
                          <X className="h-3 w-3 text-foreground" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button
                    className="w-full mt-3"
                    variant="secondary"
                    onClick={handleUploadMedia}
                    disabled={uploadMediaMutation.isPending}
                    data-testid="button-upload-media"
                  >
                    {uploadMediaMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload {mediaFiles.length} Photo{mediaFiles.length > 1 ? "s" : ""}
                      </>
                    )}
                  </Button>
                </div>
              )}

              {parseMediaUrls(account.mediaUrls).length === 0 && mediaFiles.length === 0 && (
                <Card className="bg-muted/50 border-dashed">
                  <CardContent className="p-4 flex flex-col items-center text-center">
                    <Image className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Add photos of the venue, bar setup, or previous menus
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="pt-4">
              <Button
                className="w-full"
                size="lg"
                disabled={!anyMenuUploaded}
                onClick={handleContinue}
                data-testid="button-continue"
              >
                {anyMenuUploaded ? (
                  <>
                    Generate Reports
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </>
                ) : (
                  "Upload at least one menu to continue"
                )}
              </Button>
              {!requiredMenusUploaded && anyMenuUploaded && (
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Some required menus are missing, but you can still generate reports
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="flex-1 overflow-auto mt-0">
          <div className="p-4">
            {visits.length > 0 ? (
              <div className="space-y-4">
                {(() => {
                  const sortedVisits = [...visits].sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return dateB - dateA;
                  });
                  const latestVisit = sortedVisits[0];
                  
                  let currentStage = 1;
                  if (latestVisit.barscanAnalysis) {
                    try {
                      const analysis = typeof latestVisit.barscanAnalysis === 'string' 
                        ? JSON.parse(latestVisit.barscanAnalysis) 
                        : latestVisit.barscanAnalysis;
                      
                      // Check _currentStage field (server-side naming convention)
                      // Use explicit check for undefined/null since _currentStage could be 0
                      if (typeof analysis._currentStage === 'number') {
                        currentStage = analysis._currentStage;
                      } else {
                        // Fallback for legacy reports without _currentStage field
                        if (analysis.brandSpotlightByCategory || analysis.brandSpotlight) currentStage = 6;
                        else if (analysis.checklist || analysis.dealStructure) currentStage = 5;
                        else if (analysis.wineDeepDive || analysis.wineAnalysis) currentStage = 4;
                        else if (analysis.opportunityMap || analysis.recommendedProducts) currentStage = 3;
                        else if (analysis.salesTactics || analysis.strategicQuestions) currentStage = 2;
                        else currentStage = 1;
                      }
                    } catch (e) {
                      currentStage = 1;
                    }
                  }

                  return (
                    <>
                      <p className="text-sm text-muted-foreground text-center mb-4">
                        {currentStage < 6 
                          ? `Stage ${currentStage} of 6 complete - Tap to continue`
                          : "All stages complete - Tap to view"
                        }
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {reportTypes.map((report) => {
                          const isLocked = report.stage > currentStage;
                          const isNextStage = report.stage === currentStage + 1;
                          
                          return (
                            <Card
                              key={report.id}
                              className={`bg-card border-border overflow-visible ${
                                isLocked 
                                  ? "opacity-50 cursor-not-allowed" 
                                  : "hover-elevate active-elevate-2 cursor-pointer"
                              } ${isNextStage ? "border-primary/50" : ""}`}
                              onClick={() => {
                                if (!isLocked) {
                                  setLocation(`/visit/${latestVisit.id}/${report.id}`);
                                }
                              }}
                              data-testid={`card-report-${report.id}`}
                            >
                              <CardContent className="p-4 flex flex-col items-center text-center relative">
                                {isLocked && (
                                  <div className="absolute top-2 right-2">
                                    <Lock className="h-3 w-3 text-muted-foreground" />
                                  </div>
                                )}
                                <div
                                  className={`w-12 h-12 rounded-xl ${isLocked ? "bg-muted" : report.color} flex items-center justify-center mb-3`}
                                >
                                  <report.icon className={`h-6 w-6 ${isLocked ? "text-muted-foreground" : "text-white"}`} />
                                </div>
                                <h3 className={`font-medium text-sm mb-1 ${isLocked ? "text-muted-foreground" : "text-foreground"}`}>
                                  {report.name}
                                </h3>
                                <p className="text-muted-foreground text-xs line-clamp-2">
                                  {isLocked ? "Complete previous stage" : report.description}
                                </p>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted mb-4" />
                <h3 className="text-foreground font-medium mb-2">No reports yet</h3>
                <p className="text-muted-foreground text-sm text-center mb-4">
                  Upload menus to generate your first report
                </p>
                <Button onClick={() => setActiveTab("new-visit")} data-testid="button-go-upload">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Menus
                </Button>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-auto mt-0">
          <div className="p-4">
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
                                  ? format(new Date(visit.createdAt), "MMM d, yyyy 'at' h:mm a")
                                  : "N/A"}
                              </span>
                              {visit.isCompleted && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs bg-green-500/10 text-green-500"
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
                          aria-label={`View visit from ${visit.createdAt ? format(new Date(visit.createdAt), "MMM d, yyyy 'at' h:mm a") : "unknown date"}`}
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
                  Start by uploading your first menu
                </p>
                <Button onClick={() => setActiveTab("new-visit")} data-testid="button-create-first-visit">
                  <Plus className="h-4 w-4 mr-2" />
                  New Visit
                </Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

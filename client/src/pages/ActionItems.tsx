import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, CheckCircle2, Circle, ClipboardList, Calendar as CalendarIcon, Building2, ChevronRight, ChevronDown, Mail, MessageSquare, CalendarDays, X, Pencil } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import type { ActionItem, Account, Visit } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type GroupMode = "none" | "account" | "month";

export default function ActionItems() {
  const [, setLocation] = useLocation();
  useAuth(); // Ensure user is authenticated
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"open" | "completed">("open");
  const [groupMode, setGroupMode] = useState<GroupMode>("none");
  
  // Edit dialog state
  const [editingItem, setEditingItem] = useState<ActionItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editDueDate, setEditDueDate] = useState("");

  const { data: actionItems = [], isLoading } = useQuery<ActionItem[]>({
    queryKey: ["/api/action-items"],
    queryFn: async () => {
      const response = await fetch("/api/action-items", {
        credentials: "include",
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  const { data: accounts = [] } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
    queryFn: async () => {
      const response = await fetch("/api/accounts");
      if (!response.ok) throw new Error("Failed to fetch accounts");
      return response.json();
    },
  });

  const { data: visits = [] } = useQuery<Visit[]>({
    queryKey: ["/api/visits"],
    queryFn: async () => {
      const response = await fetch("/api/visits", { credentials: "include" });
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
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message || "Could not update action item",
        variant: "destructive",
      });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ itemId, name, description, dueDate }: { itemId: string; name: string; description: string; dueDate: string | null }) => {
      const response = await apiRequest("PATCH", `/api/action-items/${itemId}`, {
        name,
        description,
        dueDate,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/action-items"] });
      setEditingItem(null);
      toast({
        title: "Item Updated",
        description: "Action item has been saved.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Save Failed",
        description: error.message || "Could not save action item",
        variant: "destructive",
      });
    },
  });

  const openEditDialog = (item: ActionItem) => {
    setEditingItem(item);
    setEditTitle(item.name || "");
    setEditMessage(item.description || "");
    setEditDueDate(item.dueDate ? format(new Date(item.dueDate), "yyyy-MM-dd") : "");
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    updateItemMutation.mutate({
      itemId: editingItem.id,
      name: editTitle,
      description: editMessage,
      dueDate: editDueDate || null,
    });
  };

  const openItems = actionItems.filter(item => item.status === "open");
  const completedItems = actionItems.filter(item => item.status === "complete");

  // Group items by account
  const groupByAccount = (items: ActionItem[]) => {
    const groups: Record<string, { name: string; items: ActionItem[] }> = {};
    
    items.forEach(item => {
      const accountInfo = getAccountForItem(item);
      const key = accountInfo?.id || "no-account";
      const name = accountInfo?.name || "No Linked Account";
      
      if (!groups[key]) {
        groups[key] = { name, items: [] };
      }
      groups[key].items.push(item);
    });
    
    return Object.entries(groups).sort((a, b) => {
      if (a[0] === "no-account") return 1;
      if (b[0] === "no-account") return -1;
      return a[1].name.localeCompare(b[1].name);
    });
  };

  // Group items by month
  const groupByMonth = (items: ActionItem[]) => {
    const groups: Record<string, { name: string; items: ActionItem[] }> = {};
    
    items.forEach(item => {
      const date = item.createdAt ? new Date(item.createdAt) : new Date();
      const key = format(date, "yyyy-MM");
      const name = format(date, "MMMM yyyy");
      
      if (!groups[key]) {
        groups[key] = { name, items: [] };
      }
      groups[key].items.push(item);
    });
    
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0])); // Most recent first
  };

  // Build a map of visitId -> accountId from visits
  const visitAccountMap = useMemo(() => {
    const map: Record<string, string> = {};
    visits.forEach(v => {
      if (v.id && v.accountId) {
        map[v.id] = v.accountId;
      }
    });
    return map;
  }, [visits]);

  // Get account info for an action item (via visitId -> accountId -> account)
  const getAccountForItem = (item: ActionItem) => {
    // First try direct accountId
    if (item.accountId) {
      const account = accounts.find(a => a.id === item.accountId);
      if (account) return { id: account.id, name: account.name };
    }
    // Fall back to looking up via visitId
    if (item.visitId) {
      const accountId = visitAccountMap[item.visitId];
      if (accountId) {
        const account = accounts.find(a => a.id === accountId);
        if (account) return { id: account.id, name: account.name };
      }
    }
    return null;
  };

  // Share via email - opens mailto: with subject and body
  const handleShareEmail = (item: ActionItem) => {
    const subject = encodeURIComponent(item.name || "Action Item");
    const body = encodeURIComponent(item.description || "");
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  // Share via native iOS message (Web Share API)
  const handleShareMessage = async (item: ActionItem) => {
    const shareData = {
      title: item.name || "Action Item",
      text: item.description || "",
    };
    
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // User cancelled or share failed - silently ignore
        console.log("Share cancelled or failed:", err);
      }
    } else {
      // Fallback for devices without Web Share API - use SMS link
      const body = encodeURIComponent(`${item.name || "Action Item"}: ${item.description || ""}`);
      window.location.href = `sms:?body=${body}`;
    }
  };

  const renderActionItem = (item: ActionItem) => {
    const accountInfo = getAccountForItem(item);
    
    return (
      <Collapsible key={item.id}>
        <Card
          className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden"
          data-testid={`action-item-card-${item.id}`}
        >
          <CollapsibleTrigger className="w-full p-4 text-left group">
            <div className="flex items-center gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleItemMutation.mutate({ itemId: item.id, status: item.status });
                }}
                className="flex-shrink-0"
                data-testid={`button-toggle-${item.id}`}
                disabled={toggleItemMutation.isPending}
              >
                {item.status === "complete" ? (
                  <CheckCircle2 className="h-6 w-6 text-[#22C55E]" />
                ) : (
                  <Circle className={`h-6 w-6 ${toggleItemMutation.isPending ? "text-[#4B5563]" : "text-[#6B7280] hover:text-[#0EA5E9]"} transition-colors`} />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-base truncate ${item.status === "complete" ? "line-through text-[#6B7280]" : "text-white"}`} data-testid={`text-item-name-${item.id}`}>
                  {item.name || item.description?.split('\n')[0] || "Action Item"}
                </p>
                {accountInfo && (
                  <p className="text-xs text-[#6B7280] mt-0.5 flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    {accountInfo.name}
                  </p>
                )}
              </div>
              <ChevronDown className="h-5 w-5 text-[#6B7280] flex-shrink-0 transition-transform group-data-[state=open]:rotate-180" />
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-4 pb-4 pt-0">
              <div className="pl-9">
                {item.description && (
                  <p className={`text-sm whitespace-pre-wrap mb-3 ${item.status === "complete" ? "line-through text-[#6B7280]" : "text-[#9CA3AF]"}`} data-testid={`text-item-description-${item.id}`}>
                    {item.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  {accountInfo && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/account/${accountInfo.id}`);
                      }}
                      className="text-xs text-[#0EA5E9] flex items-center gap-1 hover:underline"
                      data-testid={`link-account-${item.id}`}
                    >
                      <Building2 className="h-3 w-3" />
                      View Account
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  )}
                  {item.dueDate && (
                    <span className="text-xs text-[#6B7280] flex items-center gap-1" data-testid={`text-due-date-${item.id}`}>
                      <CalendarIcon className="h-3 w-3" />
                      Due: {format(new Date(item.dueDate), "MMM d, yyyy")}
                    </span>
                  )}
                  {item.createdAt && (
                    <span className="text-xs text-[#6B7280]" data-testid={`text-created-${item.id}`}>
                      Created {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                    </span>
                  )}
                </div>
                
                {/* Action buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditDialog(item);
                    }}
                    className="p-2 rounded-lg bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors"
                    data-testid={`button-edit-${item.id}`}
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4 text-[#9CA3AF]" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShareEmail(item);
                    }}
                    className="p-2 rounded-lg bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors"
                    data-testid={`button-share-email-${item.id}`}
                    title="Share via Email"
                  >
                    <Mail className="h-4 w-4 text-[#9CA3AF]" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShareMessage(item);
                    }}
                    className="p-2 rounded-lg bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors"
                    data-testid={`button-share-message-${item.id}`}
                    title="Share via Message"
                  >
                    <MessageSquare className="h-4 w-4 text-[#9CA3AF]" />
                  </button>
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    );
  };

  // Render items with grouping
  const renderGroupedItems = (items: ActionItem[]) => {
    if (groupMode === "none") {
      return (
        <div className="space-y-3">
          {items.map(renderActionItem)}
        </div>
      );
    }
    
    const groups = groupMode === "account" ? groupByAccount(items) : groupByMonth(items);
    
    return (
      <div className="space-y-6">
        {groups.map(([key, group]) => (
          <div key={key}>
            <div className="flex items-center gap-2 mb-3 px-1">
              {groupMode === "account" ? (
                <Building2 className="h-4 w-4 text-[#0EA5E9]" />
              ) : (
                <CalendarDays className="h-4 w-4 text-[#F59E0B]" />
              )}
              <h3 className="text-sm font-semibold text-white">{group.name}</h3>
              <span className="text-xs text-[#6B7280]">({group.items.length})</span>
            </div>
            <div className="space-y-3">
              {group.items.map(renderActionItem)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderSkeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="bg-[#1a1a1a] border-[#2a2a2a] p-4 rounded-xl">
          <div className="flex items-start gap-3">
            <Skeleton className="h-6 w-6 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <header className="bg-gradient-to-b from-[#1a1a1a] to-[#0a0a0a] px-4 pb-4 pt-6">
        <div className="flex items-center gap-3 mb-4">
          <Button
            size="icon"
            variant="ghost"
            className="text-white hover:bg-white/10"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-[#F59E0B]" />
            <h1 className="text-xl font-bold text-white">My Action Items</h1>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Circle className="h-4 w-4 text-[#6B7280]" />
              <span className="text-[#9CA3AF]">{openItems.length} Open</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
              <span className="text-[#9CA3AF]">{completedItems.length} Completed</span>
            </div>
          </div>
          
          {/* Group by toggle */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setGroupMode(groupMode === "account" ? "none" : "account")}
              className={`p-2 rounded-lg transition-colors ${groupMode === "account" ? "bg-[#0EA5E9] text-white" : "bg-[#2a2a2a] text-[#9CA3AF] hover:bg-[#3a3a3a]"}`}
              data-testid="button-group-account"
              title="Group by Account"
            >
              <Building2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setGroupMode(groupMode === "month" ? "none" : "month")}
              className={`p-2 rounded-lg transition-colors ${groupMode === "month" ? "bg-[#F59E0B] text-white" : "bg-[#2a2a2a] text-[#9CA3AF] hover:bg-[#3a3a3a]"}`}
              data-testid="button-group-month"
              title="Group by Month"
            >
              <CalendarDays className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 pb-24">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "open" | "completed")} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-1 mb-4">
            <TabsTrigger 
              value="open" 
              className="data-[state=active]:bg-[#F59E0B] data-[state=active]:text-black rounded-md"
              data-testid="tab-open"
            >
              Open ({openItems.length})
            </TabsTrigger>
            <TabsTrigger 
              value="completed" 
              className="data-[state=active]:bg-[#22C55E] data-[state=active]:text-black rounded-md"
              data-testid="tab-completed"
            >
              Completed ({completedItems.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="open" className="mt-0">
            {isLoading ? (
              renderSkeleton()
            ) : openItems.length === 0 ? (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8 rounded-xl text-center">
                <CheckCircle2 className="h-12 w-12 text-[#22C55E] mx-auto mb-3" />
                <p className="text-white font-medium mb-1">All caught up!</p>
                <p className="text-[#9CA3AF] text-sm">No open action items</p>
              </Card>
            ) : (
              <div data-testid="list-open-items">
                {renderGroupedItems(openItems)}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-0">
            {isLoading ? (
              renderSkeleton()
            ) : completedItems.length === 0 ? (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8 rounded-xl text-center">
                <ClipboardList className="h-12 w-12 text-[#6B7280] mx-auto mb-3" />
                <p className="text-white font-medium mb-1">No completed items yet</p>
                <p className="text-[#9CA3AF] text-sm">Complete your action items to see them here</p>
              </Card>
            ) : (
              <div data-testid="list-completed-items">
                {renderGroupedItems(completedItems)}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Action Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white max-w-[90vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Pencil className="h-5 w-5 text-[#F59E0B]" />
              Edit Action Item
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title" className="text-[#9CA3AF]">Title</Label>
              <Input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Action item title"
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280]"
                data-testid="input-edit-title"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-message" className="text-[#9CA3AF]">Message</Label>
              <Textarea
                id="edit-message"
                value={editMessage}
                onChange={(e) => setEditMessage(e.target.value)}
                placeholder="Action item description"
                rows={4}
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] resize-none"
                data-testid="input-edit-message"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-due-date" className="text-[#9CA3AF]">Due Date</Label>
              <Input
                id="edit-due-date"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="bg-[#0a0a0a] border-[#2a2a2a] text-white [color-scheme:dark]"
                data-testid="input-edit-due-date"
              />
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setEditingItem(null)}
                className="flex-1 border-[#2a2a2a] text-white hover:bg-[#2a2a2a]"
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={updateItemMutation.isPending}
                className="flex-1 bg-[#F59E0B] hover:bg-[#D97706] text-black"
                data-testid="button-save-edit"
              >
                {updateItemMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

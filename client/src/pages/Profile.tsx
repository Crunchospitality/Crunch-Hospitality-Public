import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { 
  Mail, 
  Building2, 
  LogOut, 
  Shield, 
  ChevronRight,
  Bug,
  CheckCircle
} from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { BugReportCategory, BugReportPriority } from "@shared/schema";

type BugReportForm = {
  title: string;
  description: string;
  category: string;
  priority: string;
};

export default function Profile() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [bugReport, setBugReport] = useState<BugReportForm>({
    title: "",
    description: "",
    category: BugReportCategory.OTHER,
    priority: BugReportPriority.MEDIUM,
  });

  const submitBugReport = useMutation({
    mutationFn: async (data: typeof bugReport) => {
      const response = await apiRequest("POST", "/api/bug-reports", data);
      return response.json();
    },
    onSuccess: () => {
      setShowSuccess(true);
      setBugReport({
        title: "",
        description: "",
        category: BugReportCategory.OTHER,
        priority: BugReportPriority.MEDIUM,
      });
      setTimeout(() => {
        setIsDialogOpen(false);
        setShowSuccess(false);
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to submit",
        description: error.message || "Please try again later.",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugReport.title.trim() || !bugReport.description.trim()) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please fill in both title and description.",
      });
      return;
    }
    submitBugReport.mutate(bugReport);
  };

  return (
    <div className="flex flex-col h-full bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10">
        <h1 className="text-2xl font-bold text-white" data-testid="text-page-title">
          Profile
        </h1>
        <p className="text-sm text-[#9CA3AF]">Account settings</p>
      </header>

      <main className="flex-1 overflow-auto ios-scroll">
        <div className="p-4 space-y-4">
          <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-6 rounded-xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-16 rounded-full bg-[#0EA5E9] flex items-center justify-center">
                <span className="text-white text-2xl font-bold">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white" data-testid="text-user-name">
                  {user?.name || "User"}
                </h2>
                <p className="text-[#9CA3AF] text-sm">{user?.companyName || "—"}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0a0a0a]">
                <Mail className="h-5 w-5 text-[#0EA5E9]" />
                <div className="flex-1">
                  <p className="text-xs text-[#6B7280]">Email</p>
                  <p className="text-white text-sm" data-testid="text-user-email">{user?.email || "—"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0a0a0a]">
                <Shield className="h-5 w-5 text-[#F59E0B]" />
                <div className="flex-1">
                  <p className="text-xs text-[#6B7280]">Role</p>
                  <p className="text-white text-sm" data-testid="text-user-role">{user?.role || "User"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0a0a0a]">
                <Building2 className="h-5 w-5 text-[#22C55E]" />
                <div className="flex-1">
                  <p className="text-xs text-[#6B7280]">Organization</p>
                  <p className="text-white text-sm" data-testid="text-user-company">{user?.companyName || "—"}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden">
            <button 
              className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
              onClick={() => {}}
              data-testid="button-app-version"
            >
              <span className="text-white">App Version</span>
              <span className="text-[#6B7280] text-sm">1.0.5</span>
            </button>
          </Card>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden cursor-pointer hover:bg-white/5 transition-colors">
                <div className="flex items-center justify-between p-4" data-testid="button-report-bug">
                  <div className="flex items-center gap-3">
                    <Bug className="h-5 w-5 text-[#EF4444]" />
                    <span className="text-white">Report a Bug</span>
                  </div>
                  <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                </div>
              </Card>
            </DialogTrigger>
            <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white max-w-md mx-4">
              {showSuccess ? (
                <div className="py-8 text-center">
                  <CheckCircle className="h-16 w-16 text-[#22C55E] mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Thank You!</h3>
                  <p className="text-[#9CA3AF]">Your report has been submitted successfully.</p>
                </div>
              ) : (
                <>
                  <DialogHeader>
                    <DialogTitle className="text-white text-xl">Report a Bug</DialogTitle>
                    <DialogDescription className="text-[#9CA3AF]">
                      Help us improve by reporting any issues you encounter.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label htmlFor="title" className="text-[#E5E5E5]">Title</Label>
                      <Input
                        id="title"
                        placeholder="Brief description of the issue"
                        value={bugReport.title}
                        onChange={(e) => setBugReport(prev => ({ ...prev, title: e.target.value }))}
                        className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280]"
                        data-testid="input-bug-title"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category" className="text-[#E5E5E5]">Feature Area</Label>
                      <Select 
                        value={bugReport.category} 
                        onValueChange={(value) => setBugReport(prev => ({ ...prev, category: value }))}
                      >
                        <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] text-white" data-testid="select-bug-category">
                          <SelectValue placeholder="Select feature area" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a1a] border-[#2a2a2a]">
                          <SelectItem value={BugReportCategory.LOGIN} className="text-white">Login</SelectItem>
                          <SelectItem value={BugReportCategory.MENU_UPLOAD} className="text-white">Menu Upload</SelectItem>
                          <SelectItem value={BugReportCategory.AI_ANALYSIS} className="text-white">AI Analysis</SelectItem>
                          <SelectItem value={BugReportCategory.REPORT_GENERATION} className="text-white">Report Generation</SelectItem>
                          <SelectItem value={BugReportCategory.BILLING} className="text-white">Billing</SelectItem>
                          <SelectItem value={BugReportCategory.USERS} className="text-white">Users</SelectItem>
                          <SelectItem value={BugReportCategory.BRANDS} className="text-white">Brands</SelectItem>
                          <SelectItem value={BugReportCategory.DASHBOARD} className="text-white">Dashboard</SelectItem>
                          <SelectItem value={BugReportCategory.OTHER} className="text-white">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="priority" className="text-[#E5E5E5]">Priority</Label>
                      <Select 
                        value={bugReport.priority} 
                        onValueChange={(value) => setBugReport(prev => ({ ...prev, priority: value }))}
                      >
                        <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] text-white" data-testid="select-bug-priority">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a1a] border-[#2a2a2a]">
                          <SelectItem value={BugReportPriority.LOW} className="text-white">Low</SelectItem>
                          <SelectItem value={BugReportPriority.MEDIUM} className="text-white">Medium</SelectItem>
                          <SelectItem value={BugReportPriority.HIGH} className="text-white">High</SelectItem>
                          <SelectItem value={BugReportPriority.CRITICAL} className="text-white">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-[#E5E5E5]">Description</Label>
                      <Textarea
                        id="description"
                        placeholder="Please describe the issue in detail. Include steps to reproduce if possible."
                        value={bugReport.description}
                        onChange={(e) => setBugReport(prev => ({ ...prev, description: e.target.value }))}
                        className="bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] min-h-[120px] resize-none"
                        data-testid="input-bug-description"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white font-semibold"
                      disabled={submitBugReport.isPending}
                      data-testid="button-submit-bug"
                    >
                      {submitBugReport.isPending ? (
                        <>
                          <IOSSpinner size="sm" color="white" className="mr-2" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Report"
                      )}
                    </Button>
                  </form>
                </>
              )}
            </DialogContent>
          </Dialog>

          <Button 
            variant="outline"
            className="w-full h-12 border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400"
            onClick={() => logout()}
            data-testid="button-logout"
          >
            <LogOut className="h-5 w-5 mr-2" />
            Sign Out
          </Button>
        </div>
      </main>
    </div>
  );
}

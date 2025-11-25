import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { User, Mail, Building2, LogOut, Shield, ChevronRight } from "lucide-react";

export default function Profile() {
  const { user, logout } = useAuth();

  return (
    <div className="flex flex-col h-screen pb-16 bg-black">
      <header className="bg-black p-4 sticky top-0 z-10">
        <h1 className="text-2xl font-bold text-white" data-testid="text-page-title">
          Profile
        </h1>
        <p className="text-sm text-[#9CA3AF]">Account settings</p>
      </header>

      <main className="flex-1 overflow-auto">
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
              <span className="text-[#6B7280] text-sm">1.0.0</span>
            </button>
          </Card>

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

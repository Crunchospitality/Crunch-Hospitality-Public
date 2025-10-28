import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User, Mail, Building2, LogOut, Bell, Shield } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Profile() {
  return (
    <div className="flex flex-col h-screen pb-16">
      <header className="bg-card border-b border-border p-4">
        <h1 className="text-xl font-bold" data-testid="text-page-title">Profile</h1>
        <p className="text-sm text-muted-foreground">Account settings</p>
      </header>

      <main className="flex-1 overflow-auto">
        <div className="p-4 space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                  JD
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="font-semibold text-lg" data-testid="text-user-name">John Davis</h2>
                <p className="text-sm text-muted-foreground">Sales Representative</p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span data-testid="text-user-email">john.davis@company.com</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span>Northeast Region</span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3">Settings</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-md hover-elevate active-elevate-2">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">Theme</span>
                </div>
                <ThemeToggle />
              </div>
              <button 
                className="flex items-center justify-between w-full p-3 rounded-md hover-elevate active-elevate-2"
                onClick={() => console.log('Notifications clicked')}
                data-testid="button-notifications"
              >
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">Notifications</span>
                </div>
              </button>
              <button 
                className="flex items-center justify-between w-full p-3 rounded-md hover-elevate active-elevate-2"
                onClick={() => console.log('Privacy clicked')}
                data-testid="button-privacy"
              >
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">Privacy & Security</span>
                </div>
              </button>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold" data-testid="text-total-visits">47</p>
                <p className="text-xs text-muted-foreground">Total Visits</p>
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-active-accounts">23</p>
                <p className="text-xs text-muted-foreground">Active Accounts</p>
              </div>
            </div>
          </Card>

          <Button 
            variant="outline" 
            className="w-full" 
            onClick={() => console.log('Logout clicked')}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Log Out
          </Button>
        </div>
      </main>
    </div>
  );
}

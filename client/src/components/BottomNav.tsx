import { Building2, Upload, FileText, Settings } from "lucide-react";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";

export default function BottomNav() {
  const [location] = useWouterLocation();
  const { user } = useAuth();

  const baseNavItems = [
    { icon: Building2, label: "Accounts", path: "/" },
    { icon: Upload, label: "Upload", path: "/upload" },
    { icon: FileText, label: "Documents", path: "/documents" },
  ];

  // Add admin tools for admin users
  const navItems = user?.role === 'Admin' 
    ? [...baseNavItems, { icon: Settings, label: "Admin", path: "/admin" }]
    : baseNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full hover-elevate active-elevate-2 rounded-md transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "fill-current" : ""}`} />
              <span className="text-xs mt-1 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

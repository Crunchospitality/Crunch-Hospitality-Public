import { Home, Building2, FolderOpen, Tag, Newspaper, User, Settings } from "lucide-react";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";

export default function BottomNav() {
  const [location] = useWouterLocation();
  const { user } = useAuth();

  const navItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Building2, label: "Accounts", path: "/accounts" },
    { icon: FolderOpen, label: "Library", path: "/brand-library" },
    { icon: Tag, label: "Brands", path: "/brands" },
    { icon: Newspaper, label: "News", path: "/news" },
    { icon: User, label: "Profile", path: "/profile" },
  ];

  // Add admin tools for admin users (replaces Profile)
  if (user?.role === 'Admin') {
    navItems[navItems.length - 1] = { icon: Settings, label: "Admin", path: "/admin" };
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50">
      <div className="flex items-center justify-around h-16 px-1 safe-area-bottom">
        {navItems.map((item) => {
          const Icon = item.icon;
          // Home is only active on exact "/" path
          // Accounts is active for /accounts and /account/:id paths
          const isActive = 
            (item.path === "/" && location === "/") ||
            (item.path === "/accounts" && (location === "/accounts" || location.startsWith("/account/"))) ||
            (item.path !== "/" && item.path !== "/accounts" && location === item.path);
          
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full rounded-lg transition-colors py-1 ${
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[9px] mt-0.5 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

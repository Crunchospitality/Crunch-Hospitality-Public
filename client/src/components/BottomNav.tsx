import { Home, Building2, FolderOpen, Tag, Newspaper, User, Settings } from "lucide-react";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useHapticFeedback } from "@/hooks/use-haptic-feedback";

export default function BottomNav() {
  const [location] = useWouterLocation();
  const { user } = useAuth();
  const { selectionTap } = useHapticFeedback();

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
    <nav className="flex-shrink-0 bg-background border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = 
            (item.path === "/" && location === "/") ||
            (item.path === "/accounts" && (location === "/accounts" || location.startsWith("/account/"))) ||
            (item.path !== "/" && item.path !== "/accounts" && location === item.path);
          
          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={selectionTap}
              className={`flex flex-col items-center justify-center flex-1 h-full min-h-[56px] rounded-lg transition-all duration-150 py-1 ios-tap-highlight ios-no-select ${
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon className={`h-6 w-6 flex-shrink-0 transition-transform duration-150 ${isActive ? "scale-110" : ""}`} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] mt-1 font-medium whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

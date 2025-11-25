import { Building2, Upload, Lightbulb, BookOpen, User, Settings } from "lucide-react";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";

export default function BottomNav() {
  const [location] = useWouterLocation();
  const { user } = useAuth();

  const navItems = [
    { icon: Building2, label: "Accounts", path: "/" },
    { icon: Upload, label: "Upload", path: "/upload" },
    { icon: Lightbulb, label: "Pitch", path: "/summary" },
    { icon: BookOpen, label: "Library", path: "/documents" },
    { icon: User, label: "Profile", path: "/profile" },
  ];

  // Add admin tools for admin users (replaces Profile)
  if (user?.role === 'Admin') {
    navItems[4] = { icon: Settings, label: "Admin", path: "/admin" };
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-black border-t border-[#1a1a1a] z-50 safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path || 
            (item.path === "/summary" && location.startsWith("/visit"));
          
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full rounded-lg transition-colors py-1 ${
                isActive 
                  ? "text-[#0EA5E9]" 
                  : "text-[#6B7280] hover:text-[#9CA3AF]"
              }`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon className="h-6 w-6" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

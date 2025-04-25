import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import {
  Home,
  Users,
  GitBranch,
  File,
  BarChart2,
  UserCog,
  LogOut,
  ChevronRight,
  X,
} from "lucide-react";

interface SidebarProps {
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export function Sidebar({ isMobileOpen, setIsMobileOpen }: SidebarProps) {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  const isActive = (path: string) => {
    return location === path;
  };

  const baseNavItems = [
    { path: "/", label: "Dashboard", icon: <Home className="mr-3 h-5 w-5" /> },
    {
      path: "/beneficiaries",
      label: "Beneficiaries",
      icon: <Users className="mr-3 h-5 w-5" />,
    },
    {
      path: "/schemes",
      label: "Schemes",
      icon: <GitBranch className="mr-3 h-5 w-5" />,
    },
    {
      path: "/sanctions",
      label: "Sanctions",
      icon: <File className="mr-3 h-5 w-5" />,
    },
    {
      path: "/reports",
      label: "Reports",
      icon: <BarChart2 className="mr-3 h-5 w-5" />,
    },
  ];
  
  // Only show Users tab for admin users
  const navItems = user?.role === "admin" 
    ? [...baseNavItems, 
        {
          path: "/users",
          label: "Users",
          icon: <UserCog className="mr-3 h-5 w-5" />,
        }
      ] 
    : baseNavItems;

  const closeSidebar = () => {
    setIsMobileOpen(false);
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user || !user.fullName) return "?";
    return user.fullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <>
      {/* Mobile sidebar backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-20 bg-gray-800 bg-opacity-75 transition-opacity md:hidden",
          isMobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <div
        className={cn(
          "bg-sidebar fixed inset-y-0 left-0 z-30 w-64 flex flex-col transform transition-transform duration-200 ease-in-out",
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
          <div className="flex items-center space-x-2">
            <div className="flex-shrink-0 w-7 h-7 rounded-md bg-primary/20 flex items-center justify-center">
              <ChevronRight className="h-5 w-5 text-primary" />
            </div>
            <span className="text-lg font-semibold text-sidebar-foreground">
              Scheme Manager
            </span>
          </div>
          <button
            onClick={closeSidebar}
            className="md:hidden text-gray-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 px-2 flex-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <a
                className={cn(
                  "group flex items-center px-2 py-2 text-base font-medium rounded-md mb-1",
                  isActive(item.path)
                    ? "bg-sidebar-accent text-sidebar-foreground"
                    : "text-gray-300 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                )}
                onClick={() => setIsMobileOpen(false)}
              >
                {item.icon}
                {item.label}
              </a>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary font-semibold">
                {getUserInitials()}
              </div>
            </div>
            <div className="ml-3">
              <div className="text-sm font-medium text-white">
                {user?.fullName}
              </div>
              <div className="text-xs font-medium text-gray-300">
                {user?.role === "admin" ? "Administrator" : "Staff"}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="ml-auto bg-sidebar-accent hover:bg-sidebar-accent/70 rounded-full p-1"
              title="Logout"
            >
              <LogOut className="h-4 w-4 text-gray-300" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

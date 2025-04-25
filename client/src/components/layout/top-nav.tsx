import { Menu, Bell } from "lucide-react";
import { useLocation } from "wouter";

interface TopNavProps {
  setIsMobileOpen: (open: boolean) => void;
}

export function TopNav({ setIsMobileOpen }: TopNavProps) {
  const [location] = useLocation();

  const getPageTitle = () => {
    const pathMap: Record<string, string> = {
      "/": "Dashboard",
      "/beneficiaries": "Beneficiaries",
      "/schemes": "Schemes",
      "/sanctions": "Sanctions",
      "/reports": "Reports",
      "/users": "Users",
    };

    return pathMap[location] || "Page Not Found";
  };

  return (
    <header className="bg-white shadow-sm">
      <div className="px-4 py-3 flex justify-between items-center">
        <button
          onClick={() => setIsMobileOpen(true)}
          className="md:hidden text-gray-600 hover:text-gray-900"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex-1 md:flex-none flex justify-center md:justify-start">
          <h1 className="text-xl font-semibold text-gray-800 md:ml-2">
            {getPageTitle()}
          </h1>
        </div>
        <div className="flex items-center">
          <div className="relative">
            <button className="p-1 text-gray-400 hover:text-gray-500 focus:outline-none">
              <Bell className="h-5 w-5" />
            </button>
            <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-red-500"></span>
          </div>
        </div>
      </div>
    </header>
  );
}

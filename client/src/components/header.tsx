import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Scale, LogOut, User, Database, BarChart3, HelpCircle } from "lucide-react";
import { Link, useLocation } from "wouter";

export function Header() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();

  const handleLogout = async () => {
    try {    
      await apiRequest("POST", "/api/auth/logout");
      // Clear all cached data and force re-authentication
      queryClient.clear();
      // Force a refetch of auth status which will redirect to login
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, clear local cache and redirect
      queryClient.clear();
      window.location.reload();
    }
  };

  const isActive = (path: string) => {
    if (path === "/" && (location === "/" || location === "/database")) return true;
    return location === path;
  };

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Logo - Compact */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <Scale className="w-7 h-7 text-legal-primary" />
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold text-gray-900">Agents</h1>
              <p className="text-xs text-gray-600">Base de données</p>
            </div>
          </div>

          {/* Navigation - Centered */}
          <nav className="flex-1 flex items-center justify-center">
            <div className="flex items-center space-x-6">
              <Link href="/database">
                <Button 
                  variant={isActive("/") ? "default" : "ghost"} 
                  size="sm"
                  className="flex items-center space-x-2 h-8 px-4"
                >
                  <Database className="w-4 h-4" />
                  <span>Répertoire des agents</span>
                </Button>
              </Link>
              <Link href="/statistics">
                <Button 
                  variant={isActive("/statistics") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center space-x-2 h-8 px-4"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Statistiques</span>
                </Button>
              </Link>
              <Link href="/help">
                <Button 
                  variant={isActive("/help") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center space-x-2 h-8 px-4"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Aide</span>
                </Button>
              </Link>
            </div>
          </nav>

          {/* User Info - Compact */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <Link href="/profil">
              <div className="flex items-center space-x-2 bg-gray-50 hover:bg-gray-100 rounded-lg px-2 py-1.5 cursor-pointer transition-colors">
                <div className="flex items-center justify-center w-7 h-7 bg-legal-primary text-white rounded-full">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="text-left hidden lg:block">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-medium text-gray-900 text-xs">
                      {user?.firstName} {user?.lastName}
                    </span>
                    <Badge variant="secondary" className="text-xs px-1.5 py-0">
                      #{user?.barreauNumber}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-600">{user?.email}</p>
                </div>
              </div>
            </Link>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="flex items-center space-x-1 h-8 px-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs">Déconnexion</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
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
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">
            <Scale className="w-8 h-8 text-legal-primary" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">BD Agents Québec</h1>
              <p className="text-sm text-gray-600">Base de données professionnelle</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center space-x-2 mx-8">
            <Link href="/database">
              <Button 
                variant={isActive("/") ? "default" : "ghost"} 
                className="flex items-center space-x-2 h-9 px-4"
              >
                <Database className="w-4 h-4" />
                <span>Base de données</span>
              </Button>
            </Link>
            <Link href="/statistiques">
              <Button 
                variant={isActive("/statistiques") ? "default" : "ghost"}
                className="flex items-center space-x-2 h-9 px-4"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Statistiques</span>
              </Button>
            </Link>
            <Link href="/aide">
              <Button 
                variant={isActive("/aide") ? "default" : "ghost"}
                className="flex items-center space-x-2 h-9 px-4"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Aide</span>
              </Button>
            </Link>
          </nav>

          {/* User Info */}
          <div className="flex items-center space-x-4 min-w-0 flex-shrink-0">
            <div className="flex items-center space-x-3 bg-gray-50 rounded-lg px-4 py-2 border">
              <div className="flex items-center justify-center w-9 h-9 bg-legal-primary text-white rounded-full flex-shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-gray-900 text-sm truncate">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <Badge variant="secondary" className="text-xs px-2 py-0.5 flex-shrink-0">
                    #{user?.barreauNumber}
                  </Badge>
                </div>
                <p className="text-xs text-gray-600 truncate">{user?.email}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="flex items-center space-x-2 h-9 px-3 flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Déconnexion</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
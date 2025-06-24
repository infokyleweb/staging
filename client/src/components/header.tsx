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
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <Scale className="w-8 h-8 text-legal-primary" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">BD Agents Québec</h1>
              <p className="text-sm text-gray-600">Base de données professionnelle</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center space-x-6">
            <Link href="/database">
              <Button 
                variant={isActive("/") ? "default" : "ghost"} 
                className="flex items-center space-x-2"
              >
                <Database className="w-4 h-4" />
                <span>Base de données</span>
              </Button>
            </Link>
            <Link href="/statistiques">
              <Button 
                variant={isActive("/statistiques") ? "default" : "ghost"}
                className="flex items-center space-x-2"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Statistiques</span>
              </Button>
            </Link>
            <Link href="/aide">
              <Button 
                variant={isActive("/aide") ? "default" : "ghost"}
                className="flex items-center space-x-2"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Aide</span>
              </Button>
            </Link>
          </nav>

          {/* User Info */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-3 bg-gray-50 rounded-lg px-3 py-2">
              <div className="flex items-center justify-center w-8 h-8 bg-legal-primary text-white rounded-full">
                <User className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-gray-900 text-sm">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                    #{user?.barreauNumber}
                  </Badge>
                </div>
                <p className="text-xs text-gray-600">{user?.email}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="flex items-center space-x-1.5 h-8"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="text-xs">Déconnexion</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { NotificationBell } from "@/components/notification-bell";
import { feedbackTriggerStore } from "@/hooks/useFeedbackTrigger";
import { LogoutPopup } from "@/components/logout-popup";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Scale, LogOut, User, Database, BarChart3, HelpCircle, Shield, Menu, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";

export function Header() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);

  const handleLogout = async () => {
    setShowLogoutPopup(true);
  };

  const actualLogout = async () => {
    try {    
      await apiRequest("POST", "/api/auth/logout");
      // Clear cookies manually
      document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      // Clear all cached data and force re-authentication
      queryClient.clear();
      // Force a refetch of auth status which will redirect to login
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, clear local cache and cookies
      document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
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
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo - Mobile optimized */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <Scale className="w-6 h-6 sm:w-7 sm:h-7 text-legal-primary" />
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold text-gray-900">Agents</h1>
              <p className="text-xs text-gray-600">Base de données</p>
            </div>
            <div className="sm:hidden">
              <h1 className="text-base font-bold text-gray-900">Agents</h1>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link href="/database">
              <Button 
                variant={isActive("/") ? "default" : "ghost"} 
                size="sm"
                className="flex items-center space-x-1.5 h-8 px-3"
              >
                <Database className="w-4 h-4" />
                <span>Base de données</span>
              </Button>
            </Link>
            <Link href="/statistiques">
              <Button 
                variant={isActive("/statistiques") ? "default" : "ghost"}
                size="sm"
                className="flex items-center space-x-1.5 h-8 px-3"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Statistiques</span>
              </Button>
            </Link>
            {(user?.email === "test@avocat.ca" || user?.email === "admin@agents.ca") && (
              <Link href="/admin">
                <Button 
                  variant={isActive("/admin") ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center space-x-1.5 h-8 px-3"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin</span>
                </Button>
              </Link>
            )}
            <Link href="/aide">
              <Button 
                variant={isActive("/aide") ? "default" : "ghost"}
                size="sm"
                className="flex items-center space-x-1.5 h-8 px-3"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Aide</span>
              </Button>
            </Link>
          </nav>

          {/* Mobile Navigation */}
          <div className="md:hidden flex items-center space-x-2">
            <NotificationBell />
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="p-2"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64">
                <div className="flex flex-col space-y-4 mt-6">
                  <Link href="/database" onClick={() => setIsMobileMenuOpen(false)}>
                    <Button 
                      variant={isActive("/") ? "default" : "ghost"} 
                      size="sm"
                      className="w-full justify-start space-x-2"
                    >
                      <Database className="w-4 h-4" />
                      <span>Base de données</span>
                    </Button>
                  </Link>
                  <Link href="/statistiques" onClick={() => setIsMobileMenuOpen(false)}>
                    <Button 
                      variant={isActive("/statistiques") ? "default" : "ghost"}
                      size="sm"
                      className="w-full justify-start space-x-2"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>Statistiques</span>
                    </Button>
                  </Link>
                  {(user?.email === "test@avocat.ca" || user?.email === "admin@agents.ca") && (
                    <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)}>
                      <Button 
                        variant={isActive("/admin") ? "default" : "ghost"}
                        size="sm"
                        className="w-full justify-start space-x-2"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Admin</span>
                      </Button>
                    </Link>
                  )}
                  <Link href="/aide" onClick={() => setIsMobileMenuOpen(false)}>
                    <Button 
                      variant={isActive("/aide") ? "default" : "ghost"}
                      size="sm"
                      className="w-full justify-start space-x-2"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>Aide</span>
                    </Button>
                  </Link>
                  
                  {/* Mobile User Profile */}
                  <div className="border-t pt-4 mt-4">
                    <Link href="/profil" onClick={() => setIsMobileMenuOpen(false)}>
                      <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors">
                        <div className="w-8 h-8 bg-legal-primary text-white rounded-full flex items-center justify-center text-sm font-medium">
                          {user?.firstName?.[0] || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {user?.firstName} {user?.lastName}
                          </p>
                          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                        </div>
                      </div>
                    </Link>
                    
                    <Button 
                      variant="ghost" 
                      onClick={handleLogout}
                      className="w-full justify-start space-x-2 mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Déconnexion</span>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop User Info */}
          <div className="hidden md:flex items-center space-x-2 flex-shrink-0">
            <NotificationBell />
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
              <span className="hidden lg:inline text-xs">Déconnexion</span>
            </Button>
          </div>
        </div>
      </div>
      
      <LogoutPopup 
        isOpen={showLogoutPopup}
        onClose={() => setShowLogoutPopup(false)}
        onConfirm={actualLogout}
      />
    </header>
  );
}
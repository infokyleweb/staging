import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StagingBanner } from "@/components/StagingBanner";
import { StagingControls } from "@/components/StagingControls";
import { useAuth } from "@/hooks/useAuth";
import DatabasePage from "@/pages/database";
import StatisticsPage from "@/pages/statistics";
import HelpPage from "@/pages/help";
import ProfilePage from "@/pages/profile";
import AdminPage from "@/pages/admin";
import LoginPage from "@/pages/login";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center">
        <div className="text-white text-lg">Chargement...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <>
      <StagingBanner />
      <Switch>
        <Route path="/" component={DatabasePage} />
        <Route path="/database" component={DatabasePage} />
        <Route path="/statistiques" component={StatisticsPage} />
        <Route path="/aide" component={HelpPage} />
        <Route path="/profil" component={ProfilePage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
      <StagingControls />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

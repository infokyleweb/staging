import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Eye, Users, FileText, Database, Refresh } from "lucide-react";

interface StagingData {
  environment: string;
  status: string;
  data: {
    officers: number;
    lawyers: number;
  };
  lastReset: string;
}

export function StagingPreview() {
  const [isOpen, setIsOpen] = useState(false);
  const [stagingData, setStagingData] = useState<StagingData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchStagingData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/staging/status');
      const data = await response.json();
      setStagingData(data);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de charger les données de staging",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStagingData();
    }
  }, [isOpen]);

  const openStagingInNewTab = () => {
    // Open current URL in new tab with staging parameter
    const currentUrl = window.location.href;
    const stagingUrl = `${currentUrl}?staging=true`;
    window.open(stagingUrl, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="bg-green-100 dark:bg-green-900/20 hover:bg-green-200 dark:hover:bg-green-900/40 border-green-300 dark:border-green-700"
        >
          <Eye className="h-4 w-4 mr-2" />
          Aperçu Staging
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Database className="h-5 w-5" />
            <span>Aperçu de l'Environnement de Staging</span>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              Actif
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Status Overview */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold">Agents</h3>
              </div>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                {stagingData?.data.officers || 0}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Agents de test disponibles
              </p>
            </div>
            
            <div className="p-4 border rounded-lg bg-purple-50 dark:bg-purple-900/20">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-purple-600" />
                <h3 className="font-semibold">Avocats</h3>
              </div>
              <p className="text-2xl font-bold text-purple-600 mt-1">
                {stagingData?.data.lawyers || 0}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Comptes de test configurés
              </p>
            </div>
          </div>

          {/* Test Accounts */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Comptes de Test</h3>
            <div className="space-y-2">
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Administrateur Staging</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">staging-admin@agents.ca</p>
                  </div>
                  <Badge variant="outline" className="border-amber-300">Admin</Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">Mot de passe: staging123</p>
              </div>
              
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Avocat de Test</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">test-lawyer@agents.ca</p>
                  </div>
                  <Badge variant="outline" className="border-blue-300">Avocat</Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">Mot de passe: staging123</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Actions Rapides</h3>
            <div className="flex space-x-2">
              <Button
                onClick={openStagingInNewTab}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Eye className="h-4 w-4 mr-2" />
                Ouvrir Staging (Nouvel Onglet)
              </Button>
              
              <Button
                onClick={fetchStagingData}
                disabled={isLoading}
                variant="outline"
              >
                {isLoading && <Refresh className="h-4 w-4 mr-2 animate-spin" />}
                {isLoading ? "Actualisation..." : "Actualiser"}
              </Button>
            </div>
          </div>

          {/* Environment Info */}
          {stagingData && (
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Environnement:</strong> {stagingData.environment}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Statut:</strong> {stagingData.status}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Dernière réinitialisation:</strong> {new Date(stagingData.lastReset).toLocaleString('fr-CA')}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
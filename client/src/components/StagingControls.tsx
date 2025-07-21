import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { RefreshCw, Database, TestTube } from "lucide-react";

export function StagingControls() {
  const [isResetting, setIsResetting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  // Show controls if staging features are enabled (for demo purposes, always show in development)  
  const isStaging = import.meta.env.NODE_ENV === 'staging' || import.meta.env.DEV;
  
  if (!isStaging) {
    return null;
  }

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const response = await fetch('/api/staging/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        toast({
          title: "Environnement réinitialisé",
          description: "Les données de staging ont été remises à zéro avec succès",
        });
        setIsOpen(false);
        // Refresh the page to load new data
        setTimeout(() => window.location.reload(), 1000);
      } else {
        throw new Error('Failed to reset staging environment');
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de réinitialiser l'environnement de staging",
        variant: "destructive",
      });
    } finally {
      setIsResetting(false);
    }
  };

  const checkStatus = async () => {
    try {
      const response = await fetch('/api/staging/status');
      const data = await response.json();
      
      toast({
        title: "Statut de l'environnement",
        description: `${data.data.officers} agents, ${data.data.lawyers} avocats`,
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de récupérer le statut",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="flex flex-col space-y-2">
        <Button
          size="sm"
          variant="outline"
          onClick={checkStatus}
          className="bg-blue-100 dark:bg-blue-900/20 hover:bg-blue-200 dark:hover:bg-blue-900/40 border-blue-300 dark:border-blue-700"
        >
          <Database className="h-4 w-4 mr-2" />
          Statut
        </Button>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              variant="outline"
              className="bg-amber-100 dark:bg-amber-900/20 hover:bg-amber-200 dark:hover:bg-amber-900/40 border-amber-300 dark:border-amber-700"
            >
              <TestTube className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Réinitialiser l'environnement de staging</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Cette action va supprimer toutes les données de test et les remplacer par les données par défaut.
              </p>
              <div className="flex space-x-2">
                <Button
                  onClick={handleReset}
                  disabled={isResetting}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isResetting && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                  {isResetting ? "Réinitialisation..." : "Confirmer la réinitialisation"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                  disabled={isResetting}
                >
                  Annuler
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
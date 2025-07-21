import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Eye, UserPlus, Users } from "lucide-react";
import { useLocation } from "wouter";

interface DuplicateOfficerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  duplicateCheck: {
    exists: boolean;
    exactMatch?: {
      id: number;
      name: string;
      matricule: string;
      department: string;
      division: string;
    };
    similarOfficers?: Array<{
      id: number;
      name: string;
      matricule: string;
      department: string;
      division: string;
    }>;
  } | null;
  onProceedAnyway: () => void;
}

export function DuplicateOfficerDialog({ 
  isOpen, 
  onClose, 
  duplicateCheck, 
  onProceedAnyway 
}: DuplicateOfficerDialogProps) {
  const [, setLocation] = useLocation();

  if (!duplicateCheck?.exists) return null;

  const handleViewProfile = (officerId: number) => {
    onClose();
    // Navigate to the officers page and trigger profile view
    setLocation(`/database`);
    // In a real implementation, you could use URL parameters to auto-open the profile
    // or emit an event to open the profile modal
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <span>Agent Potentiellement Existant</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {duplicateCheck.exactMatch && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <h3 className="font-semibold text-red-800 dark:text-red-200">
                  Matricule Déjà Existant
                </h3>
              </div>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{duplicateCheck.exactMatch.name}</CardTitle>
                  <CardDescription>
                    <Badge variant="outline" className="mr-2">
                      {duplicateCheck.exactMatch.matricule}
                    </Badge>
                    {duplicateCheck.exactMatch.department}
                    {duplicateCheck.exactMatch.division && ` - ${duplicateCheck.exactMatch.division}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleViewProfile(duplicateCheck.exactMatch!.id)}
                      variant="outline"
                      size="sm"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Voir le Profil
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <p className="text-sm text-red-700 dark:text-red-300 mt-3">
                <strong>Un agent avec ce matricule existe déjà.</strong> Les matricules doivent être uniques. 
                Vérifiez le profil existant ou contactez l'administrateur si il s'agit d'une erreur.
              </p>
            </div>
          )}

          {duplicateCheck.similarOfficers && duplicateCheck.similarOfficers.length > 0 && (
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <Users className="h-5 w-5 text-amber-600" />
                <h3 className="font-semibold text-amber-800 dark:text-amber-200">
                  Agents Similaires Trouvés
                </h3>
              </div>

              <div className="space-y-3">
                {duplicateCheck.similarOfficers.map((officer) => (
                  <Card key={officer.id}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">{officer.name}</CardTitle>
                      <CardDescription>
                        <Badge variant="outline" className="mr-2">
                          {officer.matricule}
                        </Badge>
                        {officer.department}
                        {officer.division && ` - ${officer.division}`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        onClick={() => handleViewProfile(officer.id)}
                        variant="outline"
                        size="sm"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Voir le Profil
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <p className="text-sm text-amber-700 dark:text-amber-300 mt-3">
                Ces agents ont des noms similaires. Vérifiez si l'un d'eux correspond à l'agent que vous souhaitez ajouter.
              </p>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            
            <div className="space-x-2">
              {!duplicateCheck.exactMatch && (
                <Button 
                  onClick={onProceedAnyway}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Ajouter Quand Même
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  UserPlus, 
  Eye, 
  MessageSquare, 
  FileText, 
  Calendar,
  Building2,
  Shield,
  AlertTriangle,
  X,
  Clock
} from "lucide-react";
import { OfficerWithStats } from "@/lib/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";

interface OfficerProfilePreviewProps {
  officer: OfficerWithStats;
  isOpen: boolean;
  onClose: () => void;
  onViewProfile: (officer: OfficerWithStats) => void;
  position: { x: number; y: number };
}

export function OfficerProfilePreview({ 
  officer, 
  isOpen, 
  onClose, 
  onViewProfile,
  position 
}: OfficerProfilePreviewProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const followMutation = useMutation({
    mutationFn: async ({ notes }: { notes?: string }) => {
      return apiRequest(`/api/officers/${officer.id}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Agent ajouté",
        description: "L'agent a été ajouté à votre liste de suivi.",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter l'agent à votre liste de suivi.",
        variant: "destructive",
      });
    },
  });

  const handleFollowOfficer = () => {
    const notes = prompt(`Ajouter "${officer.firstName} ${officer.lastName}" à votre liste d'agents à suivre.\n\nNotes professionnelles (optionnel):`);
    if (notes !== null) {
      followMutation.mutate({ notes: notes || undefined });
    }
  };

  const handleAddComment = () => {
    // This would open a comment modal - for now we'll show a toast
    toast({
      title: "Fonction à venir",
      description: "L'ajout de commentaires sera disponible prochainement.",
    });
  };

  if (!isOpen) return null;

  const cardStyle = {
    position: 'fixed' as const,
    left: `${position.x}px`,
    top: `${position.y}px`,
    zIndex: 1000,
    minWidth: '400px',
    maxWidth: '500px',
    transform: position.x > window.innerWidth / 2 ? 'translateX(-100%)' : 'none',
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/20 z-999"
        onClick={onClose}
      />
      
      {/* Preview Card */}
      <Card className="shadow-xl border-2" style={cardStyle}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full">
                <Shield className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {officer.firstName} {officer.lastName}
                </CardTitle>
                <CardDescription className="flex items-center space-x-2">
                  <span>{officer.matricule}</span>
                  <Separator orientation="vertical" className="h-3" />
                  <span className="flex items-center">
                    <Building2 className="w-3 h-3 mr-1" />
                    {officer.department}
                  </span>
                </CardDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Status Badges */}
          <div className="flex flex-wrap gap-2">
            {officer.rank && (
              <Badge variant="outline" className="text-xs">
                {officer.rank}
              </Badge>
            )}
            <Badge 
              variant={
                officer.tqeCertified 
                  ? (officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() ? "destructive" : "default")
                  : "secondary"
              }
              className="text-xs"
            >
              TQE: {officer.tqeCertified ? "Certifié" : "Non certifié"}
              {officer.tqeCertified && officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() && " (Expirée)"}
            </Badge>
            {officer.totalComments > 5 && (
              <Badge variant="destructive" className="text-xs">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Signalé
              </Badge>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4 py-3 bg-gray-50 rounded-lg px-3">
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">{officer.totalCases}</div>
              <div className="text-xs text-gray-600">Dossiers</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">{officer.totalComments}</div>
              <div className="text-xs text-gray-600">Commentaires</div>
            </div>
          </div>

          {/* Last Activity */}
          {officer.lastActivity && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>
                Dernière activité: {formatDate(new Date(officer.lastActivity), "d MMM yyyy", { locale: fr })}
              </span>
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleFollowOfficer}
              disabled={followMutation.isPending}
              className="text-green-600 border-green-600 hover:bg-green-50"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Suivre
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onViewProfile(officer);
                onClose();
              }}
            >
              <Eye className="w-4 h-4 mr-2" />
              Profil complet
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddComment}
              className="text-orange-600 border-orange-600 hover:bg-orange-50"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Commenter
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({
                  title: "Fonction à venir",
                  description: "La visualisation des documents sera disponible prochainement.",
                });
              }}
            >
              <FileText className="w-4 h-4 mr-2" />
              Documents
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
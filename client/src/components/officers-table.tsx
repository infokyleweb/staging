import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, FileText, ArrowUpDown, List, Grid, UserPlus, Info, Bookmark, ChevronUp, ChevronDown } from "lucide-react";
import { OfficerWithStats } from "@/lib/types";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { EditOfficerModal } from "./edit-officer-modal";
import { OfficerProfilePreview } from "./officer-profile-preview";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import * as React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface OfficersTableProps {
  officers: OfficerWithStats[];
  onViewOfficer: (officer: OfficerWithStats) => void;
  onViewDocuments: (officer: OfficerWithStats) => void;
  isLoading: boolean;
  sortBy: 'name' | 'department' | 'rank' | 'cases' | 'comments' | 'lastActivity' | 'tqe';
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: 'name' | 'department' | 'rank' | 'cases' | 'comments' | 'lastActivity' | 'tqe') => void;
}

export function OfficersTable({ officers, onViewOfficer, onViewDocuments, isLoading, sortBy, sortOrder, onSortChange }: OfficersTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [previewOfficer, setPreviewOfficer] = useState<OfficerWithStats | null>(null);
  const [previewPosition, setPreviewPosition] = useState({ x: 0, y: 0 });
  const [followedOfficers, setFollowedOfficers] = useState<number[]>([]);

  // Fetch followed officers to show which ones are bookmarked
  const { data: statisticsData, refetch: refetchStatistics } = useQuery({
    queryKey: ["/api/statistics"],
    queryFn: () => fetch("/api/statistics").then(res => res.json()),
  });

  // Update followed officers when statistics data changes
  React.useEffect(() => {
    if (statisticsData?.agentsToFollow) {
      const followedIds = statisticsData.agentsToFollow.map((agent: any) => agent.officerId);
      setFollowedOfficers(followedIds);
    }
  }, [statisticsData]);

  const followMutation = useMutation({
    mutationFn: async ({ officerId, notes }: { officerId: number; notes?: string }) => {
      return apiRequest('POST', `/api/officers/${officerId}/follow`, { notes });
    },
    onSuccess: () => {
      // Invalider et refetch les statistics pour synchroniser
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      queryClient.refetchQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Agent ajouté",
        description: "L'agent a été ajouté à votre liste de suivi.",
      });
    },
    onError: (error: any) => {
      // Forcer la synchronisation en cas d'erreur
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      queryClient.refetchQueries({ queryKey: ["/api/statistics"] });
      const message = error?.message || "Impossible d'ajouter l'agent à votre liste de suivi.";
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
    },
  });

  const handlePingOfficer = (officer: OfficerWithStats) => {
    const notes = prompt(`Ajouter "${officer.firstName} ${officer.lastName}" à votre liste d'agents à suivre.\n\nNotes professionnelles (optionnel):`);
    if (notes !== null) {
      followMutation.mutate({ 
        officerId: officer.id, 
        notes: notes || `Agent ${officer.department} - Ajouté depuis le répertoire` 
      });
    }
  };

  const handleBookmarkOfficer = (officer: OfficerWithStats, event: React.MouseEvent) => {
    event.stopPropagation();
    
    const isFollowed = followedOfficers.includes(officer.id);
    
    if (isFollowed) {
      unfollowMutation.mutate(officer.id);
    } else {
      followMutation.mutate({ 
        officerId: officer.id, 
        notes: `Agent ${officer.department} - Ajouté via signet` 
      });
    }
  };

  const unfollowMutation = useMutation({
    mutationFn: async (officerId: number) => {
      return apiRequest('POST', "/api/officers/unfollow", { officerId });
    },
    onSuccess: () => {
      // Invalider et refetch les statistics pour synchroniser
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      queryClient.refetchQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Agent retiré",
        description: "L'agent a été retiré de votre liste de suivi.",
      });
    },
    onError: (error: any) => {
      // Forcer la synchronisation en cas d'erreur
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      queryClient.refetchQueries({ queryKey: ["/api/statistics"] });
      const message = error?.message || "Impossible de retirer l'agent de votre liste de suivi.";
      toast({
        title: "Erreur",
        description: message,
        variant: "destructive",
      });
    }
  });

  const handleShowPreview = (officer: OfficerWithStats, event: React.MouseEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPreviewPosition({
      x: rect.right + 10,
      y: rect.top
    });
    setPreviewOfficer(officer);
  };

  const handleClosePreview = () => {
    setPreviewOfficer(null);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-4 bg-gray-200 rounded w-4/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 pb-8">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-3 sm:px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">Profils d'Agents</h3>
                <Badge variant="outline" className="text-xs">
                  {officers.length} agents
                </Badge>
              </div>
            </div>
            
            {/* Sort Controls - Always Visible */}
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-300 shadow-sm">
              <span className="text-gray-700 font-medium text-sm">Trier par:</span>
              <Select value={sortBy} onValueChange={onSortChange}>
                <SelectTrigger className="w-[150px] h-9 bg-white border-gray-300">
                  <SelectValue placeholder="Sélectionner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Nom</SelectItem>
                  <SelectItem value="department">Département</SelectItem>
                  <SelectItem value="rank">Rang</SelectItem>
                  <SelectItem value="cases">Nb. de cas</SelectItem>
                  <SelectItem value="comments">Commentaires</SelectItem>
                  <SelectItem value="lastActivity">Dernière activité</SelectItem>
                  <SelectItem value="tqe">TQE</SelectItem>
                </SelectContent>
              </Select>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSortChange(sortBy)}
                className="h-9 w-9 p-0 border-gray-300"
                title={sortOrder === 'asc' ? 'Cliquer pour ordre décroissant' : 'Cliquer pour ordre croissant'}
              >
                {sortOrder === 'asc' ? 
                  <ChevronUp className="h-4 w-4" /> : 
                  <ChevronDown className="h-4 w-4" />
                }
              </Button>
              
              <div className="text-sm text-gray-500 ml-2">
                {sortOrder === 'asc' ? '↑ Croissant' : '↓ Décroissant'}
              </div>
            </div>
          </div>
        </div>
        
        <div className="space-y-3 sm:space-y-4 p-2 sm:p-4">
          {officers.map((officer) => (
            <div 
              key={officer.id}
              className="bg-white border rounded-lg p-3 sm:p-4 hover:bg-gray-50 cursor-pointer transition-colors" 
              onClick={() => onViewOfficer(officer)}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {/* Ligne principale - Mobile optimized */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-2">
                    <div className="flex items-center space-x-2 sm:space-x-4 flex-wrap">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                        {officer.lastName}, {officer.firstName}
                      </h3>
                      <button
                        onClick={(e) => handleBookmarkOfficer(officer, e)}
                        className={`p-2 rounded-full transition-colors flex items-center justify-center min-w-[32px] min-h-[32px] sm:min-w-[28px] sm:min-h-[28px] ${
                          followedOfficers.includes(officer.id)
                            ? "text-green-700 bg-green-100 hover:bg-green-200"
                            : "text-green-600 hover:text-green-700 hover:bg-green-50"
                        }`}
                        title={followedOfficers.includes(officer.id) ? "Retirer de mes agents à suivre" : "Ajouter à mes agents à suivre"}
                        disabled={followMutation.isPending || unfollowMutation.isPending}
                      >
                        <Bookmark className={`w-4 h-4 flex-shrink-0 ${followedOfficers.includes(officer.id) ? "fill-current" : ""}`} />
                      </button>
                    </div>
                    
                    {/* Badges - Mobile optimized */}
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mt-2 sm:mt-0">
                      <Badge 
                        variant={
                          officer.tqeCertified 
                            ? (officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() ? "destructive" : "default")
                            : "secondary"
                        }
                        className={`text-xs ${
                          officer.tqeCertified 
                            ? (officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() 
                                ? "bg-red-100 text-red-800" 
                                : "bg-green-100 text-green-800"
                              )
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <span className="hidden sm:inline">TQE: </span>
                        {officer.tqeCertified ? "Oui" : "Non"}
                        {officer.tqeCertified && officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() && " (Expirée)"}
                      </Badge>
                      {officer.totalComments > 5 && (
                        <Badge variant="destructive" className="text-xs">
                          Signalé
                        </Badge>
                      )}
                    </div>
                    
                    {/* Action buttons - Mobile optimized */}
                    <div className="flex items-center space-x-1 sm:space-x-2 mt-2 sm:mt-0 officer-actions">
                      <EditOfficerModal 
                        officer={officer}
                        trigger={
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => e.stopPropagation()}
                            className="text-blue-600 hover:text-blue-700 px-2 sm:px-3"
                          >
                            <span className="hidden sm:inline">Modifier</span>
                            <span className="sm:hidden">Mod.</span>
                          </Button>
                        }
                      />
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDocuments(officer);
                        }}
                        className="text-gray-600 hover:text-gray-700 px-2 sm:px-3"
                      >
                        <FileText className="w-4 h-4" />
                        <span className="hidden sm:inline ml-1">Docs</span>
                      </Button>
                    </div>
                  </div>
                  
                  {/* Informations détaillées - Mobile optimized */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-sm">
                    <div>
                      <span className="text-gray-500 text-xs">Matricule:</span>
                      <div className="font-mono font-medium text-sm">{officer.matricule}</div>
                    </div>
                    <div>
                      <span className="text-gray-500 text-xs">Corps:</span>
                      <div className="font-medium text-sm">{officer.department}</div>
                      {officer.division && <div className="text-xs text-gray-400">{officer.division}</div>}
                    </div>
                    <div>
                      <span className="text-gray-500">Grade:</span>
                      <div className="font-medium">{officer.rank || "Agent"}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Activité:</span>
                      <div className="font-medium">{officer.totalCases} dossiers • {officer.totalComments} notes</div>
                      {officer.lastActivity && (
                        <div className="text-xs text-gray-400">
                          Dernière: {formatDate(new Date(officer.lastActivity), 'd MMM yyyy', { locale: fr })}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Certification TQE détaillée */}
                  {officer.tqeCertified && officer.tqeExpiryDate && (
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        Certification TQE expire le: {new Date(officer.tqeExpiryDate).toLocaleDateString('fr-CA')}
                        {new Date(officer.tqeExpiryDate) < new Date() && (
                          <span className="ml-2 text-red-600 font-medium">⚠️ EXPIRÉE</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        
        </div>
        
        {officers.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-gray-500">Aucun agent trouvé avec les critères de recherche actuels.</p>
          </div>
        )}
      </div>
    </div>
  );
}

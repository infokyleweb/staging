import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Header } from "@/components/header";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { OfficerProfileModal } from "@/components/officer-profile-modal";
import { OfficerDetails } from "@/lib/types";
import { useState } from "react";
import { 
  TrendingUp, 
  Users, 
  FileText, 
  MessageSquare, 
  Clock,
  Calendar,
  BookmarkPlus,
  Shield,
  Activity,
  Target,
  AlertTriangle,
  Eye,
  UserPlus,
  X,
  ExternalLink
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EditLawyerModal } from "@/components/edit-lawyer-modal";

interface StatData {
  totalOfficers: number;
  totalCases: number;
  totalComments: number;
  recentActivity: number;
  mostActiveOfficers: Array<{ 
    id: number;
    name: string; 
    department: string; 
    totalCases: number; 
    totalComments: number; 
  }>;
  mostCommentedOfficers: Array<{
    id: number;
    name: string;
    department: string;
    totalComments: number;
    avgSeverity: string;
  }>;
  recentActivities: Array<{
    id: number;
    type: string;
    title: string;
    officerName: string;
    date: string;
    severity?: string;
    description?: string;
    details?: string;
    content?: string;
    authorName?: string;
    officerId?: number;
    caseId?: number;
  }>;
  agentsToFollow: Array<{
    id: number;
    officerId: number;
    officerName: string;
    department: string;
    notes?: string;
    totalCases: number;
    recentActivity: string;
  }>;
}

export default function StatisticsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [timeFilter, setTimeFilter] = useState<string>("today");
  const [selectedOfficer, setSelectedOfficer] = useState<OfficerDetails | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedActivity, setSelectedActivity] = useState<any>(null);
  const [isActivityDetailModalOpen, setIsActivityDetailModalOpen] = useState(false);

  const { data: stats, isLoading } = useQuery<StatData>({
    queryKey: ["/api/statistics", timeFilter],
  });

  const { data: officerDetails, isLoading: isLoadingOfficer } = useQuery<OfficerDetails>({
    queryKey: ["/api/officers", selectedOfficer?.id],
    enabled: !!selectedOfficer?.id,
  });

  const followMutation = useMutation({
    mutationFn: async ({ officerId, action, notes }: { officerId: number; action: 'add' | 'remove'; notes?: string }) => {
      if (action === 'add') {
        return apiRequest('POST', `/api/officers/${officerId}/follow`, { notes });
      } else {
        return apiRequest('POST', '/api/officers/unfollow', { officerId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Liste mise à jour",
        description: "Votre liste d'agents à suivre a été mise à jour.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour la liste d'agents à suivre.",
        variant: "destructive",
      });
    },
  });

  const handleViewOfficer = async (officerId: number, officerName: string) => {
    try {
      const response = await fetch(`/api/officers/${officerId}`, {
        credentials: "include",
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const officer = await response.json();
      setSelectedOfficer(officer);
      setIsProfileModalOpen(true);
    } catch (error) {
      console.error('Error loading officer profile:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger le profil de l'agent.",
        variant: "destructive",
      });
    }
  };

  const handleViewActivityDetails = (activity: any) => {
    setSelectedActivity(activity);
    setIsActivityDetailModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-gray-600">Chargement des statistiques...</div>
        </div>
      </div>
    );
  }

  // Mock data as fallback
  const mockStats: StatData = {
    totalOfficers: 847,
    totalCases: 3241,
    totalComments: 1523,
    recentActivity: 127,
    mostActiveOfficers: [
      { id: 1, name: "Marie-Claude Dubois", department: "SPVM", totalCases: 23, totalComments: 12 },
      { id: 2, name: "Jean Martin", department: "SQ", totalCases: 19, totalComments: 15 },
      { id: 3, name: "Pierre Tremblay", department: "GRC", totalCases: 17, totalComments: 8 },
      { id: 4, name: "Sophie Gagnon", department: "SPVM", totalCases: 15, totalComments: 11 },
      { id: 5, name: "Nathalie Roy", department: "Police de Laval", totalCases: 14, totalComments: 9 }
    ],
    mostCommentedOfficers: [
      { id: 1, name: "Marie-Claude Dubois", department: "SPVM", totalComments: 28, avgSeverity: "Élevé" },
      { id: 6, name: "Robert Côté", department: "SPVM", totalComments: 24, avgSeverity: "Critique" },
      { id: 7, name: "Alain Bouchard", department: "SQ", totalComments: 21, avgSeverity: "Modéré" },
      { id: 8, name: "Diane Leblanc", department: "GRC", totalComments: 18, avgSeverity: "Élevé" },
      { id: 9, name: "Marc Bélanger", department: "SPVM", totalComments: 16, avgSeverity: "Critique" }
    ],
    recentActivities: [
      { 
        id: 1, 
        type: "comment", 
        title: "Commentaire ajouté", 
        officerName: "Marie-Claude Dubois", 
        date: "2025-06-24", 
        severity: "Élevé",
        description: "Commentaire ajouté concernant une arrestation problématique le 23 juin 2025. L'agent n'a pas lu les droits Miranda avant l'interrogatoire, ce qui pourrait compromettre l'admissibilité des preuves obtenues.",
        details: "Dossier #2025-456 - Arrestation sans lecture des droits"
      },
      { 
        id: 2, 
        type: "case", 
        title: "Nouveau dossier créé", 
        officerName: "Jean Martin", 
        date: "2025-06-24",
        description: "Nouveau dossier judiciaire créé suite à une plainte pour usage excessif de la force lors d'une intervention du 22 juin 2025 au 1234 rue Saint-Denis.",
        details: "Dossier #2025-789 - Plainte pour usage excessif de la force"
      },
      { 
        id: 3, 
        type: "comment", 
        title: "Commentaire ajouté", 
        officerName: "Robert Côté", 
        date: "2025-06-23", 
        severity: "Critique",
        description: "Commentaire critique ajouté suite à la découverte d'incohérences majeures dans le témoignage de l'agent lors du procès State vs. Johnson.",
        details: "Dossier #2025-234 - Incohérences dans le témoignage sous serment"
      },
      { 
        id: 4, 
        type: "case", 
        title: "Dossier mis à jour", 
        officerName: "Sophie Gagnon", 
        date: "2025-06-23",
        description: "Mise à jour du dossier #2025-567 avec l'ajout de nouvelles preuves vidéo contradictoires au rapport initial de l'agent.",
        details: "Dossier #2025-567 - Preuves vidéo contradictoires ajoutées"
      },
      { 
        id: 5, 
        type: "comment", 
        title: "Commentaire ajouté", 
        officerName: "Alain Bouchard", 
        date: "2025-06-22", 
        severity: "Modéré",
        description: "Commentaire modéré concernant une procédure de fouille non réglementaire effectuée sans mandat valide.",
        details: "Dossier #2025-345 - Fouille sans mandat valide"
      }
    ],
    agentsToFollow: [
      { id: 1, officerId: 1, officerName: "Marie-Claude Dubois", department: "SPVM", notes: "Agent récurrent dans mes dossiers DUI", totalCases: 23, recentActivity: "Il y a 2 jours" },
      { id: 2, officerId: 6, officerName: "Robert Côté", department: "SPVM", notes: "Problèmes de crédibilité répétés", totalCases: 18, recentActivity: "Il y a 1 semaine" }
    ]
  };

  const data = stats;

  const handleToggleFollow = (officerId: number, isCurrentlyFollowed: boolean, officerName: string) => {
    if (isCurrentlyFollowed) {
      followMutation.mutate({ officerId, action: 'remove' });
    } else {
      const notes = prompt(`Ajouter "${officerName}" à votre liste d'agents à suivre.\n\nNotes professionnelles (optionnel):`);
      if (notes !== null) {
        followMutation.mutate({ officerId, action: 'add', notes: notes || undefined });
      }
    }
  };

  const isBeingFollowed = (officerId: number) => {
    return data?.agentsToFollow?.some(agent => agent.officerId === officerId) || false;
  };

  const getFilteredActivities = () => {
    const now = new Date();
    const activities = data?.recentActivities || [];
    
    switch (timeFilter) {
      case "today":
        return activities.filter(activity => {
          const activityDate = new Date(activity.date);
          return activityDate.toDateString() === now.toDateString();
        });
      case "week":
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return activities.filter(activity => new Date(activity.date) >= weekAgo);
      case "month":
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return activities.filter(activity => new Date(activity.date) >= monthAgo);
      case "year":
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return activities.filter(activity => new Date(activity.date) >= yearAgo);
      default:
        return activities;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto p-6 space-y-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg text-gray-600">Chargement des données...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto p-6 space-y-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg text-gray-600">Aucune donnée disponible</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Tableau de Bord Avocat</h1>
            <p className="text-gray-600 mt-1">Suivi professionnel des agents et activités récentes</p>
          </div>
          <Badge variant="outline" className="flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>Mise à jour: {new Date().toLocaleDateString('fr-CA')}</span>
          </Badge>
        </div>



        {/* Agents to Follow Section */}
        <Card className="border-2 border-green-200">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BookmarkPlus className="w-5 h-5 text-green-600" />
              <span>Agents à Suivre</span>
              <Badge variant="secondary">{data.agentsToFollow?.length || 0}</Badge>
            </CardTitle>
            <CardDescription>
              Agents que vous suivez pour vos dossiers professionnels
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.agentsToFollow && data.agentsToFollow.length > 0 ? (
              <div className="space-y-4">
                {data.agentsToFollow.map((agent) => (
                  <div key={agent.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-green-600 text-white rounded-full">
                          <Shield className="w-5 h-5" />
                        </div>
                        <div className="cursor-pointer" onClick={() => handleViewOfficer(agent.officerId, agent.officerName)}>
                          <h4 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">{agent.officerName}</h4>
                          <p className="text-sm text-gray-600">{agent.department}</p>
                          {agent.notes && (
                            <p className="text-xs text-green-700 mt-1 italic">"{agent.notes}"</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{agent.totalCases} dossiers</span>
                        <span>{agent.recentActivity}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewOfficer(agent.officerId, agent.officerName)}
                          className="text-blue-600 hover:text-blue-800"
                          title="Voir le profil"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleFollow(agent.officerId, true, agent.officerName)}
                          className="text-red-600 hover:text-red-800"
                          title="Retirer de la liste"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <BookmarkPlus className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Aucun agent à suivre pour le moment</p>
                <p className="text-sm">Ajoutez des agents depuis les listes ci-dessous</p>
              </div>
            )}
          </CardContent>
        </Card>



        {/* Recent Activities with Tabs */}
        <Card className="border-2 border-blue-200 bg-blue-50/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Mises à Jour Récentes
                <Badge variant="secondary">{data.recentActivities?.length || 0}</Badge>
              </CardTitle>
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Aujourd'hui</SelectItem>
                  <SelectItem value="week">Cette semaine</SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                  <SelectItem value="year">Cette année</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <CardDescription>
              Dernières activités organisées par catégorie - {timeFilter === "today" && "aperçu quotidien"}{timeFilter === "week" && "aperçu hebdomadaire"}{timeFilter === "month" && "aperçu mensuel"}{timeFilter === "year" && "aperçu annuel"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">Toutes</TabsTrigger>
                <TabsTrigger value="comments">Commentaires</TabsTrigger>
                <TabsTrigger value="cases">Dossiers</TabsTrigger>
                <TabsTrigger value="officers">Agents</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="mt-4">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {getFilteredActivities().length > 0 ? (
                    getFilteredActivities().map((activity) => (
                      <div 
                        key={activity.id} 
                        className="flex items-start space-x-3 p-3 bg-white rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => handleViewActivityDetails(activity)}
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          {activity.type === 'comment' ? (
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                          ) : activity.type === 'case' ? (
                            <FileText className="w-4 h-4 text-green-600" />
                          ) : (
                            <UserPlus className="w-4 h-4 text-orange-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {activity.title || activity.content || `Activité - ${activity.officerName}`}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">Agent: {activity.officerName}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <p className="text-xs text-gray-500">{activity.date}</p>
                            {activity.severity && (
                              <Badge 
                                variant={
                                  activity.severity === 'Critique' ? 'destructive' :
                                  activity.severity === 'Élevé' ? 'default' : 'secondary'
                                }
                                className="text-xs"
                              >
                                {activity.severity}
                              </Badge>
                            )}
                            <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>Aucune activité pour la période sélectionnée</p>
                      <p className="text-sm">Changez la période pour voir plus d'activités</p>
                    </div>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="comments" className="mt-4">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {getFilteredActivities().filter((activity) => activity.type === 'comment').map((activity) => (
                    <div 
                      key={activity.id} 
                      className="flex items-start space-x-3 p-3 bg-white rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleViewActivityDetails(activity)}
                    >
                      <MessageSquare className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {activity.title || activity.content || `Commentaire - ${activity.officerName}`}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">Agent: {activity.officerName}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-xs text-gray-500">{activity.date}</p>
                          {activity.severity && (
                            <Badge 
                              variant={
                                activity.severity === 'Critique' ? 'destructive' :
                                activity.severity === 'Élevé' ? 'default' : 'secondary'
                              }
                              className="text-xs"
                            >
                              {activity.severity}
                            </Badge>
                          )}
                          <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="cases" className="mt-4">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {getFilteredActivities().filter((activity) => activity.type === 'case').map((activity) => (
                    <div 
                      key={activity.id} 
                      className="flex items-start space-x-3 p-3 bg-white rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleViewActivityDetails(activity)}
                    >
                      <FileText className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.title} - {activity.officerName}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-xs text-gray-500">{activity.date}</p>
                          <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="officers" className="mt-4">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {getFilteredActivities().filter((activity) => activity.type === 'profile_update').map((activity) => (
                    <div 
                      key={activity.id} 
                      className="flex items-start space-x-3 p-3 bg-white rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleViewActivityDetails(activity)}
                    >
                      <UserPlus className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.title} - {activity.officerName}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-xs text-gray-500">{activity.date}</p>
                          <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Activity Detail Modal */}
      <Dialog open={isActivityDetailModalOpen} onOpenChange={setIsActivityDetailModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Détails de l'activité</DialogTitle>
          </DialogHeader>
          {selectedActivity && (
            <div className="space-y-6">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-0.5">
                  {selectedActivity.type === 'comment' ? (
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                  ) : selectedActivity.type === 'case' ? (
                    <FileText className="w-5 h-5 text-green-600" />
                  ) : (
                    <UserPlus className="w-5 h-5 text-orange-600" />
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedActivity.title}
                  </h3>
                  <p className="text-gray-600 mt-1">Agent: {selectedActivity.officerName}</p>
                  <p className="text-sm text-gray-500 mt-1">{selectedActivity.date}</p>
                </div>
                {selectedActivity.severity && (
                  <Badge 
                    variant={
                      selectedActivity.severity === 'Critique' ? 'destructive' :
                      selectedActivity.severity === 'Élevé' ? 'default' : 'secondary'
                    }
                  >
                    {selectedActivity.severity}
                  </Badge>
                )}
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-900 mb-3">Informations détaillées</h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Type d'activité:</span>
                    <span className="ml-2 text-gray-600">
                      {selectedActivity.type === 'comment' ? 'Commentaire' :
                       selectedActivity.type === 'case' ? 'Dossier judiciaire' :
                       'Mise à jour de profil'}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Date et heure:</span>
                    <span className="ml-2 text-gray-600">{selectedActivity.date}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Agent concerné:</span>
                    <span className="ml-2 text-gray-600">{selectedActivity.officerName}</span>
                  </div>
                  {selectedActivity.severity && (
                    <div>
                      <span className="font-medium text-gray-700">Niveau de sévérité:</span>
                      <span className="ml-2 text-gray-600">{selectedActivity.severity}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-900 mb-3">Contenu exact</h4>
                <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-400 mb-3">
                  <p className="text-sm text-gray-800 font-medium">
                    {selectedActivity.content || 
                      (selectedActivity.type === 'comment' 
                        ? `Commentaire ajouté pour l'agent ${selectedActivity.officerName}`
                        : selectedActivity.type === 'case'
                        ? `Dossier judiciaire pour l'agent ${selectedActivity.officerName}`
                        : `Profil de l'agent ${selectedActivity.officerName} mis à jour`
                      )
                    }
                  </p>
                  {selectedActivity.authorName && (
                    <p className="text-xs text-gray-600 mt-2">
                      Auteur: {selectedActivity.authorName}
                    </p>
                  )}
                </div>
                {selectedActivity.details && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-1">Détails du dossier:</p>
                    <p className="text-sm text-gray-600">{selectedActivity.details}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Officer Profile Modal */}
      <OfficerProfileModal
        officer={selectedOfficer}
        isOpen={isProfileModalOpen}
        onClose={() => {
          setIsProfileModalOpen(false);
          setSelectedOfficer(null);
        }}
      />
    </div>
  );
}
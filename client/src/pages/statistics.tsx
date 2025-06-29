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
import { FeedbackWidget } from "@/components/feedback-widget";
import { Footer } from "@/components/footer";
import { Play } from "lucide-react";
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
  const [showTutorial, setShowTutorial] = useState(false);

  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialMessage, setTutorialMessage] = useState('');
  const [tutorialPosition, setTutorialPosition] = useState({ x: 0, y: 0 });

  const tutorialSteps = [
    {
      element: '.stats-overview',
      title: 'Tableau de bord personnel',
      message: 'Bienvenue dans votre espace personnel ! Ici vous pouvez suivre vos agents et consulter vos statistiques.',
      position: 'bottom'
    },
    {
      element: '.followed-officers',
      title: 'Agents à suivre',
      message: 'Cette section affiche tous les agents que vous suivez. Cliquez sur un nom pour voir son profil complet.',
      position: 'bottom'
    },
    {
      element: '.activity-tabs',
      title: 'Activités récentes',
      message: 'Consultez les dernières activités organisées par onglets : Tous, Commentaires, Dossiers, et Agents.',
      position: 'top'
    },
    {
      element: '.officer-quick-actions',
      title: 'Actions rapides',
      message: 'Utilisez ces boutons pour des actions directes sur vos agents suivis : voir profil, documents, ou arrêter le suivi.',
      position: 'left'
    }
  ];

  const startStatsTutorial = () => {
    setShowTutorial(true);
    setTutorialStep(0);
    showTutorialStep(0);
  };

  const showTutorialStep = (stepIndex: number) => {
    if (stepIndex >= tutorialSteps.length) {
      endTutorial();
      return;
    }

    const step = tutorialSteps[stepIndex];
    const element = document.querySelector(step.element);
    
    if (element) {
      // Remove previous highlights
      document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
      
      // Highlight current element
      element.classList.add('tour-highlight');
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      // Calculate responsive position for tooltip
      const rect = element.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      let x = Math.min(Math.max(rect.left + rect.width / 2, 200), viewportWidth - 200);
      let y = rect.bottom + 20;
      
      // Adjust for mobile screens
      if (viewportWidth < 768) {
        x = viewportWidth / 2;
        // Always position at bottom of viewport with margin for mobile
        y = viewportHeight - 280; // Fixed position at bottom
        if (y < 20) y = 20; // Minimum top margin
      } else {
        // Desktop positioning
        if (step.position === 'top' && rect.top > 200) {
          y = rect.top - 20;
        } else if (step.position === 'left' && rect.left > 300) {
          x = rect.left - 20;
          y = rect.top + rect.height / 2;
        } else if (step.position === 'right' && rect.right + 300 < viewportWidth) {
          x = rect.right + 20;
          y = rect.top + rect.height / 2;
        }
      }
      
      setTutorialPosition({ x, y });
      setTutorialMessage(step.message);
    }
  };

  const nextTutorialStep = () => {
    const nextStep = tutorialStep + 1;
    setTutorialStep(nextStep);
    showTutorialStep(nextStep);
  };

  const prevTutorialStep = () => {
    const prevStep = tutorialStep - 1;
    if (prevStep >= 0) {
      setTutorialStep(prevStep);
      showTutorialStep(prevStep);
    }
  };

  const endTutorial = () => {
    setShowTutorial(false);
    setTutorialStep(0);
    document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  };

  // Touch support for mobile navigation
  const [touchStart, setTouchStart] = useState(0);
  
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };
  
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart) return;
    
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    
    if (Math.abs(diff) > 50) { // Minimum swipe distance
      if (diff > 0 && tutorialStep < tutorialSteps.length - 1) {
        // Swipe left - next step
        nextTutorialStep();
      } else if (diff < 0 && tutorialStep > 0) {
        // Swipe right - previous step
        prevTutorialStep();
      }
    }
  };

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

  // Format date pour affichage convivial
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    // Si c'est très récent (moins d'une heure)
    if (diffInMinutes < 60) {
      if (diffInMinutes < 1) return "À l'instant";
      return `Il y a ${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''}`;
    }

    // Si c'est aujourd'hui (moins de 24h)
    if (diffInHours < 24 && date.toDateString() === now.toDateString()) {
      return `Aujourd'hui à ${date.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })}`;
    }

    // Si c'est hier
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Hier à ${date.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })}`;
    }

    // Si c'est cette semaine (moins de 7 jours)
    if (diffInDays < 7) {
      const dayName = date.toLocaleDateString('fr-FR', { weekday: 'long' });
      return `${dayName.charAt(0).toUpperCase() + dayName.slice(1)} à ${date.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })}`;
    }

    // Pour les dates plus anciennes
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const data = stats || {
    totalOfficers: 0,
    totalCases: 0,
    totalComments: 0,
    recentActivity: 0,
    mostActiveOfficers: [],
    mostCommentedOfficers: [],
    recentActivities: [],
    agentsToFollow: []
  };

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
        <div className="flex items-center justify-between stats-overview">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Tableau de Bord Avocat</h1>
            <p className="text-gray-600 mt-1">Suivi professionnel des agents et activités récentes</p>
          </div>
          <Badge variant="outline" className="flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>Mise à jour: {new Date().toLocaleDateString('fr-CA')}</span>
          </Badge>
        </div>

        {/* Tutorial Launcher */}
        <Card className="bg-green-50 border-green-200 tutorial-launcher">
          <div className="p-4 flex items-center justify-between">
            <div>
              <h3 className="font-medium text-green-900">Découvrir le tableau de bord</h3>
              <p className="text-sm text-green-700 mt-1">Apprenez à utiliser vos outils de suivi et statistiques personnalisées</p>
            </div>
            <Button
              onClick={startStatsTutorial}
              disabled={showTutorial}
              variant="outline"
              size="sm"
              className="bg-green-100 text-green-700 hover:bg-green-200 border-green-300 min-h-[44px] px-3 sm:px-4 whitespace-nowrap flex items-center justify-center min-w-[120px] text-base sm:text-sm"
            >
              <Play className="w-4 h-4 mr-2 flex-shrink-0" />
              <span className="truncate">{showTutorial ? "En cours..." : "Tutoriel"}</span>
            </Button>
          </div>
        </Card>


        {/* Agents to Follow Section */}
        <Card className="border-2 border-green-200 followed-officers">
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
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full activity-tabs">
              <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-1 h-auto">
                <TabsTrigger value="all" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Toutes</TabsTrigger>
                <TabsTrigger value="comments" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Commentaires</TabsTrigger>
                <TabsTrigger value="cases" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Dossiers</TabsTrigger>
                <TabsTrigger value="officers" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Agents</TabsTrigger>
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
                          <div className="flex justify-between items-center mt-1">
                            <p className="text-xs text-gray-600">Agent: {activity.officerName}</p>
                            {activity.authorName && (
                              <p className="text-xs text-blue-600 font-medium">Par: {activity.authorName}</p>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 mt-1">
                            <p className="text-xs text-gray-500">{formatDate(activity.date)}</p>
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
                        <div className="flex justify-between items-center mt-1">
                          <p className="text-xs text-gray-600">Agent: {activity.officerName}</p>
                          {activity.authorName && (
                            <p className="text-xs text-blue-600 font-medium">Par: {activity.authorName}</p>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-xs text-gray-500">{formatDate(activity.date)}</p>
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
                          <p className="text-xs text-gray-500">{formatDate(activity.date)}</p>
                          <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="officers" className="mt-4">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {getFilteredActivities().filter((activity) => activity.type === 'officer').map((activity) => (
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
                          <p className="text-xs text-gray-500">{formatDate(activity.date)}</p>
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
                  <p className="text-sm text-gray-500 mt-1">{formatDate(selectedActivity.date)}</p>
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
                    <span className="ml-2 text-gray-600">{formatDate(selectedActivity.date)}</span>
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
                  {selectedActivity.authorName && (
                    <p className="text-xs text-blue-600 font-semibold mb-2">
                      Écrit par: {selectedActivity.authorName}
                    </p>
                  )}
                  <p className="text-sm text-gray-800 font-medium">
                    {selectedActivity.title || selectedActivity.content || 
                      (selectedActivity.type === 'comment' 
                        ? `Commentaire ajouté pour l'agent ${selectedActivity.officerName}`
                        : selectedActivity.type === 'case'
                        ? `Dossier judiciaire pour l'agent ${selectedActivity.officerName}`
                        : `Profil de l'agent ${selectedActivity.officerName} mis à jour`
                      )
                    }
                  </p>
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

      {/* Tutorial Overlay */}
      {showTutorial && (
        <>
          {/* Dark overlay */}
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />
          
          {/* Tutorial tooltip - Responsive */}
          <div 
            className="fixed z-50 bg-white rounded-lg shadow-2xl border-2 border-green-500 
                       sm:w-[90vw] sm:max-w-md md:max-w-lg lg:max-w-xl
                       p-4 sm:p-6 tutorial-tooltip"
            style={{
              left: window.innerWidth < 768 ? '1rem' : `${tutorialPosition.x}px`,
              right: window.innerWidth < 768 ? '1rem' : 'auto',
              bottom: window.innerWidth < 768 ? '2rem' : 'auto',
              top: window.innerWidth < 768 ? 'auto' : `${tutorialPosition.y}px`,
              transform: window.innerWidth < 768 
                ? 'none' 
                : 'translate(-50%, -100%)',
              width: window.innerWidth < 768 ? 'auto' : '90vw',
              maxWidth: window.innerWidth < 768 ? 'none' : 'md'
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="space-y-3 sm:space-y-4">
              <div>
                <h3 className="font-bold text-gray-900 mb-2 text-base sm:text-lg">
                  {tutorialSteps[tutorialStep]?.title}
                </h3>
                <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
                  {tutorialMessage}
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                <div className="text-xs sm:text-sm text-gray-500 font-medium">
                  Étape {tutorialStep + 1} sur {tutorialSteps.length}
                </div>
                
                <div className="flex gap-2 w-full sm:w-auto">
                  {tutorialStep > 0 && (
                    <Button 
                      onClick={prevTutorialStep} 
                      size="sm" 
                      variant="outline"
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                    >
                      Précédent
                    </Button>
                  )}
                  
                  {tutorialStep < tutorialSteps.length - 1 ? (
                    <Button 
                      onClick={nextTutorialStep} 
                      size="sm"
                      className="flex-1 sm:flex-none text-xs sm:text-sm bg-green-600 hover:bg-green-700"
                    >
                      Suivant
                    </Button>
                  ) : (
                    <Button 
                      onClick={endTutorial} 
                      size="sm"
                      className="flex-1 sm:flex-none text-xs sm:text-sm bg-blue-600 hover:bg-blue-700"
                    >
                      Terminer
                    </Button>
                  )}
                  
                  <Button 
                    onClick={endTutorial} 
                    size="sm" 
                    variant="ghost"
                    className="flex-1 sm:flex-none text-xs sm:text-sm"
                  >
                    Ignorer
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Arrow pointer - only on desktop */}
            <div className="hidden sm:block absolute w-0 h-0 border-l-8 border-r-8 border-t-8 
                           border-l-transparent border-r-transparent border-t-green-500
                           bottom-[-8px] left-1/2 transform -translate-x-1/2"></div>
          </div>
        </>
      )}

      {/* Feedback Widget */}
      <FeedbackWidget context="Statistiques" />

      {/* Footer */}
      <Footer context="Statistiques" />
    </div>
  );
}
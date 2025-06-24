import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/header";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  TrendingUp, 
  Users, 
  FileText, 
  MessageSquare, 
  Clock,
  Calendar,
  Star,
  StarOff,
  Heart,
  Shield,
  Activity,
  Target,
  AlertTriangle
} from "lucide-react";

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
  }>;
  myFavorites: Array<{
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

  const { data: stats, isLoading } = useQuery<StatData>({
    queryKey: ["/api/statistics"],
  });

  const favoriteMutation = useMutation({
    mutationFn: async ({ officerId, action, notes }: { officerId: number; action: 'add' | 'remove'; notes?: string }) => {
      if (action === 'add') {
        return apiRequest(`/api/favorites`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ officerId, notes }),
        });
      } else {
        return apiRequest(`/api/favorites/${officerId}`, {
          method: 'DELETE',
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Favoris mis à jour",
        description: "La liste de vos agents favoris a été mise à jour.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour les favoris.",
        variant: "destructive",
      });
    },
  });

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
      { id: 1, type: "comment", title: "Commentaire ajouté", officerName: "Marie-Claude Dubois", date: "2025-06-24", severity: "Élevé" },
      { id: 2, type: "case", title: "Nouveau dossier créé", officerName: "Jean Martin", date: "2025-06-24" },
      { id: 3, type: "comment", title: "Commentaire ajouté", officerName: "Robert Côté", date: "2025-06-23", severity: "Critique" },
      { id: 4, type: "case", title: "Dossier mis à jour", officerName: "Sophie Gagnon", date: "2025-06-23" },
      { id: 5, type: "comment", title: "Commentaire ajouté", officerName: "Alain Bouchard", date: "2025-06-22", severity: "Modéré" }
    ],
    myFavorites: [
      { id: 1, officerId: 1, officerName: "Marie-Claude Dubois", department: "SPVM", notes: "Agent récurrent dans mes dossiers DUI", totalCases: 23, recentActivity: "Il y a 2 jours" },
      { id: 2, officerId: 6, officerName: "Robert Côté", department: "SPVM", notes: "Problèmes de crédibilité répétés", totalCases: 18, recentActivity: "Il y a 1 semaine" }
    ]
  };

  const data = stats || mockStats;

  const handleToggleFavorite = (officerId: number, isCurrentlyFavorite: boolean, officerName: string) => {
    if (isCurrentlyFavorite) {
      favoriteMutation.mutate({ officerId, action: 'remove' });
    } else {
      const notes = prompt(`Ajouter "${officerName}" aux favoris.\n\nNotes personnelles (optionnel):`);
      if (notes !== null) {
        favoriteMutation.mutate({ officerId, action: 'add', notes: notes || undefined });
      }
    }
  };

  const isInFavorites = (officerId: number) => {
    return data.myFavorites.some(fav => fav.officerId === officerId);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Statistiques pour Avocats</h1>
            <p className="text-gray-600 mt-1">Tableau de bord personnalisé pour vos dossiers criminels</p>
          </div>
          <Badge variant="outline" className="flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>Mise à jour: {new Date().toLocaleDateString('fr-CA')}</span>
          </Badge>
        </div>

        {/* My Favorites Section - Top Priority */}
        <Card className="border-2 border-legal-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Heart className="w-5 h-5 text-red-500" />
              <span>Mes Agents Favoris</span>
              <Badge variant="secondary">{data.myFavorites.length}</Badge>
            </CardTitle>
            <CardDescription>
              Agents que vous suivez régulièrement dans vos dossiers
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.myFavorites.length > 0 ? (
              <div className="space-y-4">
                {data.myFavorites.map((favorite) => (
                  <div key={favorite.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-legal-primary text-white rounded-full">
                          <Shield className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">{favorite.officerName}</h4>
                          <p className="text-sm text-gray-600">{favorite.department}</p>
                          {favorite.notes && (
                            <p className="text-xs text-blue-600 mt-1 italic">"{favorite.notes}"</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{favorite.totalCases} dossiers</span>
                        <span>{favorite.recentActivity}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleFavorite(favorite.officerId, true, favorite.officerName)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <StarOff className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Aucun agent en favoris pour le moment</p>
                <p className="text-sm">Ajoutez des agents depuis leur profil pour les suivre ici</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Agents</CardTitle>
              <Users className="h-4 w-4 text-legal-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{data.totalOfficers.toLocaleString()}</div>
              <p className="text-xs text-green-600 mt-1">
                <TrendingUp className="w-3 h-3 inline mr-1" />
                +12% ce mois
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Dossiers</CardTitle>
              <FileText className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{data.totalCases.toLocaleString()}</div>
              <p className="text-xs text-green-600 mt-1">
                <TrendingUp className="w-3 h-3 inline mr-1" />
                +8% ce mois
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Mes Favoris</CardTitle>
              <Heart className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{data.myFavorites.length}</div>
              <p className="text-xs text-gray-600 mt-1">Agents suivis</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Activité Récente</CardTitle>
              <Activity className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{data.recentActivity}</div>
              <p className="text-xs text-gray-600 mt-1">Dernières 24h</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <span>Mises à Jour Récentes</span>
            </CardTitle>
            <CardDescription>
              Dernières activités dans la base de données
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-shrink-0 mt-0.5">
                    {activity.type === 'comment' ? (
                      <MessageSquare className="w-4 h-4 text-green-600" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.title} - {activity.officerName}
                    </p>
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
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Most Commented Officers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Target className="w-5 h-5 text-red-600" />
                <span>Agents les Plus Commentés</span>
              </CardTitle>
              <CardDescription>
                Agents avec le plus d'observations d'avocats
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.mostCommentedOfficers.map((officer, index) => (
                  <div key={officer.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full text-sm font-medium">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{officer.name}</div>
                        <div className="text-sm text-gray-600">{officer.department}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-gray-900">{officer.totalComments}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleFavorite(officer.id, isInFavorites(officer.id), officer.name)}
                          className={isInFavorites(officer.id) ? "text-red-500" : "text-gray-400"}
                        >
                          {isInFavorites(officer.id) ? <Star className="w-4 h-4 fill-current" /> : <Star className="w-4 h-4" />}
                        </Button>
                      </div>
                      <Badge 
                        variant={
                          officer.avgSeverity === 'Critique' ? 'destructive' :
                          officer.avgSeverity === 'Élevé' ? 'default' : 'secondary'
                        }
                        className="text-xs mt-1"
                      >
                        {officer.avgSeverity}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Most Active Officers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <span>Agents les Plus Actifs</span>
              </CardTitle>
              <CardDescription>
                Agents avec le plus de dossiers récents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.mostActiveOfficers.map((officer, index) => (
                  <div key={officer.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-8 h-8 bg-orange-100 text-orange-600 rounded-full text-sm font-medium">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{officer.name}</div>
                        <div className="text-sm text-gray-600">{officer.department}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2">
                        <div>
                          <div className="font-semibold text-gray-900">{officer.totalCases} dossiers</div>
                          <div className="text-sm text-gray-600">{officer.totalComments} commentaires</div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleFavorite(officer.id, isInFavorites(officer.id), officer.name)}
                          className={isInFavorites(officer.id) ? "text-red-500" : "text-gray-400"}
                        >
                          {isInFavorites(officer.id) ? <Star className="w-4 h-4 fill-current" /> : <Star className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
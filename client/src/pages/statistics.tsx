import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, FileText, MessageSquare, AlertTriangle, TrendingUp, Building, Clock, Eye } from "lucide-react";
import { OfficerWithStats } from "@/lib/types";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";

export default function StatisticsPage() {
  const { data: officers = [], isLoading } = useQuery<OfficerWithStats[]>({
    queryKey: ["/api/officers"],
    queryFn: async () => {
      const response = await fetch("/api/officers", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch officers");
      return response.json();
    },
  });

  const { data: recentActivities, isLoading: activitiesLoading } = useQuery({
    queryKey: ["/api/recent-activities"],
    queryFn: async () => {
      const response = await fetch("/api/recent-activities", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch recent activities");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalOfficers = officers.length;
  const totalCases = officers.reduce((sum, officer) => sum + officer.totalCases, 0);
  const totalComments = officers.reduce((sum, officer) => sum + officer.totalComments, 0);
  const flaggedOfficers = officers.filter(officer => officer.totalComments > 5).length;

  const departmentStats = officers.reduce((acc, officer) => {
    acc[officer.department] = (acc[officer.department] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const commentStats = officers.reduce((acc, officer) => {
    if (officer.totalComments > 10) acc.high++;
    else if (officer.totalComments > 5) acc.medium++;
    else acc.low++;
    return acc;
  }, { high: 0, medium: 0, low: 0 });

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Analytiques et Statistiques</h1>
          <p className="mt-2 text-gray-600">
            Aperçu général des données d'agents et tendances d'observations professionnelles
          </p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total des Agents</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalOfficers}</div>
              <p className="text-xs text-muted-foreground">
                Agents enregistrés dans la base
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dossiers Judiciaires</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCases}</div>
              <p className="text-xs text-muted-foreground">
                Dossiers de cour référencés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Commentaires d'Avocats</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalComments}</div>
              <p className="text-xs text-muted-foreground">
                Observations professionnelles
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Agents Signalés</CardTitle>
              <AlertTriangle className="h-4 w-4 text-legal-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-legal-accent">{flaggedOfficers}</div>
              <p className="text-xs text-muted-foreground">
                Plus de 5 commentaires
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Department Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Building className="h-5 w-5 mr-2" />
                Répartition par Corps de Police
              </CardTitle>
              <CardDescription>
                Distribution des agents par département
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(departmentStats).map(([dept, count]) => (
                  <div key={dept} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{dept}</span>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{count} agents</Badge>
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-legal-primary h-2 rounded-full" 
                          style={{ width: `${(count / totalOfficers) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Niveaux de Commentaires
              </CardTitle>
              <CardDescription>
                Classification des agents par nombre d'observations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Niveau élevé (10+ commentaires)</span>
                  <Badge variant="destructive">{commentStats.high} agents</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Niveau moyen (5-10 commentaires)</span>
                  <Badge className="bg-yellow-100 text-yellow-800">{commentStats.medium} agents</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Niveau faible (&lt;5 commentaires)</span>
                  <Badge variant="secondary">{commentStats.low} agents</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activities Section */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center">
                  <Clock className="w-5 h-5 mr-2 text-blue-600" />
                  Mises à jour récentes
                </CardTitle>
                <CardDescription>Dernières modifications sur les profils d'agents</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Eye className="w-4 h-4 mr-2" />
                Voir tout
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {activitiesLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse flex space-x-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivities && recentActivities.length > 0 ? (
              <div className="space-y-4 max-h-80 overflow-y-auto">
                {recentActivities.slice(0, 10).map((activity: any, index: number) => (
                  <div key={index} className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        {activity.type === 'profile_update' ? (
                          <Users className="w-4 h-4 text-blue-600" />
                        ) : activity.type === 'case_update' ? (
                          <FileText className="w-4 h-4 text-green-600" />
                        ) : (
                          <MessageSquare className="w-4 h-4 text-gray-600" />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {activity.officerName} - {activity.title}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {activity.content}
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {activity.authorName}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {formatDate(new Date(activity.date), 'PPp', { locale: fr })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Aucune activité récente</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Most Commented Officers */}
        <Card>
          <CardHeader>
            <CardTitle>Agents les Plus Commentés</CardTitle>
            <CardDescription>
              Top 10 des agents avec le plus d'observations professionnelles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {officers
                .sort((a, b) => b.totalComments - a.totalComments)
                .slice(0, 10)
                .map((officer, index) => (
                  <div key={officer.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
                      <div>
                        <div className="font-medium">{officer.lastName}, {officer.firstName}</div>
                        <div className="text-sm text-gray-500">{officer.department} - {officer.matricule}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="text-sm font-medium">{officer.totalComments} commentaires</div>
                        <div className="text-xs text-gray-500">{officer.totalCases} dossiers</div>
                      </div>
                      {officer.totalComments > 5 && (
                        <Badge variant="destructive">Signalé</Badge>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
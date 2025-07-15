import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, MessageSquare, Bug, Lightbulb, AlertTriangle, Download, X } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface FeedbackData {
  id?: number;
  rating: number;
  type: string;
  message: string;
  context: string;
  timestamp: string;
  page: string;
  user?: {
    id: number | null;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
  };
}

export function FeedbackAnalytics() {
  const [feedback, setFeedback] = useState<FeedbackData[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Query for logout feedback from API
  const { data: logoutFeedback = [] } = useQuery({
    queryKey: ["/api/admin/logout-feedback"],
    retry: false,
  });

  useEffect(() => {
    // Load feedback from localStorage
    const storedFeedback = localStorage.getItem("userFeedback");
    let localFeedback: FeedbackData[] = [];
    if (storedFeedback) {
      localFeedback = JSON.parse(storedFeedback);
    }

    // Transform logout feedback to match FeedbackData format
    const transformedLogoutFeedback: FeedbackData[] = (logoutFeedback || []).map((item: any) => ({
      id: item.id,
      rating: item.rating || (item.category === "positive" ? 5 : item.category === "feature" ? 4 : item.category === "issue" ? 3 : 2),
      type: item.category || "general",
      message: item.comment,
      context: "Déconnexion",
      timestamp: item.createdAt,
      page: "Logout",
      user: {
        id: item.userId,
        email: item.userEmail,
        firstName: item.userName.split(' ')[0] || "",
        lastName: item.userName.split(' ').slice(1).join(' ') || "",
        fullName: item.userName
      }
    }));

    // Combine both sources
    const combinedFeedback = [...localFeedback, ...transformedLogoutFeedback];
    setFeedback(combinedFeedback);
    setIsLoading(false);
  }, [logoutFeedback]);

  const averageRating = feedback.length > 0 
    ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
    : "0.0";

  const ratingDistribution = [1, 2, 3, 4, 5].map(rating => ({
    rating,
    count: feedback.filter(f => f.rating === rating).length,
    percentage: feedback.length > 0 
      ? (feedback.filter(f => f.rating === rating).length / feedback.length) * 100
      : 0
  }));

  const feedbackByType = {
    bug: feedback.filter(f => f.type === "bug"),
    feature: feedback.filter(f => f.type === "feature"),
    general: feedback.filter(f => f.type === "general")
  };

  const feedbackByPage = feedback.reduce((acc, f) => {
    acc[f.context] = (acc[f.context] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const recentFeedback = feedback
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  // User statistics
  const feedbackByUser = feedback.reduce((acc, item) => {
    if (item.user) {
      const userKey = item.user.fullName;
      if (!acc[userKey]) {
        acc[userKey] = {
          count: 0,
          user: item.user,
          ratings: [],
          types: []
        };
      }
      acc[userKey].count++;
      acc[userKey].ratings.push(item.rating);
      acc[userKey].types.push(item.type);
    }
    return acc;
  }, {} as Record<string, { count: number; user: any; ratings: number[]; types: string[] }>);

  const userStats = Object.values(feedbackByUser)
    .map(stat => ({
      ...stat,
      averageRating: stat.ratings.reduce((sum, rating) => sum + rating, 0) / stat.ratings.length,
      mostCommonType: stat.types.reduce((acc, type) => {
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    }))
    .sort((a, b) => b.count - a.count);

  // Get comments for selected user
  const selectedUserComments = selectedUser 
    ? feedback.filter(item => item.user?.fullName === selectedUser)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    : [];

  const handleUserClick = (userName: string) => {
    setSelectedUser(userName);
    setShowUserDetails(true);
  };

  const handleBackToOverview = () => {
    setSelectedUser(null);
    setShowUserDetails(false);
  };

  const exportFeedback = () => {
    const dataStr = JSON.stringify(feedback, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `feedback-export-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const queryClient = useQueryClient();

  const deleteLogoutFeedbackMutation = useMutation({
    mutationFn: async (id: number) => {
      console.log("Calling API to delete feedback with ID:", id);
      const response = await apiRequest(`/api/admin/logout-feedback/${id}`, {
        method: "DELETE",
      });
      console.log("API delete response:", response);
      return response;
    },
    onSuccess: () => {
      console.log("Delete successful, invalidating queries");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logout-feedback"] });
    },
    onError: (error) => {
      console.error("Delete failed:", error);
    },
  });

  const deleteFeedback = async (index: number) => {
    const feedbackToDelete = feedback[index];
    
    console.log("Deleting feedback:", feedbackToDelete);
    
    // Check if this is a logout feedback from API (has id property)
    if (feedbackToDelete.id) {
      console.log("Deleting via API, ID:", feedbackToDelete.id);
      try {
        await deleteLogoutFeedbackMutation.mutateAsync(feedbackToDelete.id);
        console.log("Delete completed successfully");
      } catch (error) {
        console.error("Delete failed:", error);
      }
    } else {
      console.log("Deleting from localStorage");
      // Remove from localStorage for local feedback
      const localFeedback = JSON.parse(localStorage.getItem("userFeedback") || "[]");
      const updatedLocalFeedback = localFeedback.filter((item: any, i: number) => 
        !(item.context === feedbackToDelete.context && 
          item.timestamp === feedbackToDelete.timestamp && 
          item.message === feedbackToDelete.message)
      );
      localStorage.setItem("userFeedback", JSON.stringify(updatedLocalFeedback));
      
      // Update local state immediately
      const updatedFeedback = [...feedback];
      updatedFeedback.splice(index, 1);
      setFeedback(updatedFeedback);
    }
  };

  const getSeverityColor = (rating: number) => {
    if (rating <= 2) return "bg-red-100 text-red-800";
    if (rating <= 3) return "bg-yellow-100 text-yellow-800";
    return "bg-green-100 text-green-800";
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "bug": return <Bug className="w-4 h-4" />;
      case "feature": return <Lightbulb className="w-4 h-4" />;
      case "usability": return <MessageSquare className="w-4 h-4" />;
      case "performance": return <AlertTriangle className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getCategoryLabel = (type: string) => {
    switch (type) {
      case "bug": return "Problème technique";
      case "feature": return "Suggestion d'amélioration";
      case "usability": return "Facilité d'utilisation";
      case "performance": return "Performance";
      case "general": return "Commentaire général";
      default: return "Non catégorisé";
    }
  };

  const getCategoryColor = (type: string) => {
    switch (type) {
      case "bug": return "bg-red-100 text-red-800";
      case "feature": return "bg-blue-100 text-blue-800";
      case "usability": return "bg-green-100 text-green-800";
      case "performance": return "bg-yellow-100 text-yellow-800";
      case "general": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  if (isLoading) {
    return <div className="p-4">Chargement des données...</div>;
  }

  if (showUserDetails && selectedUser) {
    return (
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                onClick={handleBackToOverview} 
                variant="ghost" 
                size="sm"
                className="text-blue-600 hover:text-blue-800"
              >
                ← Retour
              </Button>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Commentaires de {selectedUser}
                </CardTitle>
                <CardDescription>
                  {selectedUserComments.length} commentaire{selectedUserComments.length > 1 ? 's' : ''}
                </CardDescription>
              </div>
            </div>
            <Button onClick={exportFeedback} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Exporter
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {selectedUserComments.map((item, index) => (
              <Card key={index} className="border-l-4 border-blue-300">
                <CardContent className="p-4">
                  <div className="flex flex-wrap gap-2 mb-3">
                    <Badge variant="outline" className={getCategoryColor(item.type)}>
                      {getCategoryLabel(item.type)}
                    </Badge>
                    <Badge variant="outline" className={`${getSeverityColor(item.rating)} text-xs`}>
                      {item.rating}/5
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      📄 {item.page}
                    </Badge>
                  </div>
                  
                  {item.message && (
                    <div className="mb-3 p-3 bg-blue-50 border-l-4 border-blue-300 rounded-r-md">
                      <div className="text-xs text-blue-600 font-medium mb-1">Commentaire:</div>
                      <p className="text-sm text-gray-800 leading-relaxed break-words">
                        "{item.message}"
                      </p>
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
                    <span>Contexte: {item.context}</span>
                    <span>
                      {formatDate(new Date(item.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
            {selectedUserComments.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Aucun commentaire trouvé pour cet utilisateur
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Analyse des commentaires bêta
            </CardTitle>
            <CardDescription>
              Aperçu des retours utilisateurs pour améliorer l'application
            </CardDescription>
          </div>
          <Button onClick={exportFeedback} variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Exporter
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 gap-1 h-auto">
            <TabsTrigger value="overview" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="ratings" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Notes</TabsTrigger>
            <TabsTrigger value="feedback" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Commentaires</TabsTrigger>
            <TabsTrigger value="users" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Utilisateurs</TabsTrigger>
            <TabsTrigger value="pages" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Pages</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Total</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{feedback.length}</div>
                  <p className="text-xs text-gray-500">commentaires reçus</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Note moyenne</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{averageRating}/5</div>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={`text-sm ${
                          star <= Math.round(parseFloat(averageRating))
                            ? "text-yellow-400"
                            : "text-gray-300"
                        }`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Bugs signalés</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {feedbackByType.bug.length}
                  </div>
                  <p className="text-xs text-gray-500">nécessitent une attention</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Suggestions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {feedbackByType.feature.length}
                  </div>
                  <p className="text-xs text-gray-500">idées d'amélioration</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="ratings" className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">Répartition des notes</h3>
            {ratingDistribution.reverse().map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center space-x-3">
                <div className="w-16 text-sm font-medium">{rating} étoile{rating > 1 ? 's' : ''}</div>
                <Progress value={percentage} className="flex-1" />
                <div className="w-12 text-sm text-gray-600">{count}</div>
                <div className="w-12 text-sm text-gray-500">{percentage.toFixed(0)}%</div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="feedback" className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">Commentaires récents</h3>
            <div className="space-y-3">
              {recentFeedback.map((item, index) => (
                <Card key={index} className="p-3 sm:p-4 relative">
                  <button
                    className="absolute top-2 right-2 h-6 w-6 rounded-sm flex items-center justify-center hover:bg-red-50 hover:text-red-600 text-gray-400 z-10 border-none bg-transparent cursor-pointer"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log("Delete button clicked for index:", index);
                      deleteFeedback(index);
                    }}
                    title="Supprimer ce commentaire"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="flex flex-col space-y-2 sm:flex-row sm:items-start sm:justify-between sm:space-y-0 mb-3 pr-8">
                    <div className="flex items-center space-x-2 flex-wrap gap-1">
                      {getTypeIcon(item.type)}
                      <Badge variant="outline" className={`${getCategoryColor(item.type)} font-medium text-xs`}>
                        {getCategoryLabel(item.type)}
                      </Badge>
                      <Badge variant="outline" className={`${getSeverityColor(item.rating)} text-xs`}>
                        {item.rating}/5
                      </Badge>
                      {item.user && (
                        <Badge 
                          variant="secondary" 
                          className="bg-blue-50 text-blue-700 border-blue-200 text-xs cursor-pointer hover:bg-blue-100 transition-colors"
                          onClick={() => handleUserClick(item.user!.fullName)}
                        >
                          {item.user.fullName}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 shrink-0">
                      {formatDate(new Date(item.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr })}
                    </span>
                  </div>
                  
                  {/* User info section for mobile */}
                  {item.user && (
                    <div 
                      className="text-xs text-gray-600 mb-3 p-2 bg-gray-50 rounded-md cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleUserClick(item.user!.fullName)}
                    >
                      👤 <span className="font-medium text-blue-600 hover:text-blue-800">{item.user.fullName}</span>
                      <br className="sm:hidden" />
                      <span className="sm:ml-1">({item.user.email})</span>
                    </div>
                  )}
                  
                  {/* Comment text - prominent display */}
                  {item.message && (
                    <div className="mb-3 p-3 bg-blue-50 border-l-4 border-blue-300 rounded-r-md">
                      <div className="text-xs text-blue-600 font-medium mb-1">Commentaire:</div>
                      <p className="text-sm sm:text-base text-gray-800 leading-relaxed break-words">
                        "{item.message}"
                      </p>
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
                    <span className="font-medium">📄 {item.page}</span>
                    <span>Contexte: {item.context}</span>
                  </div>
                </Card>
              ))}
              {feedback.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  Aucun commentaire reçu pour le moment
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">Statistiques des utilisateurs</h3>
            <div className="space-y-3">
              {userStats.map((stat, index) => {
                const mostCommonTypeKey = Object.keys(stat.mostCommonType).reduce((a, b) => 
                  stat.mostCommonType[a] > stat.mostCommonType[b] ? a : b, Object.keys(stat.mostCommonType)[0]
                );
                return (
                  <Card 
                    key={index} 
                    className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => handleUserClick(stat.user.fullName)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-semibold">
                          {stat.user.firstName.charAt(0)}{stat.user.lastName.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-medium text-sm">{stat.user.fullName}</h4>
                          <p className="text-xs text-gray-500">{stat.user.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="bg-green-50 text-green-700">
                          {stat.count} commentaire{stat.count > 1 ? 's' : ''}
                        </Badge>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Note moyenne:</span>
                        <div className="flex items-center space-x-1 mt-1">
                          <span className="font-medium">{stat.averageRating.toFixed(1)}/5</span>
                          <Badge variant="outline" className={getSeverityColor(Math.round(stat.averageRating))}>
                            {Math.round(stat.averageRating)}/5
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-500">Type principal:</span>
                        <div className="mt-1">
                          <Badge variant="outline" className={`${getCategoryColor(mostCommonTypeKey)} text-xs`}>
                            {getCategoryLabel(mostCommonTypeKey)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
              {userStats.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  Aucun utilisateur identifié dans les commentaires
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="pages" className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">Commentaires par page</h3>
            <div className="space-y-3">
              {Object.entries(feedbackByPage)
                .sort(([,a], [,b]) => b - a)
                .map(([page, count]) => (
                  <div key={page} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <span className="font-medium">{page}</span>
                    <Badge variant="secondary">{count} commentaire{count > 1 ? 's' : ''}</Badge>
                  </div>
                ))}
              {Object.keys(feedbackByPage).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  Aucune donnée disponible
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
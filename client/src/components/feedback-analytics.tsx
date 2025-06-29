import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, MessageSquare, Bug, Lightbulb, AlertTriangle, Download } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";

interface FeedbackData {
  rating: number;
  type: string;
  message: string;
  context: string;
  timestamp: string;
  page: string;
}

export function FeedbackAnalytics() {
  const [feedback, setFeedback] = useState<FeedbackData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load feedback from localStorage (in production, this would be an API call)
    const storedFeedback = localStorage.getItem("userFeedback");
    if (storedFeedback) {
      setFeedback(JSON.parse(storedFeedback));
    }
    setIsLoading(false);
  }, []);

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
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-1 h-auto">
            <TabsTrigger value="overview" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="ratings" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Notes</TabsTrigger>
            <TabsTrigger value="feedback" className="text-xs sm:text-sm px-2 py-2 min-h-[40px]">Commentaires</TabsTrigger>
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
                <Card key={index} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      {getTypeIcon(item.type)}
                      <Badge variant="outline" className={`${getCategoryColor(item.type)} font-medium`}>
                        {getCategoryLabel(item.type)}
                      </Badge>
                      <Badge variant="outline" className={getSeverityColor(item.rating)}>
                        {item.rating}/5
                      </Badge>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatDate(new Date(item.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr })}
                    </span>
                  </div>
                  {item.message && (
                    <p className="text-sm text-gray-700 mt-2">{item.message}</p>
                  )}
                  <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                    <span>Page: {item.page}</span>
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
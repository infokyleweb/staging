import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, UserCheck, AlertTriangle, Search, MessageSquare, Trash2, Clock } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { EditLawyerModal } from "@/components/edit-lawyer-modal";
import { FeedbackWidget } from "@/components/feedback-widget";
import { FeedbackAnalytics } from "@/components/feedback-analytics";
import { Footer } from "@/components/footer";



interface Lawyer {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  barreauNumber: string;
  phone?: string;
  firmName?: string;
  specializations?: string[];
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week" | "month">("all");
  const [helpComments, setHelpComments] = useState<any[]>([]);
  const { toast } = useToast();

  // Load help comments from localStorage
  useEffect(() => {
    const loadHelpComments = () => {
      try {
        const comments = JSON.parse(localStorage.getItem("helpComments") || "[]");
        setHelpComments(comments.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      } catch (error) {
        console.error("Error loading help comments:", error);
        setHelpComments([]);
      }
    };
    
    loadHelpComments();
    
    // Refresh comments every 30 seconds
    const interval = setInterval(loadHelpComments, 30000);
    return () => clearInterval(interval);
  }, []);

  // Delete help comment
  const deleteHelpComment = (commentId: number) => {
    try {
      const updatedComments = helpComments.filter(comment => comment.id !== commentId);
      localStorage.setItem("helpComments", JSON.stringify(updatedComments));
      setHelpComments(updatedComments);
      toast({
        title: "Commentaire supprimé",
        description: "Le commentaire a été supprimé avec succès.",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le commentaire.",
        variant: "destructive",
      });
    }
  };

  // Fetch verification requests
  const { data: requests = [], isLoading: loadingRequests } = useQuery<VerificationRequest[]>({
    queryKey: ["/api/admin/verification-requests"],
    queryFn: async () => {
      const response = await fetch("/api/admin/verification-requests", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch requests");
      return response.json();
    },
  });

  // Fetch lawyers
  const { data: lawyers = [], isLoading: loadingLawyers } = useQuery<Lawyer[]>({
    queryKey: ["/api/admin/lawyers"],
    queryFn: async () => {
      const response = await fetch("/api/admin/lawyers", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch lawyers");
      return response.json();
    },
  });

  // Review verification request mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ id, action, notes }: { id: number; action: "approve" | "reject"; notes?: string }) => {
      const response = await fetch(`/api/admin/verification-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, notes }),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to review request");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verification-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
      setIsReviewModalOpen(false);
      setSelectedRequest(null);
      setReviewNotes("");
      toast({
        title: "Demande traitée",
        description: `La demande a été ${reviewAction === "approve" ? "approuvée" : "rejetée"} avec succès.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Toggle lawyer status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await fetch(`/api/admin/lawyers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to update status");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
      toast({
        title: "Statut mis à jour",
        description: "Le statut de l'avocat a été modifié avec succès.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Filter lawyers based on search query and date
  const filteredLawyers = lawyers.filter((lawyer: any) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = (
        lawyer.firstName?.toLowerCase().includes(query) ||
        lawyer.lastName?.toLowerCase().includes(query) ||
        lawyer.email?.toLowerCase().includes(query) ||
        lawyer.barreauNumber?.toLowerCase().includes(query) ||
        lawyer.firmName?.toLowerCase().includes(query)
      );
      if (!matchesSearch) return false;
    }

    // Date filter
    if (dateFilter !== "all") {
      const createdAt = new Date(lawyer.createdAt);
      const now = new Date();
      
      switch (dateFilter) {
        case "today":
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          return createdAt >= today;
        case "week":
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return createdAt >= weekAgo;
        case "month":
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          return createdAt >= monthAgo;
        default:
          return true;
      }
    }

    return true;
  });

  // Statistics should be based on ALL lawyers, not filtered ones
  const activeLawyers = lawyers.filter((l: any) => l.isActive);
  const inactiveLawyers = lawyers.filter((l: any) => !l.isActive);
  const unverifiedLawyers = lawyers.filter((l: any) => !l.isVerified);
  const recentLawyers = lawyers.filter((l: any) => {
    const createdAt = new Date(l.createdAt);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return createdAt > oneDayAgo;
  });



  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-8 max-w-7xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">Administration</h1>
          <p className="text-sm sm:text-base text-gray-600">Gestion des inscriptions et des comptes d'avocats</p>
        </div>

        {/* Quick Alert Summary */}
        {(unverifiedLawyers.length > 0 || recentLawyers.length > 0) && (
          <Card className="mb-4 sm:mb-6 border-orange-200 bg-orange-50">
            <CardHeader className="pb-3 px-3 sm:px-6">
              <CardTitle className="text-orange-800 flex items-center gap-2 text-base sm:text-lg">
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
                Actions requises
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs sm:text-sm">
                {unverifiedLawyers.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-red-800 font-medium">
                      {unverifiedLawyers.length} compte(s) non vérifié(s)
                    </span>
                  </div>
                )}
                {recentLawyers.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                    <span className="text-amber-800 font-medium">
                      {recentLawyers.length} nouvelle(s) inscription(s) (24h)
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6">
              <CardTitle className="text-xs sm:text-sm font-medium">Avocats actifs</CardTitle>
              <UserCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="text-lg sm:text-2xl font-bold text-green-600">{activeLawyers.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6">
              <CardTitle className="text-xs sm:text-sm font-medium">Total avocats</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="text-lg sm:text-2xl font-bold text-blue-600">{lawyers.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6">
              <CardTitle className="text-xs sm:text-sm font-medium">Comptes suspendus</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="text-lg sm:text-2xl font-bold text-red-600">{inactiveLawyers.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Help Comments Section */}
        <Card className="mb-6 sm:mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Commentaires d'aide ({helpComments.length})
            </CardTitle>
            <CardDescription>
              Messages et suggestions reçus via la page d'aide
            </CardDescription>
          </CardHeader>
          <CardContent>
            {helpComments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Aucun commentaire pour le moment</p>
              </div>
            ) : (
              <div className="space-y-4">
                {helpComments.map((comment) => (
                  <div key={comment.id} className="border rounded-lg p-3 sm:p-4 bg-white">
                    <div className="space-y-3">
                      {/* Header with timestamp and delete button */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <span className="text-xs sm:text-sm text-gray-500">
                              {formatDate(new Date(comment.timestamp), "PPpp", { locale: fr })}
                            </span>
                          </div>
                          <Badge variant="outline" className="text-xs w-fit">
                            {comment.page}
                          </Badge>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteHelpComment(comment.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 self-end sm:self-auto"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Contact information */}
                      <div className="space-y-2">
                        {comment.firstName && comment.lastName && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                            <strong className="text-sm text-gray-700 min-w-0">Nom:</strong>
                            <span className="text-sm break-words">{comment.firstName} {comment.lastName}</span>
                          </div>
                        )}
                        {comment.email && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                            <strong className="text-sm text-gray-700 min-w-0">Email:</strong>
                            <a 
                              href={`mailto:${comment.email}`}
                              className="text-sm text-blue-600 hover:underline break-all"
                            >
                              {comment.email}
                            </a>
                          </div>
                        )}
                        {comment.phone && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                            <strong className="text-sm text-gray-700 min-w-0">Téléphone:</strong>
                            <a 
                              href={`tel:${comment.phone}`}
                              className="text-sm text-blue-600 hover:underline"
                            >
                              {comment.phone}
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Message */}
                      <div className="bg-gray-50 p-3 rounded border-l-4 border-blue-400">
                        <p className="text-sm sm:text-base text-gray-800 break-words">
                          {comment.message}
                        </p>
                      </div>

                      {/* User agent info */}
                      <div className="text-xs text-gray-400 break-all sm:truncate">
                        {comment.userAgent}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lawyers Management */}
        <Card>
          <CardHeader>
            <CardTitle>Gestion des comptes avocats</CardTitle>
            <CardDescription>Modifier, activer ou suspendre les comptes d'avocats</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par nom, email, barreau..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm"
                />
              </div>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm w-full sm:w-auto"
              >
                <option value="all">Toutes les dates</option>
                <option value="today">Aujourd'hui</option>
                <option value="week">7 derniers jours</option>
                <option value="month">30 derniers jours</option>
              </select>
            </div>
            {loadingLawyers ? (
              <div className="text-center py-8">Chargement des avocats...</div>
            ) : filteredLawyers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {searchQuery ? "Aucun avocat trouvé pour cette recherche" : "Aucun avocat inscrit"}
                </p>
                {searchQuery && (
                  <p className="text-sm text-gray-400 mt-2">
                    Essayez de modifier votre recherche
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {searchQuery && (
                  <p className="text-sm text-gray-600 px-2">
                    {filteredLawyers.length} avocat{filteredLawyers.length > 1 ? 's' : ''} trouvé{filteredLawyers.length > 1 ? 's' : ''}
                  </p>
                )}
                {filteredLawyers.map((lawyer: any) => (
                  <Card key={lawyer.id} className="transition-shadow duration-200 hover:shadow-lg border border-gray-200">
                    <CardHeader className="px-3 sm:px-6 pb-3">
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-base sm:text-lg truncate">
                              {lawyer.firstName} {lawyer.lastName}
                            </CardTitle>
                            <CardDescription className="text-xs sm:text-sm break-all mt-1">
                              {lawyer.email}
                            </CardDescription>
                            <CardDescription className="text-xs sm:text-sm text-gray-500 mt-1">
                              Barreau: {lawyer.barreauNumber}
                            </CardDescription>
                            {lawyer.firmName && (
                              <p className="text-xs sm:text-sm text-gray-600 mt-1 truncate">Cabinet: {lawyer.firmName}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <Badge variant={lawyer.isVerified ? "default" : "secondary"} className="text-xs px-3 py-1">
                            {lawyer.isVerified ? "✓ Vérifié" : "⏳ Non vérifié"}
                          </Badge>
                          <Badge variant={lawyer.isActive ? "default" : "destructive"} className="text-xs px-3 py-1">
                            {lawyer.isActive ? "🟢 Actif" : "🔴 Suspendu"}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="px-3 sm:px-6 pt-4">
                      <div className="flex flex-col lg:flex-row justify-between items-start gap-6 lg:gap-4">
                        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-8 flex-1">
                          <div>
                            <p className="text-xs text-gray-500">Inscription</p>
                            <p className="font-medium text-xs sm:text-sm">{formatDate(new Date(lawyer.createdAt), 'dd/MM/yyyy HH:mm', { locale: fr })}</p>
                          </div>
                          {lawyer.phone && (
                            <div>
                              <p className="text-xs text-gray-500">Téléphone</p>
                              <p className="font-medium text-xs sm:text-sm">{lawyer.phone}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
                          <div className="flex flex-col sm:flex-row gap-3 sm:gap-2 w-full sm:w-auto">
                            <div className="flex-shrink-0 w-full sm:w-auto">
                              <EditLawyerModal
                                lawyer={lawyer}
                                onLawyerUpdated={() => {
                                  queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
                                }}
                              />
                            </div>
                            
                            <div className="flex items-center justify-between w-full sm:w-auto bg-white border-2 rounded-lg px-4 py-3 sm:px-3 sm:py-2 shadow-sm hover:shadow-md transition-shadow duration-200" style={{
                              borderColor: lawyer.isActive ? '#10b981' : '#ef4444',
                              backgroundColor: lawyer.isActive ? '#f0fdf4' : '#fef2f2'
                            }}>
                              <Label 
                                htmlFor={`lawyer-${lawyer.id}`} 
                                className="text-sm font-medium cursor-pointer select-none flex items-center gap-2"
                                style={{
                                  color: lawyer.isActive ? '#065f46' : '#991b1b'
                                }}
                              >
                                <span className="text-lg leading-none">
                                  {lawyer.isActive ? '🟢' : '🔴'}
                                </span>
                                {lawyer.isActive ? "Suspendre" : "Activer"}
                              </Label>
                              <div className="ml-4 sm:ml-3">
                                <Switch
                                  id={`lawyer-${lawyer.id}`}
                                  checked={lawyer.isActive}
                                  onCheckedChange={(checked) =>
                                    toggleStatusMutation.mutate({ id: lawyer.id, isActive: checked })
                                  }
                                  className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-red-500"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Beta Feedback Analytics */}
        <div className="mt-8">
          <FeedbackAnalytics />
        </div>

        {/* Feedback Widget */}
        <FeedbackWidget context="Administration" />

        {/* Footer */}
        <Footer context="Administration" />
      </div>
    </div>
  );
}
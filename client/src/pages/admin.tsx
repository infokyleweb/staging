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
import { Users, UserCheck, AlertTriangle, Search, MessageSquare, Trash2, Clock, UserMinus, Shield } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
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

interface Officer {
  id: number;
  firstName: string;
  lastName: string;
  matricule: string;
  department: string;
  division?: string;
  rank?: string;
  tqeCertified: boolean;
  tqeExpiryDate?: string;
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

  // Query for logout feedback
  const { data: logoutFeedback = [] } = useQuery({
    queryKey: ["/api/admin/logout-feedback"],
    retry: false,
  });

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

  // Fetch officers for admin management
  const { data: officers = [], isLoading: loadingOfficers } = useQuery<Officer[]>({
    queryKey: ["/api/officers"],
    queryFn: async () => {
      const response = await fetch("/api/officers", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch officers");
      }
      return response.json();
    },
  });

  // Delete officer mutation
  const deleteOfficerMutation = useMutation({
    mutationFn: async (officerId: number) => {
      const response = await fetch(`/api/admin/officers/${officerId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to delete officer");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
      toast({
        title: "Agent supprimé",
        description: "L'agent a été supprimé avec succès.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de supprimer l'agent.",
        variant: "destructive",
      });
    },
  });

  // Fetch verification requests
  const { data: requests = [], isLoading: loadingRequests } = useQuery<any[]>({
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
      toast({
        title: "Demande traitée",
        description: "La demande a été traitée avec succès.",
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

  // Status mutation
  const statusMutation = useMutation({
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

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (lawyerId: number) => {
      const response = await fetch(`/api/admin/lawyers/${lawyerId}/reset-password`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to reset password");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Mot de passe réinitialisé",
        description: "Le mot de passe a été réinitialisé avec succès.",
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

  // Delete lawyer mutation
  const deleteLawyerMutation = useMutation({
    mutationFn: async (lawyerId: number) => {
      const response = await fetch(`/api/admin/lawyers/${lawyerId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to delete lawyer");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
      toast({
        title: "Avocat supprimé",
        description: "L'avocat a été supprimé avec succès.",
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

        {/* Admin Tabs */}
        <Card className="mb-6 sm:mb-8">
          <Tabs defaultValue="lawyers" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="lawyers">Gestion Avocats</TabsTrigger>
                <TabsTrigger value="officers">Gestion Agents</TabsTrigger>
                <TabsTrigger value="help">Commentaires Aide</TabsTrigger>
                <TabsTrigger value="logout-feedback">Feedback Déconnexion</TabsTrigger>
              </TabsList>
            </CardHeader>

            {/* Lawyers Management Tab */}
            <TabsContent value="lawyers" className="px-0">
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-start sm:items-center justify-between">
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold">Gestion des avocats ({filteredLawyers.length})</h3>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">
                        Gérer les comptes d'avocats et leurs autorisations
                      </p>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Rechercher..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10 w-full sm:w-64 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {loadingLawyers ? (
                    <div className="text-center py-8">
                      <div className="text-gray-500">Chargement...</div>
                    </div>
                  ) : filteredLawyers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Aucun avocat trouvé</p>
                    </div>
                  ) : (
                    <div className="space-y-2 sm:space-y-3">
                      {filteredLawyers.map((lawyer: any) => (
                        <div key={lawyer.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg bg-white hover:bg-gray-50 gap-3 sm:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                                  {lawyer.firstName} {lawyer.lastName}
                                </h4>
                                <div className="flex gap-1 flex-shrink-0">
                                  <Badge variant={lawyer.isVerified ? "default" : "secondary"} className="text-xs">
                                    {lawyer.isVerified ? "Vérifié" : "Non vérifié"}
                                  </Badge>
                                  <Badge variant={lawyer.isActive ? "default" : "destructive"} className="text-xs">
                                    {lawyer.isActive ? "Actif" : "Inactif"}
                                  </Badge>
                                </div>
                              </div>
                              <div className="text-xs sm:text-sm text-gray-500 truncate">
                                {lawyer.email} • {lawyer.barreauNumber}
                              </div>
                            </div>
                            {(lawyer.firmName || lawyer.phone) && (
                              <div className="text-xs text-gray-400 mt-1 truncate">
                                {lawyer.firmName && `${lawyer.firmName}`}{lawyer.firmName && lawyer.phone && " • "}{lawyer.phone}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex flex-row sm:flex-row gap-2 flex-shrink-0">
                            <EditLawyerModal 
                              lawyer={lawyer} 
                              trigger={
                                <Button variant="outline" size="sm" className="text-xs">
                                  Modifier
                                </Button>
                              } 
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => statusMutation.mutate({ id: lawyer.id, isActive: !lawyer.isActive })}
                              disabled={statusMutation.isPending}
                              className="text-xs"
                            >
                              {lawyer.isActive ? "Suspendre" : "Activer"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => resetPasswordMutation.mutate(lawyer.id)}
                              disabled={resetPasswordMutation.isPending}
                              className="text-xs"
                            >
                              Reset MDP
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="text-xs">
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Supprimer le compte</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Êtes-vous sûr de vouloir supprimer le compte de {lawyer.firstName} {lawyer.lastName} ? Cette action est irréversible.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteLawyerMutation.mutate(lawyer.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Supprimer
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </TabsContent>

            {/* Officers Management Tab */}
            <TabsContent value="officers" className="px-0">
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-start sm:items-center justify-between">
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold">Gestion des agents ({officers.length})</h3>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">
                        Supprimer les profils d'agents et leurs données associées
                      </p>
                    </div>
                  </div>

                  {loadingOfficers ? (
                    <div className="text-center py-8">
                      <div className="text-gray-500">Chargement...</div>
                    </div>
                  ) : officers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Shield className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Aucun agent trouvé</p>
                    </div>
                  ) : (
                    <div className="space-y-2 sm:space-y-3">
                      {officers.map((officer: Officer) => (
                        <div key={officer.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg bg-white hover:bg-gray-50 gap-3 sm:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                                  {officer.firstName} {officer.lastName}
                                </h4>
                                <Badge variant="outline" className="text-xs">
                                  {officer.matricule}
                                </Badge>
                              </div>
                              <div className="text-xs sm:text-sm text-gray-500 truncate">
                                {officer.department} {officer.division && `• ${officer.division}`}
                              </div>
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              {officer.rank && `${officer.rank} • `}
                              TQE: {officer.tqeCertified ? "Certifié" : "Non certifié"}
                              {officer.tqeExpiryDate && ` (Exp: ${new Date(officer.tqeExpiryDate).toLocaleDateString()})`}
                            </div>
                          </div>
                          
                          <div className="flex gap-2 flex-shrink-0">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="text-xs">
                                  <UserMinus className="h-3 w-3 mr-1" />
                                  Supprimer
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Supprimer l'agent</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Êtes-vous sûr de vouloir supprimer l'agent {officer.firstName} {officer.lastName} ? 
                                    Cette action supprimera également tous les cas, commentaires et documents associés. 
                                    Cette action est irréversible.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteOfficerMutation.mutate(officer.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Supprimer définitivement
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </TabsContent>

            {/* Help Comments Tab */}
            <TabsContent value="help" className="px-0">
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold">Commentaires d'aide ({helpComments.length})</h3>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      Messages et suggestions reçus via la page d'aide
                    </p>
                  </div>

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
                </div>
              </CardContent>
            </TabsContent>

            {/* Logout Feedback Tab */}
            <TabsContent value="logout-feedback" className="px-0">
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold">Commentaires de déconnexion ({logoutFeedback.length})</h3>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      Feedback des utilisateurs lors de la déconnexion
                    </p>
                  </div>

                  {logoutFeedback.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Aucun commentaire de déconnexion</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {logoutFeedback.map((feedback: any) => (
                        <div key={feedback.id} className="border rounded-lg p-4 bg-white hover:bg-gray-50">
                          <div className="space-y-3">
                            {/* Header with user and timestamp */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center space-x-2">
                                <div className="text-sm font-medium text-gray-900">
                                  {feedback.userName}
                                </div>
                                <div className="text-xs text-gray-500">
                                  ({feedback.userEmail})
                                </div>
                                {feedback.category && (
                                  <Badge 
                                    variant={
                                      feedback.category === "bug" ? "destructive" :
                                      feedback.category === "feature" ? "default" :
                                      feedback.category === "issue" ? "secondary" :
                                      "outline"
                                    }
                                    className="text-xs"
                                  >
                                    {feedback.category === "bug" ? "🐛 Bug" :
                                     feedback.category === "feature" ? "💡 Fonctionnalité" :
                                     feedback.category === "issue" ? "⚠️ Problème" :
                                     feedback.category === "positive" ? "👍 Positif" :
                                     feedback.category}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center text-xs text-gray-400">
                                <Clock className="h-4 w-4 mr-1" />
                                {formatDate(new Date(feedback.createdAt), "dd/MM/yyyy 'à' HH:mm", { locale: fr })}
                              </div>
                            </div>

                            {/* Comment content */}
                            <div className="bg-gray-50 p-3 rounded border-l-4 border-blue-400">
                              <p className="text-sm sm:text-base text-gray-800 break-words">
                                {feedback.comment}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </TabsContent>
          </Tabs>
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

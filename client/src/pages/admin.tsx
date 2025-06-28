import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, UserCheck, AlertTriangle, Search } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { EditLawyerModal } from "@/components/edit-lawyer-modal";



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
  const { toast } = useToast();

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

  // Filter lawyers based on search query
  const filteredLawyers = lawyers.filter((lawyer: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      lawyer.firstName?.toLowerCase().includes(query) ||
      lawyer.lastName?.toLowerCase().includes(query) ||
      lawyer.email?.toLowerCase().includes(query) ||
      lawyer.barreauNumber?.toLowerCase().includes(query) ||
      lawyer.firmName?.toLowerCase().includes(query)
    );
  });

  const activeLawyers = filteredLawyers.filter((l: any) => l.isActive);
  const inactiveLawyers = filteredLawyers.filter((l: any) => !l.isActive);
  const unverifiedLawyers = filteredLawyers.filter((l: any) => !l.isVerified);
  const recentLawyers = filteredLawyers.filter((l: any) => {
    const createdAt = new Date(l.createdAt);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return createdAt > oneDayAgo;
  });



  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Administration</h1>
          <p className="text-gray-600">Gestion des inscriptions et des comptes d'avocats</p>
        </div>

        {/* Alert for Unverified Accounts */}
        {unverifiedLawyers.length > 0 && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Comptes non vérifiés - Action requise
              </CardTitle>
              <CardDescription className="text-red-700">
                {unverifiedLawyers.length} compte(s) en attente de vérification
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {unverifiedLawyers
                  .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((lawyer: any) => (
                    <div key={lawyer.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-200">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {lawyer.firstName} {lawyer.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{lawyer.email}</p>
                        <p className="text-sm text-gray-500">
                          Barreau: {lawyer.barreauNumber} • {lawyer.firmName || "Aucun cabinet"}
                        </p>
                        <p className="text-xs text-red-600">
                          Inscrit le {formatDate(new Date(lawyer.createdAt), 'dd/MM/yyyy HH:mm', { locale: fr })}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="destructive">Non vérifié</Badge>
                        <EditLawyerModal
                          lawyer={lawyer}
                          onLawyerUpdated={() => {
                            queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
                          }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Registrations Alert */}
        {recentLawyers.length > 0 && (
          <Card className="mb-6 border-amber-200 bg-amber-50">
            <CardHeader>
              <CardTitle className="text-amber-800 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Nouvelles inscriptions (24h)
              </CardTitle>
              <CardDescription className="text-amber-700">
                {recentLawyers.length} nouvelle(s) inscription(s) récente(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentLawyers
                  .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((lawyer: any) => (
                    <div key={lawyer.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-amber-200">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {lawyer.firstName} {lawyer.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{lawyer.email}</p>
                        <p className="text-sm text-gray-500">
                          Barreau: {lawyer.barreauNumber} • {lawyer.firmName || "Aucun cabinet"}
                        </p>
                        <p className="text-xs text-amber-600">
                          Inscrit le {formatDate(new Date(lawyer.createdAt), 'dd/MM/yyyy HH:mm', { locale: fr })}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={lawyer.isActive ? "default" : "secondary"}>
                          {lawyer.isActive ? "Actif" : "Suspendu"}
                        </Badge>
                        <Badge variant={lawyer.isVerified ? "default" : "destructive"}>
                          {lawyer.isVerified ? "Vérifié" : "Non vérifié"}
                        </Badge>
                        <EditLawyerModal
                          lawyer={lawyer}
                          onLawyerUpdated={() => {
                            queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
                          }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avocats actifs</CardTitle>
              <UserCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{activeLawyers.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total avocats</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{lawyers.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Comptes suspendus</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{inactiveLawyers.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Lawyers Management */}
        <Card>
          <CardHeader>
            <CardTitle>Gestion des comptes avocats</CardTitle>
            <CardDescription>Modifier, activer ou suspendre les comptes d'avocats</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher par nom, email, barreau ou cabinet..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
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
              <div className="space-y-4">
                {searchQuery && (
                  <p className="text-sm text-gray-600">
                    {filteredLawyers.length} avocat{filteredLawyers.length > 1 ? 's' : ''} trouvé{filteredLawyers.length > 1 ? 's' : ''}
                  </p>
                )}
                {filteredLawyers.map((lawyer: any) => (
                  <Card key={lawyer.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {lawyer.firstName} {lawyer.lastName}
                          </CardTitle>
                          <CardDescription>
                            {lawyer.email} • Barreau: {lawyer.barreauNumber}
                          </CardDescription>
                          {lawyer.firmName && (
                            <p className="text-sm text-gray-600 mt-1">Cabinet: {lawyer.firmName}</p>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={lawyer.isVerified ? "default" : "secondary"}>
                            {lawyer.isVerified ? "Vérifié" : "Non vérifié"}
                          </Badge>
                          <Badge variant={lawyer.isActive ? "default" : "destructive"}>
                            {lawyer.isActive ? "Actif" : "Suspendu"}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex space-x-6">
                          <div>
                            <p className="text-sm text-gray-500">Inscription</p>
                            <p className="font-medium">{formatDate(new Date(lawyer.createdAt), 'dd/MM/yyyy HH:mm', { locale: fr })}</p>
                          </div>
                          {lawyer.phone && (
                            <div>
                              <p className="text-sm text-gray-500">Téléphone</p>
                              <p className="font-medium">{lawyer.phone}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <EditLawyerModal
                            lawyer={lawyer}
                            onLawyerUpdated={() => {
                              queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
                            }}
                          />
                          <Label htmlFor={`lawyer-${lawyer.id}`} className="text-sm">
                            {lawyer.isActive ? "Suspendre" : "Activer"}
                          </Label>
                          <Switch
                            id={`lawyer-${lawyer.id}`}
                            checked={lawyer.isActive}
                            onCheckedChange={(checked) =>
                              toggleStatusMutation.mutate({ id: lawyer.id, isActive: checked })
                            }
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>


      </div>
    </div>
  );
}
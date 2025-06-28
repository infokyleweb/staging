import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, UserCheck, AlertTriangle } from "lucide-react";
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

  const activeLawyers = lawyers.filter((l: any) => l.isActive);
  const inactiveLawyers = lawyers.filter((l: any) => !l.isActive);



  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Administration</h1>
          <p className="text-gray-600">Gestion des inscriptions et des comptes d'avocats</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
            {loadingLawyers ? (
              <div className="text-center py-8">Chargement des avocats...</div>
            ) : lawyers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Aucun avocat inscrit</p>
              </div>
            ) : (
              <div className="space-y-4">
                {lawyers.map((lawyer: any) => (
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
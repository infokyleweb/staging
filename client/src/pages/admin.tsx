import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Clock, Users, UserCheck, AlertTriangle, Eye } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { EditLawyerModal } from "@/components/edit-lawyer-modal";

interface VerificationRequest {
  id: number;
  barreauNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  specialization?: string;
  yearsOfExperience?: number;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: number;
  notes?: string;
}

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
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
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

  const handleReview = (request: VerificationRequest, action: "approve" | "reject") => {
    setSelectedRequest(request);
    setReviewAction(action);
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = () => {
    if (!selectedRequest) return;
    reviewMutation.mutate({
      id: selectedRequest.id,
      action: reviewAction,
      notes: reviewNotes.trim() || undefined,
    });
  };

  const pendingRequests = requests.filter(r => r.status === "pending");
  const processedRequests = requests.filter(r => r.status !== "pending");
  const activeLawyers = lawyers.filter(l => l.isActive);
  const inactiveLawyers = lawyers.filter(l => !l.isActive);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="text-orange-600 border-orange-200"><Clock className="w-3 h-3 mr-1" />En attente</Badge>;
      case "approved":
        return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Approuvée</Badge>;
      case "rejected":
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejetée</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Administration</h1>
          <p className="text-gray-600">Gestion des inscriptions et des comptes d'avocats</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Demandes en attente</CardTitle>
              <Clock className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{pendingRequests.length}</div>
            </CardContent>
          </Card>
          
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
              <CardTitle className="text-sm font-medium">Total des inscriptions</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{requests.length}</div>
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

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending">Demandes en attente ({pendingRequests.length})</TabsTrigger>
            <TabsTrigger value="processed">Demandes traitées ({processedRequests.length})</TabsTrigger>
            <TabsTrigger value="lawyers">Avocats inscrits ({lawyers.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {loadingRequests ? (
              <div className="text-center py-8">Chargement des demandes...</div>
            ) : pendingRequests.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Aucune demande en attente</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingRequests.map((request) => (
                  <Card key={request.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {request.firstName} {request.lastName}
                          </CardTitle>
                          <CardDescription>
                            {request.email} • Barreau: {request.barreauNumber}
                          </CardDescription>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getStatusBadge(request.status)}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-gray-500">Spécialisation</p>
                          <p className="font-medium">{request.specialization || "Non spécifiée"}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Expérience</p>
                          <p className="font-medium">{request.yearsOfExperience || 0} ans</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Date de soumission</p>
                          <p className="font-medium">{formatDate(new Date(request.submittedAt), 'dd/MM/yyyy', { locale: fr })}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Actions</p>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() => handleReview(request, "approve")}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approuver
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReview(request, "reject")}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Rejeter
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="processed" className="space-y-4">
            {processedRequests.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-gray-500">Aucune demande traitée</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {processedRequests.map((request) => (
                  <Card key={request.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {request.firstName} {request.lastName}
                          </CardTitle>
                          <CardDescription>
                            {request.email} • Barreau: {request.barreauNumber}
                          </CardDescription>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getStatusBadge(request.status)}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">Date de traitement</p>
                          <p className="font-medium">
                            {request.reviewedAt ? formatDate(new Date(request.reviewedAt), 'dd/MM/yyyy', { locale: fr }) : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Notes</p>
                          <p className="font-medium text-sm">{request.notes || "Aucune note"}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="lawyers" className="space-y-4">
            {loadingLawyers ? (
              <div className="text-center py-8">Chargement des avocats...</div>
            ) : lawyers.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Aucun avocat inscrit</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {lawyers.map((lawyer) => (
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
                        <div>
                          <p className="text-sm text-gray-500">Membre depuis</p>
                          <p className="font-medium">{formatDate(new Date(lawyer.createdAt), 'dd/MM/yyyy', { locale: fr })}</p>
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
          </TabsContent>
        </Tabs>

        {/* Review Modal */}
        <Dialog open={isReviewModalOpen} onOpenChange={setIsReviewModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {reviewAction === "approve" ? "Approuver" : "Rejeter"} la demande
              </DialogTitle>
              <DialogDescription>
                {selectedRequest && (
                  <>Demande de {selectedRequest.firstName} {selectedRequest.lastName}</>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="notes">Notes (optionnel)</Label>
                <Textarea
                  id="notes"
                  placeholder="Ajoutez des commentaires sur cette décision..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReviewModalOpen(false)}>
                Annuler
              </Button>
              <Button
                onClick={handleSubmitReview}
                disabled={reviewMutation.isPending}
                className={reviewAction === "approve" ? "bg-green-600 hover:bg-green-700" : ""}
                variant={reviewAction === "reject" ? "destructive" : "default"}
              >
                {reviewMutation.isPending ? "Traitement..." : (reviewAction === "approve" ? "Approuver" : "Rejeter")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
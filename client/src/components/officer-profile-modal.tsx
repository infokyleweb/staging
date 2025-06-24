import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { OfficerDetails } from "@/lib/types";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { FileText, Calendar, MapPin, Users, MessageSquare, Plus, Edit, AlertTriangle } from "lucide-react";
import { AddCaseModal } from "./add-case-modal";
import { EditCaseModal } from "./edit-case-modal";
import { EditOfficerModal } from "./edit-officer-modal";

const commentSchema = z.object({
  content: z.string().min(10, "Le commentaire doit contenir au moins 10 caractères"),
  severity: z.enum(["low", "medium", "high", "critical"]),
  authorName: z.string().min(2, "Le nom de l'auteur est requis"),
  caseId: z.number().optional(),
});

const violationSchema = z.object({
  violationType: z.string().min(1, "Le type de violation est requis"),
  description: z.string().optional(),
  authorName: z.string().min(2, "Le nom de l'auteur est requis"),
  caseId: z.number(),
});

// Violations prédéfinies
const VIOLATION_TYPES = [
  {
    id: "droit_avocat",
    label: "Violation du droit à l'avocat",
    description: "Article 10(b) de la Charte - Droit de retenir et d'instruire un avocat"
  },
  {
    id: "droit_silence",
    label: "Violation du droit au silence",
    description: "Article 7 de la Charte - Droit de garder le silence"
  },
  {
    id: "motifs_arrestation",
    label: "Pas informé des motifs de l'arrestation",
    description: "Article 10(a) de la Charte - Droit d'être informé des motifs"
  },
  {
    id: "fouille_abusive",
    label: "Fouille ou perquisition abusive",
    description: "Article 8 de la Charte - Protection contre les fouilles abusives"
  },
  {
    id: "detention_arbitraire",
    label: "Détention arbitraire",
    description: "Article 9 de la Charte - Protection contre la détention arbitraire"
  },
  {
    id: "force_excessive",
    label: "Usage excessif de la force",
    description: "Article 7 de la Charte - Droit à la sécurité de la personne"
  }
];

// Commentaires prédéfinis
const PREDEFINED_COMMENTS = [
  {
    category: "Crédibilité",
    comments: [
      "Le juge ne croit pas l'agent de la paix",
      "L'agent se contredit sur plusieurs éléments",
      "Témoignage incohérent de l'agent",
      "Version des faits peu convaincante"
    ]
  },
  {
    category: "Procédure",
    comments: [
      "Non-respect de la procédure policière",
      "Enquête bâclée ou incomplète",
      "Violation des droits constitutionnels",
      "Erreur dans la collecte de preuves"
    ]
  },
  {
    category: "Comportement",
    comments: [
      "Attitude agressive ou intimidante",
      "Manque de professionnalisme",
      "Usage excessif de la force",
      "Comportement discriminatoire"
    ]
  }
];

type CommentForm = z.infer<typeof commentSchema>;
type ViolationForm = z.infer<typeof violationSchema>;

interface OfficerProfileModalProps {
  officer: OfficerDetails | null;
  isOpen: boolean;
  onClose: () => void;
}

export function OfficerProfileModal({ officer, isOpen, onClose }: OfficerProfileModalProps) {
  const [activeTab, setActiveTab] = useState("cases");
  const [showAddOptions, setShowAddOptions] = useState<number | null>(null);
  const [selectedViolationType, setSelectedViolationType] = useState("");
  const { toast } = useToast();

  const commentForm = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: "",
      severity: "medium",
      authorName: "",
      caseId: undefined,
    },
  });

  const violationForm = useForm<ViolationForm>({
    resolver: zodResolver(violationSchema),
    defaultValues: {
      violationType: "",
      description: "",
      authorName: "",
      caseId: 0,
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (data: CommentForm) => {
      return await apiRequest(`/api/officers/${officer.id}/comments`, {
        method: "POST",
        body: JSON.stringify({
          ...data,
          officerId: officer.id,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] });
      commentForm.reset();
      setShowAddOptions(null);
      toast({
        title: "Commentaire ajouté",
        description: "Le commentaire a été enregistré avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le commentaire.",
        variant: "destructive",
      });
    },
  });

  const violationMutation = useMutation({
    mutationFn: async (data: ViolationForm) => {
      return await apiRequest(`/api/officers/${officer.id}/violations`, {
        method: "POST",
        body: JSON.stringify({
          ...data,
          officerId: officer.id,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] });
      violationForm.reset();
      setSelectedViolationType("");
      setShowAddOptions(null);
      toast({
        title: "Violation ajoutée",
        description: "La violation a été enregistrée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter la violation.",
        variant: "destructive",
      });
    },
  });

  const onCommentSubmit = (data: CommentForm) => {
    commentMutation.mutate(data);
  };

  const onViolationSubmit = (data: ViolationForm) => {
    violationMutation.mutate(data);
  };

  const handlePredefinedComment = (comment: string) => {
    commentForm.setValue("content", comment);
  };

  const handleViolationSelect = (violationType: string) => {
    setSelectedViolationType(violationType);
    violationForm.setValue("violationType", violationType);
    const violation = VIOLATION_TYPES.find(v => v.id === violationType);
    if (violation) {
      violationForm.setValue("description", violation.description);
    }
  };

  if (!officer) return null;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "info": return "bg-blue-100 text-blue-800";
      case "concern": return "bg-yellow-100 text-yellow-800";
      case "serious": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case "info": return "Information";
      case "concern": return "Préoccupation";
      case "serious": return "Problème sérieux";
      default: return severity;
    }
  };

  const getSeverityBorderColor = (severity: string) => {
    switch (severity) {
      case "info": return "border-blue-400 bg-blue-50";
      case "concern": return "border-yellow-400 bg-yellow-50";
      case "serious": return "border-red-400 bg-red-50";
      default: return "border-gray-400 bg-gray-50";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Profil de l'Agent</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Officer Info */}
          <div className="lg:col-span-1">
            <div className="bg-gray-50 rounded-lg p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Informations de base</h4>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Nom complet</dt>
                  <dd className="text-sm text-gray-900">{officer.lastName}, {officer.firstName}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Matricule</dt>
                  <dd className="text-sm font-mono text-gray-900">{officer.matricule}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Corps de police</dt>
                  <dd className="text-sm text-gray-900">{officer.department}</dd>
                </div>
                {officer.division && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Poste/Division</dt>
                    <dd className="text-sm text-gray-900">{officer.division}</dd>
                  </div>
                )}
                {officer.rank && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Grade</dt>
                    <dd className="text-sm text-gray-900">{officer.rank}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500">Certification TQE</dt>
                  <dd className="flex items-center space-x-2">
                    <div className="flex flex-col space-y-2">
                      <Badge 
                        variant={
                          officer.tqeCertified 
                            ? (officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() ? "destructive" : "default")
                            : "secondary"
                        }
                        className={`w-fit ${
                          officer.tqeCertified 
                            ? (officer.tqeExpiryDate && new Date(officer.tqeExpiryDate) < new Date() 
                                ? "bg-red-100 text-red-800" 
                                : "bg-green-100 text-green-800"
                              )
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {officer.tqeCertified ? "Certifié" : "Non certifié"}
                      </Badge>
                      {officer.tqeCertified && officer.tqeExpiryDate && (
                        <div className={`text-xs ${new Date(officer.tqeExpiryDate) < new Date() ? "text-red-600 font-medium" : "text-gray-500"}`}>
                          Expire le: {formatDate(new Date(officer.tqeExpiryDate), 'dd/MM/yyyy', { locale: fr })}
                          {new Date(officer.tqeExpiryDate) < new Date() && (
                            <span className="block text-red-600 font-semibold mt-1">⚠️ EXPIRÉE</span>
                          )}
                        </div>
                      )}
                    </div>
                  </dd>
                </div>
              </dl>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <EditOfficerModal 
                  officer={officer}
                  trigger={
                    <Button variant="outline" className="w-full">
                      <Edit className="w-4 h-4 mr-2" />
                      Modifier les informations
                    </Button>
                  }
                  onOfficerUpdated={() => {
                    queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] });
                    queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
                  }}
                />
              </div>
              
              <div className="mt-6 pt-4 border-t border-gray-200">
                <h5 className="text-sm font-medium text-gray-900 mb-3">Statistiques</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-white rounded">
                    <div className="text-lg font-semibold text-gray-900">{officer.totalCases}</div>
                    <div className="text-xs text-gray-500">Dossiers</div>
                  </div>
                  <div className="text-center p-3 bg-white rounded">
                    <div className={`text-lg font-semibold ${officer.totalComments > 5 ? 'text-legal-accent' : 'text-gray-900'}`}>
                      {officer.totalComments}
                    </div>
                    <div className="text-xs text-gray-500">Commentaires</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Cases and Comments */}
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="cases">Dossiers judiciaires</TabsTrigger>
                <TabsTrigger value="comments">Commentaires d'avocats</TabsTrigger>
                <TabsTrigger value="timeline">Chronologie</TabsTrigger>
              </TabsList>
              
              <TabsContent value="cases" className="mt-4">
                <div className="space-y-4">
                  {/* Add Case Button */}
                  <div className="flex justify-between items-center">
                    <h6 className="font-medium text-gray-900">Dossiers Judiciaires</h6>
                    <AddCaseModal 
                      officerId={officer.id}
                      officerName={`${officer.lastName}, ${officer.firstName}`}
                      trigger={
                        <Button size="sm" className="bg-legal-primary hover:bg-blue-700">
                          <Plus className="w-3 h-3 mr-1" />
                          Nouveau Dossier
                        </Button>
                      }
                    />
                  </div>
                  
                  {officer.cases.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500 mb-4">Aucun dossier enregistré.</p>
                      <AddCaseModal 
                        officerId={officer.id}
                        officerName={`${officer.lastName}, ${officer.firstName}`}
                        trigger={
                          <Button variant="outline" className="text-legal-primary border-legal-primary hover:bg-legal-primary hover:text-white">
                            <Plus className="w-4 h-4 mr-2" />
                            Ajouter le Premier Dossier
                          </Button>
                        }
                      />
                    </div>
                  ) : (
                    officer.cases.map((caseItem) => (
                      <div key={caseItem.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h6 className="font-medium text-gray-900">{caseItem.title}</h6>
                            <p className="text-sm text-gray-600 mt-1">Dossier: {caseItem.caseNumber}</p>
                            <p className="text-sm text-gray-600">{caseItem.court}</p>
                            <div className="flex items-center mt-2 space-x-4">
                              <span className="text-xs text-gray-500">
                                {formatDate(new Date(caseItem.date), 'd MMMM yyyy', { locale: fr })}
                              </span>
                              <Badge variant={caseItem.status === 'En cours' ? 'default' : 'secondary'}>
                                {caseItem.status}
                              </Badge>
                            </div>
                          </div>
                          <div className="ml-4 flex space-x-2">
                            <EditCaseModal 
                              caseData={{
                                id: caseItem.id,
                                title: caseItem.title,
                                caseNumber: caseItem.caseNumber,
                                court: caseItem.court,
                                date: caseItem.date,
                                status: caseItem.status,
                              }}
                              onCaseUpdated={() => queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] })}
                            />
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-legal-primary hover:text-blue-700"
                              onClick={() => setShowAddOptions(showAddOptions === caseItem.id ? null : caseItem.id)}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Ajouter
                            </Button>
                            <Button variant="outline" size="sm" className="text-legal-primary hover:text-blue-700">
                              <FileText className="w-3 h-3 mr-1" />
                              PDF
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      {showAddOptions === caseItem.id && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                          <Tabs defaultValue="comment" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 mb-4">
                              <TabsTrigger value="comment">Commentaire</TabsTrigger>
                              <TabsTrigger value="violation">Violation</TabsTrigger>
                            </TabsList>
                            
                            <TabsContent value="comment" className="space-y-4">
                              <div>
                                <h6 className="font-medium text-sm mb-2">Commentaires prédéfinis :</h6>
                                <div className="space-y-2">
                                  {PREDEFINED_COMMENTS.map((category) => (
                                    <div key={category.category}>
                                      <h6 className="text-xs font-medium text-gray-600 mb-1">{category.category}</h6>
                                      <div className="grid grid-cols-1 gap-1">
                                        {category.comments.map((comment, idx) => (
                                          <Button
                                            key={idx}
                                            variant="outline"
                                            size="sm"
                                            className="h-auto p-2 text-left justify-start text-xs"
                                            onClick={() => handlePredefinedComment(comment)}
                                          >
                                            {comment}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              
                              <Form {...commentForm}>
                                <form onSubmit={commentForm.handleSubmit((data) => onCommentSubmit({...data, caseId: caseItem.id}))} className="space-y-3">
                                  <FormField
                                    control={commentForm.control}
                                    name="authorName"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel className="text-sm">Votre nom</FormLabel>
                                        <FormControl>
                                          <input
                                            {...field}
                                            className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                                            placeholder="Nom de l'avocat"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <FormField
                                    control={commentForm.control}
                                    name="content"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel className="text-sm">Commentaire</FormLabel>
                                        <FormControl>
                                          <Textarea
                                            {...field}
                                            placeholder="Entrez votre commentaire ou sélectionnez un commentaire prédéfini..."
                                            className="min-h-16 text-sm"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <FormField
                                    control={commentForm.control}
                                    name="severity"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel className="text-sm">Sévérité</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                          <FormControl>
                                            <SelectTrigger className="h-8">
                                              <SelectValue />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            <SelectItem value="low">Faible</SelectItem>
                                            <SelectItem value="medium">Modéré</SelectItem>
                                            <SelectItem value="high">Élevé</SelectItem>
                                            <SelectItem value="critical">Critique</SelectItem>
                                          </SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <div className="flex gap-2">
                                    <Button
                                      type="submit"
                                      size="sm"
                                      disabled={commentMutation.isPending}
                                      className="bg-legal-primary hover:bg-blue-700"
                                    >
                                      {commentMutation.isPending ? "Ajout..." : "Ajouter"}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setShowAddOptions(null)}
                                    >
                                      Annuler
                                    </Button>
                                  </div>
                                </form>
                              </Form>
                            </TabsContent>
                            
                            <TabsContent value="violation" className="space-y-4">
                              <div>
                                <h6 className="font-medium text-sm mb-2">Types de violations :</h6>
                                <div className="space-y-2">
                                  {VIOLATION_TYPES.map((violation) => (
                                    <Button
                                      key={violation.id}
                                      variant={selectedViolationType === violation.id ? "default" : "outline"}
                                      size="sm"
                                      className="h-auto p-2 text-left justify-start text-xs w-full"
                                      onClick={() => handleViolationSelect(violation.id)}
                                    >
                                      <div>
                                        <div className="font-medium">{violation.label}</div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                          {violation.description}
                                        </div>
                                      </div>
                                    </Button>
                                  ))}
                                </div>
                              </div>
                              
                              <Form {...violationForm}>
                                <form onSubmit={violationForm.handleSubmit((data) => onViolationSubmit({...data, caseId: caseItem.id}))} className="space-y-3">
                                  <FormField
                                    control={violationForm.control}
                                    name="authorName"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel className="text-sm">Votre nom</FormLabel>
                                        <FormControl>
                                          <input
                                            {...field}
                                            className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                                            placeholder="Nom de l'avocat"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <FormField
                                    control={violationForm.control}
                                    name="description"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel className="text-sm">Détails supplémentaires (optionnel)</FormLabel>
                                        <FormControl>
                                          <Textarea
                                            {...field}
                                            placeholder="Ajoutez des détails spécifiques..."
                                            className="min-h-16 text-sm"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <div className="flex gap-2">
                                    <Button
                                      type="submit"
                                      size="sm"
                                      disabled={violationMutation.isPending || !selectedViolationType}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      <AlertTriangle className="w-3 h-3 mr-1" />
                                      {violationMutation.isPending ? "Ajout..." : "Ajouter violation"}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setShowAddOptions(null)}
                                    >
                                      Annuler
                                    </Button>
                                  </div>
                                </form>
                              </Form>
                            </TabsContent>
                          </Tabs>
                        </div>
                      )}
                    ))
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="comments" className="mt-4">
                <div className="space-y-6">
                  {/* Existing Comments */}
                  <div className="space-y-4">
                    {officer.comments && officer.comments.length > 0 ? (
                      officer.comments.map((comment) => (
                        <div key={comment.id} className="bg-white border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-medium text-gray-900">{comment.authorName}</span>
                            <div className="flex items-center gap-2">
                              <Badge variant={comment.severity === "critical" ? "destructive" : 
                                           comment.severity === "high" ? "destructive" :
                                           comment.severity === "medium" ? "secondary" : "outline"}>
                                {comment.severity === "low" ? "Faible" :
                                 comment.severity === "medium" ? "Modéré" :
                                 comment.severity === "high" ? "Élevé" : "Critique"}
                              </Badge>
                              <span className="text-sm text-gray-500">
                                {formatDate(comment.createdAt, "d MMM yyyy", { locale: fr })}
                              </span>
                            </div>
                          </div>
                          <p className="text-gray-700">{comment.content}</p>
                          {comment.caseId && (
                            <p className="text-xs text-gray-500 mt-2">
                              Lié au dossier #{comment.caseId}
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">Aucun commentaire</p>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
                        <FormField
                          control={form.control}
                          name="caseId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dossier concerné (optionnel)</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Commentaire général ou lié à un dossier spécifique" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="general">Commentaire général sur l'agent</SelectItem>
                                  {officer.cases.map((caseItem) => (
                                    <SelectItem key={caseItem.id} value={caseItem.id.toString()}>
                                      {caseItem.title} - {caseItem.caseNumber}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="content"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Textarea 
                                  placeholder="Décrivez votre observation professionnelle..."
                                  className="resize-none"
                                  rows={3}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-between items-center">
                          <FormField
                            control={form.control}
                            name="severity"
                            render={({ field }) => (
                              <FormItem>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="w-48">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="info">Information</SelectItem>
                                    <SelectItem value="concern">Préoccupation</SelectItem>
                                    <SelectItem value="serious">Problème sérieux</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button 
                            type="submit" 
                            className="bg-legal-primary hover:bg-blue-700"
                            disabled={addCommentMutation.isPending}
                          >
                            {addCommentMutation.isPending ? "Publication..." : "Publier"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </div>
                  
                  {/* Existing Comments */}
                  <div className="space-y-6">
                    {officer.comments.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">Aucun commentaire enregistré.</p>
                    ) : (
                      officer.comments.map((comment) => {
                        const relatedCase = comment.caseId ? officer.cases.find(c => c.id === comment.caseId) : null;
                        return (
                          <div key={comment.id} className={`border-l-4 p-4 rounded-r-lg ${getSeverityBorderColor(comment.severity)}`}>
                            {relatedCase && (
                              <div className="text-xs text-blue-600 mb-2 bg-blue-50 px-2 py-1 rounded">
                                Dossier: {relatedCase.title} - {relatedCase.caseNumber}
                              </div>
                            )}
                            <div className="flex justify-between items-start mb-2">
                              <div className="font-medium text-gray-900">{comment.authorName}</div>
                              <div className="text-sm text-gray-500">
                                {formatDate(new Date(comment.createdAt), 'd MMMM yyyy', { locale: fr })}
                              </div>
                            </div>
                            <p className="text-gray-700">{comment.content}</p>
                            <div className="mt-3 flex items-center space-x-4">
                              <Badge className={getSeverityColor(comment.severity)}>
                                {getSeverityLabel(comment.severity)}
                              </Badge>
                              {comment.caseId && (
                                <span className="text-xs text-gray-500">Dossier lié</span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="timeline" className="mt-4">
                <div className="space-y-6">
                  <div className="text-center py-4">
                    <h6 className="font-medium text-gray-900 mb-2">Chronologie des Activités</h6>
                    <p className="text-sm text-gray-600">Historique des dossiers et commentaires pour cet agent</p>
                  </div>
                  
                  {/* Timeline */}
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    
                    <div className="space-y-6">
                      {/* Combine cases and comments, sort by date */}
                      {[
                        ...officer.cases.map(caseItem => ({
                          type: 'case' as const,
                          date: new Date(caseItem.date),
                          data: caseItem
                        })),
                        ...officer.comments.map(comment => ({
                          type: 'comment' as const,
                          date: new Date(comment.createdAt),
                          data: comment
                        }))
                      ]
                        .sort((a, b) => b.date.getTime() - a.date.getTime())
                        .map((item, index) => (
                          <div key={`${item.type}-${item.data.id}`} className="relative flex items-start">
                            {/* Timeline dot */}
                            <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-4 border-white shadow-md ${
                              item.type === 'case' 
                                ? 'bg-blue-500' 
                                : item.data.severity === 'serious' 
                                  ? 'bg-red-500'
                                  : item.data.severity === 'concern'
                                    ? 'bg-yellow-500'
                                    : 'bg-green-500'
                            }`}>
                              {item.type === 'case' ? (
                                <FileText className="w-5 h-5 text-white" />
                              ) : (
                                <MessageSquare className="w-5 h-5 text-white" />
                              )}
                            </div>
                            
                            {/* Timeline content */}
                            <div className="ml-6 flex-1 bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <Badge variant={item.type === 'case' ? 'default' : 'secondary'}>
                                    {item.type === 'case' ? 'Dossier' : 'Commentaire'}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    {formatDate(item.date, 'd MMMM yyyy à HH:mm', { locale: fr })}
                                  </span>
                                </div>
                              </div>
                              
                              {item.type === 'case' ? (
                                <div>
                                  <h6 className="font-medium text-gray-900">{item.data.title}</h6>
                                  <p className="text-sm text-gray-600 mt-1">
                                    Dossier: {item.data.caseNumber} • {item.data.court}
                                  </p>
                                  <div className="mt-2">
                                    <Badge variant={item.data.status === 'En cours' ? 'default' : 'secondary'}>
                                      {item.data.status}
                                    </Badge>
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-medium text-sm text-gray-900">
                                      {item.data.authorName}
                                    </span>
                                    <Badge className={getSeverityColor(item.data.severity)}>
                                      {getSeverityLabel(item.data.severity)}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-gray-700">{item.data.content}</p>
                                  {item.data.caseId && (
                                    <div className="mt-2">
                                      {(() => {
                                        const relatedCase = officer.cases.find(c => c.id === item.data.caseId);
                                        return relatedCase ? (
                                          <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                            Lié au dossier: {relatedCase.title}
                                          </div>
                                        ) : null;
                                      })()}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      
                      {/* Empty state */}
                      {officer.cases.length === 0 && officer.comments.length === 0 && (
                        <div className="text-center py-8">
                          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-500">Aucune activité enregistrée</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

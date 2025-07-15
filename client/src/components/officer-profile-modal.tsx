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
import { FileText, Calendar, MapPin, Users, MessageSquare, Plus, Edit, User, Download } from "lucide-react";
import { AddCaseModalNew } from "./add-case-modal-new";
import { EditCaseModalNew } from "./edit-case-modal-new";
import { EditOfficerModal } from "./edit-officer-modal";
import { DocumentViewerModal } from "./document-viewer-modal";

const commentSchema = z.object({
  content: z.string().min(10, "Le commentaire doit contenir au moins 10 caractères"),
  severity: z.enum(["info", "concern", "serious"]),
  authorName: z.string().min(2, "Le nom de l'auteur est requis"),
  caseId: z.string().optional(),
});

type CommentForm = z.infer<typeof commentSchema>;

interface OfficerProfileModalProps {
  officer: OfficerDetails | null;
  isOpen: boolean;
  onClose: () => void;
}

export function OfficerProfileModal({ officer, isOpen, onClose }: OfficerProfileModalProps) {
  const [activeTab, setActiveTab] = useState("cases");
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<{ id: number; title: string; caseId?: number } | null>(null);
  const { toast } = useToast();

  // Function to handle document viewing
  const handleViewDocuments = async (caseId: number, caseTitle: string) => {
    setSelectedDocument({ id: 0, title: caseTitle, caseId: caseId });
    setIsDocumentModalOpen(true);
  };

  const form = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: "",
      severity: "info",
      authorName: "Me. Jean Tremblay", // This would come from user session
      caseId: "general",
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (data: CommentForm) => {
      const res = await apiRequest("POST", "/api/comments", {
        ...data,
        officerId: officer!.id,
        caseId: data.caseId && data.caseId !== "general" ? parseInt(data.caseId) : null,
        authorName: "Me",
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Commentaire ajouté",
        description: "Votre observation a été enregistrée avec succès.",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le commentaire. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CommentForm) => {
    addCommentMutation.mutate(data);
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
    <>
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto p-3 sm:p-6 sm:w-full">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Profil de l'Agent</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Officer Info */}
          <div className="lg:col-span-1">
            <div className="bg-gray-50 rounded-lg p-4 sm:p-6">
              <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Informations de base</h4>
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
              <TabsList className="grid w-full grid-cols-3 h-auto p-1">
                <TabsTrigger value="cases" className="text-xs sm:text-sm px-1 sm:px-3 py-2">
                  <span className="hidden sm:inline">Dossiers judiciaires</span>
                  <span className="sm:hidden">Dossiers</span>
                </TabsTrigger>
                <TabsTrigger value="comments" className="text-xs sm:text-sm px-1 sm:px-3 py-2">
                  <span className="hidden sm:inline">Commentaires d'avocats</span>
                  <span className="sm:hidden">Commentaires</span>
                </TabsTrigger>
                <TabsTrigger value="timeline" className="text-xs sm:text-sm px-1 sm:px-3 py-2">
                  <span className="hidden sm:inline">Chronologie</span>
                  <span className="sm:hidden">Historique</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="cases" className="mt-3 sm:mt-4">
                <div className="space-y-3 sm:space-y-4">
                  {/* Add Case Button */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <h6 className="font-medium text-gray-900 text-sm sm:text-base">Dossiers Judiciaires</h6>
                    <AddCaseModalNew 
                      officerId={officer.id}
                      officerName={`${officer.lastName}, ${officer.firstName}`}
                      trigger={
                        <Button size="sm" className="bg-legal-primary hover:bg-blue-700 text-xs sm:text-sm w-full sm:w-auto">
                          <Plus className="w-3 h-3 mr-1" />
                          <span className="hidden sm:inline">Nouveau Dossier</span>
                          <span className="sm:hidden">Nouveau</span>
                        </Button>
                      }
                    />
                  </div>
                  
                  {officer.cases.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500 mb-4">Aucun dossier enregistré.</p>
                      <AddCaseModalNew 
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
                      <div key={caseItem.id} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-sm transition-shadow">
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <h6 className="font-medium text-gray-900 text-sm sm:text-base truncate">{caseItem.title}</h6>
                            <p className="text-xs sm:text-sm text-gray-600 mt-1">Dossier: {caseItem.caseNumber}</p>
                            <p className="text-xs sm:text-sm text-gray-600">{caseItem.court}</p>
                            
                            {((caseItem as any).assignedLawyer || (caseItem as any).lawyerFirm) && (
                              <div className="mt-1 text-sm text-blue-700">
                                {(caseItem as any).assignedLawyer && (
                                  <p>Avocat: {(caseItem as any).assignedLawyer}</p>
                                )}
                                {(caseItem as any).lawyerFirm && (
                                  <p>Cabinet: {(caseItem as any).lawyerFirm}</p>
                                )}
                              </div>
                            )}

                            {(caseItem as any).verdict && (
                              <div className="mt-2 p-2 bg-green-50 rounded border-l-4 border-green-400">
                                <p className="text-sm font-medium text-green-800">Verdict:</p>
                                <p className="text-sm text-green-700">{(caseItem as any).verdict}</p>
                              </div>
                            )}
                            
                            <div className="flex items-center mt-2 space-x-4">
                              <span className="text-xs text-gray-500">
                                {formatDate(new Date(caseItem.date), 'd MMMM yyyy', { locale: fr })}
                              </span>
                              <Badge variant={caseItem.status === 'En cours' ? 'default' : 'secondary'}>
                                {caseItem.status}
                              </Badge>
                            </div>
                            {caseItem.allegedViolations && caseItem.allegedViolations.length > 0 && (
                              <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                                <div className="text-sm font-medium text-red-800 mb-2">Violations alléguées:</div>
                                <div className="flex flex-wrap gap-2">
                                  {caseItem.allegedViolations.map((violation, index) => (
                                    <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-red-100 text-red-800 border border-red-300 font-medium">
                                      {violation}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                          </div>
                          <div className="mt-3 sm:mt-0 sm:ml-4 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                            <EditCaseModalNew 
                              caseData={{
                                id: caseItem.id,
                                title: caseItem.title,
                                caseNumber: caseItem.caseNumber,
                                court: caseItem.court,
                                date: caseItem.date,
                                status: caseItem.status,
                                allegedViolations: caseItem.allegedViolations || [],
                                assignedLawyer: (caseItem as any).assignedLawyer,
                                lawFirm: (caseItem as any).lawyerFirm,
                                verdict: (caseItem as any).verdict
                              }}
                              onCaseUpdated={() => queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] })}
                            />
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-legal-primary hover:text-blue-700 text-xs sm:text-sm w-full sm:w-auto"
                              onClick={() => handleViewDocuments(caseItem.id, caseItem.title)}
                            >
                              <FileText className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">PDF</span>
                              <span className="sm:hidden">Documents</span>
                              {(caseItem as any).documentCount !== undefined && (
                                <span className="ml-1 bg-legal-primary text-white rounded-full px-2 py-0.5 text-xs min-w-[20px] text-center">
                                  {(caseItem as any).documentCount}
                                </span>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="comments" className="mt-3 sm:mt-4">
                <div className="space-y-4 sm:space-y-6">
                  {/* Add Comment Form */}
                  <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                    <h6 className="font-medium text-gray-900 mb-3 text-sm sm:text-base">Ajouter un commentaire</h6>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                                <div className="space-y-3">
                                  <Textarea 
                                    placeholder="Décrivez votre observation professionnelle..."
                                    className="resize-none"
                                    rows={3}
                                    {...field}
                                  />
                                  <div className="space-y-2">
                                    <div className="text-xs font-medium text-gray-700">Suggestions de commentaires:</div>
                                    <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto p-2 border rounded bg-gray-50">
                                      {[
                                        "La juge ne croit pas l'agent de la paix",
                                        "L'agent se contredit sur plusieurs éléments",
                                        "Témoignage de l'agent peu crédible",
                                        "Contradictions dans le rapport d'arrestation",
                                        "L'agent n'a pas respecté les procédures standard",
                                        "Manque de formation évident de l'agent",
                                        "L'agent a agi de façon disproportionnée",
                                        "Preuve obtenue de façon illégale",
                                        "Délai déraisonnable entre l'arrestation et les accusations",
                                        "L'agent a outrepassé ses pouvoirs",
                                        "Témoignage de l'agent incohérent avec la vidéo",
                                        "L'agent n'a pas lu les droits correctement",
                                        "Fouille effectuée sans motifs raisonnables",
                                        "L'agent a utilisé des techniques d'interrogatoire abusives",
                                        "Profilage racial évident dans l'intervention"
                                      ].map((suggestion, index) => (
                                        <button
                                          key={index}
                                          type="button"
                                          onClick={() => {
                                            const currentValue = field.value || "";
                                            const newValue = currentValue ? `${currentValue}\n${suggestion}` : suggestion;
                                            field.onChange(newValue);
                                          }}
                                          className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                                        >
                                          {suggestion}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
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
              
              <TabsContent value="timeline" className="mt-3 sm:mt-4">
                <div className="space-y-4 sm:space-y-6">
                  <div className="text-center py-3 sm:py-4">
                    <h6 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">Chronologie des Activités</h6>
                    <p className="text-xs sm:text-sm text-gray-600">Historique des dossiers et commentaires pour cet agent</p>
                  </div>
                  
                  {/* Timeline */}
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-4 sm:left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    
                    <div className="space-y-4 sm:space-y-6">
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
                            <div className={`relative z-10 flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-full border-2 sm:border-4 border-white shadow-md ${
                              item.type === 'case' 
                                ? 'bg-blue-500' 
                                : item.data.severity === 'serious' 
                                  ? 'bg-red-500'
                                  : item.data.severity === 'concern'
                                    ? 'bg-yellow-500'
                                    : 'bg-green-500'
                            }`}>
                              {item.type === 'case' ? (
                                <FileText className="w-3 h-3 sm:w-5 sm:h-5 text-white" />
                              ) : (
                                <MessageSquare className="w-3 h-3 sm:w-5 sm:h-5 text-white" />
                              )}
                            </div>
                            
                            {/* Timeline content */}
                            <div className="ml-3 sm:ml-6 flex-1 bg-white border border-gray-200 rounded-lg p-3 sm:p-4 shadow-sm">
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
                                  <h6 className="font-medium text-gray-900 text-sm sm:text-base">{item.data.title}</h6>
                                  <p className="text-xs sm:text-sm text-gray-600 mt-1">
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
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-1">
                                    <span className="font-medium text-xs sm:text-sm text-gray-900">
                                      {item.data.authorName}
                                    </span>
                                    <Badge className={getSeverityColor(item.data.severity)}>
                                      {getSeverityLabel(item.data.severity)}
                                    </Badge>
                                  </div>
                                  <p className="text-xs sm:text-sm text-gray-700">{item.data.content}</p>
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
    
    {/* Document Viewer Modal - Rendered outside the main dialog */}
    {isDocumentModalOpen && (
      <DocumentViewerModal
        isOpen={isDocumentModalOpen}
        onClose={() => setIsDocumentModalOpen(false)}
        documentTitle={selectedDocument?.title}
        documentId={selectedDocument?.id}
        caseId={selectedDocument?.caseId}
      />
    )}
    </>
  );
}

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Edit, Upload, FileText, Trash2, Download, Eye } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { VIOLATION_TYPES } from "@shared/schema";
import { format } from "date-fns";

const editCaseSchema = z.object({
  id: z.number(),
  title: z.string().min(3, "Le titre doit contenir au moins 3 caractères"),
  caseNumber: z.string().min(3, "Le numéro de dossier est requis"),
  court: z.string().min(3, "Le tribunal est requis"),
  date: z.string().min(1, "La date est requise"),
  status: z.string().min(1, "Le statut est requis"),
  allegedViolations: z.array(z.string()).optional().default([]),
  assignedLawyer: z.string().optional(),
  lawFirm: z.string().optional(),
  verdict: z.string().optional(),
});

type EditCaseForm = z.infer<typeof editCaseSchema>;

interface Document {
  id: number;
  filename: string;
  originalName: string;
  size: number;
  createdAt: string;
}

interface EditCaseModalProps {
  caseData: {
    id: number;
    title: string;
    caseNumber: string;
    court: string;
    date: Date;
    status: string;
    allegedViolations?: string[];
    assignedLawyer?: string;
    lawFirm?: string;
    verdict?: string;
  };
  onCaseUpdated?: () => void;
}

export function EditCaseModalNew({ caseData, onCaseUpdated }: EditCaseModalProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [existingDocuments, setExistingDocuments] = useState<Document[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [documentsToDelete, setDocumentsToDelete] = useState<number[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);

  const form = useForm<EditCaseForm>({
    resolver: zodResolver(editCaseSchema),
    defaultValues: {
      id: caseData.id,
      title: caseData.title,
      caseNumber: caseData.caseNumber,
      court: caseData.court,
      date: format(caseData.date, "yyyy-MM-dd"),
      status: caseData.status,
      allegedViolations: caseData.allegedViolations || [],
      assignedLawyer: caseData.assignedLawyer || "",
      lawFirm: caseData.lawFirm || "",
      verdict: caseData.verdict || "",
    },
  });

  // Fetch existing documents when modal opens
  const { data: documents } = useQuery({
    queryKey: [`/api/cases/${caseData.id}/documents`],
    enabled: isOpen,
  });

  useEffect(() => {
    if (documents) {
      setExistingDocuments(documents);
    }
  }, [documents]);

  const updateMutation = useMutation({
    mutationFn: async (data: EditCaseForm) => {
      const formData = new FormData();
      
      // Add case data
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'allegedViolations') {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, String(value));
        }
      });

      // Add new files
      newFiles.forEach((file) => {
        formData.append('documents', file);
      });

      // Add documents to delete
      if (documentsToDelete.length > 0) {
        formData.append('documentsToDelete', JSON.stringify(documentsToDelete));
      }

      const response = await fetch(`/api/cases/${data.id}`, {
        method: 'PATCH',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la mise à jour du dossier');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/officers'] });
      queryClient.invalidateQueries({ queryKey: [`/api/cases/${caseData.id}/documents`] });
      queryClient.invalidateQueries({ queryKey: ['/api/recent-activities'] });
      toast({
        title: "Dossier modifié",
        description: "Le dossier a été mis à jour avec succès.",
      });
      setIsOpen(false);
      resetForm();
      onCaseUpdated?.();
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditCaseForm) => {
    updateMutation.mutate(data);
  };

  const resetForm = () => {
    setNewFiles([]);
    setDocumentsToDelete([]);
    form.reset();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const pdfFiles = files.filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length !== files.length) {
      toast({
        title: "Format non supporté",
        description: "Seuls les fichiers PDF sont acceptés.",
        variant: "destructive",
      });
    }
    
    setNewFiles(prev => [...prev, ...pdfFiles]);
    e.target.value = '';
  };

  const removeNewFile = (index: number) => {
    setNewFiles(prev => prev.filter((_, i) => i !== index));
  };

  const markDocumentForDeletion = (documentId: number) => {
    setDocumentsToDelete(prev => [...prev, documentId]);
  };

  const unmarkDocumentForDeletion = (documentId: number) => {
    setDocumentsToDelete(prev => prev.filter(id => id !== documentId));
  };

  const handleViewDocument = async (documentId: number) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/view`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'ouvrir le document.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadDocument = async (documentId: number, filename: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/download`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de télécharger le document.",
        variant: "destructive",
      });
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleViolationChange = (violation: string, checked: boolean) => {
    const currentViolations = form.getValues("allegedViolations") || [];
    if (checked) {
      form.setValue("allegedViolations", [...currentViolations, violation]);
    } else {
      form.setValue("allegedViolations", currentViolations.filter(v => v !== violation));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
          <Edit className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Modifier le dossier</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Titre du dossier</FormLabel>
                    <FormControl>
                      <Input {...field} className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="caseNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Numéro de dossier</FormLabel>
                    <FormControl>
                      <Input {...field} className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="court"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tribunal</FormLabel>
                    <FormControl>
                      <Input {...field} className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date du dossier</FormLabel>
                    <FormControl>
                      <Input {...field} type="date" className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="min-h-[44px] text-base">
                          <SelectValue placeholder="Sélectionner un statut" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Fermé">Fermé</SelectItem>
                        <SelectItem value="En appel">En appel</SelectItem>
                        <SelectItem value="Suspendu">Suspendu</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="verdict"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Verdict</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Optionnel" className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="assignedLawyer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avocat assigné</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nom de l'avocat" className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lawFirm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cabinet d'avocats</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nom du cabinet" className="min-h-[44px] text-base" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="allegedViolations"
              render={() => (
                <FormItem>
                  <FormLabel>Violations alléguées</FormLabel>
                  <div className="space-y-3 mt-2">
                    {VIOLATION_TYPES.map((violation) => (
                      <FormField
                        key={violation}
                        control={form.control}
                        name="allegedViolations"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={violation}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(violation)}
                                  onCheckedChange={(checked) => {
                                    handleViolationChange(violation, checked as boolean);
                                  }}
                                  className="mt-0.5"
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel className="text-sm font-normal">
                                  {violation}
                                </FormLabel>
                              </div>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Document Management Section */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <Label className="text-base font-medium">Gestion des Documents</Label>
                <div className="flex items-center">
                  <input
                    type="file"
                    multiple
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="document-upload-edit"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('document-upload-edit')?.click()}
                    className="min-h-[44px] text-base sm:text-sm px-4 w-full sm:w-auto"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Ajouter PDF
                  </Button>
                </div>
              </div>
              
              {/* Existing Documents */}
              {documentsLoading ? (
                <p className="text-sm text-gray-500">Chargement des documents...</p>
              ) : existingDocuments.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-700">Documents existants</h4>
                  {existingDocuments.map((doc) => {
                    const isMarkedForDeletion = documentsToDelete.includes(doc.id);
                    return (
                      <div 
                        key={doc.id} 
                        className={`p-3 rounded-lg ${
                          isMarkedForDeletion ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
                        }`}
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center space-x-3">
                            <FileText className={`w-5 h-5 ${isMarkedForDeletion ? 'text-red-400' : 'text-blue-600'} flex-shrink-0`} />
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-medium ${isMarkedForDeletion ? 'line-through text-red-600' : ''}`}>
                                {doc.originalName}
                              </p>
                              <p className="text-xs text-gray-500">{formatFileSize(doc.size)}</p>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            {!isMarkedForDeletion && (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewDocument(doc.id)}
                                  className="text-blue-600 hover:text-blue-800 min-h-[44px] justify-start"
                                >
                                  <Eye className="w-4 h-4 mr-2" />
                                  Voir
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadDocument(doc.id, doc.originalName)}
                                  className="text-blue-600 hover:text-blue-800 min-h-[44px] justify-start"
                                >
                                  <Download className="w-4 h-4 mr-2" />
                                  Télécharger
                                </Button>
                              </>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => 
                                isMarkedForDeletion 
                                  ? unmarkDocumentForDeletion(doc.id)
                                  : markDocumentForDeletion(doc.id)
                              }
                              className={`min-h-[44px] justify-start ${isMarkedForDeletion ? "text-green-600 hover:text-green-800" : "text-red-600 hover:text-red-800"}`}
                            >
                              {isMarkedForDeletion ? (
                                <>Annuler</>
                              ) : (
                                <>
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Supprimer
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {documentsToDelete.length > 0 && (
                    <p className="text-sm text-red-600">
                      {documentsToDelete.length} document(s) seront supprimé(s) lors de la sauvegarde.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">Aucun document associé à ce dossier.</p>
              )}

              {/* New Files Section */}
              {newFiles.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-700">Nouveaux documents à ajouter</h4>
                  {newFiles.map((file, index) => (
                    <div key={index} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center space-x-3">
                          <FileText className="w-5 h-5 text-green-600 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">{file.name}</p>
                            <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeNewFile(index)}
                          className="text-red-600 hover:text-red-800 min-h-[44px] justify-start"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Supprimer
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                className="min-h-[44px] text-base px-6"
              >
                Annuler
              </Button>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
                className="min-h-[44px] text-base px-6"
              >
                {updateMutation.isPending ? "Sauvegarde..." : "Sauvegarder"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
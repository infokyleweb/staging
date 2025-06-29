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
  const [isOpen, setIsOpen] = useState(false);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [documentsToDelete, setDocumentsToDelete] = useState<number[]>([]);
  const { toast } = useToast();

  // Fetch existing documents for this case
  const { data: existingDocuments = [], isLoading: documentsLoading } = useQuery<Document[]>({
    queryKey: [`/api/cases/${caseData.id}/documents`],
    enabled: isOpen,
  });

  const form = useForm<EditCaseForm>({
    resolver: zodResolver(editCaseSchema),
    defaultValues: {
      id: caseData.id,
      title: caseData.title,
      caseNumber: caseData.caseNumber,
      court: caseData.court,
      date: format(new Date(caseData.date), "yyyy-MM-dd"),
      status: caseData.status,
      allegedViolations: caseData.allegedViolations || [],
      assignedLawyer: caseData.assignedLawyer || "",
      lawFirm: caseData.lawFirm || "",
      verdict: caseData.verdict || "",
    },
  });

  const updateCaseMutation = useMutation({
    mutationFn: async (data: EditCaseForm) => {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("caseNumber", data.caseNumber);
      formData.append("court", data.court);
      formData.append("date", data.date);
      formData.append("status", data.status);
      
      if (data.allegedViolations && data.allegedViolations.length > 0) {
        formData.append("allegedViolations", JSON.stringify(data.allegedViolations));
      }
      
      if (data.assignedLawyer) {
        formData.append("assignedLawyer", data.assignedLawyer);
      }
      if (data.lawFirm) {
        formData.append("lawFirm", data.lawFirm);
      }
      if (data.verdict) {
        formData.append("verdict", data.verdict);
      }

      // Add new files
      newFiles.forEach((file) => {
        formData.append(`documents`, file);
      });

      // Add documents to delete
      if (documentsToDelete.length > 0) {
        formData.append("documentsToDelete", JSON.stringify(documentsToDelete));
      }

      const response = await fetch(`/api/cases/${data.id}`, {
        method: "PATCH",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la mise à jour du dossier");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Dossier mis à jour",
        description: "Les modifications ont été enregistrées avec succès.",
      });
      setIsOpen(false);
      setNewFiles([]);
      setDocumentsToDelete([]);
      onCaseUpdated?.();
      queryClient.invalidateQueries({ queryKey: [`/api/cases/${caseData.id}/documents`] });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le dossier. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditCaseForm) => {
    updateCaseMutation.mutate(data);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    for (const file of files) {
      if (file.type !== "application/pdf") {
        toast({
          title: "Format de fichier non supporté",
          description: "Seuls les fichiers PDF sont acceptés.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Fichier trop volumineux",
          description: "La taille maximale est de 10MB par fichier.",
          variant: "destructive",
        });
        return;
      }
    }
    
    setNewFiles(prev => [...prev, ...files]);
    event.target.value = '';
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

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleViewDocument = (documentId: number) => {
    window.open(`/api/documents/${documentId}/download`, '_blank');
  };

  const handleDownloadDocument = (documentId: number, filename: string) => {
    const link = document.createElement('a');
    link.href = `/api/documents/${documentId}/download`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-legal-primary hover:text-blue-700">
          <Edit className="w-3 h-3 mr-1" />
          Modifier
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto p-3 sm:p-6 sm:w-full">
        <DialogHeader>
          <DialogTitle>Modifier le Dossier</DialogTitle>
          <p className="text-sm text-gray-600">{caseData.title}</p>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
            {/* Basic Case Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Titre du dossier</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="R. c. Nom, Prénom" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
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
                      <Input 
                        placeholder="Ex: 500-01-123456-789" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="court"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tribunal</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Cour municipale de Montréal" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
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
                      <Input 
                        type="date" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="min-h-[44px] text-base sm:text-sm">
                          <SelectValue placeholder="Sélectionner le statut" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Suspendu">Suspendu</SelectItem>
                        <SelectItem value="Fermé">Fermé</SelectItem>
                        <SelectItem value="Abandonné">Abandonné</SelectItem>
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
                    <FormLabel>Verdict (optionnel)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Acquittement, Culpabilité, etc." 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Lawyer Assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="assignedLawyer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avocat assigné</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Me Jean Dupont" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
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
                      <Input 
                        placeholder="Dupont & Associés" 
                        {...field} 
                        className="min-h-[44px] text-base sm:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Violations */}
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
                                    return checked
                                      ? field.onChange([...field.value, violation])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== violation
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal leading-5">
                                {violation}
                              </FormLabel>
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
              <div className="flex items-center justify-between">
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
                    className="min-h-[44px] text-base sm:text-sm px-4 sm:px-3"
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
                <div className="space-y-2">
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
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex items-center space-x-3 min-w-0 flex-1">
                            <FileText className={`w-5 h-5 ${isMarkedForDeletion ? 'text-red-400' : 'text-blue-600'} flex-shrink-0`} />
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-medium truncate ${isMarkedForDeletion ? 'line-through text-red-600' : ''}`}>
                                {doc.originalName}
                              </p>
                              <p className="text-xs text-gray-500">{formatFileSize(doc.size)}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1 flex-shrink-0 self-start sm:self-center">
                          {!isMarkedForDeletion && (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDocument(doc.id)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownloadDocument(doc.id, doc.originalName)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Download className="w-4 h-4" />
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
                            className={isMarkedForDeletion ? "text-green-600 hover:text-green-800" : "text-red-600 hover:text-red-800"}
                          >
                            {isMarkedForDeletion ? "Annuler" : <Trash2 className="w-4 h-4" />}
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
                <p className="text-sm text-gray-500">Aucun document existant</p>
              )}

              {/* New Files to Add */}
              {newFiles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-700">Nouveaux documents à ajouter</h4>
                  {newFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeNewFile(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-6">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                className="min-h-[44px] text-base sm:text-sm flex-1"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={updateCaseMutation.isPending}
                className="bg-legal-primary hover:bg-blue-700 min-h-[44px] text-base sm:text-sm flex-1"
              >
                {updateCaseMutation.isPending ? "Enregistrement..." : "Sauvegarder"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
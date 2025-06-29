import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Plus, Upload, FileText, X, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { VIOLATION_TYPES } from "@shared/schema";

const addCaseSchema = z.object({
  officerId: z.number(),
  title: z.string().min(3, "Le titre doit contenir au moins 3 caractères"),
  caseNumber: z.string().min(3, "Le numéro de dossier est requis"),
  court: z.string().min(3, "Le tribunal est requis"),
  date: z.string().min(1, "La date est requise"),
  status: z.string().min(1, "Le statut est requis"),
  allegedViolations: z.array(z.string()).optional().default([]),
  assignedLawyer: z.string().optional(),
  lawFirm: z.string().optional(),
});

type AddCaseForm = z.infer<typeof addCaseSchema>;

interface AddCaseModalProps {
  officerId: number;
  officerName: string;
  trigger?: React.ReactNode;
}

export function AddCaseModalNew({ officerId, officerName, trigger }: AddCaseModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { toast } = useToast();

  const form = useForm<AddCaseForm>({
    resolver: zodResolver(addCaseSchema),
    defaultValues: {
      officerId,
      title: "",
      caseNumber: "",
      court: "",
      date: "",
      status: "En cours",
      allegedViolations: [],
      assignedLawyer: "",
      lawFirm: "",
    },
  });

  const addCaseMutation = useMutation({
    mutationFn: async (data: AddCaseForm) => {
      const formData = new FormData();
      formData.append("officerId", data.officerId.toString());
      formData.append("title", data.title);
      formData.append("caseNumber", data.caseNumber);
      formData.append("court", data.court);
      formData.append("date", data.date);
      formData.append("status", data.status);
      
      // Add violations as JSON string
      if (data.allegedViolations && data.allegedViolations.length > 0) {
        formData.append("allegedViolations", JSON.stringify(data.allegedViolations));
      }
      
      // Add lawyer and firm info
      if (data.assignedLawyer) {
        formData.append("assignedLawyer", data.assignedLawyer);
      }
      if (data.lawFirm) {
        formData.append("lawFirm", data.lawFirm);
      }
      
      // Add all selected files
      selectedFiles.forEach((file) => {
        formData.append(`documents`, file);
      });

      const response = await fetch(`/api/officers/${data.officerId}/cases`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'ajout du dossier");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Dossier ajouté",
        description: "Le dossier judiciaire a été enregistré avec succès.",
      });
      form.reset();
      setSelectedFiles([]);
      setIsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le dossier. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AddCaseForm) => {
    addCaseMutation.mutate(data);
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
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          title: "Fichier trop volumineux",
          description: "La taille maximale est de 10MB par fichier.",
          variant: "destructive",
        });
        return;
      }
    }
    
    setSelectedFiles(prev => [...prev, ...files]);
    // Reset the input so we can add the same file again if needed
    event.target.value = '';
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-legal-primary hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Nouveau Dossier
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto sm:w-full">
        <DialogHeader>
          <DialogTitle>Nouveau Dossier Judiciaire</DialogTitle>
          <p className="text-sm text-gray-600">Agent: {officerName}</p>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Case Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Titre du dossier</FormLabel>
                    <FormControl>
                      <Input placeholder="R. c. Nom, Prénom" {...field} />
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
                      <Input placeholder="Ex: 500-01-123456-789" {...field} />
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
                      <Input placeholder="Cour municipale de Montréal" {...field} />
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
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Statut</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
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

            {/* Lawyer Assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="assignedLawyer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avocat assigné</FormLabel>
                    <FormControl>
                      <Input placeholder="Me Jean Dupont" {...field} />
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
                      <Input placeholder="Dupont & Associés" {...field} />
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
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

            {/* Document Upload Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Documents PDF</Label>
                <div className="flex items-center">
                  <input
                    type="file"
                    multiple
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="document-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('document-upload')?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Ajouter PDF
                  </Button>
                </div>
              </div>
              
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">{selectedFiles.length} document(s) sélectionné(s)</p>
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-red-600" />
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={addCaseMutation.isPending}
                className="bg-legal-primary hover:bg-blue-700"
              >
                {addCaseMutation.isPending ? "Enregistrement..." : "Enregistrer le dossier"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
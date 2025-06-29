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
import { Plus, Upload, FileText } from "lucide-react";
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
  documents: z.array(z.any()).optional().default([]),
});

type AddCaseForm = z.infer<typeof addCaseSchema>;

interface AddCaseModalProps {
  officerId: number;
  officerName: string;
  trigger?: React.ReactNode;
}

export function AddCaseModal({ officerId, officerName, trigger }: AddCaseModalProps) {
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
      selectedFiles.forEach((file, index) => {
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
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast({
          title: "Format invalide",
          description: "Seuls les fichiers PDF sont acceptés.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB
        toast({
          title: "Fichier trop volumineux",
          description: "La taille maximale est de 10MB.",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-legal-primary hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Ajouter un Dossier
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nouveau Dossier Judiciaire</DialogTitle>
          <p className="text-sm text-gray-600">
            Ajouter un dossier pour <strong>{officerName}</strong>
          </p>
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
                      <Input 
                        placeholder="ex: R. c. Dupont, Jean-Michel"
                        {...field}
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
                        placeholder="ex: 500-01-123456-789"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="court"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tribunal</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="ex: Cour du Québec, Montréal"
                        {...field}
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
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Terminé">Terminé</SelectItem>
                        <SelectItem value="Appel">En appel</SelectItem>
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
                    <FormLabel>Verdict (optionnel)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="ex: Acquittement, Culpabilité, Rejeté..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* File Upload */}
            <div className="space-y-3">
              <Label>Document PDF (optionnel)</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                <div className="text-center">
                  <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <div className="space-y-2">
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <span className="text-legal-primary hover:text-blue-700 font-medium">
                        Cliquez pour sélectionner un fichier
                      </span>
                      <Input
                        id="file-upload"
                        type="file"
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </Label>
                    <p className="text-sm text-gray-500">ou glissez-déposez un PDF ici</p>
                    <p className="text-xs text-gray-400">Maximum 10MB</p>
                  </div>
                </div>
                
                {selectedFile && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-700">{selectedFile.name}</span>
                      <span className="text-xs text-green-600">
                        ({(selectedFile.size / 1024 / 1024).toFixed(1)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFile(null)}
                      className="text-green-600 hover:text-green-700"
                    >
                      Retirer
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Violations Section */}
            <div className="space-y-4">
              <div>
                <Label className="text-base font-medium">Violations alléguées</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  Sélectionnez les violations procédurales alléguées dans ce dossier
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 max-h-48 overflow-y-auto border rounded-md p-3">
                {VIOLATION_TYPES.map((violation) => (
                  <div key={violation} className="flex items-center space-x-2">
                    <Checkbox
                      id={violation}
                      checked={form.watch("allegedViolations")?.includes(violation)}
                      onCheckedChange={(checked) => {
                        const currentViolations = form.getValues("allegedViolations") || [];
                        if (checked) {
                          form.setValue("allegedViolations", [...currentViolations, violation]);
                        } else {
                          form.setValue("allegedViolations", currentViolations.filter(v => v !== violation));
                        }
                      }}
                    />
                    <Label 
                      htmlFor={violation}
                      className="text-sm font-normal leading-5 cursor-pointer"
                    >
                      {violation}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsOpen(false)}
              >
                Annuler
              </Button>
              <Button 
                type="submit" 
                className="bg-legal-primary hover:bg-blue-700"
                disabled={addCaseMutation.isPending}
              >
                {addCaseMutation.isPending ? "Ajout en cours..." : "Ajouter le Dossier"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
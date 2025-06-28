import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Edit, Calendar as CalendarIcon, Save } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { VIOLATION_TYPES, editCaseSchema } from "@shared/schema";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";



type EditCaseForm = z.infer<typeof editCaseSchema>;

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
    lawyerFirm?: string;
    verdict?: string;
  };
  trigger?: React.ReactNode;
  onCaseUpdated?: () => void;
}

const statuses = ["En cours", "Fermé", "En appel", "Suspendu", "Reporté"];

export function EditCaseModal({ caseData, trigger, onCaseUpdated }: EditCaseModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EditCaseForm>({
    resolver: zodResolver(editCaseSchema),
    defaultValues: {
      title: caseData.title,
      caseNumber: caseData.caseNumber,
      court: caseData.court,
      date: new Date(caseData.date),
      status: caseData.status,
      allegedViolations: caseData.allegedViolations || [],
      assignedLawyer: caseData.assignedLawyer || "",
      lawyerFirm: caseData.lawyerFirm || "",
      verdict: caseData.verdict || ""
    },
  });

  const updateCaseMutation = useMutation({
    mutationFn: async (data: EditCaseForm) => {
      console.log("Mutation data being sent:", data);
      const res = await apiRequest("PATCH", `/api/cases/${caseData.id}`, data);
      console.log("API response status:", res.status);
      if (!res.ok) {
        const errorText = await res.text();
        console.error("API error response:", errorText);
        throw new Error(`Erreur ${res.status}: ${errorText}`);
      }
      return res.json();
    },
    onSuccess: (result) => {
      console.log("Case update successful:", result);
      toast({
        title: "Dossier modifié",
        description: "Les informations du dossier ont été mises à jour avec succès.",
      });
      setIsOpen(false);
      if (onCaseUpdated) {
        onCaseUpdated();
      }
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
    },
    onError: (error: any) => {
      console.error("Case update error:", error);
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la modification du dossier.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditCaseForm) => {
    console.log("=== FORM SUBMISSION STARTED ===");
    console.log("Form submitted with data:", JSON.stringify(data, null, 2));
    console.log("Form errors:", form.formState.errors);
    console.log("Form is valid:", form.formState.isValid);
    console.log("Form is submitting:", form.formState.isSubmitting);
    console.log("Mutation is pending:", updateCaseMutation.isPending);
    
    if (Object.keys(form.formState.errors).length > 0) {
      console.error("Form has validation errors, submission stopped");
      return;
    }
    
    updateCaseMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="flex items-center space-x-1">
            <Edit className="w-3 h-3" />
            <span>Modifier</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Edit className="w-5 h-5 text-legal-primary" />
            <span>Modifier le dossier</span>
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titre du dossier</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="ex: Agression avec voies de fait" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="caseNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Numéro de dossier</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ex: 500-01-123456" />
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
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionnez un statut" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {statuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                      <Input {...field} placeholder="ex: Cour du Québec, chambre criminelle" />
                    </FormControl>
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
                      <Input {...field} placeholder="ex: Acquittement, Culpabilité, Rejeté..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="assignedLawyer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avocat assigné</FormLabel>
                    <FormControl>
                      <Input placeholder="ex: Me Jean Tremblay" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lawyerFirm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cabinet d'avocats</FormLabel>
                    <FormControl>
                      <Input placeholder="ex: Tremblay & Associés" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date du dossier</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP", { locale: fr })
                          ) : (
                            <span>Sélectionnez une date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Violations Section */}
            <div className="space-y-4">
              <div>
                <label className="text-base font-medium">Violations alléguées</label>
                <p className="text-sm text-muted-foreground mt-1">
                  Sélectionnez les violations procédurales alléguées dans ce dossier
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 max-h-48 overflow-y-auto border rounded-md p-3">
                {VIOLATION_TYPES.map((violation) => (
                  <div key={violation} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-${violation}`}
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
                    <label 
                      htmlFor={`edit-${violation}`}
                      className="text-sm font-normal leading-5 cursor-pointer"
                    >
                      {violation}
                    </label>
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
                type="button"
                onClick={() => {
                  console.log("=== TEST BUTTON CLICKED ===");
                  console.log("Form values:", form.getValues());
                  console.log("Form errors:", form.formState.errors);
                  const data = form.getValues();
                  onSubmit(data as EditCaseForm);
                }}
                disabled={updateCaseMutation.isPending}
                className="flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>
                  {updateCaseMutation.isPending ? "Modification..." : "Sauvegarder"}
                </span>
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
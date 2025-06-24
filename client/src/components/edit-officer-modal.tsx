import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Edit, Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { OfficerWithStats } from "@/lib/types";

const editOfficerSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  matricule: z.string().min(4, "Le matricule doit contenir au moins 4 caractères"),
  department: z.string().min(2, "Le département est requis"),
  division: z.string().optional(),
  rank: z.string().optional(),
  tqeCertified: z.boolean().default(false),
  tqeExpiryDate: z.date().optional(),
});

type EditOfficerForm = z.infer<typeof editOfficerSchema>;

interface EditOfficerModalProps {
  officer: OfficerWithStats;
  trigger?: React.ReactNode;
  onOfficerUpdated?: () => void;
}

export function EditOfficerModal({ officer, trigger, onOfficerUpdated }: EditOfficerModalProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EditOfficerForm>({
    resolver: zodResolver(editOfficerSchema),
    defaultValues: {
      firstName: officer.firstName || "",
      lastName: officer.lastName || "",
      matricule: officer.matricule || "",
      department: officer.department || "",
      division: officer.division || "",
      rank: officer.rank || "",
      tqeCertified: officer.tqeCertified || false,
      tqeExpiryDate: officer.tqeExpiryDate ? new Date(officer.tqeExpiryDate) : undefined,
    },
  });

  // Reset form when officer changes or modal opens
  useEffect(() => {
    if (open && officer) {
      form.reset({
        firstName: officer.firstName || "",
        lastName: officer.lastName || "",
        matricule: officer.matricule || "",
        department: officer.department || "",
        division: officer.division || "",
        rank: officer.rank || "",
        tqeCertified: officer.tqeCertified || false,
        tqeExpiryDate: officer.tqeExpiryDate ? new Date(officer.tqeExpiryDate) : undefined,
      });
    }
  }, [open, officer, form]);

  const updateOfficerMutation = useMutation({
    mutationFn: async (data: EditOfficerForm) => {
      try {
        // Clean up the data before sending
        const cleanData = {
          ...data,
          division: data.division || null,
          rank: data.rank || null,
          tqeExpiryDate: data.tqeExpiryDate || null,
        };
        
        console.log("Sending data:", cleanData);
        
        const response = await fetch(`/api/officers/${officer.id}`, {
          method: "PATCH",
          body: JSON.stringify(cleanData),
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("API Error:", response.status, errorText);
          throw new Error(`Erreur ${response.status}: ${errorText}`);
        }
        
        return response.json();
      } catch (error) {
        console.error("Mutation error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/officers", officer.id] });
      toast({
        title: "Agent mis à jour",
        description: "Les informations de l'agent ont été mises à jour avec succès.",
      });
      setOpen(false);
      onOfficerUpdated?.();
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la mise à jour.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditOfficerForm) => {
    updateOfficerMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700">
            <Edit className="w-4 h-4 mr-1" />
            Modifier
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier le profil d'agent</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prénom</FormLabel>
                    <FormControl>
                      <Input placeholder="Prénom de l'agent" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom de famille</FormLabel>
                    <FormControl>
                      <Input placeholder="Nom de famille" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="matricule"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Matricule</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: SPVM-12345" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Corps de police</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un corps de police" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="SPVM">SPVM (Service de police de la Ville de Montréal)</SelectItem>
                      <SelectItem value="Sûreté du Québec">Sûreté du Québec</SelectItem>
                      <SelectItem value="GRC">GRC (Gendarmerie royale du Canada)</SelectItem>
                      <SelectItem value="SPVQ">SPVQ (Service de police de la Ville de Québec)</SelectItem>
                      <SelectItem value="SPVL">SPVL (Service de police de la Ville de Laval)</SelectItem>
                      <SelectItem value="SPVG">SPVG (Service de police de la Ville de Gatineau)</SelectItem>
                      <SelectItem value="SPVS">SPVS (Service de police de la Ville de Sherbrooke)</SelectItem>
                      <SelectItem value="SPVT">SPVT (Service de police de la Ville de Trois-Rivières)</SelectItem>
                      <SelectItem value="Autre">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="division"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Poste/Division (optionnel)</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Poste 1, Division Nord" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rank"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Grade (optionnel)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un grade" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Agent">Agent</SelectItem>
                      <SelectItem value="Agent patrouilleur">Agent patrouilleur</SelectItem>
                      <SelectItem value="Constable">Constable</SelectItem>
                      <SelectItem value="Constable spécial">Constable spécial</SelectItem>
                      <SelectItem value="Sergent">Sergent</SelectItem>
                      <SelectItem value="Sergent détective">Sergent détective</SelectItem>
                      <SelectItem value="Lieutenant">Lieutenant</SelectItem>
                      <SelectItem value="Capitaine">Capitaine</SelectItem>
                      <SelectItem value="Commandant">Commandant</SelectItem>
                      <SelectItem value="Directeur">Directeur</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* TQE Certification Section */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium text-gray-900">Certification TQE (Technicien Qualifié en Éthylomètre)</h4>
              
              <FormField
                control={form.control}
                name="tqeCertified"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Agent certifié TQE
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              {form.watch("tqeCertified") && (
                <FormField
                  control={form.control}
                  name="tqeExpiryDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Date d'expiration de la certification</FormLabel>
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
                              date < new Date()
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={updateOfficerMutation.isPending}
              >
                {updateOfficerMutation.isPending ? "Modification..." : "Modifier l'agent"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
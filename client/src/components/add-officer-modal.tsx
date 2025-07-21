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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, UserPlus, Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { DuplicateOfficerDialog } from "./duplicate-officer-dialog";

const addOfficerSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  matricule: z.string().min(4, "Le matricule doit contenir au moins 4 caractères"),
  department: z.string().min(2, "Le département est requis"),
  division: z.string().optional(),
  rank: z.string().optional(),
  tqeCertified: z.boolean().default(false),
  tqeExpiryDate: z.date().optional(),
});

type AddOfficerForm = z.infer<typeof addOfficerSchema>;

interface AddOfficerModalProps {
  trigger?: React.ReactNode;
  onOfficerAdded?: () => void;
}

const departments = [
  "SPVM", "SQ", "RCMP", "STM", "STL", "Police de Laval", 
  "Police de Longueuil", "Police de Gatineau", "Police de Sherbrooke", 
  "Police de Trois-Rivières", "Police de Québec", "Autre"
];

const ranks = [
  "Agent", "Agent-détective", "Sergent", "Sergent-détective", 
  "Lieutenant", "Lieutenant-détective", "Capitaine", "Commandant", 
  "Directeur adjoint", "Directeur", "Autre"
];

export function AddOfficerModal({ trigger, onOfficerAdded }: AddOfficerModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AddOfficerForm>({
    resolver: zodResolver(addOfficerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      matricule: "",
      department: "",
      division: "",
      rank: "",
      tqeCertified: false,
      tqeExpiryDate: undefined,
    },
  });

  const [duplicateCheck, setDuplicateCheck] = useState<{
    exists: boolean;
    exactMatch?: any;
    similarOfficers?: any[];
  } | null>(null);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);

  // Check for duplicates when matricule is entered
  const checkForDuplicates = async (matricule: string, firstName?: string, lastName?: string) => {
    if (!matricule || matricule.length < 3) return;

    try {
      const response = await fetch(`/api/officers/check-duplicates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricule, firstName, lastName }),
      });
      const result = await response.json();
      setDuplicateCheck(result);
      
      if (result.exists) {
        setShowDuplicateDialog(true);
      }
    } catch (error) {
      console.error('Error checking duplicates:', error);
    }
  };

  const addOfficerMutation = useMutation({
    mutationFn: async (data: AddOfficerForm) => {
      const res = await apiRequest("POST", "/api/officers", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Policier ajouté",
        description: "Le policier a été ajouté avec succès à la base de données.",
      });
      setIsOpen(false);
      form.reset();
      if (onOfficerAdded) {
        onOfficerAdded();
      }
      queryClient.invalidateQueries({ queryKey: ["/api/officers"] });
    },
    onError: (error: any) => {
      // Handle duplicate errors specifically
      if (error.status === 409 && error.conflictType === "matricule_duplicate") {
        toast({
          title: "Agent déjà existant",
          description: `Un agent avec ce matricule existe déjà : ${error.existingOfficer?.name}`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erreur",
          description: error.message || "Erreur lors de l'ajout du policier.",
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = async (data: AddOfficerForm) => {
    try {
      // Check for duplicates first
      const response = await fetch(`/api/officers/check-duplicates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          matricule: data.matricule, 
          firstName: data.firstName, 
          lastName: data.lastName 
        }),
      });
      const duplicateResult = await response.json();
      
      if (duplicateResult.exists) {
        // Show duplicate dialog and prevent submission
        setDuplicateCheck(duplicateResult);
        setShowDuplicateDialog(true);
        return; // Stop submission
      }
      
      // No duplicates found, proceed with submission
      addOfficerMutation.mutate(data);
    } catch (error) {
      console.error('Error checking duplicates:', error);
      // If duplicate check fails, still allow submission
      addOfficerMutation.mutate(data);
    }
  };

  const handleProceedAnyway = () => {
    const formData = form.getValues();
    setShowDuplicateDialog(false);
    setDuplicateCheck(null);
    addOfficerMutation.mutate(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="flex items-center space-x-2">
            <UserPlus className="w-4 h-4" />
            <span>Ajouter un policier</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] p-3 sm:p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2 text-base sm:text-lg">
            <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 text-legal-primary" />
            <span>Ajouter un nouveau policier</span>
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 sm:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prénom</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ex: Jean" />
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
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="ex: Tremblay" />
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
                    <Input {...field} placeholder="ex: 12345" />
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
                  <FormLabel>Département</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un département" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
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
              name="division"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Division (optionnel)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="ex: Centre-ville" />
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
                      {ranks.map((rank) => (
                        <SelectItem key={rank} value={rank}>
                          {rank}
                        </SelectItem>
                      ))}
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
                onClick={() => setIsOpen(false)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={addOfficerMutation.isPending}
                className="flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {addOfficerMutation.isPending ? "Ajout..." : "Ajouter"}
                </span>
              </Button>
            </div>
          </form>
        </Form>
        
        <DuplicateOfficerDialog
          isOpen={showDuplicateDialog}
          onClose={() => {
            setShowDuplicateDialog(false);
            setDuplicateCheck(null);
          }}
          duplicateCheck={duplicateCheck}
          onProceedAnyway={handleProceedAnyway}
        />
      </DialogContent>
    </Dialog>
  );
}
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
import { Plus, UserPlus } from "lucide-react";

const addOfficerSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  matricule: z.string().min(4, "Le matricule doit contenir au moins 4 caractères"),
  department: z.string().min(2, "Le département est requis"),
  division: z.string().optional(),
  rank: z.string().optional(),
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
    },
  });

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
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de l'ajout du policier.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AddOfficerForm) => {
    addOfficerMutation.mutate(data);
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
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-legal-primary" />
            <span>Ajouter un nouveau policier</span>
          </DialogTitle>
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
      </DialogContent>
    </Dialog>
  );
}
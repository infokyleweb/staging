import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";
import { Edit, Key, Trash2 } from "lucide-react";

const editLawyerSchema = z.object({
  firstName: z.string().min(1, "Prénom requis"),
  lastName: z.string().min(1, "Nom requis"),
  email: z.string().email("Email invalide"),
  phone: z.string().optional(),
  firmName: z.string().optional(),
  specializations: z.array(z.string()).optional(),
  isVerified: z.boolean(),
  isActive: z.boolean(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, "Minimum 6 caractères requis"),
});

type EditLawyerForm = z.infer<typeof editLawyerSchema>;
type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

interface Lawyer {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  firmName?: string;
  specializations?: string[];
  isVerified: boolean;
  isActive: boolean;
}

interface EditLawyerModalProps {
  lawyer: Lawyer;
  trigger?: React.ReactNode;
  onLawyerUpdated?: () => void;
}

export function EditLawyerModal({ lawyer, trigger, onLawyerUpdated }: EditLawyerModalProps) {
  const [open, setOpen] = React.useState(false);
  const [showPasswordReset, setShowPasswordReset] = React.useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EditLawyerForm>({
    resolver: zodResolver(editLawyerSchema),
    defaultValues: {
      firstName: lawyer.firstName,
      lastName: lawyer.lastName,
      email: lawyer.email,
      phone: lawyer.phone || "",
      firmName: lawyer.firmName || "",
      specializations: lawyer.specializations || [],
      isVerified: lawyer.isVerified,
      isActive: lawyer.isActive,
    },
  });

  const passwordForm = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EditLawyerForm) => {
      const response = await fetch(`/api/admin/lawyers/${lawyer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to update lawyer");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Avocat mis à jour",
        description: "Les informations ont été mises à jour avec succès.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
      setOpen(false);
      onLawyerUpdated?.();
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la mise à jour",
        variant: "destructive",
      });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (data: ResetPasswordForm) => {
      const response = await fetch(`/api/admin/lawyers/${lawyer.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to reset password");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Mot de passe réinitialisé",
        description: "Le mot de passe a été mis à jour avec succès.",
      });
      setShowPasswordReset(false);
      passwordForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la réinitialisation",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/admin/lawyers/${lawyer.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to delete lawyer");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Avocat supprimé",
        description: "Le compte a été supprimé avec succès.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/lawyers"] });
      setOpen(false);
      onLawyerUpdated?.();
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditLawyerForm) => {
    updateMutation.mutate(data);
  };

  const onPasswordReset = (data: ResetPasswordForm) => {
    passwordMutation.mutate(data);
  };

  const onDelete = () => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce compte avocat? Cette action est irréversible.")) {
      deleteMutation.mutate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Edit className="h-4 w-4 mr-1" />
            Modifier
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Modifier l'avocat</DialogTitle>
        </DialogHeader>

        {!showPasswordReset ? (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  {...form.register("firstName")}
                  placeholder="Prénom"
                />
                {form.formState.errors.firstName && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.firstName.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  {...form.register("lastName")}
                  placeholder="Nom"
                />
                {form.formState.errors.lastName && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                placeholder="email@exemple.com"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-500 mt-1">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                {...form.register("phone")}
                placeholder="514-555-0000"
              />
            </div>

            <div>
              <Label htmlFor="firmName">Cabinet d'avocat</Label>
              <Input
                id="firmName"
                {...form.register("firmName")}
                placeholder="Nom du cabinet"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="isVerified">Compte vérifié</Label>
              <Switch
                id="isVerified"
                checked={form.watch("isVerified")}
                onCheckedChange={(checked) => form.setValue("isVerified", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="isActive">Compte actif</Label>
              <Switch
                id="isActive"
                checked={form.watch("isActive")}
                onCheckedChange={(checked) => form.setValue("isActive", checked)}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="flex-1"
              >
                {updateMutation.isPending ? "Mise à jour..." : "Mettre à jour"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPasswordReset(true)}
              >
                <Key className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={onDelete}
                disabled={deleteMutation.isPending}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Réinitialiser le mot de passe</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPasswordReset(false)}
              >
                Retour
              </Button>
            </div>
            
            <form onSubmit={passwordForm.handleSubmit(onPasswordReset)} className="space-y-4">
              <div>
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <Input
                  id="newPassword"
                  type="password"
                  {...passwordForm.register("newPassword")}
                  placeholder="Minimum 6 caractères"
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-sm text-red-500 mt-1">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={passwordMutation.isPending}
                className="w-full"
              >
                {passwordMutation.isPending ? "Réinitialisation..." : "Réinitialiser le mot de passe"}
              </Button>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
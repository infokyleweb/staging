import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { X, LogOut, MessageCircle, TestTube } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LogoutPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function LogoutPopup({ isOpen, onClose, onConfirm }: LogoutPopupProps) {
  const [comment, setComment] = useState("");
  const { toast } = useToast();

  const saveCommentMutation = useMutation({
    mutationFn: async (comment: string) => {
      if (comment.trim()) {
        const res = await apiRequest("POST", "/api/feedback/logout", { comment });
        return res.json();
      }
    },
    onSuccess: () => {
      toast({
        title: "Commentaire sauvegardé",
        description: "Votre commentaire a été enregistré. Merci pour votre retour.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder le commentaire.",
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    try {
      if (comment.trim()) {
        await saveCommentMutation.mutateAsync(comment);
      }
      onConfirm();
    } catch (error) {
      console.error("Error saving comment:", error);
      // Still proceed with logout even if comment save fails
      onConfirm();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <LogOut className="w-5 h-5 text-red-500" />
              <CardTitle>Déconnexion</CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <CardDescription>
            Êtes-vous sûr de vouloir vous déconnecter ?
          </CardDescription>
          <div className="flex items-center space-x-2 mt-2 p-2 bg-blue-50 rounded-lg">
            <TestTube className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-blue-800">
              <strong>Version bêta</strong> - Vos commentaires nous aident à améliorer l'application
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="logout-comment" className="flex items-center space-x-2">
              <MessageCircle className="w-4 h-4" />
              <span>Commentaire (optionnel)</span>
            </Label>
            <Textarea
              id="logout-comment"
              placeholder="Partagez votre expérience, signalez des bugs ou suggérez des améliorations..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="min-h-[80px]"
            />
            <p className="text-xs text-gray-500 mt-1">
              Votre retour nous aide à développer une meilleure plateforme pour les avocats criminels
            </p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Annuler
            </Button>
            <Button 
              onClick={handleLogout} 
              className="flex-1 bg-red-500 hover:bg-red-600"
              disabled={saveCommentMutation.isPending}
            >
              {saveCommentMutation.isPending ? "Sauvegarde..." : "Se déconnecter"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
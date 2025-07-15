import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, LogOut, MessageCircle, TestTube, Bug, Lightbulb, AlertCircle, ThumbsUp, Star, Send } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LogoutPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function LogoutPopup({ isOpen, onClose, onConfirm }: LogoutPopupProps) {
  const [step, setStep] = useState(1);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const categories = [
    { value: "bug", label: "Signaler un bug", icon: Bug, color: "text-red-500", description: "Quelque chose ne fonctionne pas correctement" },
    { value: "feature", label: "Suggérer une fonctionnalité", icon: Lightbulb, color: "text-yellow-500", description: "Proposer une nouvelle idée d'amélioration" },
    { value: "usability", label: "Problème d'utilisation", icon: AlertCircle, color: "text-orange-500", description: "Interface difficile à utiliser" },
    { value: "performance", label: "Performance", icon: MessageCircle, color: "text-blue-500", description: "Lenteur ou problèmes de vitesse" },
    { value: "general", label: "Commentaire général", icon: ThumbsUp, color: "text-green-500", description: "Retour général sur l'application" },
  ];

  const saveCommentMutation = useMutation({
    mutationFn: async (data: { comment: string; category: string; rating: number }) => {
      // Save to API
      if (data.comment.trim()) {
        const res = await apiRequest("POST", "/api/feedback/logout", data);
        return res.json();
      }
      
      // Also save to localStorage for feedback analytics
      const feedbackData = {
        rating: data.rating,
        type: data.category,
        message: data.comment,
        context: "Déconnexion",
        timestamp: new Date().toISOString(),
        page: "Logout",
        user: null // Will be populated by the component if needed
      };
      
      const existingFeedback = JSON.parse(localStorage.getItem("userFeedback") || "[]");
      existingFeedback.push(feedbackData);
      localStorage.setItem("userFeedback", JSON.stringify(existingFeedback));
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

  const handleSubmit = async () => {
    if (!rating) return;

    setIsSubmitting(true);

    try {
      if (comment.trim() && category && rating) {
        await saveCommentMutation.mutateAsync({ comment, category, rating });
      }
      onConfirm();
    } catch (error) {
      console.error("Error saving comment:", error);
      // Still proceed with logout even if comment save fails
      onConfirm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    onConfirm();
  };

  const handleRatingClick = (value: number) => {
    setRating(value);
    // Always go to step 2 for detailed feedback
    setStep(2);
  };

  const resetForm = () => {
    setStep(1);
    setRating(null);
    setComment("");
    setCategory("");
    setIsSubmitting(false);
  };

  const getPlaceholderText = () => {
    switch (category) {
      case "bug":
        return "Décrivez le bug rencontré (ex: erreur lors du chargement, fonctionnalité qui ne répond pas...)";
      case "feature":
        return "Quelle fonctionnalité aimeriez-vous voir ajoutée ? (ex: export PDF, notifications par email...)";
      case "usability":
        return "Qu'est-ce qui vous pose problème dans l'interface ? (ex: navigation difficile, boutons mal placés...)";
      case "performance":
        return "Où avez-vous remarqué des lenteurs ? (ex: chargement des pages, recherche d'agents...)";
      case "general":
        return "Partagez vos impressions générales sur l'application...";
      default:
        return "Partagez vos commentaires pour nous aider à améliorer l'application...";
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
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-2 mb-2">
              <TestTube className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Version bêta</span>
            </div>
            <p className="text-sm text-blue-700">
              Aidez-nous à développer une meilleure plateforme juridique en signalant les bugs et en suggérant des améliorations.
            </p>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">Comment évaluez-vous votre expérience ?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Votre avis nous aide à améliorer l'application
                </p>
                <div className="flex justify-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleRatingClick(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          rating && rating >= star
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                {rating && (
                  <p className="text-sm text-gray-600 mt-2">
                    {rating <= 2 ? "Désolé que votre expérience ne soit pas satisfaisante" :
                     rating === 3 ? "Merci pour votre retour" :
                     rating === 4 ? "Heureux que vous appréciez l'application" :
                     "Merci beaucoup pour cette excellente note !"}
                  </p>
                )}
              </div>
              
              <div className="flex space-x-2">
                <Button 
                  onClick={handleSkip}
                  variant="outline"
                  className="flex-1"
                >
                  Passer
                </Button>
                {rating && (
                  <Button 
                    onClick={() => setStep(2)}
                    className="flex-1"
                  >
                    Continuer
                  </Button>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">
                  {rating && rating <= 2 ? "Que pouvons-nous améliorer ?" :
                   rating === 3 ? "Qu'avez-vous pensé de l'application ?" :
                   "Partagez votre expérience"}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Note attribuée: {rating ? `${rating}/5` : "Non évaluée"}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Type de commentaire</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un type de commentaire" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        <div className="flex items-center space-x-2">
                          <cat.icon className={`w-4 h-4 ${cat.color}`} />
                          <div>
                            <div className="font-medium">{cat.label}</div>
                            <div className="text-xs text-gray-500">{cat.description}</div>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="comment">Votre commentaire</Label>
                <Textarea
                  id="comment"
                  placeholder={getPlaceholderText()}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>

              <div className="flex space-x-2">
                <Button 
                  onClick={() => setStep(1)}
                  variant="outline"
                  className="flex-1"
                >
                  Retour
                </Button>
                <Button 
                  onClick={handleSubmit}
                  disabled={isSubmitting || !category || !comment.trim()}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Send className="w-4 h-4 mr-2 animate-spin" />
                      Envoi...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Envoyer et quitter
                    </>
                  )}
                </Button>
              </div>
              
              <div className="text-center">
                <Button 
                  onClick={handleSkip}
                  variant="ghost"
                  size="sm"
                  className="text-gray-500 hover:text-gray-700"
                >
                  Passer et se déconnecter
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
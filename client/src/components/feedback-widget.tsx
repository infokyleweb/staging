import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageCircle, Star, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { feedbackTriggerStore } from "@/hooks/useFeedbackTrigger";

interface FeedbackWidgetProps {
  context: string;
  onClose?: () => void;
}

export interface FeedbackWidgetRef {
  openFeedback: () => void;
}

export const FeedbackWidget = forwardRef<FeedbackWidgetRef, FeedbackWidgetProps>(({ context, onClose }, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoutCallback, setLogoutCallback] = useState<(() => void) | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Expose the openFeedback function to parent components
  useImperativeHandle(ref, () => ({
    openFeedback: () => setIsOpen(true),
  }));

  // Listen for logout trigger
  useEffect(() => {
    const unsubscribe = feedbackTriggerStore.subscribe((state) => {
      console.log("FeedbackWidget state change:", context, state);
      if (state.isTriggered && state.logoutCallback) {
        console.log("FeedbackWidget opening for logout:", context);
        setLogoutCallback(() => state.logoutCallback);
        setIsOpen(true);
      }
    });

    // Check initial state
    const initialState = feedbackTriggerStore.getState();
    if (initialState.isTriggered && initialState.logoutCallback) {
      console.log("FeedbackWidget opening for logout (initial):", context);
      setLogoutCallback(() => initialState.logoutCallback);
      setIsOpen(true);
    }

    return unsubscribe;
  }, [context]);

  const handleSubmit = async () => {
    if (!rating) return;

    setIsSubmitting(true);

    try {
      // Store feedback locally (in production, this would be an API call)
      const feedbackData = {
        rating,
        type: category,
        message: comment,
        context,
        timestamp: new Date().toISOString(),
        page: window.location.pathname,
        user: user ? {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          fullName: `${user.firstName} ${user.lastName}`
        } : {
          id: null,
          email: "Utilisateur anonyme",
          firstName: "",
          lastName: "",
          fullName: "Utilisateur anonyme"
        }
      };

      const existingFeedback = JSON.parse(localStorage.getItem("userFeedback") || "[]");
      existingFeedback.push(feedbackData);
      localStorage.setItem("userFeedback", JSON.stringify(existingFeedback));

      toast({
        title: "Merci pour votre retour!",
        description: "Votre commentaire nous aide à améliorer l'application.",
      });

      setIsOpen(false);
      setRating(null);
      setComment("");
      setCategory("");
      
      // Call onClose callback if provided (for logout functionality)
      if (onClose) {
        onClose();
      }
      
      // Call logout callback if this was triggered by logout
      if (logoutCallback) {
        logoutCallback();
        setLogoutCallback(null);
        feedbackTriggerStore.resetTrigger();
      }
      
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer votre commentaire. Veuillez réessayer.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button 
            size="lg"
            className="rounded-full shadow-lg bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base px-3 sm:px-4 py-2 sm:py-2"
          >
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Commentaire</span>
            <span className="sm:hidden">Avis</span>
          </Button>
        </DialogTrigger>
        
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Votre opinion compte</DialogTitle>
            <DialogDescription>
              {logoutCallback ? 
                "Avant de vous déconnecter, partagez votre expérience pour nous aider à améliorer l'application. Vos commentaires guident nos développements et corrections." :
                "Aidez-nous à améliorer cette application en partageant votre expérience. Vos commentaires guident nos développements et corrections."
              }
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Rating */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Comment évaluez-vous votre expérience?
              </label>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`p-1 rounded transition-colors ${
                      rating && star <= rating
                        ? "text-yellow-400 hover:text-yellow-500"
                        : "text-gray-300 hover:text-gray-400"
                    }`}
                  >
                    <Star className="w-6 h-6 fill-current" />
                  </button>
                ))}
              </div>
            </div>

            {/* Category Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Catégorie (optionnel)
              </label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">🐛 Problème technique</SelectItem>
                  <SelectItem value="feature">💡 Suggestion d'amélioration</SelectItem>
                  <SelectItem value="usability">🎯 Facilité d'utilisation</SelectItem>
                  <SelectItem value="performance">⚡ Performance</SelectItem>
                  <SelectItem value="general">💬 Commentaire général</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Optional Comment */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Commentaire détaillé (optionnel)
              </label>
              <Textarea
                placeholder="Décrivez votre expérience, un problème rencontré, ou une suggestion..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsOpen(false);
                  if (onClose) {
                    onClose();
                  }
                  
                  // Call logout callback if this was triggered by logout
                  if (logoutCallback) {
                    logoutCallback();
                    setLogoutCallback(null);
                    feedbackTriggerStore.resetTrigger();
                  }
                }}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={!rating || isSubmitting}
              >
                {isSubmitting ? (
                  "Envoi..."
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Envoyer
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});

FeedbackWidget.displayName = "FeedbackWidget";
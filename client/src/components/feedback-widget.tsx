import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, MessageSquare, Star, Bug, Lightbulb, ThumbsUp, ThumbsDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FeedbackWidgetProps {
  trigger?: "manual" | "auto";
  context?: string; // Page or action context
}

export function FeedbackWidget({ trigger = "manual", context }: FeedbackWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"rating" | "details" | "complete">("rating");
  const [rating, setRating] = useState<number | null>(null);
  const [feedbackType, setFeedbackType] = useState<"bug" | "feature" | "general" | null>(null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Smart timing for auto-trigger
  useEffect(() => {
    if (trigger === "auto") {
      const timer = setTimeout(() => {
        // Only show if user hasn't given feedback recently
        const lastFeedback = localStorage.getItem("lastFeedbackDate");
        const today = new Date().toDateString();
        
        if (lastFeedback !== today) {
          setIsOpen(true);
        }
      }, 30000); // Show after 30 seconds of activity

      return () => clearTimeout(timer);
    }
  }, [trigger]);

  const handleRatingSubmit = (selectedRating: number) => {
    setRating(selectedRating);
    if (selectedRating >= 4) {
      // High rating - quick completion
      submitFeedback(selectedRating, "general", "");
    } else {
      // Low rating - ask for details
      setStep("details");
    }
  };

  const submitFeedback = async (userRating: number, type: string, userMessage: string) => {
    setIsSubmitting(true);
    
    try {
      // Store feedback (you can implement API endpoint later)
      const feedbackData = {
        rating: userRating,
        type,
        message: userMessage,
        context,
        timestamp: new Date().toISOString(),
        page: window.location.pathname
      };

      // For now, store locally (replace with API call)
      const existingFeedback = JSON.parse(localStorage.getItem("userFeedback") || "[]");
      existingFeedback.push(feedbackData);
      localStorage.setItem("userFeedback", JSON.stringify(existingFeedback));
      localStorage.setItem("lastFeedbackDate", new Date().toDateString());

      setStep("complete");
      
      toast({
        title: "Merci pour votre retour !",
        description: "Votre commentaire nous aide à améliorer l'application.",
      });

      setTimeout(() => {
        setIsOpen(false);
        resetWidget();
      }, 2000);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le commentaire. Veuillez réessayer.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetWidget = () => {
    setStep("rating");
    setRating(null);
    setFeedbackType(null);
    setMessage("");
  };

  const handleDetailsSubmit = () => {
    if (rating !== null) {
      submitFeedback(rating, feedbackType || "general", message);
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 bg-legal-primary hover:bg-blue-700 shadow-lg"
        size="sm"
      >
        <MessageSquare className="w-4 h-4 mr-2" />
        <span className="hidden sm:inline">Commentaires</span>
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] shadow-xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Votre avis compte</CardTitle>
            <CardDescription className="text-sm">
              {step === "rating" && "Comment trouvez-vous l'application ?"}
              {step === "details" && "Aidez-nous à améliorer"}
              {step === "complete" && "Merci !"}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsOpen(false);
              resetWidget();
            }}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {step === "rating" && (
          <div className="space-y-4">
            <div className="flex justify-center space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Button
                  key={star}
                  variant="ghost"
                  size="sm"
                  className="p-1"
                  onClick={() => handleRatingSubmit(star)}
                >
                  <Star
                    className={`w-6 h-6 ${
                      rating && star <= rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                </Button>
              ))}
            </div>
            <div className="flex justify-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRatingSubmit(2)}
                className="text-xs"
              >
                <ThumbsDown className="w-3 h-3 mr-1" />
                Pas satisfait
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRatingSubmit(5)}
                className="text-xs"
              >
                <ThumbsUp className="w-3 h-3 mr-1" />
                Très satisfait
              </Button>
            </div>
          </div>
        )}

        {step === "details" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                variant={feedbackType === "bug" ? "default" : "outline"}
                size="sm"
                onClick={() => setFeedbackType("bug")}
                className="text-xs"
              >
                <Bug className="w-3 h-3 mr-1" />
                Bug
              </Button>
              <Button
                variant={feedbackType === "feature" ? "default" : "outline"}
                size="sm"
                onClick={() => setFeedbackType("feature")}
                className="text-xs"
              >
                <Lightbulb className="w-3 h-3 mr-1" />
                Suggestion
              </Button>
              <Button
                variant={feedbackType === "general" ? "default" : "outline"}
                size="sm"
                onClick={() => setFeedbackType("general")}
                className="text-xs"
              >
                Général
              </Button>
            </div>

            <Textarea
              placeholder="Décrivez votre expérience ou suggestion..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="resize-none"
              rows={3}
            />

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep("rating")}
                className="flex-1"
              >
                Retour
              </Button>
              <Button
                onClick={handleDetailsSubmit}
                disabled={isSubmitting}
                size="sm"
                className="flex-1 bg-legal-primary hover:bg-blue-700"
              >
                {isSubmitting ? "Envoi..." : "Envoyer"}
              </Button>
            </div>
          </div>
        )}

        {step === "complete" && (
          <div className="text-center py-4">
            <div className="text-green-600 mb-2">
              <ThumbsUp className="w-8 h-8 mx-auto" />
            </div>
            <p className="text-sm text-gray-600">
              Votre retour a été envoyé avec succès !
            </p>
          </div>
        )}
      </CardContent>

      {context && (
        <div className="px-4 pb-3">
          <Badge variant="secondary" className="text-xs">
            Page: {context}
          </Badge>
        </div>
      )}
    </Card>
  );
}
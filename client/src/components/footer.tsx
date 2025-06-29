import { MessageCircle, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FooterProps {
  context: string;
}

export function Footer({ context }: FooterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!rating) return;

    setIsSubmitting(true);

    try {
      const feedbackData = {
        rating,
        type: category,
        message: comment,
        context,
        timestamp: new Date().toISOString(),
        page: window.location.pathname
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
    <footer className="bg-gray-50 border-t border-gray-200 mt-8 sm:mt-12">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* App Info */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Agents</h3>
            <p className="text-sm text-gray-600">
              Système de gestion d'informations sur les agents de police pour les professionnels du droit.
            </p>
          </div>

          {/* Feedback Section */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Votre opinion</h3>
            <p className="text-sm text-gray-600 mb-3">
              Aidez-nous à améliorer cette application bêta
            </p>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="w-full">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Donner mon avis
                </Button>
              </DialogTrigger>
              
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Votre opinion compte</DialogTitle>
                  <DialogDescription>
                    Aidez-nous à améliorer cette application en partageant votre expérience. 
                    Vos commentaires guident nos développements et corrections.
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
                      onClick={() => setIsOpen(false)}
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

          {/* Beta Status */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Version bêta</h3>
            <p className="text-sm text-gray-600 mb-3">
              Cette application est en développement actif. Vos retours sont précieux.
            </p>
            <div className="flex items-center text-sm text-gray-500">
              <span>Développé avec</span>
              <Heart className="w-4 h-4 mx-1 text-red-500 fill-current" />
              <span>pour les avocats du Québec</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-200 mt-8 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">
              © 2025 Agents. Système d'information juridique.
            </p>
            <p className="text-sm text-gray-500 mt-2 md:mt-0">
              Page: {context}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
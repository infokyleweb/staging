import { useState } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Search, Eye, MessageSquare, FileText, Shield, Users, BookOpen, AlertCircle, Mail, Send } from "lucide-react";

export default function HelpPage() {
  const [comment, setComment] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmitComment = async () => {
    // Validation des champs requis
    if (!firstName.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir votre prénom.",
        variant: "destructive",
      });
      return;
    }

    if (!lastName.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir votre nom de famille.",
        variant: "destructive",
      });
      return;
    }

    if (!email.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir votre adresse courriel.",
        variant: "destructive",
      });
      return;
    }

    // Validation simple de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir une adresse courriel valide.",
        variant: "destructive",
      });
      return;
    }

    if (!phone.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir votre numéro de téléphone.",
        variant: "destructive",
      });
      return;
    }

    if (!comment.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez écrire un commentaire avant d'envoyer.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Sauvegarder le commentaire avec toutes les informations dans localStorage pour l'admin
      const helpComment = {
        id: Date.now(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message: comment.trim(),
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        page: "Aide - Contact"
      };

      const existingComments = JSON.parse(localStorage.getItem("helpComments") || "[]");
      existingComments.push(helpComment);
      localStorage.setItem("helpComments", JSON.stringify(existingComments));

      toast({
        title: "Merci !",
        description: "Votre commentaire a été envoyé. Je vous répondrai dans les plus brefs délais.",
      });
      
      // Réinitialiser le formulaire
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setComment("");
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
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Guide d'Utilisation</h1>
          <p className="mt-2 text-gray-600">
            Guide d'utilisation de la base Agents
          </p>
        </div>

        {/* Quick Start */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BookOpen className="h-5 w-5 mr-2" />
              Démarrage Rapide
            </CardTitle>
            <CardDescription>
              Les fonctionnalités essentielles pour commencer
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <Search className="h-5 w-5 text-legal-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Rechercher un Agent</h4>
                  <p className="text-sm text-gray-600">Utilisez le nom, matricule ou corps de police</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Eye className="h-5 w-5 text-legal-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Consulter un Profil</h4>
                  <p className="text-sm text-gray-600">Cliquez sur un agent pour voir ses dossiers</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <MessageSquare className="h-5 w-5 text-legal-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Ajouter un Commentaire</h4>
                  <p className="text-sm text-gray-600">Partagez vos observations professionnelles</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <FileText className="h-5 w-5 text-legal-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Consulter les Documents</h4>
                  <p className="text-sm text-gray-600">Accédez aux PDFs des dossiers judiciaires</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FAQ */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Questions Fréquentes</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="search">
                <AccordionTrigger>Comment effectuer une recherche efficace ?</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    <p>Vous pouvez rechercher par :</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                      <li><strong>Nom :</strong> Nom de famille ou prénom (recherche partielle)</li>
                      <li><strong>Matricule :</strong> Numéro d'identification unique de l'agent</li>
                      <li><strong>Corps de police :</strong> SPVM, Sûreté du Québec, GRC, etc.</li>
                      <li><strong>Période :</strong> Filtrer par année d'activité</li>
                    </ul>
                    <p className="text-sm text-gray-600">
                      Astuce : Laissez des champs vides pour élargir votre recherche.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="comments">
                <AccordionTrigger>Comment ajouter un commentaire professionnel ?</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    <p>Pour ajouter une observation :</p>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                      <li>Cliquez sur l'agent dans la liste ou utilisez l'icône <Eye className="inline h-3 w-3" /></li>
                      <li>Sélectionnez l'onglet "Commentaires d'avocats"</li>
                      <li>Rédigez votre observation (minimum 10 caractères)</li>
                      <li>Choisissez le niveau de gravité :</li>
                    </ol>
                    <div className="ml-6 space-y-1">
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-blue-100 text-blue-800">Information</Badge>
                        <span className="text-sm">Observation générale</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-yellow-100 text-yellow-800">Préoccupation</Badge>
                        <span className="text-sm">Comportement questionnable</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-red-100 text-red-800">Problème sérieux</Badge>
                        <span className="text-sm">Conduite problématique</span>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="interpretation">
                <AccordionTrigger>Comment interpréter les statistiques ?</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    <p>Les indicateurs importants :</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                      <li><strong>Nombre de dossiers :</strong> Fréquence d'apparition en cour</li>
                      <li><strong>Nombre de commentaires :</strong> Niveau d'attention des avocats</li>
                      <li><strong>Badge "Signalé" :</strong> Plus de 5 commentaires (surveillance accrue)</li>
                      <li><strong>Dernière activité :</strong> Récence des dossiers ou commentaires</li>
                    </ul>
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <span className="text-sm font-medium text-yellow-800">Important</span>
                      </div>
                      <p className="text-sm text-yellow-700 mt-1">
                        Les statistiques ne constituent pas une preuve légale, mais aident à identifier des patterns comportementaux.
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="documents">
                <AccordionTrigger>Comment accéder aux documents judiciaires ?</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    <p>Pour consulter les documents PDF :</p>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                      <li>Utilisez l'icône <FileText className="inline h-3 w-3" /> dans la liste des agents</li>
                      <li>Ou accédez via l'onglet "Dossiers judiciaires" dans le profil</li>
                      <li>Cliquez sur "PDF" pour ouvrir le visualiseur de documents</li>
                    </ol>
                    <p className="text-sm text-gray-600">
                      Note : Seuls les documents publics accessibles lors de procédures judiciaires sont disponibles.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="privacy">
                <AccordionTrigger>Confidentialité et utilisation éthique</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    <p>Principes d'utilisation :</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                      <li>Informations basées sur des dossiers judiciaires publics</li>
                      <li>Commentaires strictement professionnels et factuels</li>
                      <li>Respect de la déontologie des avocats</li>
                      <li>Utilisation limitée aux fins de défense légale</li>
                    </ul>
                    <div className="mt-3 p-3 bg-legal-primary bg-opacity-10 border border-legal-primary border-opacity-20 rounded">
                      <div className="flex items-center space-x-2">
                        <Shield className="h-4 w-4 text-legal-primary" />
                        <span className="text-sm font-medium text-legal-primary">Responsabilité professionnelle</span>
                      </div>
                      <p className="text-sm text-legal-primary mt-1">
                        Chaque utilisateur est responsable de l'exactitude et de la pertinence de ses contributions.
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Mail className="h-5 w-5 mr-2" />
              Contact
            </CardTitle>
            <CardDescription>
              Contactez le développeur pour toute question ou suggestion
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-gray-700 mb-2">
                  Pour toute question technique, suggestion ou problème :
                </p>
                <a 
                  href="mailto:info.kyleweb@gmail.com"
                  className="text-blue-600 hover:text-blue-800 font-medium underline"
                >
                  info.kyleweb@gmail.com
                </a>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Laissez un commentaire</h4>
                
                {/* Contact Information Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Prénom *</Label>
                    <Input
                      id="firstName"
                      placeholder="Votre prénom"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Nom de famille *</Label>
                    <Input
                      id="lastName"
                      placeholder="Votre nom de famille"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Adresse courriel *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="votre.email@exemple.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Numéro de téléphone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="(123) 456-7890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comment">Message *</Label>
                  <Textarea
                    id="comment"
                    placeholder="Écrivez votre commentaire, suggestion ou question ici..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="min-h-[100px]"
                    required
                  />
                </div>

                <p className="text-sm text-gray-500">* Champs obligatoires</p>

                <Button 
                  onClick={handleSubmitComment}
                  disabled={isSubmitting}
                  className="flex items-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? "Envoi..." : "Envoyer"}</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <Footer context="Aide" />
    </div>
  );
}
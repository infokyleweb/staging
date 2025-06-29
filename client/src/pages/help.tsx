import { useState, useMemo } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TourLauncher } from "@/components/guided-tour";
import { Search, Eye, MessageSquare, FileText, Shield, Users, BookOpen, AlertCircle, Play, Video, Zap, Clock, ChevronRight } from "lucide-react";

// Types pour le contenu d'aide
interface HelpItem {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  videoUrl?: string;
  duration?: string;
}

const helpContent: HelpItem[] = [
  {
    id: "search-agents",
    title: "Comment rechercher un agent",
    content: "Utilisez la barre de recherche pour trouver des agents par nom, prénom ou matricule. Les filtres avancés permettent d'affiner par corps de police ou période.",
    category: "recherche",
    tags: ["recherche", "agent", "filtre", "matricule"],
    videoUrl: "#",
    duration: "45s"
  },
  {
    id: "add-comments",
    title: "Ajouter des commentaires professionnels",
    content: "Cliquez sur un agent pour voir son profil, puis utilisez le bouton 'Ajouter Commentaire' pour noter vos observations légales importantes.",
    category: "commentaires",
    tags: ["commentaire", "profil", "observation", "légal"],
    videoUrl: "#",
    duration: "1m 20s"
  },
  {
    id: "manage-cases",
    title: "Gestion des dossiers",
    content: "Ajoutez et modifiez des dossiers associés aux agents. Chaque dossier peut contenir des documents PDF et être lié à des violations spécifiques.",
    category: "dossiers",
    tags: ["dossier", "document", "violation", "pdf"],
    videoUrl: "#",
    duration: "2m 15s"
  },
  {
    id: "follow-agents",
    title: "Suivre des agents importants",
    content: "Utilisez le système de favoris pour suivre les agents clés dans vos affaires. Recevez des notifications sur leurs nouvelles activités.",
    category: "suivi",
    tags: ["favoris", "suivi", "notification", "activité"],
    videoUrl: "#",
    duration: "1m 30s"
  },
  {
    id: "view-statistics",
    title: "Tableau de bord et statistiques",
    content: "Consultez votre tableau de bord personnalisé pour voir vos agents suivis, les activités récentes et les tendances importantes.",
    category: "statistiques",
    tags: ["tableau", "bord", "statistiques", "tendance"],
    videoUrl: "#",
    duration: "1m 45s"
  },
  {
    id: "upload-documents",
    title: "Téléverser des documents",
    content: "Ajoutez des documents PDF aux dossiers : rapports, témoignages, preuves. Les documents sont organisés par dossier et agent.",
    category: "documents",
    tags: ["document", "pdf", "téléverser", "preuve"],
    videoUrl: "#",
    duration: "1m 10s"
  }
];

const frequentQuestions = [
  {
    question: "Comment modifier un commentaire existant ?",
    answer: "Les commentaires ne peuvent pas être modifiés pour maintenir l'intégrité des observations légales. Vous pouvez ajouter un nouveau commentaire avec les corrections."
  },
  {
    question: "Puis-je exporter mes données ?",
    answer: "Oui, utilisez les options d'export dans chaque section pour générer des rapports PDF ou CSV de vos données."
  },
  {
    question: "Comment sont protégées mes informations ?",
    answer: "Toutes les données sont chiffrées et soumises au secret professionnel. L'accès est limité aux avocats vérifiés par le Barreau du Québec."
  },
  {
    question: "Que signifient les indicateurs de gravité ?",
    answer: "⚠️ = Critique (violations graves), ⚡ = Important (attention requise), ℹ️ = Informatif (note générale)."
  }
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Recherche intelligente avec highlighting
  const filteredContent = useMemo(() => {
    let filtered = helpContent;

    // Filtre par catégorie
    if (selectedCategory !== "all") {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }

    // Recherche dans titre, contenu et tags
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query) ||
        item.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [searchQuery, selectedCategory]);

  // Suggestions de recherche basées sur les tags populaires
  const searchSuggestions = useMemo(() => {
    if (searchQuery.length < 2) return [];
    
    const allTags = helpContent.flatMap(item => item.tags);
    const uniqueTags = [...new Set(allTags)];
    
    return Array.from(uniqueTags)
      .filter(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      .slice(0, 5);
  }, [searchQuery]);

  // Fonction pour mettre en surbrillance les termes de recherche
  const highlightText = (text: string, query: string) => {
    if (!query) return text;
    
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 px-1 rounded">{part}</mark>
      ) : part
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Centre d'Aide Agents</h1>
          <p className="mt-2 text-gray-600">
            Trouvez rapidement l'aide dont vous avez besoin pour utiliser efficacement la plateforme
          </p>
        </div>

        {/* Barre de recherche intelligente */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Search className="w-5 h-5 text-blue-600" />
              <span>Recherche Intelligente</span>
            </CardTitle>
            <CardDescription>
              Recherchez dans toute la documentation avec suggestions automatiques
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Tapez votre question ou mot-clé..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 help-search-input"
              />
              
              {/* Suggestions de recherche */}
              {searchSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg z-10">
                  <div className="p-2 text-xs text-gray-500 border-b">Suggestions:</div>
                  {searchSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => setSearchQuery(suggestion)}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Compteur de résultats */}
            {searchQuery && (
              <div className="mt-2 text-sm text-gray-600">
                {filteredContent.length} résultat{filteredContent.length !== 1 ? 's' : ''} trouvé{filteredContent.length !== 1 ? 's' : ''}
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="ml-2 text-blue-600 hover:underline"
                  >
                    Effacer
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tutoriels interactifs */}
        <TourLauncher page="search" />

        {/* Contenu principal avec onglets */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-8">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all">Tout</TabsTrigger>
            <TabsTrigger value="recherche">Recherche</TabsTrigger>
            <TabsTrigger value="commentaires">Commentaires</TabsTrigger>
            <TabsTrigger value="dossiers">Dossiers</TabsTrigger>
            <TabsTrigger value="suivi">Suivi</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            <div className="grid gap-6">
              {filteredContent.map((item) => (
                <Card key={item.id} className="help-content-card">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">
                          {highlightText(item.title, searchQuery)}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          {highlightText(item.content, searchQuery)}
                        </CardDescription>
                      </div>
                      {item.videoUrl && (
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Video className="w-4 h-4" />
                          <span>{item.duration}</span>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap gap-2">
                        {item.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {highlightText(tag, searchQuery)}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex space-x-2">
                        {item.videoUrl && (
                          <Button size="sm" variant="outline">
                            <Play className="w-4 h-4 mr-1" />
                            Vidéo
                          </Button>
                        )}
                        <Button size="sm">
                          Voir Plus
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {["recherche", "commentaires", "dossiers", "suivi"].map((category) => (
            <TabsContent key={category} value={category} className="mt-6">
              <div className="grid gap-6">
                {filteredContent
                  .filter((item) => item.category === category)
                  .map((item) => (
                    <Card key={item.id} className="help-content-card">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg">
                              {highlightText(item.title, searchQuery)}
                            </CardTitle>
                            <CardDescription className="mt-2">
                              {highlightText(item.content, searchQuery)}
                            </CardDescription>
                          </div>
                          {item.videoUrl && (
                            <div className="flex items-center space-x-2 text-sm text-gray-500">
                              <Video className="w-4 h-4" />
                              <span>{item.duration}</span>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap gap-2">
                            {item.tags.map((tag) => (
                              <Badge key={tag} variant="secondary" className="text-xs">
                                {highlightText(tag, searchQuery)}
                              </Badge>
                            ))}
                          </div>
                          <div className="flex space-x-2">
                            {item.videoUrl && (
                              <Button size="sm" variant="outline">
                                <Play className="w-4 h-4 mr-1" />
                                Vidéo
                              </Button>
                            )}
                            <Button size="sm">
                              Voir Plus
                              <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Support et Contact */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              <span>Support & Contact</span>
            </CardTitle>
            <CardDescription>
              Besoin d'aide ? Contactez-nous directement
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Contact direct */}
              <div>
                <h3 className="font-semibold mb-3">Contact Direct</h3>
                <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-700 mb-1">Pour toute question ou problème technique :</p>
                    <a 
                      href="mailto:info.kyleweb@gmail.com" 
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      info.kyleweb@gmail.com
                    </a>
                  </div>
                </div>
              </div>

              {/* Boîte de commentaire */}
              <div>
                <h3 className="font-semibold mb-3">Laisser un Commentaire</h3>
                <div className="space-y-3">
                  <textarea
                    placeholder="Décrivez votre question ou problème..."
                    className="w-full p-3 border rounded-lg resize-none h-24 text-sm"
                    id="support-comment"
                  />
                  <Button 
                    onClick={() => {
                      const comment = (document.getElementById('support-comment') as HTMLTextAreaElement)?.value;
                      if (comment.trim()) {
                        window.location.href = `mailto:info.kyleweb@gmail.com?subject=Support Agents&body=${encodeURIComponent(comment)}`;
                      }
                    }}
                    className="w-full"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Envoyer par Email
                  </Button>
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
              <Users className="h-5 w-5 mr-2" />
              Support et Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Pour toute question technique ou suggestion d'amélioration :
              </p>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm"><strong>Email :</strong> support@bdagents.quebec</p>
                <p className="text-sm"><strong>Téléphone :</strong> 1-800-BD-AGENTS</p>
                <p className="text-sm"><strong>Heures :</strong> Lundi-Vendredi, 9h-17h</p>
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
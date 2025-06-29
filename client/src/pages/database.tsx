import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { SearchFiltersComponent } from "@/components/search-filters";
import { OfficersTable } from "@/components/officers-table";
import { OfficerProfileModal } from "@/components/officer-profile-modal";
import { DocumentViewerModal } from "@/components/document-viewer-modal";
import { AddCaseModal } from "@/components/add-case-modal";
import { AddOfficerModal } from "@/components/add-officer-modal";
import { Button } from "@/components/ui/button";
import { SearchFilters, OfficerWithStats, OfficerDetails } from "@/lib/types";
import { apiRequest } from "@/lib/queryClient";
import { FeedbackWidget } from "@/components/feedback-widget";
import { Footer } from "@/components/footer";
import { Button as TourButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Play } from "lucide-react";
import { Plus, UserPlus } from "lucide-react";

export default function DatabasePage() {
  const [filters, setFilters] = useState<SearchFilters>({});
  const [selectedOfficer, setSelectedOfficer] = useState<OfficerDetails | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialMessage, setTutorialMessage] = useState('');
  const [tutorialPosition, setTutorialPosition] = useState({ x: 0, y: 0 });

  const tutorialSteps = [
    {
      element: '.search-container',
      title: 'Recherche d\'agents',
      message: 'Commencez par saisir le nom, prénom ou matricule de l\'agent que vous recherchez dans cette barre de recherche.',
      position: 'bottom'
    },
    {
      element: '.search-filters',
      title: 'Filtres avancés',
      message: 'Utilisez ces filtres pour affiner votre recherche par corps de police, période, ou type de dossier.',
      position: 'bottom'
    },
    {
      element: '.officers-grid',
      title: 'Résultats de recherche',
      message: 'Voici les agents trouvés. Cliquez sur "Aperçu" pour voir un profil rapide ou "Profil" pour tous les détails.',
      position: 'top'
    },
    {
      element: '.officer-quick-actions',
      title: 'Actions rapides',
      message: 'Utilisez ces boutons pour des actions directes : suivre un agent, voir ses documents, ou ajouter un commentaire.',
      position: 'left'
    }
  ];

  const startSearchTutorial = () => {
    setShowTutorial(true);
    setTutorialStep(0);
    showTutorialStep(0);
  };

  const showTutorialStep = (stepIndex: number) => {
    if (stepIndex >= tutorialSteps.length) {
      endTutorial();
      return;
    }

    const step = tutorialSteps[stepIndex];
    const element = document.querySelector(step.element);
    
    if (element) {
      // Remove previous highlights
      document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
      
      // Highlight current element
      element.classList.add('tour-highlight');
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      // Calculate position for tooltip
      const rect = element.getBoundingClientRect();
      let x = rect.left + rect.width / 2;
      let y = rect.top;
      
      if (step.position === 'bottom') {
        y = rect.bottom + 10;
      } else if (step.position === 'top') {
        y = rect.top - 10;
      } else if (step.position === 'left') {
        x = rect.left - 10;
        y = rect.top + rect.height / 2;
      }
      
      setTutorialPosition({ x, y });
      setTutorialMessage(step.message);
    }
  };

  const nextTutorialStep = () => {
    const nextStep = tutorialStep + 1;
    setTutorialStep(nextStep);
    showTutorialStep(nextStep);
  };

  const prevTutorialStep = () => {
    const prevStep = tutorialStep - 1;
    if (prevStep >= 0) {
      setTutorialStep(prevStep);
      showTutorialStep(prevStep);
    }
  };

  const endTutorial = () => {
    setShowTutorial(false);
    setTutorialStep(0);
    document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  };

  // Fetch officers list
  const { data: officers = [], isLoading, refetch } = useQuery<OfficerWithStats[]>({
    queryKey: ["/api/officers", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const response = await fetch(`/api/officers?${params}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch officers");
      return response.json();
    },
  });

  // Fetch detailed officer data when profile is opened
  const { data: officerDetails, isLoading: isLoadingDetails } = useQuery<OfficerDetails>({
    queryKey: ["/api/officers", selectedOfficer?.id],
    queryFn: async () => {
      if (!selectedOfficer) throw new Error("No officer selected");
      const response = await fetch(`/api/officers/${selectedOfficer.id}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch officer details");
      return response.json();
    },
    enabled: !!selectedOfficer,
  });

  const handleSearch = () => {
    refetch();
  };

  const handleClearFilters = () => {
    setFilters({});
  };

  const handleViewOfficer = (officer: OfficerWithStats) => {
    setSelectedOfficer(officer);
    setIsProfileModalOpen(true);
  };

  const handleViewDocuments = (officer: OfficerWithStats) => {
    setSelectedOfficer(officer);
    setIsDocumentModalOpen(true);
  };

  const handleCloseProfileModal = () => {
    setIsProfileModalOpen(false);
    setSelectedOfficer(null);
  };

  const handleCloseDocumentModal = () => {
    setIsDocumentModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Répertoire des agents</h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">Recherchez et consultez les informations des agents de police</p>
            </div>
            <div className="w-full sm:w-auto">
              <AddOfficerModal 
                onOfficerAdded={() => refetch()}
              />
            </div>
          </div>

          {/* Tutorial Launcher */}
          <Card className="bg-blue-50 border-blue-200">
            <div className="p-4 flex items-center justify-between">
              <div>
                <h3 className="font-medium text-blue-900">Première visite ?</h3>
                <p className="text-sm text-blue-700 mt-1">Découvrez comment rechercher efficacement dans la base de données</p>
              </div>
              <TourButton
                onClick={startSearchTutorial}
                disabled={showTutorial}
                variant="outline"
                size="sm"
                className="bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-300"
              >
                <Play className="w-4 h-4 mr-2" />
                {showTutorial ? "En cours..." : "Tutoriel"}
              </TourButton>
            </div>
          </Card>

          <SearchFiltersComponent
            className="search-container"
            filters={filters}
            onFiltersChange={setFilters}
            onSearch={handleSearch}
            onClear={handleClearFilters}
            resultCount={officers.length}
          />

          <div className="officers-grid">
            <OfficersTable
              officers={officers}
              onViewOfficer={handleViewOfficer}
              onViewDocuments={handleViewDocuments}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>

      <OfficerProfileModal
        officer={officerDetails || null}
        isOpen={isProfileModalOpen}
        onClose={handleCloseProfileModal}
      />

      <DocumentViewerModal
        isOpen={isDocumentModalOpen}
        onClose={handleCloseDocumentModal}
        documentTitle={selectedOfficer ? `Documents - ${selectedOfficer.lastName}, ${selectedOfficer.firstName}` : undefined}
      />

      {/* Tutorial Overlay */}
      {showTutorial && (
        <>
          {/* Dark overlay */}
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />
          
          {/* Tutorial tooltip */}
          <div 
            className="fixed z-50 bg-white rounded-lg shadow-xl p-6 max-w-sm border-2 border-blue-500"
            style={{
              left: `${tutorialPosition.x}px`,
              top: `${tutorialPosition.y}px`,
              transform: 'translate(-50%, -100%)'
            }}
          >
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-gray-900 mb-2">
                  {tutorialSteps[tutorialStep]?.title}
                </h3>
                <p className="text-gray-700 text-sm">
                  {tutorialMessage}
                </p>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  Étape {tutorialStep + 1} sur {tutorialSteps.length}
                </div>
                
                <div className="flex gap-2">
                  {tutorialStep > 0 && (
                    <Button onClick={prevTutorialStep} size="sm" variant="outline">
                      Précédent
                    </Button>
                  )}
                  
                  {tutorialStep < tutorialSteps.length - 1 ? (
                    <Button onClick={nextTutorialStep} size="sm">
                      Suivant
                    </Button>
                  ) : (
                    <Button onClick={endTutorial} size="sm">
                      Terminer
                    </Button>
                  )}
                  
                  <Button onClick={endTutorial} size="sm" variant="ghost">
                    Ignorer
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Feedback Widget */}
      <FeedbackWidget context="Base de données" />

      {/* Footer */}
      <Footer context="Base de données" />
    </div>
  );
}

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
  const [sortBy, setSortBy] = useState<'name' | 'department' | 'rank' | 'cases' | 'comments' | 'lastActivity' | 'tqe'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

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
      
      // Calculate responsive position for tooltip
      const rect = element.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      let x = Math.min(Math.max(rect.left + rect.width / 2, 200), viewportWidth - 200);
      let y = rect.bottom + 20;
      
      // Adjust for mobile screens
      if (viewportWidth < 768) {
        x = viewportWidth / 2;
        // Always position at bottom of viewport with margin for mobile
        y = viewportHeight - 280; // Fixed position at bottom
        if (y < 20) y = 20; // Minimum top margin
      } else {
        // Desktop positioning
        if (step.position === 'top' && rect.top > 200) {
          y = rect.top - 20;
        } else if (step.position === 'left' && rect.left > 300) {
          x = rect.left - 20;
          y = rect.top + rect.height / 2;
        } else if (step.position === 'right' && rect.right + 300 < viewportWidth) {
          x = rect.right + 20;
          y = rect.top + rect.height / 2;
        }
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

  // Touch support for mobile navigation
  const [touchStart, setTouchStart] = useState(0);
  
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };
  
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart) return;
    
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    
    if (Math.abs(diff) > 50) { // Minimum swipe distance
      if (diff > 0 && tutorialStep < tutorialSteps.length - 1) {
        // Swipe left - next step
        nextTutorialStep();
      } else if (diff < 0 && tutorialStep > 0) {
        // Swipe right - previous step
        prevTutorialStep();
      }
    }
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

  const handleSortChange = (newSortBy: typeof sortBy) => {
    if (newSortBy === sortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  };

  // Sort officers based on current sort criteria
  const sortedOfficers = [...officers].sort((a, b) => {
    let aValue: any, bValue: any;
    
    switch (sortBy) {
      case 'name':
        aValue = `${a.lastName} ${a.firstName}`;
        bValue = `${b.lastName} ${b.firstName}`;
        break;
      case 'department':
        aValue = a.department || '';
        bValue = b.department || '';
        break;
      case 'rank':
        aValue = a.rank || '';
        bValue = b.rank || '';
        break;
      case 'cases':
        aValue = a.totalCases || 0;
        bValue = b.totalCases || 0;
        break;
      case 'comments':
        aValue = a.totalComments || 0;
        bValue = b.totalComments || 0;
        break;
      case 'lastActivity':
        aValue = a.lastActivity ? new Date(a.lastActivity).getTime() : 0;
        bValue = b.lastActivity ? new Date(b.lastActivity).getTime() : 0;
        break;
      case 'tqe':
        aValue = a.tqeCertified ? 1 : 0;
        bValue = b.tqeCertified ? 1 : 0;
        break;
      default:
        aValue = a.id;
        bValue = b.id;
    }
    
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder === 'asc' 
        ? aValue.localeCompare(bValue, 'fr', { numeric: true })
        : bValue.localeCompare(aValue, 'fr', { numeric: true });
    }
    
    return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
  });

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
          <Card className="bg-blue-50 border-blue-200 tutorial-launcher">
            <div className="p-4 flex items-center justify-between">
              <div>
                <h3 className="font-medium text-blue-900">Première visite ?</h3>
                <p className="text-sm text-blue-700 mt-1">Découvrez comment rechercher efficacement dans la base de données</p>
              </div>
              <Button
                onClick={startSearchTutorial}
                disabled={showTutorial}
                variant="outline"
                size="sm"
                className="bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-300 min-h-[44px] px-3 sm:px-4 whitespace-nowrap flex items-center justify-center min-w-[120px] text-base sm:text-sm"
              >
                <Play className="w-4 h-4 mr-2 flex-shrink-0" />
                <span className="truncate">{showTutorial ? "En cours..." : "Tutoriel"}</span>
              </Button>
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
              officers={sortedOfficers}
              onViewOfficer={handleViewOfficer}
              onViewDocuments={handleViewDocuments}
              isLoading={isLoading}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={handleSortChange}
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
          
          {/* Tutorial tooltip - Responsive */}
          <div 
            className="fixed z-50 bg-white rounded-lg shadow-2xl border-2 border-blue-500 
                       sm:w-[90vw] sm:max-w-md md:max-w-lg lg:max-w-xl
                       p-4 sm:p-6 tutorial-tooltip"
            style={{
              left: window.innerWidth < 768 ? '1rem' : `${tutorialPosition.x}px`,
              right: window.innerWidth < 768 ? '1rem' : 'auto',
              bottom: window.innerWidth < 768 ? '2rem' : 'auto',
              top: window.innerWidth < 768 ? 'auto' : `${tutorialPosition.y}px`,
              transform: window.innerWidth < 768 
                ? 'none' 
                : 'translate(-50%, -100%)',
              width: window.innerWidth < 768 ? 'auto' : '90vw',
              maxWidth: window.innerWidth < 768 ? 'none' : 'md'
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="space-y-3 sm:space-y-4">
              <div>
                <h3 className="font-bold text-gray-900 mb-2 text-base sm:text-lg">
                  {tutorialSteps[tutorialStep]?.title}
                </h3>
                <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
                  {tutorialMessage}
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                <div className="text-xs sm:text-sm text-gray-500 font-medium">
                  Étape {tutorialStep + 1} sur {tutorialSteps.length}
                </div>
                
                <div className="flex gap-2 w-full sm:w-auto">
                  {tutorialStep > 0 && (
                    <Button 
                      onClick={prevTutorialStep} 
                      size="sm" 
                      variant="outline"
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                    >
                      Précédent
                    </Button>
                  )}
                  
                  {tutorialStep < tutorialSteps.length - 1 ? (
                    <Button 
                      onClick={nextTutorialStep} 
                      size="sm"
                      className="flex-1 sm:flex-none text-xs sm:text-sm bg-blue-600 hover:bg-blue-700"
                    >
                      Suivant
                    </Button>
                  ) : (
                    <Button 
                      onClick={endTutorial} 
                      size="sm"
                      className="flex-1 sm:flex-none text-xs sm:text-sm bg-green-600 hover:bg-green-700"
                    >
                      Terminer
                    </Button>
                  )}
                  
                  <Button 
                    onClick={endTutorial} 
                    size="sm" 
                    variant="ghost"
                    className="flex-1 sm:flex-none text-xs sm:text-sm"
                  >
                    Ignorer
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Arrow pointer - only on desktop */}
            <div className="hidden sm:block absolute w-0 h-0 border-l-8 border-r-8 border-t-8 
                           border-l-transparent border-r-transparent border-t-blue-500
                           bottom-[-8px] left-1/2 transform -translate-x-1/2"></div>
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

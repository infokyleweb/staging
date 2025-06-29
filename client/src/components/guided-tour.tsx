import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, X, ChevronRight, ChevronLeft, SkipForward } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  content: string;
  target: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  action?: () => void;
  highlight?: boolean;
}

const SEARCH_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Bienvenue dans le tutoriel de recherche',
    content: 'Ce guide va vous montrer comment rechercher efficacement un agent dans la base de données.',
    target: '.search-container',
    position: 'bottom',
    highlight: true
  },
  {
    id: 'search-input',
    title: 'Barre de recherche',
    content: 'Tapez le nom, prénom ou matricule de l\'agent que vous cherchez. La recherche est en temps réel.',
    target: '.search-input',
    position: 'bottom',
    action: () => {
      const input = document.querySelector('.search-input input') as HTMLInputElement;
      if (input) {
        input.focus();
        input.value = 'Dubois';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  },
  {
    id: 'filters',
    title: 'Filtres avancés',
    content: 'Utilisez les filtres pour affiner votre recherche par corps de police, période ou type de dossier.',
    target: '.search-filters',
    position: 'top'
  },
  {
    id: 'results',
    title: 'Résultats de recherche',
    content: 'Les agents correspondants apparaissent ici. Cliquez sur une carte pour voir le profil détaillé.',
    target: '.officers-grid',
    position: 'top'
  },
  {
    id: 'actions',
    title: 'Actions rapides',
    content: 'Utilisez ces boutons pour des actions rapides : aperçu, documents, ou ajouter aux favoris.',
    target: '.officer-actions',
    position: 'left'
  }
];

const STATS_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome-stats',
    title: 'Bienvenue dans votre tableau de bord',
    content: 'Cette page vous donne un aperçu personnalisé de votre activité et des agents que vous suivez.',
    target: '.stats-dashboard',
    position: 'bottom',
    highlight: true
  },
  {
    id: 'followed-officers',
    title: 'Agents à suivre',
    content: 'Voici les agents que vous suivez. Cliquez sur un nom pour voir le profil complet ou gérer vos notes.',
    target: '.followed-officers-section',
    position: 'right'
  },
  {
    id: 'activity-tabs',
    title: 'Activités récentes',
    content: 'Naviguez entre les différents types d\'activités : commentaires, dossiers, modifications de profils.',
    target: '.activity-tabs',
    position: 'top'
  },
  {
    id: 'severity-indicators',
    title: 'Indicateurs de gravité',
    content: 'Les icônes ⚠️ et ⚡ indiquent les commentaires critiques et importants qui méritent votre attention.',
    target: '.activity-list',
    position: 'left'
  },
  {
    id: 'quick-actions',
    title: 'Actions rapides',
    content: 'Utilisez ces boutons pour ajouter rapidement des agents à votre liste de suivi depuis le tableau de bord.',
    target: '.quick-actions',
    position: 'top'
  }
];

interface GuidedTourProps {
  tourType: 'search' | 'stats' | 'profile' | 'documents';
  onComplete: () => void;
  onSkip: () => void;
}

export function GuidedTour({ tourType, onComplete, onSkip }: GuidedTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [steps] = useState(tourType === 'search' ? SEARCH_TOUR_STEPS : STATS_TOUR_STEPS);

  const currentStepData = steps[currentStep];

  useEffect(() => {
    if (currentStepData?.action) {
      // Délai pour laisser le temps à l'UI de se mettre à jour
      setTimeout(currentStepData.action, 500);
    }
  }, [currentStep, currentStepData]);

  useEffect(() => {
    // Highlight l'élément ciblé
    if (currentStepData?.target) {
      const element = document.querySelector(currentStepData.target);
      if (element) {
        element.classList.add('tour-highlight');
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    // Cleanup précédent highlight
    return () => {
      const prevElement = document.querySelector('.tour-highlight');
      if (prevElement) {
        prevElement.classList.remove('tour-highlight');
      }
    };
  }, [currentStepData]);

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const completeTour = () => {
    setIsActive(false);
    // Cleanup highlight
    const element = document.querySelector('.tour-highlight');
    if (element) {
      element.classList.remove('tour-highlight');
    }
    onComplete();
  };

  const skipTour = () => {
    setIsActive(false);
    // Cleanup highlight
    const element = document.querySelector('.tour-highlight');
    if (element) {
      element.classList.remove('tour-highlight');
    }
    onSkip();
  };

  if (!isActive) return null;

  return (
    <>
      {/* Overlay sombre */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />
      
      {/* Popup de tutoriel */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md mx-4">
        <Card className="shadow-2xl border-2 border-blue-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <Play className="w-4 h-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg">{currentStepData.title}</CardTitle>
                  <CardDescription>
                    Étape {currentStep + 1} sur {steps.length}
                  </CardDescription>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={skipTour}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Barre de progression */}
            <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              />
            </div>
          </CardHeader>

          <CardContent>
            <p className="text-gray-700 mb-4 leading-relaxed">
              {currentStepData.content}
            </p>

            {/* Indicateur visuel de l'action */}
            {currentStepData.action && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                  <span className="text-sm text-blue-700 font-medium">
                    Action automatique en cours...
                  </span>
                </div>
              </div>
            )}

            {/* Boutons de navigation */}
            <div className="flex items-center justify-between space-x-3">
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={prevStep}
                  disabled={currentStep === 0}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Précédent
                </Button>
                
                <Button variant="ghost" size="sm" onClick={skipTour}>
                  <SkipForward className="w-4 h-4 mr-1" />
                  Ignorer
                </Button>
              </div>

              <Button onClick={nextStep} size="sm">
                {currentStep === steps.length - 1 ? 'Terminer' : 'Suivant'}
                {currentStep < steps.length - 1 && <ChevronRight className="w-4 h-4 ml-1" />}
              </Button>
            </div>

            {/* Badges informatifs */}
            <div className="flex flex-wrap gap-2 mt-4">
              <Badge variant="secondary" className="text-xs">
                🎯 {currentStepData.target.replace('.', '')}
              </Badge>
              <Badge variant="outline" className="text-xs">
                📍 Position: {currentStepData.position}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

interface TourLauncherProps {
  page?: 'search' | 'stats';
}

export function TourLauncher({ page = 'search' }: TourLauncherProps) {
  const [activeTour, setActiveTour] = useState<string | null>(null);

  const startTour = (tourType: 'search' | 'stats' | 'profile' | 'documents') => {
    setActiveTour(tourType);
  };

  const handleTourComplete = () => {
    setActiveTour(null);
    // Sauvegarder que l'utilisateur a complété le tour
    localStorage.setItem(`tour-completed-${activeTour}`, 'true');
  };

  const handleTourSkip = () => {
    setActiveTour(null);
  };

  return (
    <>
      {/* Boutons pour lancer les tours */}
      <div className="flex flex-wrap gap-2 mb-4">
        {page === 'search' && (
          <Button 
            onClick={() => startTour('search')} 
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            <Play className="w-4 h-4" />
            <span>Tutoriel: Recherche d'agents</span>
          </Button>
        )}
        
        {page === 'stats' && (
          <Button 
            onClick={() => startTour('stats')} 
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            <Play className="w-4 h-4" />
            <span>Tutoriel: Tableau de bord</span>
          </Button>
        )}
      </div>

      {/* Affichage du tour actif */}
      {activeTour === 'search' && (
        <GuidedTour 
          tourType="search"
          onComplete={handleTourComplete}
          onSkip={handleTourSkip}
        />
      )}
      
      {activeTour === 'stats' && (
        <GuidedTour 
          tourType="stats"
          onComplete={handleTourComplete}
          onSkip={handleTourSkip}
        />
      )}
    </>
  );
}
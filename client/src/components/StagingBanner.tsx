import { AlertTriangle } from "lucide-react";

export function StagingBanner() {
  // Show banner if staging features are enabled (for demo purposes, always show in development)
  const isStaging = import.meta.env.NODE_ENV === 'staging' || import.meta.env.DEV;
  
  if (!isStaging) {
    return null;
  }

  return (
    <div className="bg-amber-100 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center py-2">
          <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm font-medium">
              Environnement de Test - Staging
            </span>
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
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
import { TourLauncher } from "@/components/guided-tour";
import { Plus, UserPlus } from "lucide-react";

export default function DatabasePage() {
  const [filters, setFilters] = useState<SearchFilters>({});
  const [selectedOfficer, setSelectedOfficer] = useState<OfficerDetails | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);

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
          <TourLauncher />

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

      {/* Feedback Widget */}
      <FeedbackWidget context="Base de données" />

      {/* Footer */}
      <Footer context="Base de données" />
    </div>
  );
}

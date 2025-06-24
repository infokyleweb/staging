import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { SearchFiltersComponent } from "@/components/search-filters";
import { OfficersTable } from "@/components/officers-table";
import { OfficerProfileModal } from "@/components/officer-profile-modal";
import { DocumentViewerModal } from "@/components/document-viewer-modal";
import { AddCaseModal } from "@/components/add-case-modal";
import { Button } from "@/components/ui/button";
import { SearchFilters, OfficerWithStats, OfficerDetails } from "@/lib/types";
import { apiRequest } from "@/lib/queryClient";
import { Plus } from "lucide-react";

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
      
      <SearchFiltersComponent
        filters={filters}
        onFiltersChange={setFilters}
        onSearch={handleSearch}
        onClear={handleClearFilters}
        resultCount={officers.length}
      />
      
      {/* Quick Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="flex justify-end">
          {selectedOfficer && (
            <AddCaseModal 
              officerId={selectedOfficer.id}
              officerName={`${selectedOfficer.lastName}, ${selectedOfficer.firstName}`}
            />
          )}
        </div>
      </div>
      
      <OfficersTable
        officers={officers}
        onViewOfficer={handleViewOfficer}
        onViewDocuments={handleViewDocuments}
        isLoading={isLoading}
      />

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
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X } from "lucide-react";
import { SearchFilters } from "@/lib/types";

interface SearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSearch: () => void;
  onClear: () => void;
  resultCount: number;
  className?: string;
}

export function SearchFiltersComponent({ 
  filters, 
  onFiltersChange, 
  onSearch, 
  onClear, 
  resultCount,
  className 
}: SearchFiltersProps) {
  const handleInputChange = (field: keyof SearchFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [field]: value || undefined
    });
  };

  return (
    <div className={`max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 sm:py-6 ${className || ''}`}>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-6 mb-4 sm:mb-6 search-filters">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Recherche Avancée</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de l'agent
            </Label>
            <Input
              type="text"
              placeholder="Nom ou prénom"
              value={filters.officerName || ""}
              onChange={(e) => handleInputChange("officerName", e.target.value)}
              className="w-full search-input"
            />
          </div>
          
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">
              Matricule
            </Label>
            <Input
              type="text"
              placeholder="Numéro de matricule"
              value={filters.matricule || ""}
              onChange={(e) => handleInputChange("matricule", e.target.value)}
              className="w-full"
            />
          </div>
          
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">
              Corps de police
            </Label>
            <Select value={filters.department || "all"} onValueChange={(value) => handleInputChange("department", value === "all" ? "" : value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Tous les corps" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les corps</SelectItem>
                <SelectItem value="spvm">SPVM</SelectItem>
                <SelectItem value="sq">Sûreté du Québec</SelectItem>
                <SelectItem value="grc">GRC</SelectItem>
                <SelectItem value="other">Autres</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">
              Période
            </Label>
            <Select value={filters.period || "all"} onValueChange={(value) => handleInputChange("period", value === "all" ? "" : value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Toutes les années" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les années</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2023">2023</SelectItem>
                <SelectItem value="2022">2022</SelectItem>
                <SelectItem value="older">Plus ancien</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
            <Button 
              onClick={onSearch} 
              className="bg-legal-primary hover:bg-blue-700 text-white w-full sm:w-auto"
              type="button"
            >
              <Search className="w-4 h-4 mr-2" />
              Rechercher
            </Button>
            <Button 
              variant="outline" 
              onClick={onClear} 
              className="text-gray-600 hover:text-gray-900 w-full sm:w-auto"
              type="button"
            >
              <X className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Effacer les filtres</span>
              <span className="sm:hidden">Effacer</span>
            </Button>
          </div>
          <div className="text-sm text-gray-600 self-end sm:self-auto">
            <span className="font-medium">{resultCount}</span> agents trouvés
          </div>
        </div>
      </div>
    </div>
  );
}

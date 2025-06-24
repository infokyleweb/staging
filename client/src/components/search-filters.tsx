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
  searchMode: 'officers' | 'cases';
  onSearchModeChange: (mode: 'officers' | 'cases') => void;
}

export function SearchFiltersComponent({ 
  filters, 
  onFiltersChange, 
  onSearch, 
  onClear, 
  resultCount,
  searchMode,
  onSearchModeChange 
}: SearchFiltersProps) {
  const handleInputChange = (field: keyof SearchFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [field]: value || undefined
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {searchMode === 'officers' ? 'Recherche d\'Agents' : 'Recherche de Dossiers'}
          </h2>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => onSearchModeChange('officers')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                searchMode === 'officers'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Agents
            </button>
            <button
              onClick={() => onSearchModeChange('cases')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                searchMode === 'cases'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Dossiers
            </button>
          </div>
        </div>
        
        {searchMode === 'officers' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de l'agent
            </Label>
            <Input
              type="text"
              placeholder="Nom ou prénom"
              value={filters.officerName || ""}
              onChange={(e) => handleInputChange("officerName", e.target.value)}
              className="w-full"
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="caseTitle">Titre du dossier</Label>
              <Input
                id="caseTitle"
                placeholder="Ex: R. c. Martin"
                value={(filters as any).caseTitle || ''}
                onChange={(e) => onFiltersChange({
                  ...filters,
                  caseTitle: e.target.value
                })}
              />
            </div>

            <div>
              <Label htmlFor="caseNumber">Numéro de dossier</Label>
              <Input
                id="caseNumber"
                placeholder="Ex: 500-01-123456"
                value={(filters as any).caseNumber || ''}
                onChange={(e) => onFiltersChange({
                  ...filters,
                  caseNumber: e.target.value
                })}
              />
            </div>

            <div>
              <Label htmlFor="assignedLawyer">Avocat assigné</Label>
              <Input
                id="assignedLawyer"
                placeholder="Ex: Me. Lavoie"
                value={(filters as any).assignedLawyer || ''}
                onChange={(e) => onFiltersChange({
                  ...filters,
                  assignedLawyer: e.target.value
                })}
              />
            </div>

            <div>
              <Label htmlFor="court">Cour</Label>
              <Input
                id="court"
                placeholder="Ex: Cour du Québec"
                value={(filters as any).court || ''}
                onChange={(e) => onFiltersChange({
                  ...filters,
                  court: e.target.value
                })}
              />
            </div>

            <div>
              <Label htmlFor="caseStatus">Statut</Label>
              <Select
                value={(filters as any).caseStatus || 'all'}
                onValueChange={(value) => onFiltersChange({
                  ...filters,
                  caseStatus: value === 'all' ? undefined : value
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tous les statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="En cours">En cours</SelectItem>
                  <SelectItem value="Fermé">Fermé</SelectItem>
                  <SelectItem value="En attente">En attente</SelectItem>
                  <SelectItem value="Reporté">Reporté</SelectItem>
                  <SelectItem value="Terminé">Terminé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="officerInCase">Agent impliqué</Label>
              <Input
                id="officerInCase"
                placeholder="Ex: Dubois"
                value={(filters as any).officerInCase || ''}
                onChange={(e) => onFiltersChange({
                  ...filters,
                  officerInCase: e.target.value
                })}
              />
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button 
              onClick={onSearch} 
              className="bg-legal-primary hover:bg-blue-700 text-white"
              type="button"
            >
              <Search className="w-4 h-4 mr-2" />
              Rechercher
            </Button>
            <Button 
              variant="outline" 
              onClick={onClear} 
              className="text-gray-600 hover:text-gray-900"
              type="button"
            >
              <X className="w-4 h-4 mr-2" />
              Effacer les filtres
            </Button>
          </div>
          <div className="text-sm text-gray-600">
            <span className="font-medium">{resultCount}</span> agents trouvés
          </div>
        </div>
      </div>
    </div>
  );
}
